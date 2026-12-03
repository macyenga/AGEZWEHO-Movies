import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURATED_MUSIC_SONGS,
  parseMusicTimestampToSec,
  formatSecToClock,
  parseSyncedLyrics,
  findActiveMusicCue,
  filterMusicSongs,
  applyCommunityCorrectionsToCues,
  formatMusicCuesToSrt,
  formatMusicCuesToVtt,
  getMusicCaptionStyleProps,
  buildCustomMusicSong,
} from './music-translator.js';

test('parseMusicTimestampToSec and formatSecToClock handle LRC, SRT, and seconds cleanly', () => {
  assert.equal(parseMusicTimestampToSec('[01:25.50]'), 85.5);
  assert.equal(parseMusicTimestampToSec('00:02:05,250'), 125.25);
  assert.equal(formatSecToClock(85.5), '01:25');
  assert.equal(formatSecToClock(-5), '00:00');
});

test('parseSyncedLyrics parses LRC with metadata, SRT, VTT, and plain multi-line lyrics', () => {
  const lrc = [
    '[ti:Papaoutai]',
    '[ar:Stromae]',
    '[00:10.00] Dites-moi d ou il vient',
    '[00:18.50] Maman dit que lorsqu on cherche bien',
  ].join('\n');

  const lrcCues = parseSyncedLyrics(lrc);
  assert.equal(lrcCues.length, 2);
  assert.equal(lrcCues[0].startSec, 10);
  assert.equal(lrcCues[0].text, 'Dites-moi d ou il vient');
  assert.equal(lrcCues[1].startSec, 18.5);

  const srt = [
    '1',
    '00:00:12,000 --> 00:00:16,000',
    'Way maker, miracle worker',
    '',
    '2',
    '00:00:17,000 --> 00:00:22,000',
    'Promise keeper',
  ].join('\n');
  const srtCues = parseSyncedLyrics(srt);
  assert.equal(srtCues.length, 2);
  assert.equal(srtCues[0].startSec, 12);
  assert.equal(srtCues[0].endSec, 16);

  const plain = 'Line one\nLine two\nLine three';
  const plainCues = parseSyncedLyrics(plain, { defaultLineDurationSec: 5 });
  assert.equal(plainCues.length, 3);
  assert.equal(plainCues[0].startSec, 2);
  assert.equal(plainCues[1].startSec, 7);
});

test('findActiveMusicCue matches timestamps and respects positive/negative sync offsets', () => {
  const cues = [
    { index: 1, startSec: 10, endSec: 15, text: 'First', translatedText: 'Iya mbere' },
    { index: 2, startSec: 20, endSec: 25, text: 'Second', translatedText: 'Iya kabiri' },
  ];

  assert.equal(findActiveMusicCue(cues, 12, 0)?.index, 1);
  assert.equal(findActiveMusicCue(cues, 17, 0), null);
  assert.equal(findActiveMusicCue(cues, 19.5, 1.0)?.index, 2);
  assert.equal(findActiveMusicCue(cues, 15.5, -1.0)?.index, 1);
});

test('filterMusicSongs filters curated multi-source songs by language, genre, source, and text query', () => {
  const french = filterMusicSongs(CURATED_MUSIC_SONGS, { language: 'French' });
  assert.equal(french.some((s) => s.id === 'stromae-papaoutai'), true);

  const gospel = filterMusicSongs(CURATED_MUSIC_SONGS, { language: 'Gospel' });
  assert.equal(gospel.some((s) => s.id === 'sinach-way-maker'), true);

  const archiveOnly = filterMusicSongs(CURATED_MUSIC_SONGS, { source: 'archive' });
  assert.equal(archiveOnly.length >= 1, true);
  assert.equal(archiveOnly.every((s) => s.sourceType === 'archive'), true);

  const peertubeOnly = filterMusicSongs(CURATED_MUSIC_SONGS, { source: 'peertube' });
  assert.equal(peertubeOnly.length >= 1, true);
  assert.equal(peertubeOnly.every((s) => s.sourceType === 'peertube'), true);

  const queryMatch = filterMusicSongs(CURATED_MUSIC_SONGS, { query: 'Sauti Sol' });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].sourceLanguage, 'Swahili');
});

test('applyCommunityCorrectionsToCues ranks top community edit while preserving AI baseline', () => {
  const cues = [
    { index: 1, startSec: 10, endSec: 15, text: 'Hello', translatedText: 'Muraho' },
    { index: 2, startSec: 16, endSec: 20, text: 'Peace', translatedText: 'Amahoro' },
  ];

  const merged = applyCommunityCorrectionsToCues(cues, [
    {
      id: 'c1',
      cueIndex: 1,
      correctedRwText: 'Mwaramutse neza',
      contributorName: 'Eric',
      votes: 2,
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'c2',
      cueIndex: 1,
      correctedRwText: 'Muraho mwese',
      contributorName: 'Aline',
      votes: 7,
      createdAt: '2026-01-02T00:00:00Z',
    },
  ]);

  assert.equal(merged[0].translatedText, 'Muraho mwese');
  assert.equal(merged[0].aiTranslatedText, 'Muraho');
  assert.equal(merged[0].hasCommunityEdit, true);
  assert.equal(merged[1].translatedText, 'Amahoro');
  assert.equal(merged[1].hasCommunityEdit, false);
});

test('formatMusicCuesToSrt, formatMusicCuesToVtt, and getMusicCaptionStyleProps behave consistently', () => {
  const cues = [
    { index: 1, startSec: 4, endSec: 8, text: 'Way maker', translatedText: 'Uca inzira' },
  ];

  const srtBi = formatMusicCuesToSrt(cues, 'bilingual');
  assert.match(srtBi, /00:00:04,000 --> 00:00:08,000/);
  assert.match(srtBi, /Uca inzira\nWay maker/);

  const vttOrig = formatMusicCuesToVtt(cues, 'original');
  assert.match(vttOrig, /^WEBVTT/);
  assert.match(vttOrig, /Way maker/);
  assert.doesNotMatch(vttOrig, /Uca inzira/);

  const style = getMusicCaptionStyleProps({ fontSize: 'xl', colorId: 'emerald', backdropId: 'cinema' });
  assert.match(style.rwFontSize, /24px/);
  assert.equal(style.primaryColor, '#6ee7b7');
  assert.match(style.background, /0\.94/);
});

test('buildCustomMusicSong accepts YouTube/Archive/PeerTube URLs and rejects unsafe or non-embeddable links', () => {
  const valid = buildCustomMusicSong({
    title: 'Test Track',
    artist: 'Rwanda Artist',
    sourceLanguage: 'Swahili',
    genre: 'Afrobeats',
    url: 'https://makertube.net/videos/watch/f541c291-f18c-455e-bace-27f5ae84c9c1',
    lyricsText: '[00:05.00] Habari yako\n[00:10.00] Asante sana',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.song.sourceType, 'peertube');
  assert.equal(valid.song.cues.length, 2);

  const unsafe = buildCustomMusicSong({
    title: 'Bad',
    url: 'javascript:alert(1)',
    lyricsText: 'hello',
  });
  assert.equal(unsafe.ok, false);
});
