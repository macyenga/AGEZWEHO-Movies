import {
  OFFICIAL_SUBTITLE_LANGUAGES,
  STUDIO_TARGET_LANGUAGES,
  resolveStudioTargetLanguage,
  parseSubtitleCues,
  sanitizeSubtitleFilename,
} from './subtitles.js';

export const SUBTITLE_PROFILE_STORAGE_KEY = 'agasobanuye_subtitle_profile';
export const MAX_SAVED_SUBTITLE_TRACKS = 24;
export const MAX_TRACK_TEXT_LENGTH = 180000;

export const SUBTITLE_FONT_SIZES = [
  { id: 'sm', label: 'Small' },
  { id: 'md', label: 'Medium' },
  { id: 'lg', label: 'Large' },
];

export const SUBTITLE_CAPTION_STYLES = [
  { id: 'classic', label: 'Cinema Scrim' },
  { id: 'high-contrast', label: 'High Contrast' },
  { id: 'minimal', label: 'Minimal Outline' },
];

const VALID_FONT_SIZES = new Set(SUBTITLE_FONT_SIZES.map((s) => s.id));
const VALID_CAPTION_STYLES = new Set(SUBTITLE_CAPTION_STYLES.map((s) => s.id));
const VALID_SOURCE_LANGS = new Set(OFFICIAL_SUBTITLE_LANGUAGES.map((l) => l.id));

export function createDefaultSubtitlePreferences() {
  return {
    preferredLanguage: 'Kinyarwanda',
    sourceLanguage: 'eng',
    fontSize: 'md',
    captionStyle: 'classic',
    autoApplyInPlayer: true,
  };
}

export function createDefaultSubtitleProfile() {
  return {
    preferences: createDefaultSubtitlePreferences(),
    savedTracks: [],
    updatedAt: 0,
  };
}

export function sanitizeSubtitlePreferences(rawPrefs) {
  const defaults = createDefaultSubtitlePreferences();
  if (!rawPrefs || typeof rawPrefs !== 'object') {
    return defaults;
  }

  const resolvedTarget = resolveStudioTargetLanguage(rawPrefs.preferredLanguage);
  const rawSource = String(rawPrefs.sourceLanguage || '').trim().toLowerCase();
  const sourceLanguage = VALID_SOURCE_LANGS.has(rawSource) ? rawSource : defaults.sourceLanguage;

  const rawFont = String(rawPrefs.fontSize || '').trim().toLowerCase();
  const fontSize = VALID_FONT_SIZES.has(rawFont) ? rawFont : defaults.fontSize;

  const rawStyle = String(rawPrefs.captionStyle || '').trim().toLowerCase();
  const captionStyle = VALID_CAPTION_STYLES.has(rawStyle) ? rawStyle : defaults.captionStyle;

  const autoApplyInPlayer =
    typeof rawPrefs.autoApplyInPlayer === 'boolean'
      ? rawPrefs.autoApplyInPlayer
      : defaults.autoApplyInPlayer;

  return {
    preferredLanguage: resolvedTarget.label,
    sourceLanguage,
    fontSize,
    captionStyle,
    autoApplyInPlayer,
  };
}

function cleanTrackText(text, fallback = '') {
  const cleaned = String(text ?? fallback)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
  return cleaned;
}

