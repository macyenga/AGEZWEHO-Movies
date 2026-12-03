import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ExternalLink,
  Subtitles,
  Type as TypeIcon,
  Palette,
  SlidersHorizontal,
  PlayCircle,
  Archive,
  Radio,
  Settings2,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  SUBTITLE_DISPLAY_MODES,
  MUSIC_SUBTITLE_SIZES,
  MUSIC_SUBTITLE_COLORS,
  findActiveMusicCue,
  formatSecToClock,
  getMusicCaptionStyleProps,
} from '../../lib/music-translator';
import { normalizeSubtitleSettings } from '../../lib/subtitle-appearance';
import SubtitleSettingsPanel from '../SubtitleSettingsPanel';

let ytApiPromise = null;

function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === 'function') {
        try {
          previousReady();
        } catch {
          // ignore
        }
      }
      resolve(window.YT || null);
    };

    const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => resolve(null);
      document.head.appendChild(tag);
    }

    setTimeout(() => {
      if (window.YT && typeof window.YT.Player === 'function') {
        resolve(window.YT);
      } else {
        resolve(null);
      }
    }, 6000);
  });

  return ytApiPromise;
}

function getSourceMeta(sourceType) {
  if (sourceType === 'archive') {
    return { label: 'Internet Archive (Open License)', Icon: Archive };
  }
  if (sourceType === 'peertube') {
    return { label: 'PeerTube Federated Embed', Icon: Radio };
  }
  return { label: 'YouTube Official Player', Icon: PlayCircle };
}

