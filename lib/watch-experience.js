import { normalizeBaseRatingToFiveScale } from './ratings.js';

export const WATCH_HISTORY_STORAGE_KEY = 'agasobanuye_watch_history';
export const MAX_WATCH_HISTORY = 12;

export const TONIGHT_MOODS = [
  { id: 'any', label: 'Any Vibe', labelRw: 'Zose', matchGenres: [] },
  { id: 'action', label: 'Action & Adrenaline', labelRw: 'Action & Imirwano', matchGenres: ['action', 'adventure', 'sci-fi'] },
  { id: 'thriller', label: 'Thriller & Mystery', labelRw: 'Thriller & Amayobera', matchGenres: ['thriller', 'mystery', 'crime', 'horror'] },
  { id: 'drama', label: 'Drama & Emotion', labelRw: 'Drama & Ikinamico', matchGenres: ['drama', 'romance', 'fantasy'] },
  { id: 'comedy', label: 'Comedy & Light', labelRw: 'Urwenya', matchGenres: ['comedy', 'animation'] },
  { id: 'series', label: 'Binge Series', labelRw: 'Seri', matchTypes: ['Series', 'Anime'] },
];

function splitNormalizedTokens(value) {
  if (!value || typeof value !== 'string') return [];
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

export function normalizeHistoryEntry(movie, now = Date.now()) {
  if (!movie || movie.id === null || movie.id === undefined || movie.id === '') return null;
  const id = movie.id;
  const watchedAt = typeof movie.watchedAt === 'number' && Number.isFinite(movie.watchedAt)
    ? movie.watchedAt
    : now;
  const visitCount = typeof movie.visitCount === 'number' && movie.visitCount > 0
    ? Math.floor(movie.visitCount)
    : 1;

  return {
    id,
    title: movie.title || 'Untitled',
    poster_url: movie.poster_url || null,
    type: movie.type || 'Movie',
    year: movie.year || null,
    rating: movie.rating ?? null,
    genre: movie.genre || null,
    language: movie.language || null,
    uploaded_by: movie.uploaded_by || null,
    watchedAt,
    visitCount,
    lastPath: `/watch/${id}`,
  };
}

export function parseStoredWatchHistory(raw) {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const result = [];
    for (const item of parsed) {
      const normalized = normalizeHistoryEntry(item);
      if (!normalized) continue;
      const key = String(normalized.id);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(normalized);
      if (result.length >= MAX_WATCH_HISTORY) break;
    }
    return result.sort((a, b) => (b.watchedAt || 0) - (a.watchedAt || 0));
  } catch {
    return [];
  }
}

export function recordWatchHistory(list, movie, now = Date.now(), limit = MAX_WATCH_HISTORY) {
  const safeList = Array.isArray(list) ? list : [];
  const normalized = normalizeHistoryEntry(movie, now);
  if (!normalized) return safeList;

  const targetKey = String(normalized.id);
  const existing = safeList.find((item) => item && String(item.id) === targetKey);
  const nextEntry = existing
    ? {
        ...existing,
        ...normalized,
        poster_url: normalized.poster_url || existing.poster_url || null,
        uploaded_by: normalized.uploaded_by || existing.uploaded_by || null,
        watchedAt: now,
        visitCount: (existing.visitCount || 1) + 1,
      }
    : { ...normalized, watchedAt: now, visitCount: 1 };

  const rest = safeList.filter((item) => item && String(item.id) !== targetKey);
  return [nextEntry, ...rest].slice(0, Math.max(1, limit));
}

export function removeWatchHistoryItem(list, id) {
  const safeList = Array.isArray(list) ? list : [];
  if (id === null || id === undefined || id === '') return safeList;
  const targetKey = String(id);
  return safeList.filter((item) => item && String(item.id) !== targetKey);
}

