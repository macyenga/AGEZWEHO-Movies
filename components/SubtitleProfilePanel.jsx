import Link from 'next/link';
import {
  User,
  Cloud,
  LogIn,
  Download,
  Trash2,
  FolderOpen,
  SlidersHorizontal,
  Subtitles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubtitleProfile } from '../hooks/useSubtitleProfile';
import { getUserContactSummary } from '../lib/auth-helpers';
import {
  OFFICIAL_SUBTITLE_LANGUAGES,
  STUDIO_TARGET_LANGUAGES,
  parseSubtitleCues,
  formatCuesToSrt,
  formatCuesToVtt,
  sanitizeSubtitleFilename,
} from '../lib/subtitles';
import {
  SUBTITLE_FONT_SIZES,
  SUBTITLE_CAPTION_STYLES,
  getSubtitleOverlayStyleProps,
} from '../lib/subtitle-profile';

function downloadTrackFile(track, format) {
  const cues = parseSubtitleCues(track.rawText);
  const content =
    cues.length > 0
      ? format === 'vtt'
        ? formatCuesToVtt(cues)
        : formatCuesToSrt(cues)
      : track.rawText;
  const filename = sanitizeSubtitleFilename(
    track.filename || `${track.title}_${track.targetLanguage}`,
    format
  );
  const mime = format === 'vtt' ? 'text/vtt' : 'application/x-subrip';
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function SubtitleProfilePanel({ onLoadTrackInStudio }) {
  const { user } = useAuth();
  const {
    preferences,
    savedTracks,
    syncing,
    syncedToProfile,
    updatePreferences,
    removeSubtitleTrack,
  } = useSubtitleProfile();

  const contact = user ? getUserContactSummary(user) : null;
  const overlayPreview = getSubtitleOverlayStyleProps(preferences);
  const sourceLangOptions = OFFICIAL_SUBTITLE_LANGUAGES;

  return (
    <section
      aria-label="My Subtitle Profile and Saved Tracks"
      data-testid="subtitle-profile-panel"
      className="rounded-2xl overflow-hidden"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--accent-border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Header */}
      <div
        className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
        style={{
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-card-subtle)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{
              background: 'var(--accent-bg)',
              border: '1px solid var(--accent-border)',
            }}
          >
            {user && syncedToProfile ? (
              <Cloud size={15} style={{ color: 'var(--green)' }} />
            ) : (
              <User size={15} style={{ color: 'var(--gold2)' }} />
            )}
          </div>
          <div className="min-w-0">
            <h2
              className="text-xs font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--gold2)' }}
            >
              My Subtitle Profile
            </h2>
            <p className="text-[11px] leading-snug tabular-nums" style={{ color: 'var(--muted)' }} data-testid="subtitle-profile-sync-status">
              {syncing
                ? 'Syncing subtitle profile...'
                : user && syncedToProfile
                ? `Synced to Account${contact?.primaryContact ? ` (${contact.primaryContact})` : ''}`
                : 'Saved on this browser · Sign in to sync across devices'}{' '}
              · {savedTracks.length} saved {savedTracks.length === 1 ? 'track' : 'tracks'}
            </p>
          </div>
        </div>

        {!user && (
          <Link
            href="/auth/login?redirect=/subtitles"
            data-testid="subtitle-profile-signin-link"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors"
            style={{
              background: 'var(--accent-bg)',
              border: '1px solid var(--accent-border)',
              color: 'var(--gold2)',
            }}
          >
            <LogIn size={12} />
            <span>Sign In to Sync</span>
          </Link>
        )}
      </div>

      {/* Content Grid: Left = Language & Player Caption Profile | Right = Saved Subtitles */}
      <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Profile Preferences Column */}
        <div className="lg:col-span-5 space-y-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text)' }}>
            <SlidersHorizontal size={13} style={{ color: 'var(--gold2)' }} />
            <span>Default Language &amp; Player Captions</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium block" style={{ color: 'var(--text2)' }}>
                Preferred Output Language
              </span>
              <select
                value={preferences.preferredLanguage}
                onChange={(e) => updatePreferences({ preferredLanguage: e.target.value })}
                data-testid="profile-preferred-language-select"
                className="input-dark w-full px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
              >
                {STUDIO_TARGET_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.label}>
                    {l.label} ({l.nativeName})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium block" style={{ color: 'var(--text2)' }}>
                Default Catalog Source
              </span>
              <select
                value={preferences.sourceLanguage}
                onChange={(e) => updatePreferences({ sourceLanguage: e.target.value })}
                data-testid="profile-source-language-select"
                className="input-dark w-full px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
              >
                {sourceLangOptions.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[11px] font-medium block" style={{ color: 'var(--text2)' }}>
                Caption Size
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {SUBTITLE_FONT_SIZES.map((sz) => {
                  const active = preferences.fontSize === sz.id;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => updatePreferences({ fontSize: sz.id })}
                      data-testid={`profile-font-${sz.id}`}
                      aria-pressed={active}
                      className="px-2 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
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
                      {sz.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium block" style={{ color: 'var(--text2)' }}>
                Caption Contrast Style
              </span>
              <select
                value={preferences.captionStyle}
                onChange={(e) => updatePreferences({ captionStyle: e.target.value })}
                data-testid="profile-caption-style-select"
                className="input-dark w-full px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
              >
                {SUBTITLE_CAPTION_STYLES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={Boolean(preferences.autoApplyInPlayer)}
              onChange={(e) => updatePreferences({ autoApplyInPlayer: e.target.checked })}
              data-testid="profile-auto-apply-checkbox"
              className="w-4 h-4 accent-[#c9a84c] rounded cursor-pointer"
            />
            <span className="text-xs" style={{ color: 'var(--text2)' }}>
              Auto-select {preferences.preferredLanguage} subtitles when watching movies
            </span>
          </label>

          {/* Live Caption Preview Stage */}
          <div
            className="rounded-xl p-3 flex flex-col items-center justify-center min-h-[64px]"
            style={{
              background: 'linear-gradient(135deg, #0b0e18 0%, #171c2d 100%)',
              border: '1px solid var(--border)',
            }}
          >
            <div
              data-testid="subtitle-profile-caption-preview"
              className={`px-3 py-1 rounded-md text-center font-semibold leading-snug ${overlayPreview.fontSizeClass}`}
              style={overlayPreview.style}
            >
              {preferences.preferredLanguage === 'Kinyarwanda'
                ? 'Murakaza neza — Reba iyi filime ifite amagambo asobanutse.'
                : `Previewing ${preferences.preferredLanguage} captions at ${preferences.fontSize.toUpperCase()} size.`}
            </div>
          </div>
        </div>

        {/* Saved Subtitle Tracks Column */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text)' }}>
              <Subtitles size={13} style={{ color: 'var(--gold2)' }} />
              <span>Saved Subtitle Library</span>
            </div>
            <span className="text-[11px] tabular-nums" style={{ color: 'var(--muted)' }}>
              {savedTracks.length} / 24 tracks
            </span>
          </div>

          {savedTracks.length === 0 ? (
            <div
              className="p-6 rounded-xl text-center space-y-1.5"
              style={{
                background: 'var(--bg-card-subtle)',
                border: '1px dashed var(--border)',
              }}
            >
              <p className="text-xs font-medium" style={{ color: 'var(--text)' }}>
                No subtitles saved to your profile yet.
              </p>
              <p className="text-[11px]" style={{ color: 'var(--muted)' }}>
                Translate or load any subtitle file below, then click <strong>Save to Profile</strong> to keep it in your account for instant download or playback.
              </p>
            </div>
          ) : (
            <div
              data-testid="saved-subtitle-tracks-list"
              className="divide-y divide-[var(--border-subtle)] rounded-xl overflow-hidden max-h-[250px] overflow-y-auto"
              style={{
                background: 'var(--bg-card-subtle)',
                border: '1px solid var(--border)',
              }}
            >
              {savedTracks.map((track) => (
                <div
                  key={track.id}
                  data-testid={`saved-sub-track-${track.id}`}
                  className="p-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>
                      {track.title}
                    </div>
                    <div className="text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--muted)' }}>
                      {track.sourceLanguage} → {track.targetLanguage} · {track.cueCount}{' '}
                      {track.cueCount === 1 ? 'cue' : 'cues'} · {track.format.toUpperCase()}
                      {track.savedAt ? ` · ${new Date(track.savedAt).toISOString().slice(0, 10)}` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {onLoadTrackInStudio && (
                      <button
                        type="button"
                        onClick={() => onLoadTrackInStudio(track)}
                        data-testid={`load-saved-sub-${track.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                        style={{
                          background: 'var(--accent-bg)',
                          border: '1px solid var(--accent-border)',
                          color: 'var(--gold2)',
                        }}
                      >
                        <FolderOpen size={11} />
                        <span>Open</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => downloadTrackFile(track, 'srt')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                      style={{
                        background: 'var(--green-bg)',
                        border: '1px solid var(--green-border)',
                        color: 'var(--green)',
                      }}
                    >
                      <Download size={11} />
                      <span>.SRT</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadTrackFile(track, 'vtt')}
                      className="btn-ghost inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                    >
                      <span>.VTT</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => removeSubtitleTrack(track.id)}
                      data-testid={`delete-saved-sub-${track.id}`}
                      aria-label={`Remove ${track.title} (${track.targetLanguage}) from profile`}
                      className="p-1.5 rounded-lg cursor-pointer transition-colors hover:opacity-80"
                      style={{
                        background: 'var(--danger-bg)',
                        border: '1px solid var(--danger-border)',
                        color: 'var(--danger)',
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
