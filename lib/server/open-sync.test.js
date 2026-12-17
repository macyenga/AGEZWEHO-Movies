import test from 'node:test';
import assert from 'node:assert/strict';
import {
  syncOpenSources,
  getSyncedLiveChannels,
  getSyncedOfficialSubtitles,
  getOpenSyncStatus,
} from './open-sync.js';

function createMockDb(initialTables = {}) {
  const tables = {
    movies: [...(initialTables.movies || [])],
    coming_soon: [...(initialTables.coming_soon || [])],
    news: [...(initialTables.news || [])],
  };

  return {
    tables,
    from(table) {
      return {
        select() {
          const chain = {
            eq() {
              return chain;
            },
            limit() {
              return Promise.resolve({ data: tables[table] || [], error: null });
            },
          };
          return chain;
        },
        insert(rows) {
          if (!tables[table]) tables[table] = [];
          tables[table].push(...rows);
          return Promise.resolve({ data: rows, error: null });
        },
      };
    },
  };
}

test('syncOpenSources updates Agasobanuye news, live channels, and subtitles without adding foreign movies to catalog', async () => {
  delete global.__agasobanuyeOpenSyncState;

  const mockDb = createMockDb({
    movies: [{ id: 'pushpa-2-the-rule', title: 'Pushpa 2: The Rule', status: 'approved' }],
    coming_soon: [{ id: 'kgf-3', title: 'KGF Chapter 3 (Agasobanuye)' }],
    news: [],
  });

  let fetchCalls = 0;
  const mockFetch = async (url) => {
    fetchCalls += 1;
    if (url.includes('iptv-org.github.io')) {
      return {
        ok: true,
        text: async () => `#EXTM3U\n#EXTINF:-1 group-title="Rwanda",Kigali Open Live\nhttps://open-stream.example.org/kigali.m3u8`,
      };
    }
    return {
      ok: true,
      text: async () => `<rss><channel><item><title>Agasobanuye Rocky 2026 Cinema Update</title><link>https://www.igihe.com/news-1</link><description>Latest Agasobanuye story</description></item></channel></rss>`,
    };
  };

  const mockSubtitleSearch = async ({ query }) => [
    {
      id: `sub-${query.toLowerCase().replace(/\s+/g, '-')}`,
      movieName: query,
      releaseName: `${query}.2024.WEB.SRT`,
      languageName: 'English',
      downloadUrl: 'https://dl.opensubtitles.org/en/download/subencoding-utf8/file/12345',
      addedAt: '2026-12-16',
      downloadsCount: 4200,
    },
  ];

  const t0 = 1_700_000_000_000;
  const firstRun = await syncOpenSources({
    scope: 'all',
    force: true,
    bypassCooldown: true,
    fetchFn: mockFetch,
    subtitleSearchFn: mockSubtitleSearch,
    db: mockDb,
    nowMs: t0,
  });

  assert.equal(firstRun.skipped, false);
  // Strictly preserves Agasobanuye movies and coming_soon without fetching external movies
  assert.equal(mockDb.tables.movies.length, 1);
  assert.equal(mockDb.tables.coming_soon.length, 1);

  assert.ok(mockDb.tables.news.some((n) => n.title === 'Agasobanuye Rocky 2026 Cinema Update'));
  assert.ok(getSyncedLiveChannels().some((ch) => ch.label === 'Kigali Open Live'));
  assert.ok(getSyncedOfficialSubtitles().some((s) => s.matchedMovieId === 'pushpa-2-the-rule'));

  const callsAfterFirst = fetchCalls;

  // Immediate second run within TTL should be skipped without extra upstream fetches
  const secondRun = await syncOpenSources({
    scope: 'all',
    fetchFn: mockFetch,
    subtitleSearchFn: mockSubtitleSearch,
    db: mockDb,
    nowMs: t0 + 10_000,
  });
  assert.equal(secondRun.skipped, true);
  assert.equal(secondRun.reason, 'fresh');
  assert.equal(fetchCalls, callsAfterFirst);
  assert.ok(getOpenSyncStatus().syncedAt);
});

test('syncOpenSources degrades gracefully when upstream feeds fail', async () => {
  delete global.__agasobanuyeOpenSyncState;
  const mockDb = createMockDb();
  const failingFetch = async () => {
    throw new Error('Network disabled');
  };
  const failingSubtitleSearch = async () => {
    throw new Error('OpenSubtitles offline');
  };

  const res = await syncOpenSources({
    scope: 'all',
    force: true,
    bypassCooldown: true,
    fetchFn: failingFetch,
    subtitleSearchFn: failingSubtitleSearch,
    db: mockDb,
  });

  assert.equal(res.skipped, false);
  assert.equal(res.sources.rssNews.ok, false);
  assert.equal(res.sources.openSubtitles.ok, false);
  assert.ok(getSyncedLiveChannels().length >= 9);
});
