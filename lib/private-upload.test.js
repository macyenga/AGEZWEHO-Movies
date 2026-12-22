import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCreatorUnlockProjection,
  evaluatePrivateReadiness,
  getPrivateOverviewTemplate,
  serializePrivateDraft,
  parsePrivateDraft,
  moveArrayItem,
} from './private-upload.js';

test('calculateCreatorUnlockProjection computes 70% creator share and minimum payout unlocks', () => {
  const proj = calculateCreatorUnlockProjection(1000, true);
  assert.equal(proj.price, 1000);
  assert.equal(proj.sharePct, 70);
  assert.equal(proj.perUnlockRwf, 700);
  assert.equal(proj.platformFeeRwf, 300);
  assert.equal(proj.projected10, 7000);
  assert.equal(proj.unlocksForMinPayout, Math.ceil(proj.minPayoutRwf / 700));

  const free = calculateCreatorUnlockProjection(1000, false);
  assert.equal(free.price, 0);
  assert.equal(free.perUnlockRwf, 0);
  assert.equal(free.unlocksForMinPayout, 0);
});

test('evaluatePrivateReadiness scores incomplete and complete submissions accurately', () => {
  const empty = evaluatePrivateReadiness({}, []);
  assert.equal(empty.readyToSubmit, false);
  assert.equal(empty.score, 0);

  const readyMinimal = evaluatePrivateReadiness(
    {
      title: 'VIP Dub Session',
      category: 'Action',
      video_url: 'https://example.com/private.mp4',
      premium: true,
    },
    []
  );
  assert.equal(readyMinimal.readyToSubmit, true);
  assert.equal(readyMinimal.score, 65);

  const complete = evaluatePrivateReadiness(
    {
      title: 'VIP Dub Session',
      category: 'Action',
      video_url: 'https://example.com/private.mp4',
      cover_url: 'https://images.unsplash.com/photo-123',
      overview: 'Full behind-the-scenes dubbing session in crisp HD quality.',
      premium: true,
      uploader_momo_number: '0788123456',
    },
    [{ label: 'Google Drive', url: 'https://drive.google.com/file/d/abc/view' }]
  );
  assert.equal(complete.readyToSubmit, true);
  assert.equal(complete.score, 100);
  assert.equal(complete.validLinksCount, 1);
});

test('serializePrivateDraft and parsePrivateDraft handle empty, valid, and malformed data safely', () => {
  assert.equal(serializePrivateDraft({ form: {}, links: [] }), null);
  assert.equal(parsePrivateDraft('{bad json'), null);

  const raw = serializePrivateDraft({
    form: {
      title: 'Secret Lesson',
      type: 'Course',
      category: 'Drama',
      price: 2000,
      premium: true,
      video_url: 'https://vimeo.com/123456',
    },
    links: [{ label: 'Drive', info: '2 GB', url: 'https://drive.google.com/x' }],
  });
  const parsed = parsePrivateDraft(raw);
  assert.equal(parsed?.form.title, 'Secret Lesson');
  assert.equal(parsed?.form.type, 'Course');
  assert.equal(parsed?.form.price, 2000);
  assert.equal(parsed?.links.length, 1);
});

test('getPrivateOverviewTemplate and moveArrayItem behave cleanly', () => {
  assert.ok(getPrivateOverviewTemplate('Course').includes('tutorial'));
  assert.ok(getPrivateOverviewTemplate('Unknown').length > 20);
  assert.deepEqual(moveArrayItem(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
  assert.deepEqual(moveArrayItem(['a', 'b'], 0, 5), ['a', 'b']);
});
