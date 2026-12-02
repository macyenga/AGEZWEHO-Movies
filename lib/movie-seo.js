import { buildMovieFaqJsonLd } from './editorial.js';

export const DEFAULT_SITE_URL = 'https://agasobanuye.rw';
export const SITE_NAME = 'Agasobanuye.rw';
export const DEFAULT_OG_IMAGE_PATH = '/og-image.svg';

/**
 * Resolves the canonical base URL using explicit override, APP_URL (SSR),
 * NEXT_PUBLIC_SITE_URL, or the production domain fallback.
 */
export function resolveSiteBaseUrl(explicitBaseUrl) {
  const candidate =
    explicitBaseUrl ||
    (typeof process !== 'undefined' && (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL)) ||
    DEFAULT_SITE_URL;

  const trimmed = String(candidate || DEFAULT_SITE_URL).trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return DEFAULT_SITE_URL;
}

/**
 * Truncates text cleanly on a word boundary to fit search engine snippet limits.
 */
export function truncateAtWordBoundary(text, maxLength = 158) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= maxLength) return clean;

  const slice = clean.slice(0, Math.max(1, maxLength - 3));
  const lastSpace = slice.lastIndexOf(' ');
  const cutoff = lastSpace > Math.floor(maxLength * 0.55) ? slice.slice(0, lastSpace) : slice;
  return `${cutoff.replace(/[,:;.\-–—]+$/, '').trim()}...`;
}

/**
 * Maps catalog media type to the appropriate Open Graph video object type.
 */
export function resolveMovieOgType(type) {
  const normalized = String(type || '').trim().toLowerCase();
  if (normalized === 'series' || normalized === 'tv' || normalized === 'anime') {
    return 'video.tv_show';
  }
  if (normalized === 'episode') {
    return 'video.episode';
  }
  return 'video.movie';
}

/**
 * Splits a comma-separated genre string into clean tag items for og:video:tag.
 */
export function extractMovieTags(movie) {
  const tags = [];
  const seen = new Set();
  const addTag = (raw) => {
    const val = String(raw || '').trim();
    if (!val) return;
    const key = val.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    tags.push(val);
  };

  if (movie?.genre) {
    String(movie.genre)
      .split(',')
      .forEach(addTag);
  }
  if (movie?.type) addTag(movie.type);
  if (movie?.language) addTag(movie.language);
  return tags.slice(0, 8);
}

/**
 * Resolves a safe absolute Open Graph image URL for a movie or falls back to the branded card.
 */
export function resolveMovieOgImage(movie, baseUrl = DEFAULT_SITE_URL) {
  const resolvedBase = resolveSiteBaseUrl(baseUrl);
  const raw = String(movie?.poster_url || movie?.thumbnail_url || '').trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('/')) return `${resolvedBase}${raw}`;
  return `${resolvedBase}${DEFAULT_OG_IMAGE_PATH}`;
}

/**
 * Builds a concise, compelling 120-160 character meta description tailored
 * to the movie's title, year, genres, language, and overview.
 */
