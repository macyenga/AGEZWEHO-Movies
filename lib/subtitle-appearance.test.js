import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUBTITLE_SETTINGS_STORAGE_KEY,
  createDefaultSubtitleSettings,
  clampSubtitleBgOpacity,
  normalizeSubtitleSettings,
  toggleOriginalKinyarwandaMode,
  computeSubtitleOverlayStyles,
  getSubtitleAccessibilitySummary,
  resolveOriginalAndRwTracks,
  resolveTrackForMode,
  readSubtitleSettingsFromStorage,
  writeSubtitleSettingsToStorage,
} from './subtitle-appearance.js';

test('normalizeSubtitleSettings validates mode, font size, color, opacity, and legacy backdrop aliases', () => {
  const defaults = createDefaultSubtitleSettings();
  assert.equal(defaults.mode, 'rw');
  assert.equal(defaults.captionsEnabled, true);
  assert.equal(defaults.bgOpacity, 80);

  const normalized = normalizeSubtitleSettings({
    mode: 'ORIGINAL',
    fontSize: 'xl',
    colorId: 'emerald',
    bgOpacity: 135,
    textOutline: false,
  });
  assert.equal(normalized.mode, 'original');
  assert.equal(normalized.fontSize, 'xl');
  assert.equal(normalized.textColorId, 'emerald');
  assert.equal(normalized.bgOpacity, 100);
  assert.equal(normalized.textOutline, false);

  const legacyOutline = normalizeSubtitleSettings({ backdropId: 'outline' });
  assert.equal(legacyOutline.bgOpacity, 0);

  const legacyCinema = normalizeSubtitleSettings({ backdropId: 'cinema' });
  assert.equal(legacyCinema.bgOpacity, 95);
  assert.equal(legacyCinema.bgColorId, 'black');
});

test('clampSubtitleBgOpacity and computeSubtitleOverlayStyles compute exact RGBA opacity and legible shadows', () => {
  assert.equal(clampSubtitleBgOpacity(-20), 0);
  assert.equal(clampSubtitleBgOpacity(45.4), 45);
  assert.equal(clampSubtitleBgOpacity('bad', 80), 80);

  const transparent = computeSubtitleOverlayStyles({
    fontSize: 'xl',
    textColorId: 'emerald',
    bgColorId: 'black',
    bgOpacity: 0,
    textOutline: true,
  });
  assert.equal(transparent.backgroundColor, 'rgba(6, 8, 14, 0)');
  assert.equal(transparent.border, '1px solid transparent');
  assert.equal(transparent.primaryColor, '#6ee7b7');
  assert.match(transparent.rwFontSize, /24px/);
  assert.match(transparent.textShadow, /0\.96/);

  const solid = computeSubtitleOverlayStyles({
    fontSize: 'md',
    textColorId: 'white',
    bgColorId: 'navy',
    bgOpacity: 95,
    textOutline: false,
  });
  assert.equal(solid.backgroundColor, 'rgba(12, 20, 38, 0.95)');
  assert.equal(solid.backdropFilter, 'none');
  assert.equal(solid.textShadow, 'none');
});

test('toggleOriginalKinyarwandaMode and getSubtitleAccessibilitySummary behave deterministically', () => {
  assert.equal(toggleOriginalKinyarwandaMode('rw'), 'original');
  assert.equal(toggleOriginalKinyarwandaMode('original'), 'rw');
  assert.equal(toggleOriginalKinyarwandaMode('bilingual'), 'original');

  assert.equal(getSubtitleAccessibilitySummary({ bgOpacity: 85 }).level, 'AAA');
  assert.equal(getSubtitleAccessibilitySummary({ bgOpacity: 45 }).level, 'AA');
  assert.equal(getSubtitleAccessibilitySummary({ bgOpacity: 10, textOutline: true }).level, 'AA');
  assert.equal(getSubtitleAccessibilitySummary({ bgOpacity: 10, textOutline: false }).level, 'WARN');
});

test('resolveOriginalAndRwTracks and resolveTrackForMode match Kinyarwanda vs Original tracks cleanly', () => {
  const tracks = [
    { id: 't-rw', language: 'Kinyarwanda', label: 'Kinyarwanda (Rocky VTT)' },
    { id: 't-en', language: 'English', label: 'English (VTT)' },
  ];

  const resolved = resolveOriginalAndRwTracks(tracks);
  assert.equal(resolved.rwTrack?.id, 't-rw');
  assert.equal(resolved.originalTrack?.id, 't-en');
  assert.equal(resolved.hasBothTracks, true);

  assert.equal(resolveTrackForMode(tracks, 'rw')?.id, 't-rw');
  assert.equal(resolveTrackForMode(tracks, 'original')?.id, 't-en');
});

test('subtitle settings storage read and write roundtrips safely', () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  };

  writeSubtitleSettingsToStorage(mockStorage, {
    mode: 'original',
    fontSize: 'xl',
    textColorId: 'sky',
    bgColorId: 'slate',
    bgOpacity: 40,
    textOutline: true,
  });
  assert.equal(store.has(SUBTITLE_SETTINGS_STORAGE_KEY), true);

  const restored = readSubtitleSettingsFromStorage(mockStorage);
  assert.equal(restored.mode, 'original');
  assert.equal(restored.fontSize, 'xl');
  assert.equal(restored.textColorId, 'sky');
  assert.equal(restored.bgColorId, 'slate');
  assert.equal(restored.bgOpacity, 40);

  // Handles corrupted storage safely
  store.set(SUBTITLE_SETTINGS_STORAGE_KEY, '{bad-json');
  assert.deepEqual(readSubtitleSettingsFromStorage(mockStorage), createDefaultSubtitleSettings());
});
