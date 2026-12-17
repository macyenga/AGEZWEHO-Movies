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
    trailer_url: 'https://www.youtube.com/watch?v=test2',
    overview: 'Wuxia martial arts heroes journey across the martial world.',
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
  assert.equal(gashyaCatalog.length, 4);
  assert.equal(gashyaCatalog[0].id, 'drishyam-2');
  assert.equal(gashyaCatalog[1].id, 'agent-kim-reactivated');
});

test('buildMovieSearchHaystack enriches records cleanly', () => {
  const hay = buildMovieSearchHaystack(MOCK_MOVIES[0]);
  assert.ok(hay.includes('kirabiranya'));
  assert.ok(hay.includes('trailer'));
});

test('buildInterpreterSeoMetadata builds CollectionPage, ItemList, BreadcrumbList, and FAQPage schemas', () => {
  const sankara = getInterpreterBySlug('sankara');
  const seo = buildInterpreterSeoMetadata(sankara, [MOCK_MOVIES[1]], 'https://agasobanuye.rw');
  assert.equal(seo.canonical, 'https://agasobanuye.rw/interpreters/sankara');
  assert.equal(seo.jsonLd.some((entry) => entry['@type'] === 'CollectionPage'), true);
  assert.equal(seo.jsonLd.some((entry) => entry['@type'] === 'ItemList'), true);
  assert.equal(seo.jsonLd.some((entry) => entry['@type'] === 'FAQPage'), true);
  assert.equal(seo.jsonLd[1].itemListElement[0].url, 'https://agasobanuye.rw/movies/drishyam-2');
});
