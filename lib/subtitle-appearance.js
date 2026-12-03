export const SUBTITLE_SETTINGS_STORAGE_KEY = 'agasobanuye_subtitle_settings_v1';

export const SUBTITLE_DISPLAY_MODES = [
  { id: 'rw', label: 'Kinyarwanda', shortLabel: 'RW' },
  { id: 'original', label: 'Original', shortLabel: 'ORIG' },
  { id: 'bilingual', label: 'Bilingual', shortLabel: 'BOTH' },
];

export const SUBTITLE_FONT_SIZE_OPTIONS = [
  {
    id: 'sm',
    label: 'S',
    name: 'Small',
    rwFontSize: 'clamp(11px, 3vw, 13px)',
    origFontSize: 'clamp(10px, 2.5vw, 11px)',
    playerFontSize: 'clamp(12px, 1.5vw, 14px)',
  },
  {
    id: 'md',
    label: 'M',
    name: 'Medium',
    rwFontSize: 'clamp(12px, 3.4vw, 16px)',
    origFontSize: 'clamp(11px, 2.8vw, 13px)',
    playerFontSize: 'clamp(14px, 1.8vw, 16px)',
  },
  {
    id: 'lg',
    label: 'L',
    name: 'Large',
    rwFontSize: 'clamp(13px, 3.8vw, 20px)',
    origFontSize: 'clamp(11px, 3vw, 15px)',
    playerFontSize: 'clamp(16px, 2.1vw, 20px)',
  },
  {
    id: 'xl',
    label: 'XL',
    name: 'Extra Large',
    rwFontSize: 'clamp(14px, 4.2vw, 24px)',
    origFontSize: 'clamp(12px, 3.2vw, 17px)',
    playerFontSize: 'clamp(18px, 2.5vw, 24px)',
  },
];

export const SUBTITLE_TEXT_COLOR_OPTIONS = [
  { id: 'gold', label: 'Agasobanuye Gold', hex: '#fcd34d', secondaryHex: '#f8fafc' },
  { id: 'white', label: 'Crisp White', hex: '#ffffff', secondaryHex: '#fde68a' },
  { id: 'yellow', label: 'Cinema Yellow', hex: '#fef08a', secondaryHex: '#e2e8f0' },
  { id: 'emerald', label: 'Emerald Mint', hex: '#6ee7b7', secondaryHex: '#f1f5f9' },
  { id: 'sky', label: 'Sky Blue', hex: '#7dd3fc', secondaryHex: '#f8fafc' },
];

export const SUBTITLE_BG_COLOR_OPTIONS = [
  { id: 'black', label: 'Cinema Black', rgb: [6, 8, 14], borderRgb: [255, 255, 255] },
  { id: 'slate', label: 'Slate Night', rgb: [15, 23, 42], borderRgb: [226, 232, 240] },
  { id: 'navy', label: 'Deep Navy', rgb: [12, 20, 38], borderRgb: [212, 175, 55] },
];

export const SUBTITLE_BG_OPACITY_PRESETS = [0, 40, 80, 95];

const VALID_MODES = new Set(SUBTITLE_DISPLAY_MODES.map((m) => m.id));
const VALID_SIZES = new Set(SUBTITLE_FONT_SIZE_OPTIONS.map((s) => s.id));
const VALID_TEXT_COLORS = new Set(SUBTITLE_TEXT_COLOR_OPTIONS.map((c) => c.id));
const VALID_BG_COLORS = new Set(SUBTITLE_BG_COLOR_OPTIONS.map((b) => b.id));

export function createDefaultSubtitleSettings() {
  return {
    mode: 'rw',
    captionsEnabled: true,
    fontSize: 'lg',
    textColorId: 'gold',
    bgColorId: 'black',
    bgOpacity: 80,
    textOutline: true,
  };
}

export function clampSubtitleBgOpacity(value, fallback = 80) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function normalizeSubtitleSettings(raw) {
  const defaults = createDefaultSubtitleSettings();
  if (!raw || typeof raw !== 'object') return defaults;

  const rawMode = String(raw.mode ?? raw.displayMode ?? '').trim().toLowerCase();
  const mode = VALID_MODES.has(rawMode) ? rawMode : defaults.mode;

  const captionsEnabled =
    typeof raw.captionsEnabled === 'boolean' ? raw.captionsEnabled : defaults.captionsEnabled;

  const rawSize = String(raw.fontSize || '').trim().toLowerCase();
  const fontSize = VALID_SIZES.has(rawSize) ? rawSize : defaults.fontSize;

  const rawColor = String(raw.textColorId ?? raw.colorId ?? '').trim().toLowerCase();
  const textColorId = VALID_TEXT_COLORS.has(rawColor) ? rawColor : defaults.textColorId;

  const rawBgColor = String(raw.bgColorId || '').trim().toLowerCase();
  let bgColorId = VALID_BG_COLORS.has(rawBgColor) ? rawBgColor : defaults.bgColorId;

  let bgOpacity =
    raw.bgOpacity !== undefined && raw.bgOpacity !== null
      ? clampSubtitleBgOpacity(raw.bgOpacity, defaults.bgOpacity)
      : defaults.bgOpacity;

  // Support legacy backdropId aliases smoothly
  if (raw.bgOpacity === undefined && typeof raw.backdropId === 'string') {
    const legacy = raw.backdropId.trim().toLowerCase();
    if (legacy === 'cinema') {
      bgOpacity = 95;
      bgColorId = 'black';
    } else if (legacy === 'outline') {
      bgOpacity = 0;
    } else if (legacy === 'glass') {
      bgOpacity = 80;
    }
  }

  const textOutline =
    typeof raw.textOutline === 'boolean' ? raw.textOutline : defaults.textOutline;

  return {
    mode,
    captionsEnabled,
    fontSize,
    textColorId,
    bgColorId,
    bgOpacity,
    textOutline,
  };
}