export function sanitizeSavedSubtitleTrack(rawTrack, now = Date.now()) {
  if (!rawTrack || typeof rawTrack !== 'object') return null;

  const rawText = typeof rawTrack.rawText === 'string'
    ? rawTrack.rawText.slice(0, MAX_TRACK_TEXT_LENGTH).trim()
    : '';
  if (!rawText) return null;

  const title = cleanTrackText(rawTrack.title, 'Untitled Subtitle').slice(0, 140) || 'Untitled Subtitle';
  const targetObj = resolveStudioTargetLanguage(rawTrack.targetLanguage || rawTrack.language || 'Kinyarwanda');
  const sourceLanguage = cleanTrackText(rawTrack.sourceLanguage, 'English').slice(0, 48) || 'English';
  const format = String(rawTrack.format || '').trim().toLowerCase() === 'vtt' ? 'vtt' : 'srt';

  const parsedCueCount = Number(rawTrack.cueCount);
  const cueCount =
    Number.isFinite(parsedCueCount) && parsedCueCount > 0
      ? Math.min(20000, Math.trunc(parsedCueCount))
      : parseSubtitleCues(rawText).length;

  const rawId = cleanTrackText(rawTrack.id, '');
  const slugFallback = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'track'}-${targetObj.id}`;
  const id = (rawId || `${slugFallback}-${now}`).slice(0, 120);

  const movieId = rawTrack.movieId ? cleanTrackText(rawTrack.movieId, '').slice(0, 100) || null : null;
  const filename = sanitizeSubtitleFilename(rawTrack.filename || `${title}_${targetObj.id}`, format);
  const savedAt =
    typeof rawTrack.savedAt === 'number' && Number.isFinite(rawTrack.savedAt) && rawTrack.savedAt > 0
      ? rawTrack.savedAt
      : now;

  return {
    id,
    title,
    movieId,
    sourceLanguage,
    targetLanguage: targetObj.label,
    cueCount,
    format,
    filename,
    rawText,
    savedAt,
  };
}

export function sanitizeSavedSubtitleTracks(tracks, limit = MAX_SAVED_SUBTITLE_TRACKS) {
  if (!Array.isArray(tracks)) return [];
  const cap = Math.max(1, Math.min(MAX_SAVED_SUBTITLE_TRACKS, Number(limit) || MAX_SAVED_SUBTITLE_TRACKS));
  const seen = new Set();
  const result = [];

  for (const item of tracks) {
    const normalized = sanitizeSavedSubtitleTrack(item);
    if (!normalized || seen.has(normalized.id)) continue;
    seen.add(normalized.id);
    result.push(normalized);
    if (result.length >= cap) break;
  }

  return result.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
}

export function sanitizeSubtitleProfile(rawProfile) {
  if (!rawProfile || typeof rawProfile !== 'object') {
    return createDefaultSubtitleProfile();
  }

  const rawUpdatedSource = rawProfile.updatedAt ?? rawProfile.updated_at;
  const rawUpdatedNum = Number(rawUpdatedSource);
  const parsedUpdated =
    Number.isFinite(rawUpdatedNum) && rawUpdatedNum > 0
      ? rawUpdatedNum
      : typeof rawUpdatedSource === 'string' && !Number.isNaN(Date.parse(rawUpdatedSource))
      ? Date.parse(rawUpdatedSource)
      : 0;

  return {
    preferences: sanitizeSubtitlePreferences(rawProfile.preferences),
    savedTracks: sanitizeSavedSubtitleTracks(rawProfile.savedTracks ?? rawProfile.saved_tracks ?? []),
    updatedAt: parsedUpdated,
  };
}

export function upsertSavedSubtitleTrack(profile, rawTrack, now = Date.now()) {
  const base = sanitizeSubtitleProfile(profile);
  const normalized = sanitizeSavedSubtitleTrack(rawTrack, now);
  if (!normalized) return base;

  const filtered = base.savedTracks.filter(
    (item) =>
      item.id !== normalized.id &&
      !(
        item.title.toLowerCase() === normalized.title.toLowerCase() &&
        item.targetLanguage.toLowerCase() === normalized.targetLanguage.toLowerCase()
      )
  );

  const nextTracks = [normalized, ...filtered].slice(0, MAX_SAVED_SUBTITLE_TRACKS);
  return {
    preferences: base.preferences,
    savedTracks: nextTracks,
    updatedAt: now,
  };
}

export function removeSavedSubtitleTrack(profile, trackId, now = Date.now()) {
  const base = sanitizeSubtitleProfile(profile);
  if (!trackId) return base;
  const targetId = String(trackId).trim();
  const nextTracks = base.savedTracks.filter((item) => item.id !== targetId);
  if (nextTracks.length === base.savedTracks.length) return base;
  return {
    preferences: base.preferences,
    savedTracks: nextTracks,
    updatedAt: now,
  };
}

export function mergeSubtitleProfiles(localProfile, remoteProfile) {
  const local = sanitizeSubtitleProfile(localProfile);
  const remote = sanitizeSubtitleProfile(remoteProfile);

  const preferences =
    local.updatedAt > remote.updatedAt ? local.preferences : remote.preferences;

  const byId = new Map();
  for (const track of [...remote.savedTracks, ...local.savedTracks]) {
    const existing = byId.get(track.id);
    if (!existing || track.savedAt >= existing.savedAt) {
      byId.set(track.id, track);
    }
  }

  const savedTracks = Array.from(byId.values())
    .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
    .slice(0, MAX_SAVED_SUBTITLE_TRACKS);

  return {
    preferences,
    savedTracks,
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0),
  };
}

export function getSubtitleOverlayStyleProps(preferences) {
  const safe = sanitizeSubtitlePreferences(preferences);

  const fontSizeClass =
    safe.fontSize === 'sm'
      ? 'text-[11px] sm:text-xs'
      : safe.fontSize === 'lg'
      ? 'text-sm sm:text-base'
      : 'text-xs sm:text-sm';

  if (safe.captionStyle === 'high-contrast') {
    return {
      fontSizeClass,
      style: {
        background: '#000000',
        color: '#facc15',
        textShadow: 'none',
        border: '1px solid rgba(250,204,21,0.55)',
      },
    };
  }

  if (safe.captionStyle === 'minimal') {
    return {
      fontSizeClass,
      style: {
        background: 'rgba(0,0,0,0.28)',
        color: '#ffffff',
        textShadow: '0 2px 6px rgba(0,0,0,0.98), 0 0 2px rgba(0,0,0,0.95)',
        border: '1px solid transparent',
      },
    };
  }

  return {
    fontSizeClass,
    style: {
      background: 'rgba(6,6,12,0.84)',
      color: '#ffffff',
      textShadow: '0 1px 2px rgba(0,0,0,0.9)',
      border: '1px solid rgba(255,255,255,0.14)',
    },
  };
}

export function findPreferredSubtitleTrack(tracks, preferences) {
  if (!Array.isArray(tracks) || tracks.length === 0) return null;
  const safe = sanitizeSubtitlePreferences(preferences);
  const targetLang = resolveStudioTargetLanguage(safe.preferredLanguage);

  const exact = tracks.find((t) => {
    const labelStr = `${t?.language || ''} ${t?.label || ''}`.toLowerCase();
    return (
      labelStr.includes(targetLang.label.toLowerCase()) ||
      labelStr.includes(targetLang.nativeName.toLowerCase()) ||
      String(t?.language || '').trim().toLowerCase() === targetLang.id.toLowerCase()
    );
  });

  return exact || tracks[0];
}

export function readGuestSubtitleProfile(storage) {
  if (!storage || typeof storage.getItem !== 'function') {
    return createDefaultSubtitleProfile();
  }
  try {
    const raw = storage.getItem(SUBTITLE_PROFILE_STORAGE_KEY);
    if (!raw) return createDefaultSubtitleProfile();
    return sanitizeSubtitleProfile(JSON.parse(raw));
  } catch {
    return createDefaultSubtitleProfile();
  }
}

export function writeGuestSubtitleProfile(storage, profile) {
  if (!storage || typeof storage.setItem !== 'function') return;
  try {
    const sanitized = sanitizeSubtitleProfile(profile);
    storage.setItem(SUBTITLE_PROFILE_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore storage quota errors
  }
}
