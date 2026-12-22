import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INTERPRETER_HUBS,
  normalizeSearchTokens,
  buildMovieSearchHaystack,
  movieMatchesSearchQuery,
  getInterpreterBySlug,
  movieMatchesInterpreter,
  getInterpreterCatalog,
  buildInterpreterSeoMetadata,
  slugifyInterpreterName,
  getInterpreterInitials,
  buildInterpreterDirectory,
  resolveInterpreterProfile,
  sortInterpreters,
  filterInterpreters,
  computeInterpreterDirectoryStats,
  collectPendingCountsByInterpreter,
} from './interpreters.js';

const MOCK_MOVIES = [
  {
    id: 'agahinde-rocky',
    title: 'Agahinde',
    year: '2025',
    type: 'Movie',
    genre: 'Drama, Action',
    language: 'Kinyarwanda',
    uploaded_by: 'Rocky Kimomo',
    views: 92000,
    rating: 8.8,
    created_at: '2026-01-10T10:00:00Z',
    trailer_url: 'https://www.youtube.com/watch?v=test1',
    overview: 'Inkuru ya Agahinde yasobanuwe na Rocky Kimomo.',
    platforms: ['YouTube'],
  },
  {
    id: 'drishyam-2',
    title: 'Drishyam 2',
    year: '2022',
    type: 'Movie',
    genre: 'Thriller, Crime, Mystery',
    language: 'Hindi / Kinyarwanda',
    uploaded_by: 'Sankara HD',
    views: 118000,
    rating: 9.1,
    created_at: '2026-02-12T10:00:00Z',
    overview: 'Georgekutty protects his family in a gripping investigation.',
    platforms: ['Amazon Prime Video'],
  },
  {
    id: 'lupin-netflix',
    title: 'Lupin',
    year: '2026',
    type: 'Series',
    genre: 'Crime, Mystery',
    language: 'French / Kinyarwanda',
    uploaded_by: 'Junior Giti',
    views: 74000,
    rating: 8.1,
    created_at: '2026-03-01T10:00:00Z',
    overview: 'Master thief Assane Diop inspires Paris heists.',
    platforms: ['Netflix'],
  },
  {
    id: 'agent-kim-reactivated',
    title: 'Agent Kim Reactivated',
    year: '2026',
    type: 'Series',
    genre: 'Drama, Action',
    language: 'Kinyarwanda',
    uploaded_by: 'Agent Kim',
    views: 105000,
    rating: 8.5,
    created_at: '2026-03-05T10:00:00Z',
    overview: 'A veteran covert agent returns for a high-stakes mission.',
    platforms: ['YouTube'],
  },
  {
    id: 'blood-of-youth',
    title: 'The Blood of Youth',
    year: '2026',
    type: 'Series',
    genre: 'Fantasy, Action',
    language: 'Mandarin / Kinyarwanda',
    uploaded_by: 'B The Great',
    views: 61000,
    rating: 8.2,
    created_at: '2026-03-08T10:00:00Z',
    trailer_url: 'https://www.youtube.com/watch?v=test2',
    overview: 'Wuxia martial arts heroes journey across the martial world.',
    platforms: ['YouTube'],
  },
  {
    id: 'kigali-shadow-1',
    title: 'Kigali Shadow',
    year: '2026',
    type: 'Movie',
    genre: 'Action, Thriller',
    language: 'Kinyarwanda',
    uploaded_by: 'DJ Moise RW',
    views: 150000,
    rating: 9.0,
    created_at: '2026-04-01T10:00:00Z',
    overview: 'Community interpreter breakout upload.',
    platforms: ['YouTube'],
  },
  {
    id: 'kigali-shadow-2',
    title: 'Kigali Shadow 2',
    year: '2026',
    type: 'Movie',
    genre: 'Action',
    language: 'Kinyarwanda',
    uploaded_by: 'DJ Moise RW',
    views: 45000,
    rating: 8.4,
    created_at: '2026-04-15T10:00:00Z',
    overview: 'Second breakout upload from DJ Moise RW.',
    platforms: ['YouTube'],
  },
];

