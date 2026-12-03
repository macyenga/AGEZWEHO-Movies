import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFallbackSongMeaning,
  buildMinTHtmlPayload,
  chunkCuesForOpenTranslation,
  countLyricLines,
  deduplicateCueTexts,
  detectOpenTranslatorSourceIso,
  mapMusicLanguageToIsoCode,
  normalizeLrcLibRecord,
  normalizeLyricsOvhRecord,
  parseGoogleTranslateResponse,
  parseMinTHtmlResponse,
  parseYoutubeTitleArtist,
  prepareOpenLyricsCues,
  rankOpenLyricsResults,
} from './open-lyrics-helpers.js';

test('parseYoutubeTitleArtist extracts clean artist and track name from YouTube title', () => {
  const res = parseYoutubeTitleArtist('Stromae - Papaoutai (Official Video) | VEVO', 'StromaeVEVO');
  assert.equal(res.artist, 'Stromae');
  assert.equal(res.title, 'Papaoutai');

  const fallback = parseYoutubeTitleArtist('Way Maker (Live Worship) [Official Video]', 'Sinach Official');
  assert.equal(fallback.artist, 'Sinach');
  assert.equal(fallback.title, 'Way Maker');
});

test('mapMusicLanguageToIsoCode and detectOpenTranslatorSourceIso map catalog languages', () => {
  assert.equal(mapMusicLanguageToIsoCode('English'), 'en');
  assert.equal(mapMusicLanguageToIsoCode('French'), 'fr');
  assert.equal(mapMusicLanguageToIsoCode('Swahili'), 'sw');
  assert.equal(mapMusicLanguageToIsoCode('Spanish'), 'es');
  assert.equal(mapMusicLanguageToIsoCode('Korean'), 'ko');
  assert.equal(mapMusicLanguageToIsoCode('Gospel'), 'en');
  assert.equal(detectOpenTranslatorSourceIso('Unknown', ['Mungu na upendo kwa wote']), 'sw');
});

test('buildMinTHtmlPayload, parseMinTHtmlResponse, and deduplicateCueTexts align 1-to-1', () => {
  const lines = deduplicateCueTexts([
    { text: "You're my friend & light" },
    { text: 'Sing together' },
    { text: "You're my friend & light" },
  ]);
  assert.deepEqual(lines, ["You're my friend & light", 'Sing together']);
  const html = buildMinTHtmlPayload(lines);
  assert.match(html, /data-i="0"/);
  const parsed = parseMinTHtmlResponse(
    '<div><p data-i="0">Uri inshuti yanjye &amp; urumuri</p><p data-i="1">Turirimbire hamwe</p></div>',
    2
  );
  assert.deepEqual(parsed, ['Uri inshuti yanjye & urumuri', 'Turirimbire hamwe']);
});

test('normalizeLrcLibRecord and rankOpenLyricsResults prefer synced lyrics and exact matches', () => {
  const plainOnly = normalizeLrcLibRecord({
    id: 10,
    trackName: 'All of Me',
    artistName: 'John Legend',
    duration: 270,
    plainLyrics: 'What would I do\nWithout your smart mouth',
    syncedLyrics: '',
  });
  const syncedMatch = normalizeLrcLibRecord({
    id: 11,
    trackName: 'All of Me',
    artistName: 'John Legend',
    duration: 269,
    plainLyrics: 'What would I do',
    syncedLyrics: '[00:12.00] What would I do\n[00:18.50] Without your smart mouth',
  });
  const instrumental = normalizeLrcLibRecord({
    id: 12,
    trackName: 'All of Me',
    artistName: 'Karaoke Band',
    instrumental: true,
    syncedLyrics: '[00:05.00] Instrumental',
  });

  const ranked = rankOpenLyricsResults([plainOnly, instrumental, syncedMatch], {
    title: 'All of Me',
    artist: 'John Legend',
  });

  assert.equal(ranked.length, 3);
  assert.equal(ranked[0].id, 'lrclib-11');
  assert.equal(ranked[0].hasSyncedLyrics, true);
  assert.equal(countLyricLines(ranked[0].syncedLyrics), 2);
});

test('normalizeLyricsOvhRecord builds plain lyrics fallback record', () => {
  const rec = normalizeLyricsOvhRecord({
    title: 'Suzanna',
    artist: 'Sauti Sol',
    lyrics: 'Suzanna mbona siku hizi\nHaushiki simu',
  });
  assert.ok(rec);
  assert.equal(rec.hasSyncedLyrics, false);
  assert.equal(rec.lineCount, 2);
  assert.equal(rec.sourceLabel, 'Lyrics.ovh (Open Source)');
});

test('prepareOpenLyricsCues parses LRC timestamps cleanly and numbers sequentially', () => {
  const cues = prepareOpenLyricsCues(
    '[ar:Stromae]\n[00:10.00] Dites-moi d’où il vient\n[00:16.50] Enfin je saurai où je vais'
  );
  assert.equal(cues.length, 2);
  assert.equal(cues[0].index, 1);
  assert.equal(cues[0].startSec, 10);
  assert.equal(cues[1].index, 2);
  assert.equal(cues[1].startSec, 16.5);
});

test('chunkCuesForOpenTranslation and parseGoogleTranslateResponse align batches cleanly', () => {
  const cues = Array.from({ length: 45 }, (_, idx) => ({
    index: idx + 1,
    text: `Line ${idx + 1}`,
  }));
  const chunks = chunkCuesForOpenTranslation(cues, 20);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].length, 20);
  assert.equal(chunks[2].length, 5);

  const gtxPayload = [
    [
      ['Umurongo wa mbere\n', 'First line\n', null, null, 1],
      ['Umurongo wa kabiri', 'Second line', null, null, 1],
    ],
    null,
    'en',
  ];
  const parsed = parseGoogleTranslateResponse(gtxPayload, 2);
  assert.deepEqual(parsed, ['Umurongo wa mbere', 'Umurongo wa kabiri']);
  assert.equal(parseGoogleTranslateResponse(gtxPayload, 3), null);
});

test('buildFallbackSongMeaning creates bilingual Kinyarwanda and English summary with sample phrases', () => {
  const meaning = buildFallbackSongMeaning({
    title: 'Papaoutai',
    artist: 'Stromae',
    sourceLanguage: 'French',
    cues: [
      {
        index: 1,
        text: "Dites-moi d'où il vient, enfin je saurai où je vais",
        translatedText: 'Mumbwire aho akomoka, nibura nmenye aho ngana',
      },
    ],
  });
  assert.match(meaning.summaryRw, /Papaoutai/);
  assert.match(meaning.summaryEn, /Stromae/);
  assert.equal(meaning.keyPhrases.length, 1);
  assert.equal(meaning.keyPhrases[0].meaningRw, 'Mumbwire aho akomoka, nibura nmenye aho ngana');
});
