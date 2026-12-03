import {
  CURATED_MUSIC_SONGS,
  applyCommunityCorrectionsToCues,
  buildCustomMusicSong,
  filterMusicSongs,
} from '../music-translator.js';

function getMusicStore() {
  if (!global.__aiStudioMusicStore) {
    global.__aiStudioMusicStore = {
      customSongs: [],
      songOverridesById: {},
      correctionsBySongId: {
        'stromae-papaoutai': [
          {
            id: 'corr-seed-1',
            songId: 'stromae-papaoutai',
            cueIndex: 5,
            correctedRwText: 'Papa wawe ari hehe? Mbwira rwose aho papa wawe aherereye?',
            contributorName: 'Aline U. (Kigali)',
            note: 'Natural Kinyarwanda phrasing that matches the chorus rhythm.',
            votes: 6,
            createdAt: new Date(Date.now() - 86400000).toISOString(),
          },
        ],
        'sauti-sol-suzanna': [
          {
            id: 'corr-seed-2',
            songId: 'sauti-sol-suzanna',
            cueIndex: 6,
            correctedRwText: 'Urukundo nyarwo ntirugurwa ifaranga',
            contributorName: 'Jean Claude M.',
            note: 'More poetic East African phrasing.',
            votes: 4,
            createdAt: new Date(Date.now() - 43200000).toISOString(),
          },
        ],
      },
    };
  }
  if (!global.__aiStudioMusicStore.songOverridesById) {
    global.__aiStudioMusicStore.songOverridesById = {};
  }
  return global.__aiStudioMusicStore;
}

export function getAllMusicSongs(filters = {}) {
  const store = getMusicStore();
  const combined = [...store.customSongs, ...CURATED_MUSIC_SONGS].map((song) => {
    const override = store.songOverridesById[song.id] || {};
    const mergedSong = {
      ...song,
      ...override,
    };
    const corrections = store.correctionsBySongId[song.id] || [];
    return {
      ...mergedSong,
      cues: applyCommunityCorrectionsToCues(mergedSong.cues || [], corrections),
      correctionCount: corrections.length,
    };
  });

  return filterMusicSongs(combined, filters);
}

export function getMusicSongById(songId) {
  if (!songId) return null;
  const all = getAllMusicSongs();
  return all.find((s) => s.id === String(songId).trim()) || null;
}

export function saveCustomMusicSong(input) {
  const store = getMusicStore();
  const built = buildCustomMusicSong(input);
  if (!built.ok) {
    return built;
  }
  store.customSongs.unshift(built.song);
  return {
    ok: true,
    song: {
      ...built.song,
      cues: applyCommunityCorrectionsToCues(built.song.cues, []),
      correctionCount: 0,
    },
  };
}

export function updateMusicSongData({ songId, cues, meaning, openSourceLabel } = {}) {
  const cleanId = String(songId || '').trim();
  const existing = getMusicSongById(cleanId);
  if (!existing) {
    return { ok: false, status: 404, error: 'Song not found in catalog.' };
  }

  const store = getMusicStore();
  const prev = store.songOverridesById[cleanId] || {};
  const nextOverride = { ...prev };

  if (Array.isArray(cues) && cues.length > 0) {
    nextOverride.cues = cues;
  }
  if (meaning && typeof meaning === 'object') {
    nextOverride.meaning = meaning;
  }
  if (openSourceLabel) {
    nextOverride.openSourceLabel = String(openSourceLabel).slice(0, 80);
  }

  store.songOverridesById[cleanId] = nextOverride;
  return {
    ok: true,
    song: getMusicSongById(cleanId),
  };
}

export function getCorrectionsForSong(songId) {
  const store = getMusicStore();
  return (store.correctionsBySongId[String(songId || '').trim()] || []).slice();
}

export function submitMusicCorrection({
  songId,
  cueIndex,
  correctedRwText,
  contributorName = 'Kigali Listener',
  note = '',
} = {}) {
  const cleanSongId = String(songId || '').trim();
  const song = getMusicSongById(cleanSongId);
  if (!song) {
    return { ok: false, status: 404, error: 'Song not found in catalog.' };
  }

  const parsedCueIndex = Number(cueIndex);
  if (!Number.isInteger(parsedCueIndex) || parsedCueIndex < 1) {
    return { ok: false, status: 400, error: 'Valid lyric line number is required.' };
  }

  const cleanText = String(correctedRwText || '').trim().slice(0, 280);
  if (cleanText.length < 2) {
    return { ok: false, status: 400, error: 'Correction text must be at least 2 characters.' };
  }

  const cleanContributor = String(contributorName || 'Kigali Listener').trim().slice(0, 60) || 'Kigali Listener';
  const cleanNote = String(note || '').trim().slice(0, 200);

  const store = getMusicStore();
  if (!Array.isArray(store.correctionsBySongId[cleanSongId])) {
    store.correctionsBySongId[cleanSongId] = [];
  }

  const correction = {
    id: `corr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    songId: cleanSongId,
    cueIndex: parsedCueIndex,
    correctedRwText: cleanText,
    contributorName: cleanContributor,
    note: cleanNote,
    votes: 1,
    createdAt: new Date().toISOString(),
  };

  store.correctionsBySongId[cleanSongId].unshift(correction);

  const updatedSong = getMusicSongById(cleanSongId);
  return {
    ok: true,
    correction,
    cues: updatedSong?.cues || [],
    correctionCount: updatedSong?.correctionCount || 0,
  };
}

export function upvoteMusicCorrection({ songId, correctionId } = {}) {
  const cleanSongId = String(songId || '').trim();
  const cleanCorrId = String(correctionId || '').trim();
  const store = getMusicStore();
  const list = store.correctionsBySongId[cleanSongId];
  if (!Array.isArray(list)) {
    return { ok: false, status: 404, error: 'Correction not found.' };
  }

  const target = list.find((c) => c.id === cleanCorrId);
  if (!target) {
    return { ok: false, status: 404, error: 'Correction not found.' };
  }

  target.votes = (Number(target.votes) || 1) + 1;
  const updatedSong = getMusicSongById(cleanSongId);
  return {
    ok: true,
    correction: target,
    cues: updatedSong?.cues || [],
  };
}
