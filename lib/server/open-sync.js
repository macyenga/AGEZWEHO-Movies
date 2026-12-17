import {
  DEFAULT_OPEN_SYNC_TTL_MS,
  OPEN_SOURCE_FEEDS,
  isSafeOpenSyncUrl,
  shouldRefreshSync,
  parseRssOrAtomFeed,
  parseM3uChannels,
  mergeUniqueRecords,
  cleanAgasobanuyeSearchTitle,
} from '../open-sources.js';
import { LIVE_CHANNELS, registerDynamicLiveHost } from '../live-channels.js';
import { dedupeLatestSubtitlesByMovie } from '../subtitles.js';
import { searchOfficialSubtitles } from './official-subtitles.js';
import { supabaseAdmin, isRealSupabaseActive } from './supabase-admin.js';

const FETCH_TIMEOUT_MS = 4000;
const MIN_MANUAL_COOLDOWN_MS = 60 * 1000;

function getSyncState() {
  if (!global.__agasobanuyeOpenSyncState) {
    global.__agasobanuyeOpenSyncState = {
      lastSyncedAt: {
        news: 0,
        live: 0,
        subtitles: 0,
      },
      lastForcedAt: 0,
      inFlight: {},
      dynamicLiveChannels: [],
      dynamicSubtitles: [],
      lastSummary: {
        syncedAt: null,
        counts: {
          newsAdded: 0,
          subtitlesSynced: 0,
          liveChannelsTotal: LIVE_CHANNELS.length,
        },
        sources: {},
      },
    };
  }
  return global.__agasobanuyeOpenSyncState;
}

