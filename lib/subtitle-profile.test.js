import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUBTITLE_PROFILE_STORAGE_KEY,
  MAX_SAVED_SUBTITLE_TRACKS,
  createDefaultSubtitleProfile,
  sanitizeSubtitlePreferences,
  sanitizeSavedSubtitleTrack,
  upsertSavedSubtitleTrack,
  removeSavedSubtitleTrack,
  mergeSubtitleProfiles,
  getSubtitleOverlayStyleProps,
  findPreferredSubtitleTrack,
  readGuestSubtitleProfile,
  writeGuestSubtitleProfile,
} from './subtitle-profile.js';

test('sanitizeSubtitlePreferences enforces supported languages, font sizes, and caption styles', () => {
  const valid = sanitizeSubtitlePreferences({
    preferredLanguage: 'Swahili',
    sourceLanguage: 'fre',
    fontSize: 'lg',
    captionStyle: 'high-contrast',
    autoApplyInPlayer: false,
  });
  assert.deepEqual(valid, {
    preferredLanguage: 'Swahili',
    sourceLanguage: 'fre',
    fontSize: 'lg',
    captionStyle: 'high-contrast',
    autoApplyInPlayer: false,
  });

  const fallback = sanitizeSubtitlePreferences({
    preferredLanguage: 'UnknownLang',
    sourceLanguage: 'invalid',
    fontSize: 'huge',
    captionStyle: 'neon',
  });
  assert.equal(fallback.preferredLanguage, 'Kinyarwanda');
  assert.equal(fallback.sourceLanguage, 'eng');
  assert.equal(fallback.fontSize, 'md');
  assert.equal(fallback.captionStyle, 'classic');
  assert.equal(fallback.autoApplyInPlayer, true);
});

test('upsertSavedSubtitleTrack saves, deduplicates, sorts newest first, and caps library size', () => {
  let profile = createDefaultSubtitleProfile();
  profile = upsertSavedSubtitleTrack(
    profile,
    {
      title: 'Pushpa 2',
      sourceLanguage: 'English',
      targetLanguage: 'Kinyarwanda',
      format: 'srt',
      rawText: '1\n00:00:01,000 --> 00:00:03,000\nMuraho.\n',
    },
    1000
  );
  assert.equal(profile.savedTracks.length, 1);
  assert.equal(profile.savedTracks[0].cueCount, 1);
  assert.equal(profile.savedTracks[0].targetLanguage, 'Kinyarwanda');

  // Updating same movie + language replaces instead of duplicating
  profile = upsertSavedSubtitleTrack(
    profile,
    {
      title: 'Pushpa 2',
      sourceLanguage: 'English',
      targetLanguage: 'Kinyarwanda',
      format: 'vtt',
      rawText: 'WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nMuraho cyane.\n\n00:00:04.000 --> 00:00:06.000\nTugende.\n',
    },
    2000
  );
  assert.equal(profile.savedTracks.length, 1);
  assert.equal(profile.savedTracks[0].cueCount, 2);
  assert.equal(profile.savedTracks[0].format, 'vtt');

  // Adding a second language keeps both tracks
  profile = upsertSavedSubtitleTrack(
    profile,
    {
      title: 'Pushpa 2',
      sourceLanguage: 'English',
      targetLanguage: 'French',
      format: 'srt',
      rawText: '1\n00:00:01,000 --> 00:00:03,000\nBonjour.\n',
    },
    3000
  );
  assert.equal(profile.savedTracks.length, 2);
  assert.equal(profile.savedTracks[0].targetLanguage, 'French');

  // Removing a track works cleanly
  profile = removeSavedSubtitleTrack(profile, profile.savedTracks[0].id, 4000);
  assert.equal(profile.savedTracks.length, 1);
  assert.equal(profile.savedTracks[0].targetLanguage, 'Kinyarwanda');

  // Enforce cap
  for (let i = 0; i < MAX_SAVED_SUBTITLE_TRACKS + 5; i++) {
    profile = upsertSavedSubtitleTrack(
      profile,
      {
        id: `bulk-${i}`,
        title: `Movie ${i}`,
        targetLanguage: 'English',
        rawText: '1\n00:00:01,000 --> 00:00:02,000\nLine\n',
      },
      5000 + i
    );
  }
  assert.equal(profile.savedTracks.length, MAX_SAVED_SUBTITLE_TRACKS);
});

