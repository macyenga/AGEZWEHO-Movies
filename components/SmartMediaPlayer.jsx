import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Play,
  ExternalLink,
  Subtitles,
  Upload,
  Download,
  Film,
  X,
  Check,
  Tv2,
  Volume2,
  VolumeX,
  Settings2,
  Languages,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  normalizeSubtitles,
  srtToVtt,
  parseVttCues,
} from '../lib/media-preview';
import {
  resolvePreviewSourcesWithTrailerFallback,
  extractExternalDomain,
} from '../lib/editorial';
import { useSubtitleProfile } from '../hooks/useSubtitleProfile';
import { useSubtitleSettings } from '../hooks/useSubtitleSettings';
import {
  SUBTITLE_DISPLAY_MODES,
  computeSubtitleOverlayStyles,
  resolveOriginalAndRwTracks,
  resolveTrackForMode,
} from '../lib/subtitle-appearance';
import SubtitleSettingsPanel from './SubtitleSettingsPanel';
import Link from 'next/link';

const GOLD = 'var(--gold)';
const GOLD_LIGHT = 'var(--gold2)';

function withPlaybackParams(source, { mute = true } = {}) {
  if (!source?.embedUrl) return '';
  if (source.playerType === 'video') return source.embedUrl;

  try {
    const parsed = new URL(source.embedUrl);
    if (source.kind === 'youtube') {
      parsed.searchParams.set('autoplay', '1');
      parsed.searchParams.set('playsinline', '1');
      parsed.searchParams.set('mute', mute ? '1' : '0');
    } else if (source.kind === 'vimeo') {
      parsed.searchParams.set('autoplay', '1');
      parsed.searchParams.set('muted', mute ? '1' : '0');
    } else if (source.kind === 'dailymotion') {
      parsed.searchParams.set('autoplay', '1');
      parsed.searchParams.set('mute', mute ? 'true' : 'false');
    }
    return parsed.toString();
  } catch {
    return source.embedUrl;
  }
}

async function fetchTrackCues(track) {
  if (!track) return [];
  if (track.rawText) {
    return parseVttCues(track.rawText);
  }
  const url = String(track.url || '').trim();
  const canFetchSameOrigin = url.startsWith('/api/subtitles/') || url.startsWith('blob:');
  if (!canFetchSameOrigin) return [];
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const text = await res.text();
    return text ? parseVttCues(text) : [];
  } catch {
    return [];
  }
}

function findCueAtTime(cues, sec) {
  if (!Array.isArray(cues) || cues.length === 0) return '';
  const matched = cues.find((c) => sec >= c.startSec && sec <= c.endSec);
  if (matched) return matched.text;
  if (sec < cues[0].startSec + 0.5) return cues[0].text;
  return '';
}