export function readWatchHistoryFromStorage(storage) {
  if (!storage || typeof storage.getItem !== 'function') return [];
  try {
    return parseStoredWatchHistory(storage.getItem(WATCH_HISTORY_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function writeWatchHistoryToStorage(storage, list) {
  if (!storage || typeof storage.setItem !== 'function') return;
  try {
    const safeList = Array.isArray(list) ? list.slice(0, MAX_WATCH_HISTORY) : [];
    storage.setItem(WATCH_HISTORY_STORAGE_KEY, JSON.stringify(safeList));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function formatRelativeWatchTime(timestamp, now = Date.now(), language = 'en') {
  const isRw = language === 'rw';
  if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) {
    return isRw ? 'Vuba' : 'Recently';
  }
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return isRw ? 'Ubu nyine' : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return isRw ? `Hashize imin ${diffMin}` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return isRw ? `Hashize amasaha ${diffHr}` : `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return isRw ? 'Ejo hashize' : 'Yesterday';
  if (diffDays < 30) return isRw ? `Hashize iminsi ${diffDays}` : `${diffDays}d ago`;
  return isRw ? 'Vuba' : 'Earlier';
}

export function rankUpNextMovies(currentMovie, allMovies = [], { limit = 6 } = {}) {
  if (!Array.isArray(allMovies) || allMovies.length === 0) return [];
  const currentId = currentMovie?.id !== undefined && currentMovie?.id !== null
    ? String(currentMovie.id)
    : null;
  const currentInterpreter = normalizeText(currentMovie?.uploaded_by);
  const currentGenres = splitNormalizedTokens(currentMovie?.genre).map((g) => g.toLowerCase());
  const currentType = normalizeText(currentMovie?.type);
  const currentLang = normalizeText(currentMovie?.language);

  const scored = [];
  for (const candidate of allMovies) {
    if (!candidate || candidate.id === undefined || candidate.id === null) continue;
    if (currentId !== null && String(candidate.id) === currentId) continue;

    let score = 0;
    const candidateInterpreter = normalizeText(candidate.uploaded_by);
    const sameInterpreter = Boolean(
      currentInterpreter &&
      candidateInterpreter &&
      (candidateInterpreter === currentInterpreter ||
        candidateInterpreter.includes(currentInterpreter) ||
        currentInterpreter.includes(candidateInterpreter))
    );
    if (sameInterpreter) score += 50;

    const candidateGenres = splitNormalizedTokens(candidate.genre);
    const sharedGenres = candidateGenres.filter((g) => currentGenres.includes(g.toLowerCase()));
    if (sharedGenres.length > 0) {
      score += Math.min(54, sharedGenres.length * 18);
    }

    const sameType = Boolean(currentType && normalizeText(candidate.type) === currentType);
    if (sameType) score += 12;

    const sameLang = Boolean(currentLang && normalizeText(candidate.language) === currentLang);
    if (sameLang) score += 8;

    const fiveStar = normalizeBaseRatingToFiveScale(candidate.rating);
    if (fiveStar !== null) score += fiveStar * 2;

    const views = Number(candidate.views || 0);
    if (Number.isFinite(views) && views > 0) {
      score += Math.min(8, Math.log10(views + 1) * 2);
    }

    let upNextReason = 'Popular Pick';
    if (sameInterpreter) {
      upNextReason = `More by ${candidate.uploaded_by || currentMovie.uploaded_by}`;
    } else if (sharedGenres.length > 0) {
      upNextReason = `Similar ${sharedGenres[0]}`;
    } else if (sameType && candidate.type && candidate.type !== 'Movie') {
      upNextReason = `More ${candidate.type}`;
    } else if (sameLang && candidate.language) {
      upNextReason = `${candidate.language} Pick`;
    }

    scored.push({
      movie: { ...candidate, upNextReason },
      score,
      views,
    });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.views - a.views ||
      String(a.movie.title || '').localeCompare(String(b.movie.title || ''))
  );

  return scored.slice(0, Math.max(0, limit)).map((entry) => entry.movie);
}

export function filterMoviesByMood(movies = [], moodId = 'any') {
  if (!Array.isArray(movies)) return [];
  const mood = TONIGHT_MOODS.find((item) => item.id === moodId) || TONIGHT_MOODS[0];
  if (!mood || mood.id === 'any') return movies;

  if (Array.isArray(mood.matchTypes) && mood.matchTypes.length > 0) {
    const allowed = new Set(mood.matchTypes.map((t) => t.toLowerCase()));
    return movies.filter((m) => allowed.has(normalizeText(m?.type)));
  }

  const genreTokens = mood.matchGenres || [];
  if (genreTokens.length === 0) return movies;
  return movies.filter((m) => {
    const genreStr = normalizeText(m?.genre);
    return genreTokens.some((token) => genreStr.includes(token));
  });
}

export function getAvailableInterpreters(movies = [], limit = 8) {
  if (!Array.isArray(movies)) return [];
  const counts = new Map();
  for (const movie of movies) {
    const raw = String(movie?.uploaded_by || '').trim();
    if (!raw) continue;
    counts.set(raw, (counts.get(raw) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

export function pickTonightsMovie(
  movies = [],
  { mood = 'any', interpreter = 'All', excludeIds = [], seed = null } = {}
) {
  if (!Array.isArray(movies) || movies.length === 0) return null;

  let pool = filterMoviesByMood(movies, mood);
  if (interpreter && interpreter !== 'All') {
    const target = normalizeText(interpreter);
    pool = pool.filter((m) => normalizeText(m?.uploaded_by).includes(target));
  }
  if (pool.length === 0) return null;

  const excluded = new Set((Array.isArray(excludeIds) ? excludeIds : []).map((id) => String(id)));
  const freshPool = pool.filter((m) => !excluded.has(String(m?.id)));
  const candidates = freshPool.length > 0 ? freshPool : pool;

  const rawIndex =
    typeof seed === 'number' && Number.isFinite(seed)
      ? Math.abs(Math.floor(seed)) % candidates.length
      : Math.floor(Math.random() * candidates.length);

  return candidates[rawIndex] || null;
}

export function shouldFocusGlobalSearch(event) {
  if (!event || event.defaultPrevented) return false;
  const target = event.target;
  const tag = String(target?.tagName || '').toUpperCase();
  const isEditable =
    Boolean(target?.isContentEditable) ||
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT';

  const key = String(event.key || '');
  const isCmdOrCtrlK = (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && key.toLowerCase() === 'k';
  if (isCmdOrCtrlK) {
    return true;
  }

  const isSlash = key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey;
  if (isSlash && !isEditable) {
    return true;
  }

  return false;
}