test('sanitizeSavedSubtitleTrack rejects empty text and strips unsafe control characters', () => {
  assert.equal(sanitizeSavedSubtitleTrack({ title: 'Empty', rawText: '   ' }), null);
  const track = sanitizeSavedSubtitleTrack({
    id: 't-1',
    title: 'Stree\u0007 2',
    rawText: '1\n00:00:01,000 --> 00:00:03,000\nHello!',
  });
  assert.equal(track.title, 'Stree 2');
  assert.equal(track.filename, 'Stree_2_rw.srt');
});

test('mergeSubtitleProfiles combines tracks and picks newest preferences', () => {
  const local = {
    preferences: { preferredLanguage: 'French', fontSize: 'lg', captionStyle: 'high-contrast', sourceLanguage: 'eng', autoApplyInPlayer: true },
    savedTracks: [
      { id: 'track-local', title: 'Local Movie', targetLanguage: 'French', rawText: '1\n00:00:01,000 --> 00:00:02,000\nSalut', savedAt: 200 },
    ],
    updatedAt: 200,
  };
  const remote = {
    preferences: { preferredLanguage: 'Kinyarwanda', fontSize: 'sm', captionStyle: 'classic', sourceLanguage: 'eng', autoApplyInPlayer: true },
    savedTracks: [
      { id: 'track-remote', title: 'Remote Movie', targetLanguage: 'Kinyarwanda', rawText: '1\n00:00:01,000 --> 00:00:02,000\nMuraho', savedAt: 100 },
    ],
    updatedAt: 100,
  };

  const merged = mergeSubtitleProfiles(local, remote);
  assert.equal(merged.preferences.preferredLanguage, 'French');
  assert.equal(merged.savedTracks.length, 2);
  assert.equal(merged.savedTracks[0].id, 'track-local');
});

test('getSubtitleOverlayStyleProps and findPreferredSubtitleTrack respect user profile preferences', () => {
  const hiContrast = getSubtitleOverlayStyleProps({ fontSize: 'lg', captionStyle: 'high-contrast' });
  assert.match(hiContrast.fontSizeClass, /text-sm/);
  assert.equal(hiContrast.style.color, '#facc15');
  assert.equal(hiContrast.style.background, '#000000');

  const tracks = [
    { id: 'en', language: 'English', label: 'English (VTT)' },
    { id: 'rw', language: 'Kinyarwanda', label: 'Kinyarwanda (VTT)' },
    { id: 'sw', language: 'Swahili', label: 'Kiswahili (VTT)' },
  ];
  assert.equal(findPreferredSubtitleTrack(tracks, { preferredLanguage: 'Swahili' }).id, 'sw');
  assert.equal(findPreferredSubtitleTrack(tracks, { preferredLanguage: 'Kinyarwanda' }).id, 'rw');
});

test('guest storage read/write roundtrips cleanly', () => {
  const backing = new Map();
  const mockStorage = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, v),
  };

  const next = upsertSavedSubtitleTrack(createDefaultSubtitleProfile(), {
    id: 'guest-1',
    title: 'Dune Part Two',
    targetLanguage: 'Kinyarwanda',
    rawText: '1\n00:00:01,000 --> 00:00:03,000\nMuraho',
  }, 999);

  writeGuestSubtitleProfile(mockStorage, next);
  assert.ok(backing.has(SUBTITLE_PROFILE_STORAGE_KEY));

  const restored = readGuestSubtitleProfile(mockStorage);
  assert.equal(restored.savedTracks.length, 1);
  assert.equal(restored.savedTracks[0].title, 'Dune Part Two');
});
