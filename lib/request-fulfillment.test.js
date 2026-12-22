import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFulfillUploadUrl,
  buildRequestShareUrl,
  getRequestFundingProgress,
  rankRequests,
  filterRequestsAdvanced,
  getTopOpenRequestsForUpload,
  findMatchingOpenRequest,
  computeRequestStats,
  attachPendingUploadStatusToRequests,
  serializeUploadDraft,
  parseUploadDraft,
} from './request-fulfillment.js';

const SAMPLE_REQUESTS = [
  {
    id: 'r1',
    title: 'KGF Chapter 3',
    type: 'Movie',
    year: '2026',
    language: 'Kinyarwanda',
    votes: 12,
    donation_total: 2500,
    donation_goal: 5000,
    note: 'Rocky Kimomo version please',
    fulfilled: false,
    created_at: '2026-12-01T10:00:00Z',
  },
  {
    id: 'r2',
    title: 'Solo Leveling',
    type: 'Anime',
    year: '2024',
    language: 'Japanese / Kinyarwanda',
    votes: 30,
    donation_total: 0,
    donation_goal: 5000,
    note: '',
    fulfilled: false,
    created_at: '2026-12-10T10:00:00Z',
  },
  {
    id: 'r3',
    title: 'Dune Part Two',
    type: 'Movie',
    year: '2024',
    language: 'English',
    votes: 20,
    donation_total: 5000,
    donation_goal: 5000,
    note: 'HD link',
    fulfilled: true,
    matched_movie_id: 'm-dune',
    created_at: '2026-11-20T10:00:00Z',
  },
];

test('buildFulfillUploadUrl and buildRequestShareUrl encode safe query params', () => {
  const url = buildFulfillUploadUrl({
    id: 'req-42',
    title: 'KGF Chapter 3',
    year: '2026',
    type: 'movie',
    language: 'Kinyarwanda',
    poster_url: 'https://example.com/poster.jpg',
    note: 'Rocky Kimomo',
  });
  assert.ok(url.startsWith('/submit?'));
  assert.ok(url.includes('request_id=req-42'));
  assert.ok(url.includes('title=KGF+Chapter+3'));
  assert.ok(url.includes('type=Movie'));
  assert.ok(url.includes('poster=https%3A%2F%2Fexample.com%2Fposter.jpg'));

  const badPosterUrl = buildFulfillUploadUrl({ title: 'Demo', poster_url: 'javascript:alert(1)' });
  assert.ok(!badPosterUrl.includes('javascript'));

  assert.equal(
    buildRequestShareUrl({ title: 'Solo Leveling' }, 'https://agasobanuye.rw/'),
    'https://agasobanuye.rw/requests?q=Solo+Leveling'
  );
});

test('rankRequests and getTopOpenRequestsForUpload prioritize real votes and MoMo boost', () => {
  const byWanted = rankRequests(SAMPLE_REQUESTS, 'wanted');
  assert.equal(byWanted[0].id, 'r3'); // 20 + 100 = 120 demand
  assert.equal(byWanted[1].id, 'r1'); // 12 + 50 = 62 demand
  assert.equal(byWanted[2].id, 'r2'); // 30 + 0 = 30 demand

  const byVotes = rankRequests(SAMPLE_REQUESTS, 'votes');
  assert.equal(byVotes[0].id, 'r2');

  const byBoosted = rankRequests(SAMPLE_REQUESTS, 'boosted');
  assert.equal(byBoosted[0].id, 'r3');
  assert.equal(byBoosted[1].id, 'r1');

  const topOpen = getTopOpenRequestsForUpload(SAMPLE_REQUESTS, 4);
  assert.deepEqual(
    topOpen.map((r) => r.id),
    ['r1', 'r2']
  );
});

test('filterRequestsAdvanced filters by status, type, demand chips, and query', () => {
  assert.deepEqual(
    filterRequestsAdvanced(SAMPLE_REQUESTS, { statusFilter: 'open' }).map((r) => r.id),
    ['r1', 'r2']
  );
  assert.deepEqual(
    filterRequestsAdvanced(SAMPLE_REQUESTS, { statusFilter: 'fulfilled' }).map((r) => r.id),
    ['r3']
  );
  assert.deepEqual(
    filterRequestsAdvanced(SAMPLE_REQUESTS, { statusFilter: 'open', demandFilter: 'boosted' }).map((r) => r.id),
    ['r1']
  );
  assert.deepEqual(
    filterRequestsAdvanced(SAMPLE_REQUESTS, { statusFilter: 'open', demandFilter: 'noted' }).map((r) => r.id),
    ['r1']
  );
  assert.deepEqual(
    filterRequestsAdvanced(SAMPLE_REQUESTS, { statusFilter: 'open', query: 'solo' }).map((r) => r.id),
    ['r2']
  );
});

test('findMatchingOpenRequest matches normalized titles cleanly and ignores fulfilled requests', () => {
  assert.equal(findMatchingOpenRequest(SAMPLE_REQUESTS, 'kgf: chapter 3', 'Movie')?.id, 'r1');
  assert.equal(findMatchingOpenRequest(SAMPLE_REQUESTS, 'Dune Part Two', 'Movie'), null);
  assert.equal(findMatchingOpenRequest(SAMPLE_REQUESTS, 'Unknown Film', 'Movie'), null);
});

test('getRequestFundingProgress, computeRequestStats, and pending upload detection compute real metrics', () => {
  assert.deepEqual(getRequestFundingProgress(SAMPLE_REQUESTS[0]), {
    funded: 2500,
    goal: 5000,
    pct: 50,
    hasBoost: true,
    goalReached: false,
  });

  const enriched = attachPendingUploadStatusToRequests(SAMPLE_REQUESTS, [
    { id: 'pending-1', title: 'Solo Leveling' },
  ]);
  assert.equal(enriched[0].pending_upload, false);
  assert.equal(enriched[1].pending_upload, true);
  assert.equal(enriched[2].pending_upload, false);

  const stats = computeRequestStats(enriched);
  assert.deepEqual(stats, {
    pendingCount: 2,
    fulfilledCount: 1,
    pendingUploadCount: 1,
    totalVotes: 62,
    totalBoostedRwf: 7500,
  });
});

test('serializeUploadDraft and parseUploadDraft persist valid drafts and ignore empty/malformed payloads', () => {
  assert.equal(serializeUploadDraft({ form: { title: '' }, links: [] }), '');
  assert.equal(parseUploadDraft('{bad-json'), null);

  const raw = serializeUploadDraft({
    form: { title: 'KGF Chapter 3', year: '2026', uploaded_by: 'Rocky' },
    watchLinks: [{ label: 'HD', url: 'https://youtu.be/abc123' }],
    requestId: 'r1',
  });
  const restored = parseUploadDraft(raw);
  assert.ok(restored);
  assert.equal(restored.form.title, 'KGF Chapter 3');
  assert.equal(restored.requestId, 'r1');
  assert.equal(restored.watchLinks.length, 1);
});
