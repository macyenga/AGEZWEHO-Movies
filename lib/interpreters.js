import { resolveSiteBaseUrl, DEFAULT_OG_IMAGE_PATH, SITE_NAME } from './movie-seo.js';

export const INTERPRETER_HUBS = [
  {
    slug: 'rocky-kimomo',
    name: 'Rocky Kimomo',
    shortName: 'Rocky',
    badge: '750% Rising',
    roleLabel: 'Kinyarwanda Action & Blockbuster Narrator',
    aka: ['Rocky Kirabiranya', 'Rocky Studio', 'Rock', 'Rocky Entertainment'],
    tagline: 'Agahinde (+600%), Rocky Kirabiranya (+750%), Baahubali, and 2026 action hits.',
    description:
      'Stream and discover Rocky Kimomo (Rocky Kirabiranya) Agasobanuye 2025 & 2026 hits including Agahinde, The Agent, Baahubali: The Beginning, and Prison Break with Kinyarwanda subtitles.',
    seoTitle: 'Rocky Kimomo Agasobanuye — Agasobanuye.rw',
    seoDescription:
      'Watch Rocky Kimomo and Rocky Kirabiranya agasobanuye 2026 hits, Agahinde, Baahubali, and Prison Break with Kinyarwanda subtitles on Agasobanuye.rw.',
    keywords:
      'agasobanuye by rocky 2025, film agasobanuye by rocky kirabiranya, agahinde agasobanuye na rocky, agasobanuye gashya 2026 by rock, agasobanuye box rocky netflix, Rocky Kimomo',
    matchTerms: ['rocky', 'kirabiranya', 'rocky studio', 'rocky kimomo'],
    featuredQueries: [
      { query: 'agasobanuye by rocky 2025', interest: 54, trend: '-6%' },
      { query: 'agahinde agasobanuye na rocky', interest: 15, trend: '600%' },
      { query: 'film agasobanuye by rocky kirabiranya', interest: 5, trend: '750%' },
      { query: 'agasobanuye gashya 2026 by rock', interest: 4, trend: 'Breakout' },
      { query: 'agasobanuye box rocky netflix', interest: 4, trend: 'Breakout' },
    ],
    accentColor: '#f5d061',
  },
  {
    slug: 'sankara',
    name: 'Sankara HD',
    shortName: 'Sankara',
    badge: '1,050% Rising',
    roleLabel: 'Thriller, Mystery & Drama Specialist',
    aka: ['Sankara', 'Sankara 2026', 'Sankara Media'],
    tagline: 'Agasobanuye by Sankara (+1,050%), Drishyam 2 (+1,400%), Yabani, and Jumong.',
    description:
      'Explore Sankara 2026 Kinyarwanda-translated thrillers, mystery hits like Drishyam 2, Turkish breakout series Yabani, and historical epics like Jumong.',
    seoTitle: 'Sankara Agasobanuye 2026 Movies — Agasobanuye.rw',
    seoDescription:
      'Stream Sankara 2026 agasobanuye thrillers including Drishyam 2, Yabani, Jumong, and Bloodline with synced Kinyarwanda subtitles on Agasobanuye.rw.',
    keywords:
      'agasobanuye by sankara, agasobanuye sankara 2026, agasobanuye by sankara 2026, agasobanuye gashya 2026 sankara, drishyam 2, drishyam 3, yabani',
    matchTerms: ['sankara'],
    featuredQueries: [
      { query: 'agasobanuye by sankara', interest: 69, trend: '1,050%' },
      { query: 'agasobanuye sankara 2026', interest: 42, trend: 'Breakout' },
      { query: 'agasobanuye by sankara 2026', interest: 22, trend: 'Breakout' },
      { query: 'agasobanuye gashya 2026 sankara', interest: 4, trend: 'Breakout' },
    ],
    accentColor: '#38bdf8',
  },
  {
    slug: 'junior-giti',
    name: 'Junior Giti',
    shortName: 'Junior Giti',
    badge: '250% Rising',
    roleLabel: 'Crime Series & Netflix Hit Curator',
    aka: ['Giti', 'Junior Giti Media'],
    tagline: 'Junior Giti Agasobanuye (+250%), Lupin (+400%), Money Heist, & Mirzapur S3.',
    description:
      'Binge top crime series, heist thrillers, and Netflix phenomena curated by Junior Giti—from Lupin and Money Heist to Mirzapur Season 3.',
    seoTitle: 'Junior Giti Agasobanuye Series — Agasobanuye.rw',
    seoDescription:
      'Explore Junior Giti agasobanuye series and Netflix hits including Lupin, Money Heist, and Mirzapur Season 3 with Kinyarwanda subtitles on Agasobanuye.rw.',
    keywords:
      'junior giti agasobanuye, lupin agasobanuye, money heist agasobanuye, mirzapur agasobanuye, outer banks',
    matchTerms: ['junior giti', 'giti'],
    featuredQueries: [
      { query: 'junior giti agasobanuye', interest: 18, trend: '250%' },
      { query: 'Lupin', interest: 12, trend: '400%' },
      { query: 'Money Heist', interest: 10, trend: '10%' },
    ],
    accentColor: '#4ade80',
  },
  {
    slug: 'agent-kim',
    name: 'Agent Kim',
    shortName: 'Agent Kim',
    badge: 'Breakout',
    roleLabel: 'Breakout Drama & Espionage Hub',
    aka: ['Agent Kim Reactivated', 'Kim Studio'],
    tagline: 'Agent Kim Reactivated (Breakout) and top 2026 espionage drama episodes.',
    description:
      'Dedicated Rwanda hub for Agent Kim Agasobanuye and the breakout drama series Agent Kim Reactivated with episode guides and subtitles.',
    seoTitle: 'Agent Kim Reactivated Agasobanuye — Agasobanuye.rw',
    seoDescription:
      'Watch Agent Kim Reactivated drama series and breakout Agent Kim agasobanuye episodes with synced Kinyarwanda subtitles free on Agasobanuye.rw.',
    keywords:
      'agasobanuye agent kim, agent kim reactivated, agent kim drama series, agasobanuye 2026',
    matchTerms: ['agent kim', 'reactivated'],
    featuredQueries: [
      { query: 'agasobanuye agent kim', interest: 25, trend: 'Breakout' },
      { query: 'Agent Kim Reactivated', interest: 18, trend: 'Breakout' },
    ],
    accentColor: '#fb7185',
  },
  {
    slug: 'b-the-great',
    name: 'B The Great',
    shortName: 'B The Great',
    badge: 'Breakout',
    roleLabel: 'Sword, Wuxia & 2026 Trailer Curation',
    aka: ['B The Great Trailer', 'B The Great 2026'],
    tagline: '2026 Trailers (Breakout), Sword Wuxia (+950%), The Blood of Youth, & Dashing Youth.',
    description:
      'Discover B The Great 2026 Agasobanuye trailers alongside Rwanda’s surging Sword and Wuxia series: The Blood of Youth, Dashing Youth, and Till The End Of The Moon.',
    seoTitle: 'B The Great Agasobanuye 2026 — Agasobanuye.rw',
    seoDescription:
      'Stream B The Great agasobanuye 2026 trailers, Sword Wuxia dramas, The Blood of Youth, and Dashing Youth with Kinyarwanda subtitles on Agasobanuye.rw.',
    keywords:
      'agasobanuye by b the great 2026 trailer, the blood of youth, dashing youth, sword agasobanuye, till the end of the moon',
    matchTerms: ['b the great', 'blood of youth', 'dashing youth', 'sword'],
    featuredQueries: [
      { query: 'agasobanuye by b the great 2026 trailer', interest: 4, trend: 'Breakout' },
      { query: 'Sword', interest: 16, trend: '950%' },
      { query: 'The Blood of Youth', interest: 10, trend: '180%' },
    ],
    accentColor: '#c084fc',
  },
  {
    slug: 'agasobanuye-gashya-2026',
    name: 'Agasobanuye Gashya 2026 & Store',
    shortName: 'Gashya 2026',
    badge: '#1 Top Search',
    roleLabel: 'Top 2026 Drops, Store & Netflix Picks',
    aka: ['Agasobanuye Store', 'Agasobanuye Server', 'Agasobanuye Live', 'Netflix Drops'],
    tagline: 'Top #1 search hub: Agasobanuye Store (100), Gashya 2026 Netflix, & Live Server.',
    description:
      'All-in-one Rwanda hub for Agasobanuye Store, Agasobanuye Gashya 2026 Netflix picks, Drishyam 2 & 3 updates, Baahubali, and 450% rising server streams.',
    seoTitle: 'Agasobanuye Gashya 2026 & Store — Agasobanuye.rw',
    seoDescription:
      'Browse top Agasobanuye Store and Agasobanuye Gashya 2026 Netflix releases, Drishyam 3 updates, and HD Kinyarwanda streams free on Agasobanuye.rw.',
    keywords:
      'agasobanuye store, agasobanuye gashya 2026, agasobanuye gashya 2026 netflix, agasobanuye live, agasobanuye server, drishyam 3, baahubali',
    matchTerms: ['2026', 'netflix', 'drishyam', 'baahubali', 'yabani', 'till the end of the moon', 'teach you a lesson', 'eternal fragrance'],
    featuredQueries: [
      { query: 'agasobanuye store', interest: 100, trend: '60%' },
      { query: 'agasobanuye gashya 2026', interest: 73, trend: 'Breakout' },
      { query: 'agasobanuye gashya 2026 netflix', interest: 36, trend: 'Breakout' },
      { query: 'drishyam 3', interest: 12, trend: '1,850%' },
    ],
    accentColor: '#f59e0b',
  },
];

