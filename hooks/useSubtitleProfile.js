import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  SUBTITLE_PROFILE_STORAGE_KEY,
  createDefaultSubtitleProfile,
  sanitizeSubtitleProfile,
  sanitizeSubtitlePreferences,
  upsertSavedSubtitleTrack,
  removeSavedSubtitleTrack,
  mergeSubtitleProfiles,
  readGuestSubtitleProfile,
  writeGuestSubtitleProfile,
} from '../lib/subtitle-profile';

let sharedProfile = createDefaultSubtitleProfile();
let hasHydrated = false;
let sharedSyncing = false;
let sharedSyncedToProfile = false;
let activeSyncUserId = null;
let inFlightSyncUserId = null;
let localMutationVersion = 0;
let mutationQueue = Promise.resolve();

const listeners = new Set();

function getSnapshot() {
  return {
    profile: sharedProfile,
    preferences: sharedProfile.preferences,
    savedTracks: sharedProfile.savedTracks,
    loaded: hasHydrated,
    syncing: sharedSyncing,
    syncedToProfile: sharedSyncedToProfile,
  };
}

function broadcast() {
  const snapshot = getSnapshot();
  listeners.forEach((listener) => listener(snapshot));
}

function hydrateFromStorage() {
  if (typeof window === 'undefined') return sharedProfile;
  sharedProfile = readGuestSubtitleProfile(window.localStorage);
  hasHydrated = true;
  return sharedProfile;
}

function commitLocalProfile(nextProfile) {
  sharedProfile = sanitizeSubtitleProfile(nextProfile);
  hasHydrated = true;
  if (typeof window !== 'undefined') {
    writeGuestSubtitleProfile(window.localStorage, sharedProfile);
  }
  broadcast();
}

async function getAccessToken() {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch {
    return null;
  }
}

async function syncProfileRequest(profile, mode = 'replace') {
  const token = await getAccessToken();
  if (!token) return null;

  const res = await fetch('/api/subtitles/profile', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ profile, mode }),
  });

  if (!res.ok) {
    throw new Error(`Subtitle profile sync failed (${res.status})`);
  }
  return res.json();
}

function queueProfilePersist(nextProfile) {
  mutationQueue = mutationQueue
    .then(async () => {
      sharedSyncing = true;
      broadcast();
      await syncProfileRequest(nextProfile, 'replace');
      sharedSyncedToProfile = true;
    })
    .catch(() => {
      // Preserve localStorage copy if network sync temporarily fails
    })
    .finally(() => {
      sharedSyncing = false;
      broadcast();
    });
}

export function useSubtitleProfile() {
  const { user } = useAuth();
  const userId = user?.id || null;

  const [state, setState] = useState(() => getSnapshot());

  useEffect(() => {
    if (!hasHydrated) {
      hydrateFromStorage();
    }
    setState(getSnapshot());

    const handleUpdate = (snapshot) => {
      setState(snapshot);
    };

    const handleStorage = (e) => {
      if (!e || !e.key || e.key === SUBTITLE_PROFILE_STORAGE_KEY) {
        hydrateFromStorage();
        broadcast();
      }
    };

    listeners.add(handleUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      listeners.delete(handleUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!userId) {
      if (activeSyncUserId !== null || sharedSyncedToProfile) {
        activeSyncUserId = null;
        inFlightSyncUserId = null;
        sharedSyncedToProfile = false;
        sharedSyncing = false;
        broadcast();
      }
      return;
    }

    if (activeSyncUserId === userId || inFlightSyncUserId === userId) {
      return;
    }

    let cancelled = false;
    inFlightSyncUserId = userId;
    sharedSyncing = true;
    broadcast();

    const versionAtStart = localMutationVersion;
    const localProfile = hasHydrated ? sharedProfile : hydrateFromStorage();

    syncProfileRequest(localProfile, 'merge')
      .then((data) => {
        if (cancelled || !data?.profile) return;

        activeSyncUserId = userId;
        sharedSyncedToProfile = true;

        if (localMutationVersion !== versionAtStart) {
          const remerged = mergeSubtitleProfiles(sharedProfile, data.profile);
          commitLocalProfile(remerged);
          queueProfilePersist(remerged);
        } else {
          commitLocalProfile(data.profile);
        }
      })
      .catch(() => {
        if (!cancelled) {
          sharedSyncedToProfile = false;
        }
      })
      .finally(() => {
        if (inFlightSyncUserId === userId) {
          inFlightSyncUserId = null;
        }
        sharedSyncing = false;
        broadcast();
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const updatePreferences = useCallback(
    (partial) => {
      const current = hasHydrated ? sharedProfile : hydrateFromStorage();
      const nextPrefs = sanitizeSubtitlePreferences({
        ...current.preferences,
        ...(partial && typeof partial === 'object' ? partial : {}),
      });
      const nextProfile = {
        ...current,
        preferences: nextPrefs,
        updatedAt: Date.now(),
      };
      localMutationVersion += 1;
      commitLocalProfile(nextProfile);
      if (userId) queueProfilePersist(nextProfile);
      return nextPrefs;
    },
    [userId]
  );

  const saveSubtitleTrack = useCallback(
    (track) => {
      const current = hasHydrated ? sharedProfile : hydrateFromStorage();
      const nextProfile = upsertSavedSubtitleTrack(current, track, Date.now());
      localMutationVersion += 1;
      commitLocalProfile(nextProfile);
      if (userId) queueProfilePersist(nextProfile);
      return nextProfile.savedTracks[0] || null;
    },
    [userId]
  );

  const removeSubtitleTrack = useCallback(
    (trackId) => {
      const current = hasHydrated ? sharedProfile : hydrateFromStorage();
      const nextProfile = removeSavedSubtitleTrack(current, trackId, Date.now());
      if (nextProfile !== current) {
        localMutationVersion += 1;
        commitLocalProfile(nextProfile);
        if (userId) queueProfilePersist(nextProfile);
      }
    },
    [userId]
  );

  return {
    profile: state.profile,
    preferences: state.preferences,
    savedTracks: state.savedTracks,
    loaded: state.loaded,
    syncing: state.syncing,
    syncedToProfile: state.syncedToProfile,
    isAuthenticated: Boolean(userId),
    updatePreferences,
    saveSubtitleTrack,
    removeSubtitleTrack,
  };
}