export function buildMovieMetaDescription(movie, { mode = 'detail' } = {}) {
  if (!movie || !movie.title) {
    return `Stream, discover, and download Kinyarwanda-translated movies, series, and anime with multi-language subtitles on ${SITE_NAME}.`;
  }

  const title = String(movie.title).trim();
  const year = movie.year ? ` (${String(movie.year).trim()})` : '';
  const lang = String(movie.language || 'Kinyarwanda').trim();
  const primaryGenre = String(movie.genre || '')
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean)[0];
  const mediaNoun =
    String(movie.type || '').toLowerCase() === 'series'
      ? 'series'
      : String(movie.type || '').toLowerCase() === 'anime'
      ? 'anime'
      : 'movie';
  const overview = String(movie.overview || '').replace(/\s+/g, ' ').trim();

  const ctaTail =
    mode === 'watch'
      ? `Stream ${title}${year} online in ${lang} with subtitles on ${SITE_NAME}.`
      : `Watch ${title}${year} in ${lang}, explore subtitles, and stream on ${SITE_NAME}.`;

  if (overview.length >= 115) {
    return truncateAtWordBoundary(overview, 158);
  }

  if (overview.length > 0) {
    const combined = `${overview.replace(/[.!?]+$/, '')}. ${ctaTail}`;
    if (combined.length >= 115 && combined.length <= 160) {
      return combined;
    }
    if (combined.length > 160) {
      return truncateAtWordBoundary(combined, 158);
    }
    return combined;
  }

  const descriptor = primaryGenre ? `${primaryGenre} ${mediaNoun}` : mediaNoun;
  const generated =
    mode === 'watch'
      ? `Stream ${title}${year} (${descriptor}) online in ${lang} with instant playback, subtitles, and HD mirrors on ${SITE_NAME}.`
      : `Watch and download ${title}${year} — a ${descriptor} in ${lang} with official subtitles, trailer, and reviews on ${SITE_NAME}.`;

  return truncateAtWordBoundary(generated, 158);
}

/**
 * Builds dynamic Open Graph + Twitter tag maps and structured metadata
 * for individual movie detail (`/movies/[id]`) or theater (`/watch/[id]`) pages.
 */