export default function SmartMediaPlayer({
  movie,
  initialSourceId = null,
  initialSubtitleId = null,
  extraTracks = [],
  compact = false,
  autoPlayMuted = true,
  onClose = null,
}) {
  const { savedTracks } = useSubtitleProfile();
  const {
    settings: subtitleSettings,
    updateSettings: updateSubtitleSettings,
    setMode: setSubtitleMode,
    toggleCaptions,
    resetDefaults: resetSubtitleDefaults,
  } = useSubtitleSettings();

  const sources = useMemo(() => resolvePreviewSourcesWithTrailerFallback(movie), [movie]);
  const movieTracks = useMemo(
    () => normalizeSubtitles(movie?.subtitles, movie?.subtitle_url, movie?.language || 'Kinyarwanda'),
    [movie?.subtitles, movie?.subtitle_url, movie?.language]
  );

  const profileTracks = useMemo(() => {
    const movieTitleLower = String(movie?.title || '').trim().toLowerCase();
    return (savedTracks || [])
      .filter((tr) => {
        if (!tr?.rawText) return false;
        if (movie?.id && tr.movieId && tr.movieId === movie.id) return true;
        if (movieTitleLower && tr.title && movieTitleLower.includes(tr.title.toLowerCase())) return true;
        return !movie?.id;
      })
      .map((tr) => ({
        id: `profile-${tr.id}`,
        language: tr.targetLanguage || 'Kinyarwanda',
        label: `${tr.title} · ${tr.targetLanguage} (Profile)`,
        url: '',
        format: 'vtt',
        rawText: srtToVtt(tr.rawText),
      }));
  }, [savedTracks, movie?.id, movie?.title]);

  const [selectedSourceId, setSelectedSourceId] = useState(initialSourceId || sources[0]?.id || '');
  const [localTracks, setLocalTracks] = useState([]);
  const [customTrackId, setCustomTrackId] = useState(null);
  const [mutedPreview, setMutedPreview] = useState(Boolean(autoPlayMuted));
  const [rwCues, setRwCues] = useState([]);
  const [origCues, setOrigCues] = useState([]);
  const [activeRwText, setActiveRwText] = useState('');
  const [activeOrigText, setActiveOrigText] = useState('');
  const [subError, setSubError] = useState('');
  const [iframeElapsedSec, setIframeElapsedSec] = useState(0.5);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);

  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const blobUrlsRef = useRef([]);
  const prevInitialSubIdRef = useRef(initialSubtitleId);

  // Build available tracks including clean virtual Original/Kinyarwanda preview counterparts if missing
  const allTracks = useMemo(() => {
    const base = [
      ...movieTracks,
      ...profileTracks,
      ...(Array.isArray(extraTracks) ? extraTracks : []),
      ...localTracks,
    ];
    const encodedTitle = encodeURIComponent(String(movie?.title || 'Agasobanuye.rw'));
    const { rwTrack, originalTrack } = resolveOriginalAndRwTracks(base);
    const enriched = [...base];

    if (!rwTrack) {
      enriched.push({
        id: `preview-rw-${movie?.id || 'default'}`,
        language: 'Kinyarwanda',
        label: 'Kinyarwanda (Preview VTT)',
        url: `/api/subtitles/sample?lang=rw&title=${encodedTitle}`,
        format: 'vtt',
      });
    }
    if (!originalTrack) {
      const origLang = movie?.language && !/kinyarwanda/i.test(movie.language) ? movie.language : 'English';
      enriched.push({
        id: `preview-orig-${movie?.id || 'default'}`,
        language: origLang,
        label: `${origLang} Original (Preview VTT)`,
        url: `/api/subtitles/sample?lang=en&title=${encodedTitle}`,
        format: 'vtt',
      });
    }
    return enriched;
  }, [movieTracks, profileTracks, extraTracks, localTracks, movie?.id, movie?.title, movie?.language]);

  const { rwTrack, originalTrack } = useMemo(
    () => resolveOriginalAndRwTracks(allTracks),
    [allTracks]
  );

  const customTrack = useMemo(
    () => (customTrackId ? allTracks.find((t) => t.id === customTrackId) || null : null),
    [allTracks, customTrackId]
  );

  const activePrimaryTrack = useMemo(() => {
    if (!subtitleSettings.captionsEnabled) return null;
    if (customTrack) return customTrack;
    return resolveTrackForMode(allTracks, subtitleSettings.mode);
  }, [subtitleSettings.captionsEnabled, subtitleSettings.mode, customTrack, allTracks]);

  const overlayStyles = useMemo(
    () => computeSubtitleOverlayStyles(subtitleSettings),
    [subtitleSettings]
  );

  useEffect(() => {
    if (
      initialSubtitleId &&
      initialSubtitleId !== prevInitialSubIdRef.current &&
      allTracks.some((t) => t.id === initialSubtitleId)
    ) {
      prevInitialSubIdRef.current = initialSubtitleId;
      setCustomTrackId(initialSubtitleId);
    }
  }, [initialSubtitleId, allTracks]);

  useEffect(() => {
    if (initialSourceId && sources.some((s) => s.id === initialSourceId)) {
      setSelectedSourceId(initialSourceId);
    } else if (!sources.some((s) => s.id === selectedSourceId)) {
      setSelectedSourceId(sources[0]?.id || '');
    }
  }, [initialSourceId, sources, selectedSourceId]);

  useEffect(() => {
    return () => {
      blobUrlsRef.current.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // ignore
        }
      });
      blobUrlsRef.current = [];
    };
  }, []);

  const activeSource = sources.find((s) => s.id === selectedSourceId) || sources[0] || null;
  const resolvedEmbedUrl = useMemo(
    () => withPlaybackParams(activeSource, { mute: mutedPreview }),
    [activeSource, mutedPreview]
  );
  const externalHost = activeSource?.url ? extractExternalDomain(activeSource.url) : '';

  useEffect(() => {
    setIframeElapsedSec(0.5);
  }, [activeSource?.id]);

  // Keep HTML5 video element muted state synchronized when toggled
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = mutedPreview;
    }
  }, [mutedPreview, resolvedEmbedUrl]);

  // Load cue data for both Kinyarwanda and Original tracks so toggling/bilingual switching is instantaneous
  useEffect(() => {
    let cancelled = false;
    const effectiveRw = customTrack || rwTrack;
    const effectiveOrig = originalTrack;

    Promise.all([
      effectiveRw ? fetchTrackCues(effectiveRw) : Promise.resolve([]),
      effectiveOrig ? fetchTrackCues(effectiveOrig) : Promise.resolve([]),
    ]).then(([rwList, origList]) => {
      if (cancelled) return;
      setRwCues(rwList);
      setOrigCues(origList);
    });

    return () => {
      cancelled = true;
    };
  }, [rwTrack, originalTrack, customTrack]);

  // Lightweight preview clock for embedded iframes when cues are available
  useEffect(() => {
    if (!activeSource || activeSource.playerType !== 'iframe') return undefined;
    if (rwCues.length === 0 && origCues.length === 0) return undefined;
    const timer = setInterval(() => {
      setIframeElapsedSec((prev) => {
        const next = prev + 0.5;
        return next >= 16 ? 0.5 : next;
      });
    }, 500);
    return () => clearInterval(timer);
  }, [activeSource, rwCues.length, origCues.length]);

  useEffect(() => {
    if (!subtitleSettings.captionsEnabled) {
      setActiveRwText('');
      setActiveOrigText('');
      return;
    }
    if (activeSource?.playerType === 'iframe') {
      setActiveRwText(findCueAtTime(rwCues, iframeElapsedSec));
      setActiveOrigText(findCueAtTime(origCues, iframeElapsedSec));
    }
  }, [
    subtitleSettings.captionsEnabled,
    rwCues,
    origCues,
    iframeElapsedSec,
    activeSource?.playerType,
  ]);

  const handleVideoTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const sec = vid.currentTime;
    setActiveRwText(findCueAtTime(rwCues, sec));
    setActiveOrigText(findCueAtTime(origCues, sec));
  };

  const handleModeSwitch = (nextMode) => {
    setCustomTrackId(null);
    setSubtitleMode(nextMode);
  };

  const handleSelectSpecificTrack = (track) => {
    if (!track) return;
    setCustomTrackId(track.id);
    updateSubtitleSettings({ captionsEnabled: true });
  };

  const handleUploadSubtitleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubError('');

    if (!/\.(srt|vtt)$/i.test(file.name)) {
      setSubError('Please select a .srt or .vtt subtitle file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const rawText = typeof reader.result === 'string' ? reader.result : '';
      const vttText = srtToVtt(rawText);
      const blob = new Blob([vttText], { type: 'text/vtt;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      blobUrlsRef.current.push(blobUrl);

      const newId = `local-${Date.now()}`;
      const cleanName = file.name.replace(/\.(srt|vtt)$/i, '');
      const trackObj = {
        id: newId,
        language: 'Custom',
        label: `${cleanName} (Local)`,
        url: blobUrl,
        format: 'vtt',
        rawText: vttText,
      };
      setLocalTracks((prev) => [...prev, trackObj]);
      setCustomTrackId(newId);
      updateSubtitleSettings({ captionsEnabled: true });
    };
    reader.onerror = () => {
      setSubError('Could not read subtitle file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (!movie || sources.length === 0) {
    return (
      <div
        className="rounded-2xl p-6 text-center"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}
      >
        <Film size={24} className="mx-auto mb-2" style={{ color: GOLD, opacity: 0.7 }} />
        <p className="text-xs font-medium" style={{ color: 'var(--text)' }}>
          No inline preview stream attached for this release yet.
        </p>
        <p className="text-[11px] mt-1" style={{ color: 'var(--muted)' }}>
          Use the external watch or download mirrors below, or attach a YouTube, Vimeo, Google Drive, or .MP4 link.
        </p>
      </div>
    );
  }

  const showRw =
    subtitleSettings.captionsEnabled &&
    (Boolean(customTrack) ||
      subtitleSettings.mode === 'rw' ||
      subtitleSettings.mode === 'bilingual');
  const showOrig =
    subtitleSettings.captionsEnabled &&
    !customTrack &&
    (subtitleSettings.mode === 'original' || subtitleSettings.mode === 'bilingual');

  const displayRwLine = activeRwText || (rwCues[0]?.text ?? '');
  const displayOrigLine = activeOrigText || (origCues[0]?.text ?? '');
  const hasVisibleOverlay =
    subtitleSettings.captionsEnabled &&
    ((showRw && Boolean(displayRwLine)) || (showOrig && Boolean(displayOrigLine)));

  return (
    <div
      data-testid="smart-media-player"
      data-autoplay="true"
      className="rounded-2xl overflow-hidden"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--accent-border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Top Source Bar */}
      <div
        className="px-4 py-3 flex flex-wrap items-center justify-between gap-2.5"
        style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-card-subtle)' }}
      >
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 mr-1" style={{ color: GOLD_LIGHT }}>
            <Tv2 size={14} aria-hidden="true" />
            <span>{compact ? 'Auto-Playing Preview' : 'Instant Auto-Preview'}</span>
          </span>

          {sources.map((src) => {
            const active = activeSource?.id === src.id;
            return (
              <button
                key={src.id}
                type="button"
                onClick={() => setSelectedSourceId(src.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
                style={
                  active
                    ? {
                        background: 'var(--accent-bg)',
                        border: '1px solid var(--accent-border)',
                        color: 'var(--gold2)',
                      }
                    : {
                        background: 'var(--bg-ghost)',
                        border: '1px solid var(--border)',
                        color: 'var(--text2)',
                      }
                }
              >
                <Play size={10} fill={active ? 'currentColor' : 'none'} aria-hidden="true" />
                <span>{src.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMutedPreview((v) => !v)}
            data-testid="player-mute-toggle"
            aria-label={mutedPreview ? 'Unmute preview sound' : 'Mute preview sound'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap"
            style={{
              background: mutedPreview ? 'var(--accent-bg)' : 'var(--green-bg)',
              border: mutedPreview ? '1px solid var(--accent-border)' : '1px solid var(--green-border)',
              color: mutedPreview ? GOLD_LIGHT : 'var(--green)',
            }}
          >
            {mutedPreview ? <VolumeX size={12} aria-hidden="true" /> : <Volume2 size={12} aria-hidden="true" />}
            <span>{mutedPreview ? 'Unmute' : 'Sound On'}</span>
          </button>

          {activeSource?.url && (
            <a
              href={activeSource.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap"
            >
              <span>{externalHost ? `Open (${externalHost})` : 'Open Source'}</span>
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Hide preview player"
              className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--bg-ghost-hover)]"
              style={{ color: 'var(--muted)' }}
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Video / Embed Stage */}
      <div className="relative w-full aspect-video bg-black">
        {activeSource?.playerType === 'video' ? (
          <video
            key={resolvedEmbedUrl}
            ref={videoRef}
            src={resolvedEmbedUrl}
            controls
            autoPlay
            muted={mutedPreview}
            playsInline
            crossOrigin="anonymous"
            onTimeUpdate={handleVideoTimeUpdate}
            className="w-full h-full object-contain"
          >
            {allTracks.map((tr) => (
              <track
                key={tr.id}
                kind="subtitles"
                src={tr.url}
                srcLang={tr.language.toLowerCase().slice(0, 2) || 'rw'}
                label={tr.label}
                default={activePrimaryTrack?.id === tr.id}
              />
            ))}
          </video>
        ) : (
          <iframe
            key={resolvedEmbedUrl}
            src={resolvedEmbedUrl}
            title={`${movie.title} — ${activeSource.label}`}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        )}

        {/* Live Synchronized Subtitle Overlay */}
        {hasVisibleOverlay && (
          <div
            data-testid="live-subtitle-overlay"
            className="pointer-events-none absolute inset-x-4 bottom-8 sm:bottom-10 flex justify-center z-20"
          >
            <div
              data-testid="live-subtitle-box"
              className="max-w-2xl px-4 py-2 rounded-xl text-center transition-all duration-150"
              style={{
                backgroundColor: overlayStyles.backgroundColor,
                border: overlayStyles.border,
                backdropFilter: overlayStyles.backdropFilter,
              }}
            >
              {showRw && displayRwLine && (
                <p
                  data-testid="smart-overlay-rw-line"
                  className="font-bold leading-snug whitespace-pre-line"
                  style={{
                    fontSize: overlayStyles.rwFontSize,
                    color: overlayStyles.primaryColor,
                    textShadow: overlayStyles.textShadow,
                  }}
                >
                  {displayRwLine}
                </p>
              )}

              {showOrig && displayOrigLine && (
                <p
                  data-testid="smart-overlay-orig-line"
                  className="font-medium leading-snug whitespace-pre-line mt-0.5"
                  style={{
                    fontSize: overlayStyles.origFontSize,
                    color: showRw ? overlayStyles.secondaryColor : overlayStyles.primaryColor,
                    textShadow: overlayStyles.textShadow,
                    opacity: showRw ? 0.92 : 1,
                  }}
                >
                  {displayOrigLine}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Subtitle Language Toggle Bar + Appearance Settings Control */}
      <div
        className="px-4 py-3 space-y-3"
        style={{ borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-card-subtle)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Original ↔ Kinyarwanda Language Controls */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Embedded player subtitle language">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 mr-1" style={{ color: 'var(--text2)' }}>
              <Languages size={14} style={{ color: GOLD_LIGHT }} aria-hidden="true" />
              <span>Translation:</span>
            </span>

            <button
              type="button"
              onClick={toggleCaptions}
              aria-pressed={subtitleSettings.captionsEnabled}
              data-testid="player-captions-toggle"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
              style={
                subtitleSettings.captionsEnabled
                  ? {
                      background: 'var(--green-bg)',
                      border: '1px solid var(--green-border)',
                      color: 'var(--green)',
                    }
                  : {
                      background: 'var(--bg-ghost)',
                      border: '1px solid var(--border)',
                      color: 'var(--muted)',
                    }
              }
            >
              {subtitleSettings.captionsEnabled ? <Eye size={11} aria-hidden="true" /> : <EyeOff size={11} aria-hidden="true" />}
              <span>{subtitleSettings.captionsEnabled ? 'Captions On' : 'Off'}</span>
            </button>

            {SUBTITLE_DISPLAY_MODES.map((m) => {
              const active =
                subtitleSettings.captionsEnabled &&
                !customTrack &&
                subtitleSettings.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeSwitch(m.id)}
                  aria-pressed={active}
                  data-testid={`player-mode-${m.id}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  style={
                    active
                      ? {
                          background: 'var(--accent-bg)',
                          border: '1px solid var(--accent-border)',
                          color: GOLD_LIGHT,
                        }
                      : {
                          background: 'var(--bg-ghost)',
                          border: '1px solid var(--border)',
                          color: 'var(--text2)',
                        }
                  }
                >
                  {active && <Check size={10} aria-hidden="true" />}
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Appearance Settings Trigger & File Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSettingsPanel((v) => !v)}
              aria-expanded={showSettingsPanel}
              data-testid="player-subtitle-settings-toggle"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
              style={
                showSettingsPanel
                  ? {
                      background: 'var(--accent-bg)',
                      border: '1px solid var(--accent-border)',
                      color: GOLD_LIGHT,
                    }
                  : {
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      color: 'var(--text)',
                    }
              }
            >
              <Settings2 size={12} aria-hidden="true" />
              <span>Subtitle Settings</span>
              <span className="font-mono tabular-nums" style={{ color: 'var(--muted)' }}>
                {overlayStyles.sizeLabel.split(' ')[0]} · {subtitleSettings.bgOpacity}%
              </span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".srt,.vtt"
              onChange={handleUploadSubtitleFile}
              className="hidden"
              aria-label="Load SRT or VTT subtitle file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              data-testid="load-subtitle-btn"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors"
              style={{
                background: 'var(--accent-bg)',
                border: '1px solid var(--accent-border)',
                color: GOLD_LIGHT,
              }}
            >
              <Upload size={11} aria-hidden="true" />
              <span>Load .SRT / .VTT</span>
            </button>

            {activePrimaryTrack && activePrimaryTrack.url && (
              <a
                href={activePrimaryTrack.url}
                download={`${(movie.title || 'subtitle').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${activePrimaryTrack.language.toLowerCase()}.vtt`}
                className="btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap"
              >
                <Download size={11} aria-hidden="true" />
                <span>Save</span>
              </a>
            )}

            <Link
              href="/subtitles"
              className="btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap"
            >
              <span>Studio</span>
            </Link>
          </div>
        </div>

        {/* Attached File Tracks Row */}
        {allTracks.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium mr-1" style={{ color: 'var(--muted)' }}>
              <Subtitles size={12} aria-hidden="true" />
              <span>Tracks:</span>
            </span>
            {allTracks.map((tr) => {
              const active = activePrimaryTrack?.id === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => handleSelectSpecificTrack(tr)}
                  aria-pressed={active}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors"
                  style={
                    active
                      ? {
                          background: 'var(--green-bg)',
                          border: '1px solid var(--green-border)',
                          color: 'var(--green)',
                        }
                      : {
                          background: 'var(--bg-ghost)',
                          border: '1px solid var(--border)',
                          color: 'var(--text2)',
                        }
                  }
                >
                  {active && <Check size={10} aria-hidden="true" />}
                  <span>{tr.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Expandable Subtitle Settings Panel */}
        {showSettingsPanel && (
          <SubtitleSettingsPanel
            settings={subtitleSettings}
            onUpdateSettings={(patch) => {
              if (patch.mode) setCustomTrackId(null);
              updateSubtitleSettings(patch);
            }}
            onResetDefaults={() => {
              setCustomTrackId(null);
              resetSubtitleDefaults();
            }}
            onClose={() => setShowSettingsPanel(false)}
            sampleRwText={displayRwLine || undefined}
            sampleOriginalText={displayOrigLine || undefined}
            showModeSelector
            testIdPrefix="player-settings"
          />
        )}
      </div>

      {subError && (
        <div className="px-4 py-2 text-[11px]" style={{ color: 'var(--danger)', background: 'var(--danger-bg)' }}>
          {subError}
        </div>
      )}
    </div>
  );
}
