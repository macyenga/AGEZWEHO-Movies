import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WATCH_HISTORY_STORAGE_KEY,
  MAX_WATCH_HISTORY,
  normalizeHistoryEntry,
  parseStoredWatchHistory,
  recordWatchHistory,
  removeWatchHistoryItem,
  readWatchHistoryFromStorage,
  writeWatchHistoryToStorage,
  formatRelativeWatchTime,
  rankUpNextMovies,
  filterMoviesByMood,
  getAvailableInterpreters,
  pickTonightsMovie,
  shouldFocusGlobalSearch,
} from './watch-experience.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
}

const SAMPLE_MOVIES = [
  { id: 'm1', title: 'Agahinde', uploaded_by: 'Rocky Kimomo', genre: 'Action, Drama', type: 'Movie', language: 'Kinyarwanda', rating: 4.8, views: 5000 },
  { id: 'm2', title: 'The Agent', uploaded_by: 'Rocky Kimomo', genre: 'Action, Thriller', type: 'Movie', language: 'Kinyarwanda', rating: 4.5, views: 3200 },
  { id: 'm3', title: 'Drishyam 2', uploaded_by: 'Sankara HD', genre: 'Thriller, Mystery', type: 'Movie', language: 'Kinyarwanda', rating: 4.9, views: 9000 },
  { id: 'm4', title: 'Lupin', uploaded_by: 'Junior Giti', genre: 'Crime, Thriller', type: 'Series', language: 'Kinyarwanda', rating: 4.6, views: 4100 },
  { id: 'm5', title: 'Funny Kigali', uploaded_by: 'Sankara HD', genre: 'Comedy', type: 'Movie', language: 'Kinyarwanda', rating: 4.0, views: 900 },
  { id: 'm6', title: 'Blood of Youth', uploaded_by: 'B The Great', genre: 'Fantasy, Action', type: 'Series', language: 'Kinyarwanda', rating: 4.7, views: 2500 },
  { id: 'm7', title: 'Baahubali', uploaded_by: 'Rocky Kimomo', genre: 'Action, Fantasy', type: 'Movie', language: 'Kinyarwanda', rating: 4.9, views: 8800 },
];

test('recordWatchHistory deduplicates, increments visitCount, orders newest first, and caps length', () => {
  let list = [];
  list = recordWatchHistory(list, SAMPLE_MOVIES[0], 1000);
  list = recordWatchHistory(list, SAMPLE_MOVIES[1], 2000);
  list = recordWatchHistory(list, SAMPLE_MOVIES[0], 3000);

  assert.equal(list.length, 2);
  assert.equal(list[0].id, 'm1');
  assert.equal(list[0].visitCount, 2);
  assert.equal(list[0].watchedAt, 3000);
  assert.equal(list[0].lastPath, '/watch/m1');
  assert.equal(list[1].id, 'm2');

  for (let i = 0; i < MAX_WATCH_HISTORY + 5; i += 1) {
    list = recordWatchHistory(list, { id: `extra-${i}`, title: `Extra ${i}` }, 4000 + i);
  }
  assert.equal(list.length, MAX_WATCH_HISTORY);
});

test('watch history storage helpers persist, parse safely, and remove items', () => {
  const storage = createMemoryStorage();
  const initial = recordWatchHistory([], SAMPLE_MOVIES[2], 123456);
  writeWatchHistoryToStorage(storage, initial);

  const loaded = readWatchHistoryFromStorage(storage);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, 'm3');
  assert.ok(storage.getItem(WATCH_HISTORY_STORAGE_KEY));

  assert.deepEqual(parseStoredWatchHistory('{broken json'), []);
  assert.equal(normalizeHistoryEntry(null), null);

  const afterRemove = removeWatchHistoryItem(loaded, 'm3');
  assert.equal(afterRemove.length, 0);
});

test('formatRelativeWatchTime handles EN and RW cleanly', () => {
  const now = 1_000_000;
  assert.equal(formatRelativeWatchTime(now - 20_000, now, 'en'), 'Just now');
  assert.equal(formatRelativeWatchTime(now - 20_000, now, 'rw'), 'Ubu nyine');
  assert.equal(formatRelativeWatchTime(now - 5 * 60_000, now, 'en'), '5m ago');
  assert.equal(formatRelativeWatchTime(now - 3 * 3600_000, now, 'en'), '3h ago');
  assert.equal(formatRelativeWatchTime(now - 26 * 3600_000, now, 'en'), 'Yesterday');
  assert.equal(formatRelativeWatchTime(now - 5 * 86400_000, now, 'en'), '5d ago');
});

test('rankUpNextMovies prioritizes same interpreter and overlapping genres with human reasons', () => {
  const ranked = rankUpNextMovies(SAMPLE_MOVIES[0], SAMPLE_MOVIES, { limit: 4 });
  assert.equal(ranked.length, 4);
  assert.ok(ranked.every((m) => m.id !== 'm1'));
  // Both other Rocky Kimomo titles should rank at the top
  assert.equal(ranked[0].uploaded_by, 'Rocky Kimomo');
  assert.equal(ranked[1].uploaded_by, 'Rocky Kimomo');
  assert.match(ranked[0].upNextReason, /Rocky Kimomo/);
  // Next should be genre/action/drama related rather than pure comedy
  assert.notEqual(ranked[2].id, 'm5');
});

test('filterMoviesByMood, getAvailableInterpreters, and pickTonightsMovie filter accurately and avoid repeats', () => {
  const comedies = filterMoviesByMood(SAMPLE_MOVIES, 'comedy');
  assert.deepEqual(comedies.map((m) => m.id), ['m5']);

  const series = filterMoviesByMood(SAMPLE_MOVIES, 'series');
  assert.deepEqual(series.map((m) => m.id), ['m4', 'm6']);

  const interpreters = getAvailableInterpreters(SAMPLE_MOVIES, 3);
  assert.equal(interpreters[0].name, 'Rocky Kimomo');
  assert.equal(interpreters[0].count, 3);

  const firstPick = pickTonightsMovie(SAMPLE_MOVIES, { mood: 'action', interpreter: 'Rocky Kimomo', seed: 0 });
  assert.ok(firstPick);
  const secondPick = pickTonightsMovie(SAMPLE_MOVIES, {
    mood: 'action',
    interpreter: 'Rocky Kimomo',
    excludeIds: [firstPick.id],
    seed: 0,
  });
  assert.ok(secondPick);
  assert.notEqual(secondPick.id, firstPick.id);
});

test('shouldFocusGlobalSearch supports Cmd/Ctrl+K and unmodified slash outside inputs', () => {
  assert.equal(shouldFocusGlobalSearch({ key: 'k', metaKey: true, target: { tagName: 'INPUT' } }), true);
  assert.equal(shouldFocusGlobalSearch({ key: 'k', ctrlKey: true, target: { tagName: 'DIV' } }), true);
  assert.equal(shouldFocusGlobalSearch({ key: '/', target: { tagName: 'BODY' } }), true);
  assert.equal(shouldFocusGlobalSearch({ key: '/', target: { tagName: 'INPUT' } }), false);
  assert.equal(shouldFocusGlobalSearch({ key: '/', target: { tagName: 'TEXTAREA' } }), false);
  assert.equal(shouldFocusGlobalSearch({ key: 'a', target: { tagName: 'BODY' } }), false);
});
