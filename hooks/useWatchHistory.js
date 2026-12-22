import { useState, useEffect, useCallback } from 'react';
import {
  WATCH_HISTORY_STORAGE_KEY,
  readWatchHistoryFromStorage,
  writeWatchHistoryToStorage,
  recordWatchHistory,
  removeWatchHistoryItem,
} from '../lib/watch-experience';

const WATCH_HISTORY_EVENT = 'agasobanuye-watch-history-change';

let sharedHistory = [];
let hasHydrated = false;
const listeners = new Set();

function getSnapshot() {
  return {
    history: sharedHistory,
    loaded: hasHydrated,
  };
}

function broadcast() {
  const snapshot = getSnapshot();
  listeners.forEach((listener) => listener(snapshot));
}

function hydrateFromStorage() {
  if (typeof window === 'undefined') return sharedHistory;
  sharedHistory = readWatchHistoryFromStorage(window.localStorage);
  hasHydrated = true;
  return sharedHistory;
}

function commitHistory(nextList) {
  sharedHistory = nextList;
  hasHydrated = true;
  if (typeof window !== 'undefined') {
    writeWatchHistoryToStorage(window.localStorage, nextList);
    window.dispatchEvent(new CustomEvent(WATCH_HISTORY_EVENT, { detail: nextList }));
  }
  broadcast();
}

export function useWatchHistory() {
  const [state, setState] = useState(() => getSnapshot());

  useEffect(() => {
    if (!hasHydrated) {
      hydrateFromStorage();
    }
    setState(getSnapshot());

    const handleLocalUpdate = (snapshot) => {
      setState(snapshot);
    };

    const handleStorage = (e) => {
      if (!e || !e.key || e.key === WATCH_HISTORY_STORAGE_KEY) {
        hydrateFromStorage();
        broadcast();
      }
    };

    listeners.add(handleLocalUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      listeners.delete(handleLocalUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const recordWatched = useCallback((movie) => {
    if (!movie || movie.id === null || movie.id === undefined || movie.id === '') return;
    const base = hasHydrated ? sharedHistory : hydrateFromStorage();
    const next = recordWatchHistory(base, movie, Date.now());
    commitHistory(next);
  }, []);

  const removeFromHistory = useCallback((id) => {
    const base = hasHydrated ? sharedHistory : hydrateFromStorage();
    const next = removeWatchHistoryItem(base, id);
    commitHistory(next);
  }, []);

  const clearHistory = useCallback(() => {
    commitHistory([]);
  }, []);

  return {
    history: state.history,
    loaded: state.loaded,
    recordWatched,
    removeFromHistory,
    clearHistory,
  };
}
