import { useState, useEffect, useCallback } from 'react';
import {
  INTERPRETER_RATINGS_STORAGE_KEY,
  resolveInterpreterRatingKey,
  readInterpreterRatingsFromStorage,
  writeInterpreterRatingsToStorage,
  setInterpreterRatingInMap,
  calculateInterpreterRatingSummary,
} from '../lib/interpreter-ratings';

const EVENT_NAME = 'agasobanuye-interpreter-ratings-change';

let sharedMap = {};
let hasHydrated = false;
const listeners = new Set();

function hydrate() {
  if (typeof window === 'undefined') return sharedMap;
  sharedMap = readInterpreterRatingsFromStorage(window.localStorage);
  hasHydrated = true;
  return sharedMap;
}

function broadcast(nextMap) {
  sharedMap = nextMap;
  hasHydrated = true;
  if (typeof window !== 'undefined') {
    writeInterpreterRatingsToStorage(window.localStorage, nextMap);
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: nextMap }));
  }
  listeners.forEach((fn) => fn(nextMap));
}

export function useInterpreterRatings() {
  const [ratingsMap, setRatingsMap] = useState(() => (hasHydrated ? sharedMap : {}));

  useEffect(() => {
    const initial = hasHydrated ? sharedMap : hydrate();
    setRatingsMap(initial);

    const onLocal = (next) => setRatingsMap(next);
    const onStorage = (e) => {
      if (!e || !e.key || e.key === INTERPRETER_RATINGS_STORAGE_KEY) {
        const synced = hydrate();
        listeners.forEach((fn) => fn(synced));
      }
    };

    listeners.add(onLocal);
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(onLocal);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const rateInterpreter = useCallback((interpreterNameOrSlug, stars) => {
    if (!interpreterNameOrSlug) return;
    const current = hasHydrated ? sharedMap : hydrate();
    const next = setInterpreterRatingInMap(current, interpreterNameOrSlug, stars);
    broadcast(next);
  }, []);

  const getInterpreterRatingSummary = useCallback(
    (interpreterNameOrSlug, baseRating = null) => {
      const key = resolveInterpreterRatingKey(interpreterNameOrSlug);
      const userStars = key ? ratingsMap?.[key]?.stars || 0 : 0;
      return calculateInterpreterRatingSummary({ baseRating, userStars });
    },
    [ratingsMap]
  );

  return {
    ratingsMap,
    rateInterpreter,
    getInterpreterRatingSummary,
  };
}