const STOP_WORDS = new Set([
  'by',
  'na',
  'film',
  'filime',
  'www',
  'com',
  'firime',
  'agasobanuye',
  'store',
  'server',
  'live',
  'box',
]);

const TOKEN_ALIASES = {
  kirabiranya: 'rocky',
  rock: 'rocky',
  gashya: '2026',
};

/**
 * Extracts normalized search tokens from Rwanda Agasobanuye queries while preserving
 * year, interpreter, platform, and title intent.
 */
export function normalizeSearchTokens(query) {
  const raw = String(query || '').trim().toLowerCase();
  if (!raw) return [];

  const parts = raw
    .replace(/[^a-z0-9\s-]/gi, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const substantive = [];
  for (const part of parts) {
    const mapped = TOKEN_ALIASES[part] || part;
    if (!STOP_WORDS.has(mapped)) {
      substantive.push(mapped);
    }
  }

  // Deduplicate while preserving order
  return [...new Set(substantive)];
}

/**
 * Builds an expanded lowercase search haystack for a movie/series entry,
 * indexing title, interpreter/uploader, platforms, tags, overview, and aliases.
 */
export function buildMovieSearchHaystack(movie) {
  if (!movie || typeof movie !== 'object') return '';

  const chunks = [
    movie.title,
    movie.genre,
    movie.language,
    movie.type,
    movie.year,
    movie.uploaded_by,
    movie.interpreter,
    movie.overview,
    ...(Array.isArray(movie.platforms) ? movie.platforms : []),
    ...(Array.isArray(movie.tags) ? movie.tags : []),
  ];

  const baseText = chunks.filter(Boolean).join(' ').toLowerCase();
  const extraTokens = [];

  if (baseText.includes('rocky')) {
    extraTokens.push('rocky kirabiranya rock');
  }
  if (baseText.includes('kinyarwanda') || movie.uploaded_by) {
    extraTokens.push('agasobanuye');
  }
  if (String(movie.year || '').includes('2026') || String(movie.year || '').includes('2025')) {
    extraTokens.push('gashya');
  }
  if (movie.trailer_url) {
    extraTokens.push('trailer');
  }
  if (baseText.includes('wuxia') || baseText.includes('martial') || baseText.includes('baahubali') || baseText.includes('jumong')) {
    extraTokens.push('sword');
  }

  return `${baseText} ${extraTokens.join(' ')}`.trim();
}

/**
 * Checks if a movie matches a search query string (supports exact phrase OR all normalized intent tokens).
 */
export function movieMatchesSearchQuery(movie, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  if (!movie || typeof movie !== 'object') return false;

  const haystack = buildMovieSearchHaystack(movie);
  if (haystack.includes(q)) return true;

  const tokens = normalizeSearchTokens(q);
  if (tokens.length === 0) {
    // Purely brand/generic query like "agasobanuye store" or "agasobanuye live" -> match Kinyarwanda/featured titles
    return haystack.includes('agasobanuye') || Boolean(movie.featured);
  }

  return tokens.every((token) => haystack.includes(token));
}

export function getInterpreterBySlug(slug) {
  const clean = String(slug || '').trim().toLowerCase();
  return INTERPRETER_HUBS.find((hub) => hub.slug === clean) || null;
}

export function movieMatchesInterpreter(movie, hubOrSlug) {
  const hub = typeof hubOrSlug === 'string' ? getInterpreterBySlug(hubOrSlug) : hubOrSlug;
  if (!hub || !movie) return false;

  if (hub.slug === 'agasobanuye-gashya-2026') {
    const yearStr = String(movie.year || '');
    const platforms = Array.isArray(movie.platforms) ? movie.platforms.join(' ').toLowerCase() : '';
    const titleLower = String(movie.title || '').toLowerCase();
    return (
      yearStr === '2026' ||
      platforms.includes('netflix') ||
      hub.matchTerms.some((term) => titleLower.includes(term))
    );
  }

  const haystack = buildMovieSearchHaystack(movie);
  return hub.matchTerms.some((term) => haystack.includes(term.toLowerCase()));
}

export function getInterpreterCatalog(movies = [], hubOrSlug) {
  const hub = typeof hubOrSlug === 'string' ? getInterpreterBySlug(hubOrSlug) : hubOrSlug;
  if (!hub || !Array.isArray(movies)) return [];
  return movies
    .filter((movie) => movieMatchesInterpreter(movie, hub))
    .sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
}

export function buildInterpreterSeoMetadata(hub, matchedMovies = [], baseUrl) {
  const resolvedBase = resolveSiteBaseUrl(baseUrl);
  if (!hub) {
    return {
      title: `Interpreters Directory — ${SITE_NAME}`,
      description:
        'Explore top Agasobanuye interpreters in Rwanda including Rocky Kimomo, Sankara HD, Junior Giti, Agent Kim, and B The Great.',
      keywords: 'agasobanuye interpreters, rocky kimomo, sankara, junior giti, agent kim, b the great',
      canonical: `${resolvedBase}/interpreters`,
      ogImage: `${resolvedBase}${DEFAULT_OG_IMAGE_PATH}`,
      jsonLd: [],
    };
  }

  const canonical = `${resolvedBase}/interpreters/${hub.slug}`;
  const catalogList = Array.isArray(matchedMovies) ? matchedMovies : [];
  const itemListElements = catalogList.slice(0, 12).map((movie, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name: movie.title,
    url: `${resolvedBase}/movies/${movie.id}`,
  }));

  const faqs = [
    {
      question: `Where can I watch ${hub.name} Agasobanuye 2026 movies and series?`,
      answer: `You can stream, read episode guides, and download Kinyarwanda .SRT subtitles for ${hub.name} releases directly on ${SITE_NAME} at /interpreters/${hub.slug}.`,
    },
    {
      question: `Does ${hub.name} support Kinyarwanda and English subtitles (.SRT / .VTT)?`,
      answer: `Yes. Every title indexed under ${hub.name} works with our built-in Kinyarwanda Subtitle Studio, letting viewers download or translate official subtitle tracks free.`,
    },
    {
      question: `How can I request a missing ${hub.name} movie or trailer?`,
      answer: `Use the Requests page on ${SITE_NAME} to submit any missing title, Netflix drop, or 2026 trailer for priority indexing within 24 hours.`,
    },
  ];

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${hub.name} — Agasobanuye Catalog`,
      url: canonical,
      description: hub.seoDescription,
      inLanguage: 'rw-RW',
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: resolvedBase },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${hub.name} Top Titles`,
      numberOfItems: itemListElements.length,
      itemListElement: itemListElements,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: resolvedBase },
        { '@type': 'ListItem', position: 2, name: 'Interpreters', item: `${resolvedBase}/interpreters` },
        { '@type': 'ListItem', position: 3, name: hub.name, item: canonical },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  ];

  return {
    title: hub.seoTitle,
    description: hub.seoDescription,
    keywords: hub.keywords,
    canonical,
    ogImage: `${resolvedBase}${DEFAULT_OG_IMAGE_PATH}`,
    faqs,
    jsonLd,
  };
}