test('INTERPRETER_HUBS defines SEO-compliant titles (30-60 chars) and descriptions (120-160 chars)', () => {
  assert.ok(INTERPRETER_HUBS.length >= 6);
  for (const hub of INTERPRETER_HUBS) {
    assert.ok(hub.slug.length > 0);
    assert.ok(
      hub.seoTitle.length >= 30 && hub.seoTitle.length <= 60,
      `${hub.slug} seoTitle length ${hub.seoTitle.length} must be 30-60`
    );
    assert.ok(
      hub.seoDescription.length >= 120 && hub.seoDescription.length <= 160,
      `${hub.slug} seoDescription length ${hub.seoDescription.length} must be 120-160`
    );
  }
});

test('normalizeSearchTokens maps Rwanda Agasobanuye aliases and strips boilerplate noise', () => {
  assert.deepEqual(normalizeSearchTokens('film agasobanuye by rocky kirabiranya'), ['rocky']);
  assert.deepEqual(normalizeSearchTokens('agasobanuye gashya 2026 netflix'), ['2026', 'netflix']);
  assert.deepEqual(normalizeSearchTokens('agasobanuye by sankara 2026'), ['sankara', '2026']);
  assert.deepEqual(normalizeSearchTokens('agasobanuye store'), []);
});

test('movieMatchesSearchQuery matches Rwanda top queries against interpreter, alias, platform, and trailer fields', () => {
  assert.equal(movieMatchesSearchQuery(MOCK_MOVIES[0], 'film agasobanuye by rocky kirabiranya'), true);
  assert.equal(movieMatchesSearchQuery(MOCK_MOVIES[0], 'agahinde agasobanuye na rocky'), true);
  assert.equal(movieMatchesSearchQuery(MOCK_MOVIES[1], 'agasobanuye by sankara'), true);
  assert.equal(movieMatchesSearchQuery(MOCK_MOVIES[1], 'drishyam 2'), true);
  assert.equal(movieMatchesSearchQuery(MOCK_MOVIES[2], 'junior giti agasobanuye'), true);
  assert.equal(movieMatchesSearchQuery(MOCK_MOVIES[2], 'agasobanuye gashya 2026 netflix'), true);
  assert.equal(movieMatchesSearchQuery(MOCK_MOVIES[3], 'agasobanuye agent kim'), true);
  assert.equal(movieMatchesSearchQuery(MOCK_MOVIES[4], 'agasobanuye by b the great 2026 trailer'), true);
  assert.equal(movieMatchesSearchQuery(MOCK_MOVIES[4], 'sword'), true);
  assert.equal(movieMatchesSearchQuery(MOCK_MOVIES[1], 'kubuntu software'), false);
});

test('getInterpreterBySlug and getInterpreterCatalog filter and sort hub movies by views descending', () => {
  const rocky = getInterpreterBySlug('rocky-kimomo');
  assert.equal(rocky?.name, 'Rocky Kimomo');
  assert.equal(getInterpreterBySlug('nonexistent'), null);

  assert.equal(movieMatchesInterpreter(MOCK_MOVIES[0], 'rocky-kimomo'), true);
  assert.equal(movieMatchesInterpreter(MOCK_MOVIES[1], 'rocky-kimomo'), false);

  const gashyaCatalog = getInterpreterCatalog(MOCK_MOVIES, 'agasobanuye-gashya-2026');
  assert.equal(gashyaCatalog.length, 6);
  assert.equal(gashyaCatalog[0].id, 'kigali-shadow-1');
  assert.equal(gashyaCatalog[1].id, 'drishyam-2');
});

test('buildMovieSearchHaystack enriches records cleanly', () => {
  const hay = buildMovieSearchHaystack(MOCK_MOVIES[0]);
  assert.ok(hay.includes('kirabiranya'));
  assert.ok(hay.includes('trailer'));
});