export function buildMovieSeoMetadata(movie, { mode = 'detail', baseUrl } = {}) {
  const resolvedBase = resolveSiteBaseUrl(baseUrl);

  if (!movie || !movie.id) {
    const fallbackTitle = mode === 'watch' ? 'Watch — Title Not Found' : 'Title Not Found';
    const fallbackDesc = buildMovieMetaDescription(null, { mode });
    const fallbackImg = `${resolvedBase}${DEFAULT_OG_IMAGE_PATH}`;
    return {
      title: fallbackTitle,
      fullTitle: `${fallbackTitle} — ${SITE_NAME}`,
      description: fallbackDesc,
      keywords: 'agasobanuye, movies, kinyarwanda subtitles, Rwanda streaming',
      ogTitle: `${fallbackTitle} — ${SITE_NAME}`,
      ogDescription: fallbackDesc,
      ogImage: fallbackImg,
      ogImageAlt: `${SITE_NAME} Cinema Showcase`,
      ogType: 'website',
      canonical: resolvedBase,
      videoReleaseDate: null,
      videoTags: [],
      noIndex: true,
      openGraphTags: {
        'og:type': 'website',
        'og:site_name': SITE_NAME,
        'og:title': `${fallbackTitle} — ${SITE_NAME}`,
        'og:description': fallbackDesc,
        'og:image': fallbackImg,
        'og:url': resolvedBase,
      },
      twitterTags: {
        'twitter:card': 'summary_large_image',
        'twitter:title': `${fallbackTitle} — ${SITE_NAME}`,
        'twitter:description': fallbackDesc,
        'twitter:image': fallbackImg,
      },
      jsonLd: [],
    };
  }

  const cleanTitle = String(movie.title || 'Untitled').trim();
  const yearStr = movie.year ? String(movie.year).trim() : '';
  const pathSegment = mode === 'watch' ? 'watch' : 'movies';
  const canonical = `${resolvedBase}/${pathSegment}/${movie.id}`;

  // Concise page title (SEOHead appends ` — Agasobanuye.rw` when not already present)
  const shortTitle =
    mode === 'watch'
      ? `Watch ${cleanTitle}${yearStr ? ` (${yearStr})` : ''}`
      : `${cleanTitle}${yearStr ? ` (${yearStr})` : ''} — Agasobanuye`;
  const fullTitle = `${shortTitle} — ${SITE_NAME}`;

  const description = buildMovieMetaDescription(movie, { mode });
  const ogTitle =
    mode === 'watch'
      ? `Watch ${cleanTitle}${yearStr ? ` (${yearStr})` : ''} | ${SITE_NAME}`
      : `${cleanTitle}${yearStr ? ` (${yearStr})` : ''} | ${SITE_NAME}`;
  const ogDescription = description;
  const ogImage = resolveMovieOgImage(movie, resolvedBase);
  const ogImageAlt = `${cleanTitle}${yearStr ? ` (${yearStr})` : ''} poster on ${SITE_NAME}`;
  const ogType = resolveMovieOgType(movie.type);
  const videoTags = extractMovieTags(movie);
  const videoReleaseDate = /^\d{4}$/.test(yearStr) ? yearStr : null;

  const keywords = [
    `${cleanTitle}${yearStr ? ` ${yearStr}` : ''}`,
    `${cleanTitle} agasobanuye`,
    `${cleanTitle} subtitles`,
    ...(movie.genre ? String(movie.genre).split(',').map((g) => `${g.trim()} movies`) : []),
    movie.language || 'Kinyarwanda',
    'Agasobanuye.rw',
  ]
    .filter(Boolean)
    .join(', ');

  const links = Array.isArray(movie.links) ? movie.links : [];
  const watchLinks = Array.isArray(movie.watch_links) ? movie.watch_links : [];
  const primaryWatch = watchLinks[0];
  const primaryDownload = links[0];
  const ratingValue = Number.parseFloat(movie.rating);
  const faqJsonLd = mode === 'detail' ? buildMovieFaqJsonLd(movie) : null;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': String(movie.type || '').toLowerCase() === 'series' ? 'TVSeries' : 'Movie',
      name: cleanTitle,
      url: `${resolvedBase}/movies/${movie.id}`,
      image: ogImage,
      description,
      datePublished: yearStr || undefined,
      inLanguage: movie.language || 'rw',
      genre: movie.genre || undefined,
      countryOfOrigin: { '@type': 'Country', name: 'Rwanda' },
      provider: { '@type': 'Organization', name: SITE_NAME, url: resolvedBase },
      aggregateRating: Number.isFinite(ratingValue)
        ? { '@type': 'AggregateRating', ratingValue, bestRating: 10, worstRating: 1, ratingCount: 1 }
        : undefined,
      potentialAction: [
        primaryWatch ? { '@type': 'WatchAction', target: primaryWatch.url } : null,
        primaryDownload ? { '@type': 'DownloadAction', target: primaryDownload.url } : null,
      ].filter(Boolean),
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'RWF',
        availability: 'https://schema.org/InStock',
        url: canonical,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: `${cleanTitle} - Watch on ${SITE_NAME}`,
      description,
      thumbnailUrl: [ogImage],
      uploadDate: movie.created_at || undefined,
      contentUrl: primaryWatch?.url || primaryDownload?.url || canonical,
      embedUrl: primaryWatch?.url || undefined,
      inLanguage: movie.language || 'rw',
      regionsAllowed: 'RW',
      publisher: { '@type': 'Organization', name: SITE_NAME, url: resolvedBase },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: resolvedBase },
        { '@type': 'ListItem', position: 2, name: cleanTitle, item: `${resolvedBase}/movies/${movie.id}` },
        ...(mode === 'watch'
          ? [{ '@type': 'ListItem', position: 3, name: `Watch ${cleanTitle}`, item: canonical }]
          : []),
      ],
    },
    faqJsonLd,
  ].filter(Boolean);

  return {
    title: shortTitle,
    fullTitle,
    description,
    keywords,
    ogTitle,
    ogDescription,
    ogImage,
    ogImageAlt,
    ogType,
    canonical,
    videoReleaseDate,
    videoTags,
    noIndex: false,
    openGraphTags: {
      'og:type': ogType,
      'og:site_name': SITE_NAME,
      'og:title': ogTitle,
      'og:description': ogDescription,
      'og:image': ogImage,
      'og:image:alt': ogImageAlt,
      'og:url': canonical,
      ...(videoReleaseDate ? { 'og:video:release_date': videoReleaseDate } : {}),
    },
    twitterTags: {
      'twitter:card': 'summary_large_image',
      'twitter:title': ogTitle,
      'twitter:description': ogDescription,
      'twitter:image': ogImage,
      'twitter:image:alt': ogImageAlt,
    },
    jsonLd,
  };
}