export default function MusicVideoPlayer({
  song,
  cues = [],
  currentSec = 0,
  isPlaying = false,
  offsetSec = 0,
  displayMode = 'rw',
  subtitleStyle = { fontSize: 'lg', textColorId: 'gold', bgColorId: 'black', bgOpacity: 80, textOutline: true },
  seekSignal = null,
  onTimeUpdate,
  onPlayingChange,
  onOffsetChange,
  onDisplayModeChange,
  onStyleChange,
  onResetSubtitleSettings,
}) {
  const ytContainerRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const lastSeekAtRef = useRef(0);
  const lastYtTimeRef = useRef(0);
  const [ytReady, setYtReady] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);

  const normalizedSettings = useMemo(
    () =>
      normalizeSubtitleSettings({
        ...(subtitleStyle || {}),
        mode: displayMode,
      }),
    [subtitleStyle, displayMode]
  );

  const durationSec = Math.max(60, Number(song?.durationSec) || 240);
  const captionStyle = useMemo(
    () => getMusicCaptionStyleProps(normalizedSettings),
    [normalizedSettings]
  );
  const activeCue = useMemo(
    () => findActiveMusicCue(cues, currentSec, offsetSec),
    [cues, currentSec, offsetSec]
  );

  // Show first cue as live style preview at t=0 when nothing is playing yet
  const overlayCue = activeCue || (currentSec <= 0.5 && cues[0] ? { ...cues[0], isPreview: true } : null);
  const sourceMeta = getSourceMeta(song?.sourceType);
  const SourceIcon = sourceMeta.Icon;

  // Mount / destroy official YouTube IFrame API player cleanly when song changes
  useEffect(() => {
    let active = true;
    setYtReady(false);

    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    }

    if (!song || song.sourceType !== 'youtube' || !song.youtubeId || !ytContainerRef.current) {
      return undefined;
    }

    const host = ytContainerRef.current;
    host.innerHTML = '';
    const mountDiv = document.createElement('div');
    mountDiv.style.width = '100%';
    mountDiv.style.height = '100%';
    host.appendChild(mountDiv);

    loadYouTubeIframeApi().then((YT) => {
      if (!active || !YT || typeof YT.Player !== 'function' || !mountDiv.isConnected) return;

      try {
        ytPlayerRef.current = new YT.Player(mountDiv, {
          videoId: song.youtubeId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 0,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            origin: typeof window !== 'undefined' ? window.location.origin : undefined,
          },
          events: {
            onReady: () => {
              if (active) setYtReady(true);
            },
            onStateChange: (event) => {
              if (!active || !window.YT?.PlayerState) return;
              if (event.data === window.YT.PlayerState.PLAYING) {
                onPlayingChange?.(true);
              } else if (
                event.data === window.YT.PlayerState.PAUSED ||
                event.data === window.YT.PlayerState.ENDED
              ) {
                onPlayingChange?.(false);
              }
            },
          },
        });
      } catch {
        // Fallback to manual clock if blocked in restricted environment
      }
    });

    return () => {
      active = false;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
      }
    };
  }, [song?.id, song?.youtubeId, song?.sourceType]);

  // Poll YouTube player currentTime while playing, or run fallback sync clock for Archive/PeerTube
  useEffect(() => {
    if (!isPlaying) return undefined;

    const timer = setInterval(() => {
      const player = ytPlayerRef.current;
      const recentlySought = Date.now() - lastSeekAtRef.current < 900;

      if (
        !recentlySought &&
        song?.sourceType === 'youtube' &&
        ytReady &&
        player &&
        typeof player.getCurrentTime === 'function' &&
        typeof player.getPlayerState === 'function'
      ) {
        try {
          const state = player.getPlayerState();
          const ytPlaying = window.YT?.PlayerState ? state === window.YT.PlayerState.PLAYING : state === 1;
          const ytTime = Number(player.getCurrentTime());
          if (ytPlaying && Number.isFinite(ytTime) && ytTime >= 0 && Math.abs(ytTime - lastYtTimeRef.current) > 0.02) {
            lastYtTimeRef.current = ytTime;
            onTimeUpdate?.(ytTime);
            return;
          }
        } catch {
          // fallback below
        }
      }

      onTimeUpdate?.((prev) => {
        const next = (Number(prev) || 0) + 0.25;
        return next > durationSec ? 0 : next;
      });
    }, 250);

    return () => clearInterval(timer);
  }, [isPlaying, ytReady, song?.sourceType, durationSec, onTimeUpdate]);

  // Handle explicit seek requests (from clicking a lyric cue)
  useEffect(() => {
    if (!seekSignal || !Number.isFinite(Number(seekSignal.sec))) return;
    const targetSec = Math.max(0, Number(seekSignal.sec));
    lastSeekAtRef.current = Date.now();
    lastYtTimeRef.current = targetSec;
    const player = ytPlayerRef.current;
    if (song?.sourceType === 'youtube' && ytReady && player && typeof player.seekTo === 'function') {
      try {
        player.seekTo(targetSec, true);
        if (seekSignal.autoplay && typeof player.playVideo === 'function') {
          player.playVideo();
        }
      } catch {
        // ignore
      }
    }
  }, [seekSignal, ytReady, song?.sourceType]);

  const handleTogglePlay = () => {
    const nextState = !isPlaying;
    const player = ytPlayerRef.current;
    if (song?.sourceType === 'youtube' && ytReady && player) {
      try {
        if (nextState && typeof player.playVideo === 'function') {
          player.playVideo();
        } else if (!nextState && typeof player.pauseVideo === 'function') {
          player.pauseVideo();
        }
      } catch {
        // fallback toggle
      }
    }
    onPlayingChange?.(nextState);
  };

  const handleScrub = (e) => {
    const val = Number(e.target.value) || 0;
    lastSeekAtRef.current = Date.now();
    lastYtTimeRef.current = val;
    onTimeUpdate?.(val);
    const player = ytPlayerRef.current;
    if (song?.sourceType === 'youtube' && ytReady && player && typeof player.seekTo === 'function') {
      try {
        player.seekTo(val, true);
      } catch {
        // ignore
      }
    }
  };

  const showRw = displayMode === 'rw' || displayMode === 'bilingual';
  const showOrig = displayMode === 'original' || displayMode === 'bilingual';

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Top Track Header */}
      <div
        className="px-4 py-3 flex flex-wrap items-center justify-between gap-2"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-semibold" style={{ color: 'var(--gold2)' }}>
            <SourceIcon size={13} aria-hidden="true" />
            <span>{sourceMeta.label}</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold truncate mt-0.5" style={{ color: 'var(--text)' }}>
            {song?.title} — <span style={{ color: 'var(--text2)' }}>{song?.artist}</span>
          </h2>
        </div>

        <a
          href={song?.sourceUrl || '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors"
          style={{
            background: 'var(--bg-ghost)',
            border: '1px solid var(--border)',
            color: 'var(--text2)',
          }}
        >
          <span>Watch on Source</span>
          <ExternalLink size={12} aria-hidden="true" />
        </a>
      </div>

      {/* 16:9 Official Video Embed + Synchronized Kinyarwanda Subtitle Overlay */}
      <div className="relative w-full aspect-video bg-black overflow-hidden">
        {song?.sourceType === 'youtube' ? (
          <div ref={ytContainerRef} className="w-full h-full" />
        ) : (
          <iframe
            key={song?.id}
            src={song?.embedUrl}
            title={`${song?.title} official stream`}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          />
        )}

        {/* Live Synchronized Subtitle Overlay */}
        {normalizedSettings.captionsEnabled && overlayCue && (
          <div
            data-testid="music-live-caption-overlay"
            className="pointer-events-none absolute inset-x-0 bottom-3 sm:bottom-10 px-2.5 sm:px-4 flex justify-center z-20"
          >
            <div
              data-testid="music-overlay-box"
              className="max-w-[94%] sm:max-w-[82%] px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-center transition-all duration-150"
              style={{
                backgroundColor: captionStyle.background,
                border: captionStyle.border,
                backdropFilter: captionStyle.backdropFilter || 'none',
              }}
            >
              {overlayCue.isPreview && (
                <div
                  className="text-[10px] uppercase tracking-wider font-semibold mb-0.5 opacity-80"
                  style={{ color: captionStyle.secondaryColor }}
                >
                  Synced Subtitle Preview · Press Play
                </div>
              )}

              {showRw && (
                <p
                  data-testid="music-overlay-rw-line"
                  className="font-bold leading-snug"
                  style={{
                    fontSize: captionStyle.rwFontSize,
                    color: captionStyle.primaryColor,
                    textShadow: captionStyle.textShadow,
                  }}
                >
                  {overlayCue.translatedText || overlayCue.text}
                </p>
              )}

              {showOrig && (
                <p
                  data-testid="music-overlay-orig-line"
                  className="font-medium leading-snug mt-0.5"
                  style={{
                    fontSize: captionStyle.origFontSize,
                    color: showRw ? captionStyle.secondaryColor : captionStyle.primaryColor,
                    textShadow: captionStyle.textShadow,
                    opacity: showRw ? 0.92 : 1,
                  }}
                >
                  {overlayCue.text}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sync Scrubber & Timing Offset Controls */}
      <div
        className="px-4 py-3 space-y-3"
        style={{
          background: 'var(--bg-card-subtle)',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleTogglePlay}
            data-testid="music-sync-play-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
            style={{
              background: 'var(--accent-bg)',
              border: '1px solid var(--accent-border)',
              color: 'var(--gold2)',
            }}
          >
            {isPlaying ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            <span>{isPlaying ? 'Pause Sync' : 'Play Sync'}</span>
          </button>

          <div className="flex-1 min-w-0 basis-full sm:basis-auto flex items-center gap-2">
            <span className="text-xs font-mono tabular-nums shrink-0" style={{ color: 'var(--text2)' }}>
              {formatSecToClock(currentSec)}
            </span>
            <input
              id="music-lyric-scrubber"
              type="range"
              min={0}
              max={durationSec}
              step={0.5}
              value={Math.min(durationSec, Math.max(0, currentSec))}
              onChange={handleScrub}
              aria-label="Synchronized lyric timeline scrubber"
              className="flex-1 min-w-0 w-full accent-amber-400 cursor-pointer"
            />
            <span className="text-xs font-mono tabular-nums shrink-0" style={{ color: 'var(--muted)' }}>
              {formatSecToClock(durationSec)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <SlidersHorizontal size={13} style={{ color: 'var(--muted)' }} aria-hidden="true" />
            <span className="text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
              Sync:
            </span>
            <button
              type="button"
              onClick={() => onOffsetChange?.(Number((offsetSec - 0.5).toFixed(1)))}
              aria-label="Delay subtitles by half a second"
              className="px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
              }}
            >
              -0.5s
            </button>
            <span
              className="text-xs font-mono tabular-nums min-w-[42px] text-center font-semibold"
              style={{ color: 'var(--gold2)' }}
            >
              {offsetSec > 0 ? `+${offsetSec.toFixed(1)}s` : `${offsetSec.toFixed(1)}s`}
            </span>
            <button
              type="button"
              onClick={() => onOffsetChange?.(Number((offsetSec + 0.5).toFixed(1)))}
              aria-label="Advance subtitles by half a second"
              className="px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
              }}
            >
              +0.5s
            </button>
            {offsetSec !== 0 && (
              <button
                type="button"
                onClick={() => onOffsetChange?.(0)}
                aria-label="Reset subtitle sync offset"
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ color: 'var(--muted)' }}
              >
                <RotateCcw size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Subtitle Language Switch + Quick Appearance + Settings Drawer Trigger */}
        <div
          className="pt-3 flex flex-wrap items-center justify-between gap-3"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          {/* Language Mode Switch */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Subtitle language display">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold mr-1" style={{ color: 'var(--text2)' }}>
              <Subtitles size={13} style={{ color: 'var(--gold)' }} aria-hidden="true" />
              <span>Subtitles:</span>
            </span>

            <button
              type="button"
              onClick={() =>
                onStyleChange?.({ captionsEnabled: !normalizedSettings.captionsEnabled })
              }
              aria-pressed={normalizedSettings.captionsEnabled}
              data-testid="music-captions-toggle"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
              style={
                normalizedSettings.captionsEnabled
                  ? {
                      background: 'var(--green-bg)',
                      border: '1px solid var(--green-border)',
                      color: 'var(--green)',
                    }
                  : {
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      color: 'var(--muted)',
                    }
              }
            >
              {normalizedSettings.captionsEnabled ? <Eye size={12} aria-hidden="true" /> : <EyeOff size={12} aria-hidden="true" />}
              <span>{normalizedSettings.captionsEnabled ? 'On' : 'Off'}</span>
            </button>

            {SUBTITLE_DISPLAY_MODES.map((mode) => {
              const active = normalizedSettings.captionsEnabled && displayMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onDisplayModeChange?.(mode.id)}
                  data-testid={`music-mode-${mode.id}`}
                  aria-pressed={active}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  style={
                    active
                      ? {
                          background: 'var(--accent-bg)',
                          border: '1px solid var(--accent-border)',
                          color: 'var(--gold2)',
                        }
                      : {
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border)',
                          color: 'var(--text2)',
                        }
                  }
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {/* Quick Font Size, Color Swatches & Expandable Settings Panel Button */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1" role="group" aria-label="Subtitle font size">
              <TypeIcon size={13} style={{ color: 'var(--muted)' }} aria-hidden="true" />
              {Object.values(MUSIC_SUBTITLE_SIZES).map((sz) => {
                const active = normalizedSettings.fontSize === sz.id;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => onStyleChange?.({ fontSize: sz.id })}
                    data-testid={`music-size-${sz.id}`}
                    aria-label={`Subtitle size ${sz.name}`}
                    aria-pressed={active}
                    className="w-7 h-7 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                    style={
                      active
                        ? {
                            background: 'var(--accent-bg)',
                            border: '1px solid var(--accent-border)',
                            color: 'var(--gold2)',
                          }
                        : {
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            color: 'var(--text2)',
                          }
                    }
                  >
                    {sz.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5" role="group" aria-label="Subtitle text color">
              <Palette size={13} style={{ color: 'var(--muted)' }} aria-hidden="true" />
              {MUSIC_SUBTITLE_COLORS.map((c) => {
                const active = normalizedSettings.textColorId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onStyleChange?.({ textColorId: c.id })}
                    data-testid={`music-color-${c.id}`}
                    aria-label={`Subtitle color ${c.label}`}
                    aria-pressed={active}
                    title={c.label}
                    className="w-6 h-6 rounded-full cursor-pointer transition-transform"
                    style={{
                      background: c.hex,
                      border: active ? '2px solid var(--text)' : '2px solid rgba(15,23,42,0.45)',
                      transform: active ? 'scale(1.14)' : 'scale(1)',
                      boxShadow: active ? '0 0 0 2px var(--accent-border)' : 'none',
                    }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowSettingsPanel((v) => !v)}
              aria-expanded={showSettingsPanel}
              data-testid="music-subtitle-settings-toggle"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
              style={
                showSettingsPanel
                  ? {
                      background: 'var(--accent-bg)',
                      border: '1px solid var(--accent-border)',
                      color: 'var(--gold2)',
                    }
                  : {
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      color: 'var(--text)',
                    }
              }
            >
              <Settings2 size={13} aria-hidden="true" />
              <span>Settings</span>
              <span className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--muted)' }}>
                {normalizedSettings.bgOpacity}%
              </span>
            </button>
          </div>
        </div>

        {/* Expandable Subtitle Appearance & Accessibility Settings Panel */}
        {showSettingsPanel && (
          <div className="pt-1">
            <SubtitleSettingsPanel
              settings={normalizedSettings}
              onUpdateSettings={(patch) => {
                if (patch.mode) onDisplayModeChange?.(patch.mode);
                const rest = { ...patch };
                delete rest.mode;
                if (Object.keys(rest).length > 0) onStyleChange?.(rest);
              }}
              onResetDefaults={onResetSubtitleSettings}
              onClose={() => setShowSettingsPanel(false)}
              sampleRwText={overlayCue?.translatedText || overlayCue?.text || undefined}
              sampleOriginalText={overlayCue?.text || undefined}
              showModeSelector={false}
              testIdPrefix="music-settings"
            />
          </div>
        )}
      </div>
    </div>
  );
}
