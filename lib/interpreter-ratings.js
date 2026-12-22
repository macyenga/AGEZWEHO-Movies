import { clampStars, normalizeBaseRatingToFiveScale } from './ratings.js';
import { slugifyInterpreterName } from './interpreters.js';

export const INTERPRETER_RATINGS_STORAGE_KEY = 'agasobanuye_interpreter_ratings_v1';

export const QUICK_DONATE_AMOUNTS = [500, 1000, 2000, 5000];

export function resolveInterpreterRatingKey(interpreterNameOrSlug) {
  const clean = String(interpreterNameOrSlug || '').trim();
  if (!clean) return '';
  return slugifyInterpreterName(clean);
}

export function parseStoredInterpreterRatings(raw) {
  if (!raw || typeof raw !== 'string') return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out = {};
    for (const [slug, entry] of Object.entries(parsed)) {
      if (!slug) continue;
      const stars = typeof entry === 'number' ? clampStars(entry) : clampStars(entry?.stars);
      if (stars > 0) {
        out[slug] = {
          stars,
          updatedAt: typeof entry?.updatedAt === 'number' ? entry.updatedAt : Date.now(),
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function readInterpreterRatingsFromStorage(storage) {
  if (!storage || typeof storage.getItem !== 'function') return {};
  try {
    return parseStoredInterpreterRatings(storage.getItem(INTERPRETER_RATINGS_STORAGE_KEY));
  } catch {
    return {};
  }
}

export function writeInterpreterRatingsToStorage(storage, map) {
  if (!storage || typeof storage.setItem !== 'function') return;
  try {
    storage.setItem(INTERPRETER_RATINGS_STORAGE_KEY, JSON.stringify(map || {}));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function setInterpreterRatingInMap(map, interpreterNameOrSlug, stars, now = Date.now()) {
  const key = resolveInterpreterRatingKey(interpreterNameOrSlug);
  const safe = map && typeof map === 'object' ? { ...map } : {};
  if (!key) return safe;
  const valid = clampStars(stars);
  if (valid === 0) {
    delete safe[key];
    return safe;
  }
  safe[key] = { stars: valid, updatedAt: now };
  return safe;
}

/**
 * Combines an optional 10-point catalog baseline rating with the user's saved 1-5 star
 * rating for an interpreter without inventing fake vote counts.
 */
export function calculateInterpreterRatingSummary({ baseRating = null, userStars = 0 } = {}) {
  const baseline = normalizeBaseRatingToFiveScale(baseRating);
  const validUser = clampStars(userStars);

  if (baseline !== null && validUser > 0) {
    return {
      average: Math.round(((baseline + validUser) / 2) * 10) / 10,
      count: 2,
      userStars: validUser,
      baseline,
    };
  }
  if (validUser > 0) {
    return {
      average: validUser,
      count: 1,
      userStars: validUser,
      baseline: null,
    };
  }
  if (baseline !== null) {
    return {
      average: baseline,
      count: 1,
      userStars: 0,
      baseline,
    };
  }
  return {
    average: 0,
    count: 0,
    userStars: 0,
    baseline: null,
  };
}

/**
 * Builds a ready-to-paste message for Telegram/WhatsApp movie comment groups.
 */
export function buildSocialDiscussionPrompt({ movieTitle = '', interpreterName = '', comment = '', pageUrl = '' } = {}) {
  const lines = [];
  if (movieTitle) {
    lines.push(
      interpreterName
        ? `🎬 ${movieTitle} (${interpreterName})`
        : `🎬 ${movieTitle}`
    );
  } else if (interpreterName) {
    lines.push(`🎙️ ${interpreterName}`);
  }
  const cleanComment = String(comment || '').trim();
  if (cleanComment) {
    lines.push(cleanComment);
  }
  if (pageUrl) {
    lines.push(pageUrl);
  }
  return lines.join('\n').trim();
}