export function toggleOriginalKinyarwandaMode(currentMode) {
  return currentMode === 'original' ? 'rw' : 'original';
}

export function computeSubtitleOverlayStyles(rawSettings) {
  const settings = normalizeSubtitleSettings(rawSettings);
  const sizeSpec =
    SUBTITLE_FONT_SIZE_OPTIONS.find((s) => s.id === settings.fontSize) ||
    SUBTITLE_FONT_SIZE_OPTIONS[2];
  const colorSpec =
    SUBTITLE_TEXT_COLOR_OPTIONS.find((c) => c.id === settings.textColorId) ||
    SUBTITLE_TEXT_COLOR_OPTIONS[0];
  const bgSpec =
    SUBTITLE_BG_COLOR_OPTIONS.find((b) => b.id === settings.bgColorId) ||
    SUBTITLE_BG_COLOR_OPTIONS[0];

  const alpha = Number((settings.bgOpacity / 100).toFixed(2));
  const [r, g, b] = bgSpec.rgb;
  const [br, bg, bb] = bgSpec.borderRgb;

  const backgroundColor = `rgba(${r}, ${g}, ${b}, ${alpha})`;
  const borderAlpha = alpha <= 0.05 ? 0 : Math.min(0.28, Number((alpha * 0.24).toFixed(2)));
  const border =
    borderAlpha === 0
      ? '1px solid transparent'
      : `1px solid rgba(${br}, ${bg}, ${bb}, ${borderAlpha})`;

  const strongShadow = '0 2px 6px rgba(0, 0, 0, 0.96), 0 0 3px rgba(0, 0, 0, 0.98)';
  const subtleShadow = '0 1px 3px rgba(0, 0, 0, 0.9)';
  const textShadow =
    settings.bgOpacity < 55
      ? strongShadow
      : settings.textOutline
        ? subtleShadow
        : 'none';

  const backdropFilter =
    settings.bgOpacity > 5 && settings.bgOpacity < 92 ? 'blur(8px)' : 'none';

  return {
    settings,
    sizeLabel: sizeSpec.name,
    colorLabel: colorSpec.label,
    bgLabel: bgSpec.label,
    rwFontSize: sizeSpec.rwFontSize,
    origFontSize: sizeSpec.origFontSize,
    playerFontSize: sizeSpec.playerFontSize,
    primaryColor: colorSpec.hex,
    secondaryColor: colorSpec.secondaryHex,
    backgroundColor,
    backgroundAlpha: alpha,
    border,
    textShadow,
    backdropFilter,
  };
}

export function getSubtitleAccessibilitySummary(rawSettings) {
  const settings = normalizeSubtitleSettings(rawSettings);
  if (settings.bgOpacity >= 70) {
    return { level: 'AAA', label: 'AAA High Contrast' };
  }
  if (settings.bgOpacity >= 40) {
    return { level: 'AA', label: 'AA Balanced Contrast' };
  }
  if (settings.textOutline) {
    return { level: 'AA', label: 'AA Outline Legible' };
  }
  return { level: 'WARN', label: 'Low Scrim · Enable Outline' };
}

export function isKinyarwandaTrack(track) {
  if (!track || typeof track !== 'object') return false;
  const combined = `${track.language || ''} ${track.label || ''} ${track.id || ''}`.toLowerCase();
  return (
    combined.includes('kinyarwanda') ||
    combined.includes('ikinyarwanda') ||
    /\brw\b/.test(combined) ||
    combined.includes('lang=rw')
  );
}

export function resolveOriginalAndRwTracks(tracks) {
  const list = Array.isArray(tracks) ? tracks.filter(Boolean) : [];
  const rwTrack = list.find((t) => isKinyarwandaTrack(t)) || null;
  const originalTrack = list.find((t) => !isKinyarwandaTrack(t)) || null;
  return {
    rwTrack,
    originalTrack,
    hasBothTracks: Boolean(rwTrack && originalTrack),
  };
}

export function resolveTrackForMode(tracks, mode = 'rw') {
  const list = Array.isArray(tracks) ? tracks.filter(Boolean) : [];
  if (list.length === 0) return null;
  const { rwTrack, originalTrack } = resolveOriginalAndRwTracks(list);
  if (mode === 'original') {
    return originalTrack || list[0];
  }
  return rwTrack || list[0];
}

export function readSubtitleSettingsFromStorage(storage) {
  if (!storage || typeof storage.getItem !== 'function') {
    return createDefaultSubtitleSettings();
  }
  try {
    const raw = storage.getItem(SUBTITLE_SETTINGS_STORAGE_KEY);
    if (!raw) return createDefaultSubtitleSettings();
    return normalizeSubtitleSettings(JSON.parse(raw));
  } catch {
    return createDefaultSubtitleSettings();
  }
}

export function writeSubtitleSettingsToStorage(storage, settings) {
  if (!storage || typeof storage.setItem !== 'function') return;
  try {
    const normalized = normalizeSubtitleSettings(settings);
    storage.setItem(SUBTITLE_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage quota errors
  }
}
