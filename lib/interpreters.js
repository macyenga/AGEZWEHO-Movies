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
    isCollectionHub: true,
  },
];

const DYNAMIC_ACCENT_PALETTE = [
  '#f5d061',
  '#38bdf8',
  '#4ade80',
  '#fb7185',
  '#c084fc',
  '#f59e0b',
  '#2dd4bf',
  '#a78bfa',
  '#fb923c',
  '#60a5fa',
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

const GENERIC_UPLOADER_NAMES = new Set([
  '',
  'unknown',
  'anonymous',
  'admin',
  'agasobanuye',
  'agasobanuye.rw',
  'agasobanuye rw',
  'community uploader',
  'n/a',
  'none',
]);

export function rawSlugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

/**
 * Finds the matching curated featured hub for a raw uploader/interpreter name, if any.
 */
export function matchFeaturedHubByName(name) {
  const clean = String(name || '').trim().toLowerCase();
  if (!clean) return null;
  const slug = rawSlugify(clean);

  for (const hub of INTERPRETER_HUBS) {
    if (hub.isCollectionHub) continue;
    if (hub.slug === slug) return hub;
    if (hub.name.toLowerCase() === clean) return hub;
    if (hub.shortName.toLowerCase() === clean) return hub;
    if (Array.isArray(hub.aka) && hub.aka.some((alias) => alias.toLowerCase() === clean)) {
      return hub;
    }
    if (Array.isArray(hub.matchTerms)) {
      if (hub.matchTerms.some((term) => term.toLowerCase() === clean || clean.includes(term.toLowerCase()))) {
        return hub;
      }
    }
  }
  return null;
}

/**
 * Converts any uploader or interpreter display name into its canonical profile slug.
 * Featured interpreter aliases resolve to their curated hub slug; new uploaders get a clean slug.
 */
export function slugifyInterpreterName(name) {
  const clean = String(name || '').trim();
  if (!clean) return '';
  const hub = matchFeaturedHubByName(clean);
  if (hub) return hub.slug;
  return rawSlugify(clean);
}

export function getInterpreterInitials(name) {
  const clean = String(name || '').trim();
  if (!clean) return 'AG';
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function getInterpreterAccentColor(seed) {
  const str = String(seed || 'agasobanuye');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return DYNAMIC_ACCENT_PALETTE[hash % DYNAMIC_ACCENT_PALETTE.length];
}

export function extractMovieInterpreterNames(movie) {
  if (!movie || typeof movie !== 'object') return [];
  const rawValues = [movie.uploaded_by, movie.interpreter];
  const seen = new Set();
  const names = [];

  for (const raw of rawValues) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const lowered = clean.toLowerCase();
    if (GENERIC_UPLOADER_NAMES.has(lowered)) continue;
    if (seen.has(lowered)) continue;
    seen.add(lowered);
    names.push(clean);
  }
  return names;
}

export function isValidGenericUploaderName(name) {
  const clean = String(name || '').trim().toLowerCase();
  return Boolean(clean) && !GENERIC_UPLOADER_NAMES.has(clean);
}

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

function summarizeMoviesForProfile(profileMovies = [], isCollectionHub = false) {
  const uniqueMap = new Map();
  for (const movie of profileMovies) {
    if (!movie || !movie.id) continue;
    uniqueMap.set(String(movie.id), movie);
  }
  const uniqueMovies = [...uniqueMap.values()].sort(
    (a, b) => (Number(b.views) || 0) - (Number(a.views) || 0)
  );

  const movieCount = uniqueMovies.length;
  let totalViews = 0;
  let ratingSum = 0;
  let ratingCount = 0;
  let latestYear = 0;
  let latestDate = '';
  const genreCounts = new Map();
  const languageCounts = new Map();

  for (const movie of uniqueMovies) {
    totalViews += Math.max(0, Number(movie.views) || 0);
    const r = Number(movie.rating);
    if (Number.isFinite(r) && r > 0 && r <= 10) {
      ratingSum += r;
      ratingCount += 1;
    }
    const yr = parseInt(String(movie.year || ''), 10);
    if (Number.isFinite(yr) && yr > latestYear && yr <= 2100) {
      latestYear = yr;
    }
    const created = typeof movie.created_at === 'string' ? movie.created_at : '';
    if (created && created > latestDate) {
      latestDate = created;
    }
    if (movie.genre) {
      for (const g of String(movie.genre).split(',')) {
        const clean = g.trim();
        if (clean) genreCounts.set(clean, (genreCounts.get(clean) || 0) + 1);
      }
    }
    if (movie.language) {
      for (const l of String(movie.language).split('/')) {
        const clean = l.trim();
        if (clean) languageCounts.set(clean, (languageCounts.get(clean) || 0) + 1);
      }
    }
  }

  const avgViews = movieCount > 0 ? Math.round(totalViews / movieCount) : 0;
  const avgRating = ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : 0;
  const topGenres = [...genreCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([label]) => label);
  const topLanguages = [...languageCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([label]) => label);

  // Meritocratic fame score driven purely by real catalog performance:
  // 1 pt per 100 views + 60 pts per indexed title + 20 pts per avg rating point
  const fameScore = isCollectionHub
    ? 0
    : Math.round(totalViews / 100 + movieCount * 60 + avgRating * 20);

  return {
    movies: uniqueMovies,
    movieCount,
    totalViews,
    avgViews,
    avgRating,
    latestYear,
    latestDate,
    topGenres,
    topLanguages,
    fameScore,
  };
}

function resolveFameTier({ fameScore, movieCount, isFeatured, isCollectionHub, rank }) {
  if (isCollectionHub) return 'Collection Hub';
  if (movieCount === 0) return isFeatured ? 'Featured Hub' : 'New';
  if ((rank > 0 && rank <= 3 && fameScore >= 300) || fameScore >= 1200) return 'Legend';
  if (fameScore >= 400 || movieCount >= 3) return 'Rising Star';
  return 'Creator';
}

function buildDynamicProfileObject(slug, displayName, aliasSet, profileMovies) {
  const stats = summarizeMoviesForProfile(profileMovies, false);
  const accentColor = getInterpreterAccentColor(slug);
  const topGenreText = stats.topGenres.length > 0 ? stats.topGenres.join(', ') : 'Agasobanuye';
  const aka = [...aliasSet].filter((a) => a.toLowerCase() !== displayName.toLowerCase());

  return {
    slug,
    name: displayName,
    shortName: displayName,
    badge: stats.movieCount >= 3 ? 'Active Creator' : 'New Interpreter',
    roleLabel: `${topGenreText} Interpreter & Uploader`,
    aka,
    tagline:
      stats.movieCount > 0
        ? `${stats.movieCount} ${stats.movieCount === 1 ? 'title' : 'titles'} uploaded · ${stats.totalViews.toLocaleString()} total views across ${topGenreText}.`
        : `Community interpreter profile on ${SITE_NAME}.`,
    description: `Browse every movie and series uploaded and interpreted by ${displayName} on ${SITE_NAME}, complete with total views, ratings, and Kinyarwanda subtitle studio access.`,
    seoTitle: `${displayName} Agasobanuye Profile — ${SITE_NAME}`.slice(0, 60),
    seoDescription: `Watch ${stats.movieCount} ${stats.movieCount === 1 ? 'movie' : 'movies'} uploaded by ${displayName} (${stats.totalViews.toLocaleString()} views) with Kinyarwanda subtitles on ${SITE_NAME}.`.slice(0, 160),
    keywords: `${displayName}, ${displayName} agasobanuye, agasobanuye interpreter, ${topGenreText}`,
    accentColor,
    isFeatured: false,
    isCommunity: true,
    isCollectionHub: false,
    featuredQueries: [],
    samplePoster: stats.movies.find((m) => m.poster_url)?.poster_url || '',
    ...stats,
  };
}

/**
 * Dynamically builds the complete directory of ALL interpreters — combining curated featured hubs
 * with every single community uploader/interpreter found across the live movie catalog.
 */
export function buildInterpreterDirectory(movies = [], options = {}) {
  const { includeCollectionHubs = true } = options;
  const allMovies = Array.isArray(movies) ? movies : [];
  const profileMap = new Map();

  // 1. Seed curated featured hubs
  for (const hub of INTERPRETER_HUBS) {
    if (hub.isCollectionHub && !includeCollectionHubs) continue;
    const matched = getInterpreterCatalog(allMovies, hub);
    const isCollectionHub = Boolean(hub.isCollectionHub);
    const stats = summarizeMoviesForProfile(matched, isCollectionHub);
    profileMap.set(hub.slug, {
      ...hub,
      isFeatured: true,
      isCommunity: false,
      isCollectionHub,
      samplePoster: stats.movies.find((m) => m.poster_url)?.poster_url || '',
      ...stats,
    });
  }

  // 2. Discover every uploader/interpreter dynamically from movies
  const dynamicBuckets = new Map();
  for (const movie of allMovies) {
    const names = extractMovieInterpreterNames(movie);
    for (const rawName of names) {
      const matchedHub = matchFeaturedHubByName(rawName);
      if (matchedHub) {
        // Ensure movie is counted inside the featured hub even if matchTerms missed a subtle alias
        const entry = profileMap.get(matchedHub.slug);
        if (entry && !entry.movies.some((m) => String(m.id) === String(movie.id))) {
          entry.movies.push(movie);
        }
        continue;
      }

      const slug = rawSlugify(rawName);
      if (!slug) continue;
      if (!dynamicBuckets.has(slug)) {
        dynamicBuckets.set(slug, {
          slug,
          nameCounts: new Map(),
          aliases: new Set(),
          movies: [],
        });
      }
      const bucket = dynamicBuckets.get(slug);
      bucket.nameCounts.set(rawName, (bucket.nameCounts.get(rawName) || 0) + 1);
      bucket.aliases.add(rawName);
      bucket.movies.push(movie);
    }
  }

  // Recompute featured stats if any extra alias movie was appended
  for (const [slug, entry] of profileMap.entries()) {
    if (entry.isFeatured) {
      const refreshed = summarizeMoviesForProfile(entry.movies, entry.isCollectionHub);
      profileMap.set(slug, {
        ...entry,
        ...refreshed,
        samplePoster: refreshed.movies.find((m) => m.poster_url)?.poster_url || entry.samplePoster,
      });
    }
  }

  // Convert dynamic uploader buckets to full creator profiles
  for (const [slug, bucket] of dynamicBuckets.entries()) {
    if (profileMap.has(slug)) continue;
    const displayName = [...bucket.nameCounts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    profileMap.set(slug, buildDynamicProfileObject(slug, displayName, bucket.aliases, bucket.movies));
  }

  // 3. Assign real global Fame Rank among individual interpreters (excluding collection hubs)
  const profiles = [...profileMap.values()];
  const rankable = profiles
    .filter((p) => !p.isCollectionHub)
    .sort((a, b) => {
      if (b.fameScore !== a.fameScore) return b.fameScore - a.fameScore;
      if (b.totalViews !== a.totalViews) return b.totalViews - a.totalViews;
      return b.movieCount - a.movieCount;
    });

  const rankMap = new Map();
  rankable.forEach((p, idx) => {
    rankMap.set(p.slug, idx + 1);
  });

  const totalRanked = rankable.length;

  return profiles
    .map((p) => {
      const rank = p.isCollectionHub ? 0 : rankMap.get(p.slug) || 0;
      const fameTier = resolveFameTier({
        fameScore: p.fameScore,
        movieCount: p.movieCount,
        isFeatured: p.isFeatured,
        isCollectionHub: p.isCollectionHub,
        rank,
      });
      return {
        ...p,
        rank,
        totalRanked,
        fameTier,
      };
    })
    .sort((a, b) => {
      if (a.isCollectionHub !== b.isCollectionHub) return a.isCollectionHub ? 1 : -1;
      if (b.fameScore !== a.fameScore) return b.fameScore - a.fameScore;
      if (b.totalViews !== a.totalViews) return b.totalViews - a.totalViews;
      return b.movieCount - a.movieCount;
    });
}

/**
 * Strips bulky movie arrays from directory entries before serializing via Next.js getServerSideProps.
 */
export function serializeInterpreterSummary(profile) {
  if (!profile) return null;
  const { movies: _movies, ...summary } = profile;
  return summary;
}

/**
 * Resolves any interpreter profile slug — either a curated featured hub OR a dynamically
 * generated profile for any community uploader/interpreter present in the movie catalog.
 */
export function resolveInterpreterProfile(movies = [], slug) {
  const cleanSlug = rawSlugify(slug);
  if (!cleanSlug) return null;
  const directory = buildInterpreterDirectory(movies, { includeCollectionHubs: true });
  return directory.find((p) => p.slug === cleanSlug) || null;
}

/**
 * Sorts interpreter profiles by fame, views, movie count, average rating, or newest activity.
 */
export function sortInterpreters(profiles = [], sortBy = 'fame') {
  const list = Array.isArray(profiles) ? [...profiles] : [];
  list.sort((a, b) => {
    if (a.isCollectionHub !== b.isCollectionHub) return a.isCollectionHub ? 1 : -1;

    switch (sortBy) {
      case 'views':
        if (b.totalViews !== a.totalViews) return b.totalViews - a.totalViews;
        return b.fameScore - a.fameScore;
      case 'titles':
        if (b.movieCount !== a.movieCount) return b.movieCount - a.movieCount;
        return b.totalViews - a.totalViews;
      case 'rating':
        if (b.avgRating !== a.avgRating) return b.avgRating - a.avgRating;
        return b.totalViews - a.totalViews;
      case 'newest': {
        const dateA = String(a.latestDate || '');
        const dateB = String(b.latestDate || '');
        if (dateB !== dateA) return dateB.localeCompare(dateA);
        if (b.latestYear !== a.latestYear) return b.latestYear - a.latestYear;
        return b.fameScore - a.fameScore;
      }
      case 'fame':
      default:
        if (b.fameScore !== a.fameScore) return b.fameScore - a.fameScore;
        if (b.totalViews !== a.totalViews) return b.totalViews - a.totalViews;
        return b.movieCount - a.movieCount;
    }
  });
  return list;
}

/**
 * Filters interpreter directory by creator tier and search text.
 */
export function filterInterpreters(profiles = [], { query = '', tier = 'all' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const list = Array.isArray(profiles) ? profiles : [];

  return list.filter((p) => {
    if (tier === 'featured' && !p.isFeatured) return false;
    if (tier === 'community' && !p.isCommunity) return false;
    if (tier === 'rising' && p.fameTier !== 'Rising Star' && p.fameTier !== 'New' && p.fameTier !== 'Creator') {
      return false;
    }
    if (tier === 'legends' && p.fameTier !== 'Legend') return false;

    if (!q) return true;
    const haystack = [
      p.name,
      p.shortName,
      p.roleLabel,
      p.fameTier,
      ...(Array.isArray(p.aka) ? p.aka : []),
      ...(Array.isArray(p.topGenres) ? p.topGenres : []),
      ...(Array.isArray(p.topLanguages) ? p.topLanguages : []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

/**
 * Computes aggregate live stats for the interpreters leaderboard header.
 */
export function computeInterpreterDirectoryStats(profiles = []) {
  const list = Array.isArray(profiles) ? profiles : [];
  const creators = list.filter((p) => !p.isCollectionHub);
  return {
    totalInterpreters: creators.length,
    featuredCount: creators.filter((p) => p.isFeatured).length,
    communityCount: creators.filter((p) => p.isCommunity).length,
    totalViews: creators.reduce((sum, p) => sum + (Number(p.totalViews) || 0), 0),
    totalTitles: creators.reduce((sum, p) => sum + (Number(p.movieCount) || 0), 0),
  };
}

/**
 * Counts pending (unapproved) movie uploads per canonical interpreter slug
 * so the Admin Interpreters tab can flag creators with items awaiting review.
 */
export function collectPendingCountsByInterpreter(pendingMovies = []) {
  const counts = {};
  for (const movie of Array.isArray(pendingMovies) ? pendingMovies : []) {
    const names = extractMovieInterpreterNames(movie);
    const seenSlugs = new Set();
    for (const name of names) {
      const slug = slugifyInterpreterName(name);
      if (!slug || seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);
      counts[slug] = (counts[slug] || 0) + 1;
    }
  }
  return counts;
}

export function buildInterpreterSeoMetadata(hub, matchedMovies = [], baseUrl) {
  const resolvedBase = resolveSiteBaseUrl(baseUrl);
  if (!hub) {
    return {
      title: `Interpreters Directory & Leaderboard — ${SITE_NAME}`,
      description:
        'Explore top Agasobanuye interpreters and community uploaders in Rwanda ranked by fame, views, and movies uploaded on Agasobanuye.rw.',
      keywords: 'agasobanuye interpreters, rocky kimomo, sankara, junior giti, agent kim, b the great, leaderboard',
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
      question: `How can I request or upload a ${hub.name} movie?`,
      answer: `Use the Upload page to submit a movie under ${hub.name} (it automatically updates this profile), or use Requests to ask the community for a missing title.`,
    },
  ];

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': hub.isCollectionHub ? 'CollectionPage' : 'ProfilePage',
      name: `${hub.name} — Agasobanuye Profile`,
      url: canonical,
      description: hub.seoDescription,
      inLanguage: 'rw-RW',
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: resolvedBase },
      ...(!hub.isCollectionHub
        ? {
            mainEntity: {
              '@type': 'Person',
              name: hub.name,
              alternateName: hub.aka || [],
              url: canonical,
            },
          }
        : {}),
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
