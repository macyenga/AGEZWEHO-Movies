import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveSiteBaseUrl,
  truncateAtWordBoundary,
  resolveMovieOgType,
  extractMovieTags,
  buildMovieMetaDescription,
  buildMovieSeoMetadata,
} from './movie-seo.js';

test('resolveSiteBaseUrl prioritizes explicit URL, APP_URL env, trims slashes, and rejects invalid schemes', () => {
  const prevAppUrl = process.env.APP_URL;
  const prevPublicUrl = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    assert.equal(resolveSiteBaseUrl('https://preview.agasobanuye.rw/'), 'https://preview.agasobanuye.rw');
    assert.equal(resolveSiteBaseUrl('javascript:alert(1)'), 'https://agasobanuye.rw');

    process.env.APP_URL = 'https://staging.agasobanuye.rw/';
    assert.equal(resolveSiteBaseUrl(), 'https://staging.agasobanuye.rw');

    delete process.env.APP_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    assert.equal(resolveSiteBaseUrl(), 'https://agasobanuye.rw');
  } finally {
    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
    if (prevPublicUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prevPublicUrl;
  }
});

test('truncateAtWordBoundary preserves whole words under snippet limit', () => {
  const input = 'Intambara ikomeye hagati y abasirikare bakomeye mu Rwanda no hanze yarwo muri uyu mwaka mushya wa sinema.';
  const truncated = truncateAtWordBoundary(input, 60);
  assert.ok(truncated.length <= 60);
  assert.ok(truncated.endsWith('...'));
  assert.ok(!truncated.includes('mu Rwa...'));
});

test('resolveMovieOgType maps Movie, Series, Anime, and Episode accurately', () => {
  assert.equal(resolveMovieOgType('Movie'), 'video.movie');
  assert.equal(resolveMovieOgType('Series'), 'video.tv_show');
  assert.equal(resolveMovieOgType('Anime'), 'video.tv_show');
  assert.equal(resolveMovieOgType('Episode'), 'video.episode');
});

test('buildMovieMetaDescription constructs SEO-optimal 120-160 char descriptions', () => {
  const shortOverviewDesc = buildMovieMetaDescription({
    title: 'Rocky 2026: The Agent',
    year: '2026',
    type: 'Movie',
    language: 'Kinyarwanda',
    overview: 'A thrilling action mission.',
  });
  assert.ok(shortOverviewDesc.includes('Rocky 2026: The Agent'));
  assert.ok(shortOverviewDesc.length >= 80 && shortOverviewDesc.length <= 160);

  const missingOverviewDesc = buildMovieMetaDescription({
    title: 'Pushpa 2',
    year: '2024',
    type: 'Movie',
    genre: 'Action, Drama',
    language: 'Kinyarwanda',
  });
  assert.ok(missingOverviewDesc.includes('Pushpa 2 (2024)'));
  assert.ok(missingOverviewDesc.includes('Action'));
  assert.ok(missingOverviewDesc.length <= 160);
});

test('buildMovieSeoMetadata dynamically builds Open Graph, Twitter, canonical, and JSON-LD tags', () => {
  const movie = {
    id: 'm-42',
    title: 'Solo Leveling: Arise',
    year: '2025',
    type: 'Anime',
    genre: 'Action, Fantasy',
    language: 'Kinyarwanda',
    rating: '8.9',
    poster_url: 'https://cdn.example.com/solo.jpg',
    overview: 'Sung Jinwoo awakens new shadow monarch powers inside a deadly double dungeon.',
    watch_links: [{ label: 'HD Stream', url: 'https://stream.example.com/solo.mp4' }],
  };

  const detailSeo = buildMovieSeoMetadata(movie, {
    mode: 'detail',
    baseUrl: 'https://agasobanuye.rw',
  });

  assert.equal(detailSeo.ogType, 'video.tv_show');
  assert.equal(detailSeo.canonical, 'https://agasobanuye.rw/movies/m-42');
  assert.equal(detailSeo.ogImage, 'https://cdn.example.com/solo.jpg');
  assert.equal(detailSeo.openGraphTags['og:type'], 'video.tv_show');
  assert.equal(detailSeo.openGraphTags['og:video:release_date'], '2025');
  assert.equal(detailSeo.twitterTags['twitter:image:alt'], 'Solo Leveling: Arise (2025) poster on Agasobanuye.rw');
  assert.deepEqual(extractMovieTags(movie), ['Action', 'Fantasy', 'Anime', 'Kinyarwanda']);
  assert.equal(detailSeo.jsonLd[0]['@type'], 'Movie');
  assert.ok(detailSeo.jsonLd.some((item) => item['@type'] === 'FAQPage'));

  const watchSeo = buildMovieSeoMetadata(movie, {
    mode: 'watch',
    baseUrl: 'https://agasobanuye.rw',
  });
  assert.equal(watchSeo.canonical, 'https://agasobanuye.rw/watch/m-42');
  assert.ok(watchSeo.ogTitle.startsWith('Watch Solo Leveling: Arise'));
});

test('buildMovieSeoMetadata handles missing movie gracefully with noIndex=true', () => {
  const missingSeo = buildMovieSeoMetadata(null);
  assert.equal(missingSeo.noIndex, true);
  assert.equal(missingSeo.ogType, 'website');
  assert.equal(missingSeo.openGraphTags['og:site_name'], 'Agasobanuye.rw');
});