test('buildInterpreterSeoMetadata builds ProfilePage/CollectionPage, ItemList, BreadcrumbList, and FAQPage schemas', () => {
  const sankara = resolveInterpreterProfile(MOCK_MOVIES, 'sankara');
  const seo = buildInterpreterSeoMetadata(sankara, [MOCK_MOVIES[1]], 'https://agasobanuye.rw');
  assert.equal(seo.canonical, 'https://agasobanuye.rw/interpreters/sankara');
  assert.equal(seo.jsonLd.some((entry) => entry['@type'] === 'ProfilePage'), true);
  assert.equal(seo.jsonLd.some((entry) => entry['@type'] === 'ItemList'), true);
  assert.equal(seo.jsonLd.some((entry) => entry['@type'] === 'FAQPage'), true);
  assert.equal(seo.jsonLd[1].itemListElement[0].url, 'https://agasobanuye.rw/movies/drishyam-2');
});

test('slugifyInterpreterName resolves featured aliases and generates clean slugs for new uploaders', () => {
  assert.equal(slugifyInterpreterName('Rocky Kirabiranya'), 'rocky-kimomo');
  assert.equal(slugifyInterpreterName('Sankara'), 'sankara');
  assert.equal(slugifyInterpreterName('DJ Moise RW'), 'dj-moise-rw');
  assert.equal(slugifyInterpreterName('  Café Cinema! '), 'cafe-cinema');
  assert.equal(getInterpreterInitials('DJ Moise RW'), 'DM');
  assert.equal(getInterpreterInitials('Sankara'), 'SA');
});

test('buildInterpreterDirectory dynamically creates profiles for new uploaders and ranks them by fame', () => {
  const directory = buildInterpreterDirectory(MOCK_MOVIES);
  const moise = directory.find((p) => p.slug === 'dj-moise-rw');
  assert.ok(moise, 'community uploader should automatically receive a profile');
  assert.equal(moise.isCommunity, true);
  assert.equal(moise.movieCount, 2);
  assert.equal(moise.totalViews, 195000);
  assert.equal(moise.avgRating, 8.7);
  assert.equal(moise.rank, 1, 'high-view community uploader should outrank lower-view hubs');
  assert.equal(moise.fameTier, 'Legend');

  const resolved = resolveInterpreterProfile(MOCK_MOVIES, 'dj-moise-rw');
  assert.equal(resolved?.name, 'DJ Moise RW');
  assert.equal(resolved?.movies.length, 2);
});

test('sortInterpreters, filterInterpreters, and computeInterpreterDirectoryStats work accurately', () => {
  const directory = buildInterpreterDirectory(MOCK_MOVIES);
  const byViews = sortInterpreters(directory, 'views');
  assert.equal(byViews[0].slug, 'dj-moise-rw');

  const byTitles = sortInterpreters(directory, 'titles');
  assert.equal(byTitles[0].slug, 'dj-moise-rw');

  const byRating = sortInterpreters(directory, 'rating');
  assert.equal(byRating[0].slug, 'sankara');

  const byNewest = sortInterpreters(directory, 'newest');
  assert.equal(byNewest[0].slug, 'dj-moise-rw');

  const communityOnly = filterInterpreters(directory, { tier: 'community' });
  assert.equal(communityOnly.length, 1);
  assert.equal(communityOnly[0].slug, 'dj-moise-rw');

  const searched = filterInterpreters(directory, { query: 'moise' });
  assert.equal(searched.length, 1);

  const stats = computeInterpreterDirectoryStats(directory);
  assert.equal(stats.totalInterpreters, 6);
  assert.equal(stats.featuredCount, 5);
  assert.equal(stats.communityCount, 1);
  assert.equal(stats.totalTitles, 7);
});

test('collectPendingCountsByInterpreter maps aliases and deduplicates per movie', () => {
  const counts = collectPendingCountsByInterpreter([
    { id: 'p1', uploaded_by: 'Rocky Kirabiranya', interpreter: 'Rocky' },
    { id: 'p2', uploaded_by: 'Rocky Kimomo' },
    { id: 'p3', uploaded_by: 'New Voice RW' },
  ]);
  assert.equal(counts['rocky-kimomo'], 2);
  assert.equal(counts['new-voice-rw'], 1);
});