async function safeFetchText(url, fetchFn, timeoutMs = FETCH_TIMEOUT_MS) {
  if (!isSafeOpenSyncUrl(url)) {
    throw new Error('Blocked unapproved sync host');
  }
  const res = await fetchFn(url, {
    headers: {
      'User-Agent': 'AgasobanuyeOpenSync/1.0 (+https://agasobanuye.rw)',
      Accept: 'application/json, application/xml, text/xml, application/rss+xml, text/plain, */*',
    },
    signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined,
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.text();
}

function projectNewsForSupabase(item) {
  return {
    title: item.title,
    content: item.content || null,
    image_url: item.image_url || null,
    category: item.category || 'Amakuru agezweho',
    author_name: item.author_name || 'Open News Feed',
    likes: Number(item.likes) || 0,
    status: 'approved',
    created_at: item.created_at || new Date().toISOString(),
  };
}

async function persistNewRecords(db, table, incomingRows, projector) {
  if (!Array.isArray(incomingRows) || incomingRows.length === 0) return 0;
  try {
    const { data: existingRows, error: readErr } = await db
      .from(table)
      .select('id, title')
      .limit(300);

    if (readErr) {
      return 0;
    }

    const existing = Array.isArray(existingRows) ? existingRows : [];
    const { merged, addedCount } = mergeUniqueRecords(existing, incomingRows, 'id');
    if (addedCount === 0) return 0;

    const toInsert = merged.slice(existing.length);
    const payload = isRealSupabaseActive && typeof projector === 'function' ? toInsert.map(projector) : toInsert;

    const { error: insertErr } = await db.from(table).insert(payload);
    if (insertErr) {
      return 0;
    }
    return toInsert.length;
  } catch {
    return 0;
  }
}

async function syncNewsScope({ fetchFn, db }) {
  const state = getSyncState();
  const feedResults = await Promise.allSettled(
    OPEN_SOURCE_FEEDS.rwandaNewsRss.map((feed) =>
      safeFetchText(feed.url, fetchFn).then((xml) =>
        parseRssOrAtomFeed(xml, {
          sourceName: feed.name,
          defaultCategory: feed.category,
          limit: 5,
        })
      )
    )
  );

  const incomingNews = [];
  let okFeeds = 0;
  for (const res of feedResults) {
    if (res.status === 'fulfilled' && res.value.length > 0) {
      okFeeds += 1;
      incomingNews.push(...res.value);
    }
  }

  const addedCount = await persistNewRecords(db, 'news', incomingNews, projectNewsForSupabase);
  state.lastSyncedAt.news = Date.now();
  return {
    addedCount,
    sourceStatus: {
      rssNews: { ok: okFeeds > 0, feedsSucceeded: okFeeds, fetched: incomingNews.length },
    },
  };
}

async function syncLiveScope({ fetchFn }) {
  const state = getSyncState();
  const playlistResults = await Promise.allSettled(
    OPEN_SOURCE_FEEDS.iptvPlaylists.map((pl) =>
      safeFetchText(pl.url, fetchFn).then((m3u) =>
        parseM3uChannels(m3u, {
          category: pl.category,
          region: pl.region,
          limit: pl.limit,
        })
      )
    )
  );

  const discovered = [];
  let okPlaylists = 0;
  for (const res of playlistResults) {
    if (res.status === 'fulfilled' && res.value.length > 0) {
      okPlaylists += 1;
      for (const ch of res.value) {
        if (registerDynamicLiveHost(ch.url)) {
          discovered.push(ch);
        }
      }
    }
  }

  if (discovered.length > 0) {
    const { merged } = mergeUniqueRecords(LIVE_CHANNELS, discovered, 'id');
    state.dynamicLiveChannels = merged.slice(LIVE_CHANNELS.length);
  }
  state.lastSyncedAt.live = Date.now();

  return {
    addedCount: state.dynamicLiveChannels.length,
    sourceStatus: {
      iptvOrg: {
        ok: okPlaylists > 0,
        playlistsSucceeded: okPlaylists,
        discoveredChannels: state.dynamicLiveChannels.length,
      },
    },
  };
}

async function syncSubtitlesScope({ db, subtitleSearchFn = searchOfficialSubtitles }) {
  const state = getSyncState();
  let agasobanuyeCatalog = [];

  try {
    const { data } = await db
      .from('movies')
      .select('id, title, poster_url, status')
      .eq('status', 'approved')
      .limit(12);
    if (Array.isArray(data)) {
      agasobanuyeCatalog = data;
    }
  } catch {
    agasobanuyeCatalog = [];
  }

  const candidateTerms = [];
  for (const movie of agasobanuyeCatalog) {
    const cleaned = cleanAgasobanuyeSearchTitle(movie.title);
    if (cleaned && cleaned.length >= 3 && !candidateTerms.includes(cleaned)) {
      candidateTerms.push(cleaned);
    }
    if (candidateTerms.length >= 4) break;
  }

  const fallbackTerms = ['Pushpa 2', 'Drishyam 2', 'Mirzapur', 'Lupin'];
  for (const term of fallbackTerms) {
    if (candidateTerms.length >= 4) break;
    if (!candidateTerms.includes(term)) candidateTerms.push(term);
  }

  const batches = await Promise.allSettled(
    candidateTerms.map((term) => subtitleSearchFn({ query: term, lang: 'eng', limit: 3 }))
  );

  const collected = [];
  const seenIds = new Set();
  let succeededBatches = 0;

  for (const batch of batches) {
    if (batch.status !== 'fulfilled' || !Array.isArray(batch.value)) continue;
    succeededBatches += 1;
    for (const subItem of batch.value) {
      if (!subItem?.id || seenIds.has(subItem.id)) continue;
      seenIds.add(subItem.id);

      const normalizedSubName = String(subItem.movieName || '').toLowerCase();
      const matched = agasobanuyeCatalog.find((m) => {
        const cleanSite = cleanAgasobanuyeSearchTitle(m.title).toLowerCase();
        return cleanSite && (normalizedSubName.includes(cleanSite) || cleanSite.includes(normalizedSubName));
      });

      collected.push({
        ...subItem,
        matchedMovieId: matched?.id || null,
        matchedMovieTitle: matched?.title || null,
        posterUrl: matched?.poster_url || null,
      });
    }
  }

  const diversified = dedupeLatestSubtitlesByMovie(collected, 16);
  if (diversified.length > 0) {
    state.dynamicSubtitles = diversified;
  }
  state.lastSyncedAt.subtitles = Date.now();

  return {
    addedCount: diversified.length,
    sourceStatus: {
      openSubtitles: {
        ok: succeededBatches > 0,
        tracksSynced: diversified.length,
      },
    },
  };
}

export function getSyncedLiveChannels() {
  const state = getSyncState();
  const { merged } = mergeUniqueRecords(LIVE_CHANNELS, state.dynamicLiveChannels, 'id');
  return merged;
}

export function getSyncedOfficialSubtitles() {
  const state = getSyncState();
  return [...state.dynamicSubtitles];
}

export function getOpenSyncStatus() {
  const state = getSyncState();
  return {
    ...state.lastSummary,
    lastSyncedAt: { ...state.lastSyncedAt },
    ttlMinutes: Math.round(DEFAULT_OPEN_SYNC_TTL_MS / 60000),
  };
}

export async function syncOpenSources({
  scope = 'all', // 'all' | 'news' | 'live' | 'subtitles'
  force = false,
  bypassCooldown = false,
  ttlMs = DEFAULT_OPEN_SYNC_TTL_MS,
  fetchFn = fetch,
  subtitleSearchFn = searchOfficialSubtitles,
  db = supabaseAdmin,
  nowMs = Date.now(),
} = {}) {
  const state = getSyncState();
  const targetScopes =
    scope === 'all' ? ['news', 'live', 'subtitles'] : [scope];

  if (force && !bypassCooldown && nowMs - state.lastForcedAt < MIN_MANUAL_COOLDOWN_MS) {
    return {
      skipped: true,
      reason: 'cooldown',
      ...getOpenSyncStatus(),
    };
  }

  const staleScopes = targetScopes.filter(
    (s) => force || shouldRefreshSync(state.lastSyncedAt[s], ttlMs, nowMs)
  );

  if (staleScopes.length === 0) {
    return {
      skipped: true,
      reason: 'fresh',
      ...getOpenSyncStatus(),
    };
  }

  if (force) {
    state.lastForcedAt = nowMs;
  }

  const runScope = (name, runner) => {
    if (state.inFlight[name]) return state.inFlight[name];
    const promise = Promise.resolve()
      .then(runner)
      .catch((err) => ({ addedCount: 0, sourceStatus: { [name]: { ok: false, error: err?.message || 'sync error' } } }))
      .finally(() => {
        delete state.inFlight[name];
      });
    state.inFlight[name] = promise;
    return promise;
  };

  const tasks = staleScopes.map((s) => {
    if (s === 'news') return runScope('news', () => syncNewsScope({ fetchFn, db })).then((r) => ({ scope: s, ...r }));
    if (s === 'live') return runScope('live', () => syncLiveScope({ fetchFn })).then((r) => ({ scope: s, ...r }));
    if (s === 'subtitles') return runScope('subtitles', () => syncSubtitlesScope({ db, subtitleSearchFn })).then((r) => ({ scope: s, ...r }));
    return Promise.resolve({ scope: s, addedCount: 0, sourceStatus: {} });
  });

  const results = await Promise.all(tasks);
  const mergedSources = { ...(state.lastSummary.sources || {}) };
  let newsAdded = state.lastSummary.counts.newsAdded || 0;
  let subtitlesSynced = state.lastSummary.counts.subtitlesSynced || 0;

  for (const res of results) {
    Object.assign(mergedSources, res.sourceStatus || {});
    if (res.scope === 'news') newsAdded += res.addedCount || 0;
    if (res.scope === 'subtitles') subtitlesSynced = res.addedCount || subtitlesSynced;
  }

  state.lastSummary = {
    syncedAt: new Date(Date.now()).toISOString(),
    counts: {
      newsAdded,
      subtitlesSynced,
      liveChannelsTotal: getSyncedLiveChannels().length,
    },
    sources: mergedSources,
  };

  return {
    skipped: false,
    ...getOpenSyncStatus(),
  };
}

export async function ensureOpenSourcesSynced({
  scope = 'all',
  maxWaitMs = 2000,
  force = false,
  bypassCooldown = false,
} = {}) {
  const syncPromise = syncOpenSources({ scope, force, bypassCooldown });
  if (!maxWaitMs || maxWaitMs <= 0) {
    return syncPromise;
  }
  return Promise.race([
    syncPromise,
    new Promise((resolve) =>
      setTimeout(() => resolve({ timedOut: true, ...getOpenSyncStatus() }), maxWaitMs)
    ),
  ]);
}
