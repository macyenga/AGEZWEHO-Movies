import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UPLOAD_DESTINATIONS,
  PLATFORM_GUIDES,
  evaluateUploadReadiness,
  getUploadGuidanceCopy,
} from './upload-guide.js';

test('UPLOAD_DESTINATIONS exposes all four creator upload paths', () => {
  assert.deepEqual(
    UPLOAD_DESTINATIONS.map((d) => d.href),
    ['/submit', '/submit-game', '/news/submit', '/shop/submit']
  );
  assert.ok(UPLOAD_DESTINATIONS.every((d) => d.labelEn && d.labelRw && d.descEn && d.descRw));
});

test('PLATFORM_GUIDES provides bilingual step-by-step instructions for major hosts and subtitles', () => {
  const ids = PLATFORM_GUIDES.map((g) => g.id);
  assert.deepEqual(ids, ['telegram', 'gdrive', 'youtube', 'mega', 'subtitles']);
  for (const guide of PLATFORM_GUIDES) {
    assert.ok(guide.stepsEn.length >= 3);
    assert.ok(guide.stepsRw.length >= 3);
    assert.ok(guide.exampleUrl.startsWith('https://'));
  }
});

test('evaluateUploadReadiness scores incomplete and complete submissions accurately', () => {
  const empty = evaluateUploadReadiness({});
  assert.equal(empty.score, 0);
  assert.equal(empty.requiredReady, false);
  assert.equal(empty.hasWorkingLink, false);
  assert.equal(empty.completedCount, 0);
  assert.ok(empty.nextTipEn.length > 0);

  const basic = evaluateUploadReadiness({
    title: 'Inception',
    year: '2010',
    watchLinks: [{ label: 'HD', url: 'https://www.youtube.com/watch?v=YoHD9XEInc0' }],
  });
  assert.equal(basic.requiredReady, true);
  assert.equal(basic.hasWorkingLink, true);
  assert.equal(basic.validWatchCount, 1);
  assert.equal(basic.score, 65);

  const invalidLink = evaluateUploadReadiness({
    title: 'Inception',
    year: '2010',
    links: [{ label: 'Broken', url: 'not-a-url' }],
  });
  assert.equal(invalidLink.hasWorkingLink, false);
  assert.equal(invalidLink.validDownloadCount, 0);

  const complete = evaluateUploadReadiness({
    title: 'Inception',
    year: '2010',
    uploadedBy: 'Rocky',
    posterUrl: 'https://example.com/poster.jpg',
    watchLinks: [{ label: 'Stream', url: 'https://youtu.be/YoHD9XEInc0' }],
    links: [{ label: 'Telegram', url: 'https://t.me/demo/42' }],
    subtitles: [{ language: 'Kinyarwanda', url: 'https://example.com/rw.vtt' }],
    momoNumber: '0788123456',
    momoValid: true,
  });
  assert.equal(complete.score, 100);
  assert.equal(complete.completedCount, complete.totalChecks);
  assert.match(complete.nextTipEn, /ready to submit/i);
});

test('getUploadGuidanceCopy returns complete EN and RW copy with accurate monetization figures', () => {
  const en = getUploadGuidanceCopy('en');
  const rw = getUploadGuidanceCopy('rw');
  assert.ok(en.ctaSubtitle.includes('50%'));
  assert.ok(en.ctaSubtitle.includes('250 RWF'));
  assert.ok(en.ctaSubtitle.includes('70%'));
  assert.ok(rw.ctaSubtitle.includes('50%'));
  assert.ok(rw.ctaSubtitle.includes('250 RWF'));
  assert.equal(en.ctaSteps.length, 3);
  assert.equal(rw.ctaSteps.length, 3);
  assert.equal(en.faqs.length, 3);
  assert.equal(rw.faqs.length, 3);
});
