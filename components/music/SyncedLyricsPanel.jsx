import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit3,
  ThumbsUp,
  Check,
  X,
  Users,
  Sparkles,
  Loader2,
  BookOpen,
} from 'lucide-react';
import {
  findActiveMusicCue,
  formatMusicCuesToSrt,
  formatMusicCuesToVtt,
  formatSecToClock,
} from '../../lib/music-translator';
import { prepareOpenLyricsCues } from '../../lib/open-lyrics-helpers';

function triggerDownload(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function SyncedLyricsPanel({
  song,
  cues = [],
  currentSec = 0,
  offsetSec = 0,
  displayMode = 'rw',
  onSeekCue,
  onCorrectionSubmitted,
  onCorrectionUpvoted,
  onOpenLyricsLoaded,
}) {
  const [autoScroll, setAutoScroll] = useState(true);
  const [editingCueIndex, setEditingCueIndex] = useState(null);
  const [draftRwText, setDraftRwText] = useState('');
  const [draftContributor, setDraftContributor] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingOpenLyrics, setLoadingOpenLyrics] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveBanner, setSaveBanner] = useState('');

  const activeCue = useMemo(
    () => findActiveMusicCue(cues, currentSec, offsetSec),
    [cues, currentSec, offsetSec]
  );

  const activeRowRef = useRef(null);

  useEffect(() => {
    setEditingCueIndex(null);
    setSaveError('');
    setSaveBanner('');
  }, [song?.id]);

  useEffect(() => {
    if (!autoScroll || !activeRowRef.current) return;
    try {
      activeRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch {
      // ignore scroll errors
    }
  }, [activeCue?.index, autoScroll]);

  const startEditing = (cue) => {
    setEditingCueIndex(cue.index);
    setDraftRwText(cue.translatedText || '');
    setDraftNote('');
    setSaveError('');
    setSaveBanner('');
  };

  const handleLoadOpenSourceLyrics = async () => {
    if (!song?.id) return;
    setLoadingOpenLyrics(true);
    setSaveError('');
    setSaveBanner('');

    try {
      const params = new URLSearchParams({
        title: song.title || '',
        artist: song.artist || '',
      });
      if (song.sourceUrl) params.set('url', song.sourceUrl);

      const lookupRes = await fetch(`/api/music/lyrics?${params.toString()}`);
      const lookupData = await lookupRes.json();
      const topMatch = Array.isArray(lookupData?.results) ? lookupData.results[0] : null;

      if (!lookupRes.ok || !topMatch) {
        setSaveError('No matching open-source lyrics found for this track yet.');
        return;
      }

      const rawText = topMatch.syncedLyrics || topMatch.plainLyrics || '';
      const parsedCues = prepareOpenLyricsCues(rawText, { maxLines: 160 });
      if (parsedCues.length === 0) {
        setSaveError('Open-source lyrics entry was empty.');
        return;
      }

      const translateRes = await fetch('/api/music/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: song.title,
          artist: song.artist,
          sourceLanguage: song.sourceLanguage || 'English',
          targetLanguage: 'Kinyarwanda',
          cues: parsedCues,
        }),
      });
      const translateData = await translateRes.json();
      if (!translateRes.ok) {
        setSaveError(translateData?.error || 'Could not translate open-source lyrics right now.');
        return;
      }

      const translatedCues = translateData.cues || parsedCues;
      const updatedMeaning = translateData.meaning || song.meaning;

      const patchRes = await fetch('/api/music/songs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          songId: song.id,
          cues: translatedCues,
          meaning: updatedMeaning,
          openSourceLabel: topMatch.sourceLabel,
        }),
      });
      const patchData = await patchRes.json();
      const finalSong = patchRes.ok && patchData?.song ? patchData.song : null;

      onOpenLyricsLoaded?.({
        cues: finalSong?.cues || translatedCues,
        meaning: finalSong?.meaning || updatedMeaning,
        openSourceLabel: topMatch.sourceLabel,
      });

      setSaveBanner(
        `Loaded ${translatedCues.length} ${
          topMatch.hasSyncedLyrics ? 'synchronized' : 'open'
        } lines from ${topMatch.sourceLabel} & translated to Kinyarwanda.`
      );
    } catch {
      setSaveError('Network error loading open-source lyrics.');
    } finally {
      setLoadingOpenLyrics(false);
    }
  };

  const handleSubmitCorrection = async (e, cueIndex) => {
    e.preventDefault();
    if (!song?.id) return;
    setSaving(true);
    setSaveError('');
    try {
      const res = await fetch('/api/music/corrections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          songId: song.id,
          cueIndex,
          correctedRwText: draftRwText,
          contributorName: draftContributor || 'Kigali Listener',
          note: draftNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data?.error || 'Could not save Kinyarwanda correction.');
      } else {
        onCorrectionSubmitted?.(data.cues);
        setEditingCueIndex(null);
        setSaveBanner(`Saved Kinyarwanda improvement for line #${cueIndex}.`);
      }
    } catch {
      setSaveError('Network error saving correction.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpvote = async (correctionId) => {
    if (!song?.id || !correctionId) return;
    try {
      const res = await fetch('/api/music/corrections', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ songId: song.id, correctionId }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.cues)) {
        onCorrectionUpvoted?.(data.cues);
      }
    } catch {
      // ignore transient upvote failure
    }
  };

  const safeSlug = String(song?.title || 'song-lyrics')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'song-lyrics';

  return (
    <div
      className="rounded-2xl flex flex-col h-full overflow-hidden"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Header */}
      <div
        className="px-4 py-3 flex flex-wrap items-center justify-between gap-2"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div>
          <h3 className="text-sm font-bold flex flex-wrap items-center gap-1.5" style={{ color: 'var(--text)' }}>
            <span>Synced Lyrics &amp; Community Edits</span>
            <span className="text-xs font-normal tabular-nums" style={{ color: 'var(--muted)' }}>
              · {cues.length} lines
              {song?.openSourceLabel ? ` · ${song.openSourceLabel}` : ''}
            </span>
          </h3>
          <p className="text-[11px]" style={{ color: 'var(--text2)' }}>
            Click any line to jump to that moment, load full open-source lyrics, or refine Kinyarwanda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleLoadOpenSourceLyrics}
            disabled={loadingOpenLyrics}
            data-testid="music-load-open-lyrics-btn"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
            style={{
              background: 'var(--accent-bg)',
              border: '1px solid var(--accent-border)',
              color: 'var(--gold2)',
            }}
          >
            {loadingOpenLyrics ? <Loader2 size={12} className="animate-spin" /> : <BookOpen size={12} />}
            <span>{loadingOpenLyrics ? 'Fetching Lyrics...' : 'Load Open Lyrics'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoScroll((prev) => !prev)}
            aria-pressed={autoScroll}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
            style={
              autoScroll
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
            Auto-Scroll: {autoScroll ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={() =>
              triggerDownload(
                `${safeSlug}-${displayMode}.srt`,
                formatMusicCuesToSrt(cues, displayMode)
              )
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
            style={{
              background: 'var(--bg-ghost)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
            }}
          >
            <Download size={12} />
            <span>.SRT</span>
          </button>

          <button
            type="button"
            onClick={() =>
              triggerDownload(
                `${safeSlug}-${displayMode}.vtt`,
                formatMusicCuesToVtt(cues, displayMode)
              )
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
            style={{
              background: 'var(--bg-ghost)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
            }}
          >
            <Download size={12} />
            <span>.VTT</span>
          </button>
        </div>
      </div>

      {saveBanner && (
        <div
          role="status"
          data-testid="music-open-lyrics-status"
          className="mx-3 mt-3 px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2"
          style={{
            background: 'rgba(34, 197, 94, 0.14)',
            border: '1px solid rgba(34, 197, 94, 0.35)',
            color: 'var(--green)',
          }}
        >
          <Check size={14} className="shrink-0" />
          <span>{saveBanner}</span>
        </div>
      )}

      {saveError && editingCueIndex === null && (
        <div
          role="alert"
          className="mx-3 mt-3 px-3 py-2 rounded-xl text-xs font-medium"
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#fca5a5',
          }}
        >
          {saveError}
        </div>
      )}

      {/* Scrollable Synchronized Cues */}
      <ul className="flex-1 max-h-[540px] overflow-y-auto p-3 space-y-2">
        {cues.map((cue) => {
          const isActive = activeCue?.index === cue.index;
          const isEditing = editingCueIndex === cue.index;
          const topCommunity = Array.isArray(cue.communityCorrections) ? cue.communityCorrections[0] : null;

          return (
            <li
              key={cue.index}
              ref={isActive ? activeRowRef : null}
              data-testid={`music-cue-row-${cue.index}`}
              className="rounded-xl p-3 transition-colors"
              style={
                isActive
                  ? {
                      background: 'var(--accent-bg)',
                      border: '1px solid var(--accent-border)',
                    }
                  : {
                      background: 'var(--bg-card-subtle)',
                      border: '1px solid var(--border-subtle)',
                    }
              }
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSeekCue?.(cue.startSec)}
                  className="flex-1 text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums mb-1">
                    <span
                      className="font-bold"
                      style={{ color: isActive ? 'var(--gold2)' : 'var(--muted)' }}
                    >
                      {formatSecToClock(cue.startSec)}
                    </span>
                    <span style={{ color: 'var(--muted)' }}>·</span>
                    <span style={{ color: 'var(--muted)' }}>Line {cue.index}</span>
                    {topCommunity ? (
                      <span
                        className="inline-flex items-center gap-1 text-[10px] font-sans font-semibold"
                        style={{ color: 'var(--green)' }}
                      >
                        <Users size={11} />
                        Community Edited
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 text-[10px] font-sans"
                        style={{ color: 'var(--muted)' }}
                      >
                        <Sparkles size={10} />
                        AI Synced
                      </span>
                    )}
                  </div>

                  {displayMode !== 'original' && (
                    <p
                      className="text-sm font-semibold leading-snug group-hover:underline"
                      style={{ color: isActive ? 'var(--gold2)' : 'var(--text)' }}
                    >
                      {cue.translatedText || cue.text}
                    </p>
                  )}

                  {displayMode !== 'rw' ? (
                    <p
                      className={displayMode === 'original' ? 'text-sm font-semibold leading-snug' : 'text-xs mt-1 leading-snug'}
                      style={{ color: displayMode === 'original' ? 'var(--text)' : 'var(--text2)' }}
                    >
                      {cue.text}
                    </p>
                  ) : (
                    <p className="text-xs mt-1 leading-snug" style={{ color: 'var(--text2)' }}>
                      {cue.text}
                    </p>
                  )}
                </button>

                {/* Sibling Correction & Upvote Actions (never nested inside seek button) */}
                <div className="flex items-center gap-1 shrink-0">
                  {topCommunity && (
                    <button
                      type="button"
                      onClick={() => handleUpvote(topCommunity.id)}
                      aria-label={`Upvote correction by ${topCommunity.contributorName}`}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer tabular-nums whitespace-nowrap shrink-0"
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        color: 'var(--green)',
                      }}
                    >
                      <ThumbsUp size={11} />
                      <span>{topCommunity.votes || 1}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => (isEditing ? setEditingCueIndex(null) : startEditing(cue))}
                    data-testid={`music-edit-cue-${cue.index}`}
                    aria-label={`Suggest Kinyarwanda correction for line ${cue.index}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      color: 'var(--text2)',
                    }}
                  >
                    <Edit3 size={11} />
                    <span>{isEditing ? 'Close' : 'Correct RW'}</span>
                  </button>
                </div>
              </div>

              {topCommunity && !isEditing && (
                <div className="mt-1.5 text-[11px]" style={{ color: 'var(--muted)' }}>
                  Improved by <strong style={{ color: 'var(--text2)' }}>{topCommunity.contributorName}</strong>
                  {topCommunity.note ? ` · "${topCommunity.note}"` : ''}
                </div>
              )}

              {/* Inline Community Correction Form */}
              {isEditing && (
                <form
                  onSubmit={(e) => handleSubmitCorrection(e, cue.index)}
                  className="mt-3 pt-3 space-y-2.5"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <div>
                    <label
                      htmlFor={`corr-rw-${cue.index}`}
                      className="block text-[11px] font-semibold mb-1"
                      style={{ color: 'var(--text)' }}
                    >
                      Better Kinyarwanda Translation
                    </label>
                    <input
                      id={`corr-rw-${cue.index}`}
                      type="text"
                      required
                      value={draftRwText}
                      onChange={(e) => setDraftRwText(e.target.value)}
                      placeholder="Write a more natural Kinyarwanda lyric line..."
                      className="w-full px-3 py-2 rounded-xl text-xs"
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        color: 'var(--text)',
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor={`corr-name-${cue.index}`}
                        className="block text-[11px] font-medium mb-1"
                        style={{ color: 'var(--text2)' }}
                      >
                        Your Name (optional)
                      </label>
                      <input
                        id={`corr-name-${cue.index}`}
                        type="text"
                        value={draftContributor}
                        onChange={(e) => setDraftContributor(e.target.value)}
                        placeholder="e.g. Keza M."
                        className="w-full px-3 py-1.5 rounded-xl text-xs"
                        style={{
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border)',
                          color: 'var(--text)',
                        }}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`corr-note-${cue.index}`}
                        className="block text-[11px] font-medium mb-1"
                        style={{ color: 'var(--text2)' }}
                      >
                        Context Note (optional)
                      </label>
                      <input
                        id={`corr-note-${cue.index}`}
                        type="text"
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        placeholder="Why this phrasing fits better..."
                        className="w-full px-3 py-1.5 rounded-xl text-xs"
                        style={{
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border)',
                          color: 'var(--text)',
                        }}
                      />
                    </div>
                  </div>

                  {saveError && (
                    <p className="text-xs font-medium" style={{ color: '#f87171' }}>
                      {saveError}
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={saving}
                      data-testid={`music-save-corr-${cue.index}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                      style={{
                        background: 'var(--accent-bg)',
                        border: '1px solid var(--accent-border)',
                        color: 'var(--gold2)',
                      }}
                    >
                      {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                      <span>{saving ? 'Saving...' : 'Save Correction'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCueIndex(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                      style={{ color: 'var(--muted)' }}
                    >
                      <X size={12} />
                      <span>Cancel</span>
                    </button>
                  </div>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
