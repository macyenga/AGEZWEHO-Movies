import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INTERPRETER_RATINGS_STORAGE_KEY,
  resolveInterpreterRatingKey,
  parseStoredInterpreterRatings,
  readInterpreterRatingsFromStorage,
  writeInterpreterRatingsToStorage,
  setInterpreterRatingInMap,
  calculateInterpreterRatingSummary,
  buildSocialDiscussionPrompt,
} from './interpreter-ratings.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
}

test('resolveInterpreterRatingKey normalizes aliases to canonical interpreter slug', () => {
  assert.equal(resolveInterpreterRatingKey('Rocky Kirabiranya'), 'rocky-kimomo');
  assert.equal(resolveInterpreterRatingKey('Sankara'), 'sankara');
  assert.equal(resolveInterpreterRatingKey('DJ Moise RW'), 'dj-moise-rw');
  assert.equal(resolveInterpreterRatingKey('   '), '');
});

test('setInterpreterRatingInMap stores, updates, and clears ratings safely', () => {
  const map1 = setInterpreterRatingInMap({}, 'Rocky Kimomo', 5, 1000);
  assert.deepEqual(map1['rocky-kimomo'], { stars: 5, updatedAt: 1000 });

  const map2 = setInterpreterRatingInMap(map1, 'Rocky Kirabiranya', 4, 2000);
  assert.deepEqual(map2['rocky-kimomo'], { stars: 4, updatedAt: 2000 });

  const map3 = setInterpreterRatingInMap(map2, 'Rocky Kimomo', 0);
  assert.equal(map3['rocky-kimomo'], undefined);
});

test('storage helpers parse malformed JSON safely and round-trip valid maps', () => {
  const storage = createMemoryStorage();
  storage.setItem(INTERPRETER_RATINGS_STORAGE_KEY, '{broken');
  assert.deepEqual(readInterpreterRatingsFromStorage(storage), {});

  const data = setInterpreterRatingInMap({}, 'DJ Moise RW', 5, 1234);
  writeInterpreterRatingsToStorage(storage, data);
  assert.deepEqual(readInterpreterRatingsFromStorage(storage), data);

  assert.deepEqual(parseStoredInterpreterRatings('{"sankara": 9}'), {});
});

test('calculateInterpreterRatingSummary merges catalog baseline and user stars without fake counts', () => {
  assert.deepEqual(calculateInterpreterRatingSummary({}), {
    average: 0,
    count: 0,
    userStars: 0,
    baseline: null,
  });

  const userOnly = calculateInterpreterRatingSummary({ userStars: 5 });
  assert.equal(userOnly.average, 5);
  assert.equal(userOnly.count, 1);

  const combined = calculateInterpreterRatingSummary({ baseRating: 8.0, userStars: 5 });
  assert.equal(combined.baseline, 4);
  assert.equal(combined.average, 4.5);
  assert.equal(combined.count, 2);
});

test('buildSocialDiscussionPrompt formats movie title, interpreter, comment, and URL cleanly', () => {
  const prompt = buildSocialDiscussionPrompt({
    movieTitle: 'Agahinde',
    interpreterName: 'Rocky Kimomo',
    comment: 'Uyu musobanuzi yakoze neza cyane!',
    pageUrl: 'https://agasobanuye.rw/movies/agahinde',
  });
  assert.ok(prompt.includes('Agahinde (Rocky Kimomo)'));
  assert.ok(prompt.includes('Uyu musobanuzi yakoze neza cyane!'));
  assert.ok(prompt.includes('https://agasobanuye.rw/movies/agahinde'));
});
