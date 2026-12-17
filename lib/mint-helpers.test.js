import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapLanguageToIsoCode,
  mapTargetLanguageToMinTCode,
  detectOpenTranslatorSourceIso,
  buildMinTHtmlPayload,
  parseMinTHtmlResponse,
  deduplicateCueTexts,
} from './mint-helpers.js';

test('mapLanguageToIsoCode and mapTargetLanguageToMinTCode resolve subtitle and Studio language codes', () => {
  assert.equal(mapLanguageToIsoCode('eng'), 'en');
  assert.equal(mapLanguageToIsoCode('fre'), 'fr');
  assert.equal(mapLanguageToIsoCode('swa'), 'sw');
  assert.equal(mapTargetLanguageToMinTCode('rw'), 'rw');
  assert.equal(mapTargetLanguageToMinTCode('French'), 'fr');
  assert.equal(mapTargetLanguageToMinTCode('Kirundi'), 'rn');
});

test('detectOpenTranslatorSourceIso detects French, Spanish, and Swahili cues', () => {
  assert.equal(detectOpenTranslatorSourceIso('Auto', ['Maman dit que vous chercher']), 'fr');
  assert.equal(detectOpenTranslatorSourceIso('Auto', ['Habari yako rafiki, asante sana']), 'sw');
  assert.equal(detectOpenTranslatorSourceIso('English', ['Hello world']), 'en');
});

test('buildMinTHtmlPayload, parseMinTHtmlResponse, and deduplicateCueTexts round-trip cleanly', () => {
  const html = buildMinTHtmlPayload(['Hello & welcome', 'See you <soon>']);
  assert.match(html, /Hello &amp; welcome/);
  const parsed = parseMinTHtmlResponse(
    '<p data-i="0">Muraho &amp; murakaza neza</p><p data-i="1">Turabonana vuba</p>',
    2
  );
  assert.deepEqual(parsed, ['Muraho & murakaza neza', 'Turabonana vuba']);

  const unique = deduplicateCueTexts([
    { text: 'Line A' },
    { text: 'Line B' },
    { text: 'Line A' },
  ]);
  assert.deepEqual(unique, ['Line A', 'Line B']);
});
