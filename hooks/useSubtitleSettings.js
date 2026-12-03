import { useState, useEffect, useCallback } from 'react';
import {
  SUBTITLE_SETTINGS_STORAGE_KEY,
  createDefaultSubtitleSettings,
  normalizeSubtitleSettings,
  toggleOriginalKinyarwandaMode,
  readSubtitleSettingsFromStorage,
  writeSubtitleSettingsToStorage,
} from '../lib/subtitle-appearance';

let sharedSettings = createDefaultSubtitleSettings();
let hasHydrated = false;
const listeners = new Set();

function notifyAll() {
  const snapshot = sharedSettings;
  listeners.forEach((listener) => listener(snapshot));
}

function hydrateFromStorage() {
  if (typeof window === 'undefined') return sharedSettings;
  sharedSettings = readSubtitleSettingsFromStorage(window.localStorage);
  hasHydrated = true;
  return sharedSettings;
}

function commitSettings(nextRaw) {
  sharedSettings = normalizeSubtitleSettings(nextRaw);
  hasHydrated = true;
  if (typeof window !== 'undefined') {
    writeSubtitleSettingsToStorage(window.localStorage, sharedSettings);
  }
  notifyAll();
  return sharedSettings;
}

export function useSubtitleSettings() {
  // Always start with deterministic SSR defaults, then hydrate in useEffect to avoid hydration mismatch
  const [settings, setSettings] = useState(() => createDefaultSubtitleSettings());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const initial = hasHydrated ? sharedSettings : hydrateFromStorage();
    setSettings(initial);
    setHydrated(true);

    const handleChange = (nextSnapshot) => {
      setSettings(nextSnapshot);
    };

    const handleStorage = (event) => {
      if (!event || !event.key || event.key === SUBTITLE_SETTINGS_STORAGE_KEY) {
        const synced = hydrateFromStorage();
        setSettings(synced);
        notifyAll();
      }
    };

    listeners.add(handleChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      listeners.delete(handleChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const updateSettings = useCallback((patchOrUpdater) => {
    const base = hasHydrated ? sharedSettings : hydrateFromStorage();
    const patch =
      typeof patchOrUpdater === 'function' ? patchOrUpdater(base) : patchOrUpdater;
    return commitSettings({
      ...base,
      ...(patch && typeof patch === 'object' ? patch : {}),
    });
  }, []);

  const setMode = useCallback(
    (mode) => updateSettings({ mode, captionsEnabled: true }),
    [updateSettings]
  );

  const toggleOriginalKinyarwanda = useCallback(
    () =>
      updateSettings((prev) => ({
        mode: toggleOriginalKinyarwandaMode(prev.mode),
        captionsEnabled: true,
      })),
    [updateSettings]
  );

  const toggleCaptions = useCallback(
    () =>
      updateSettings((prev) => ({
        captionsEnabled: !prev.captionsEnabled,
      })),
    [updateSettings]
  );

  const setCaptionsEnabled = useCallback(
    (enabled) => updateSettings({ captionsEnabled: Boolean(enabled) }),
    [updateSettings]
  );

  const resetDefaults = useCallback(
    () => commitSettings(createDefaultSubtitleSettings()),
    []
  );

  return {
    settings,
    hydrated,
    updateSettings,
    setMode,
    toggleOriginalKinyarwanda,
    toggleCaptions,
    setCaptionsEnabled,
    resetDefaults,
  };
}
