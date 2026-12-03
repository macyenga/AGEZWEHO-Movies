import { extractYouTubeVideoId } from '../trailers.js';
import {
  normalizeLrcLibRecord,
  normalizeLyricsOvhRecord,
  parseYoutubeTitleArtist,
  rankOpenLyricsResults,
} from '../open-lyrics-helpers.js';

const USER_AGENT = 'AgasobanuyeRW/1.0 (https://agasobanuye.rw)';

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function detectYoutubeOembedMetadata(url = '') {
  const videoId = extractYouTubeVideoId(url);
  if (!videoId) return null;

  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${videoId}`
  )}&format=json`;
  const data = await fetchJsonWithTimeout(oembedUrl, {}, 4000);
  if (!data || !data.title) return null;

  const parsed = parseYoutubeTitleArtist(data.title, data.author_name || '');
  return {
    videoId,
    rawTitle: String(data.title || '').trim(),
    authorName: String(data.author_name || '').trim(),
    title: parsed.title,
    artist: parsed.artist,
  };
}

async function queryLrcLib({ q = '', title = '', artist = '' }) {
  const requests = [];
  if (title && artist) {
    requests.push(
      fetchJsonWithTimeout(
        `https://lrclib.net/api/get?artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(title)}`,
        {},
        5500
      )
    );
  }

  const searchQuery = String(q || [artist, title].filter(Boolean).join(' ')).trim();
  if (searchQuery) {
    requests.push(
      fetchJsonWithTimeout(
        `https://lrclib.net/api/search?q=${encodeURIComponent(searchQuery)}`,
        {},
        6000
      )
    );
  }

  if (requests.length === 0) return [];
  const payloads = await Promise.all(requests);
  const collected = [];

  for (const payload of payloads) {
    if (!payload) continue;
    if (Array.isArray(payload)) {
      for (const row of payload) {
        const norm = normalizeLrcLibRecord(row);
        if (norm) collected.push(norm);
      }
    } else if (typeof payload === 'object') {
      const norm = normalizeLrcLibRecord(payload);
      if (norm) collected.push(norm);
    }
  }

  return collected;
}

async function queryLyricsOvh({ title = '', artist = '' }) {
  if (!title || !artist) return [];
  const data = await fetchJsonWithTimeout(
    `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`,
    {},
    5000
  );
  if (!data || !data.lyrics) return [];
  const norm = normalizeLyricsOvhRecord({ title, artist, lyrics: data.lyrics });
  return norm ? [norm] : [];
}

export async function searchOpenSourceLyrics({
  q = '',
  title = '',
  artist = '',
  url = '',
} = {}) {
  let cleanQ = String(q || '').trim().slice(0, 180);
  let cleanTitle = String(title || '').trim().slice(0, 140);
  let cleanArtist = String(artist || '').trim().slice(0, 120);
  let detectedMeta = null;

  if (url && (!cleanTitle || !cleanQ)) {
    detectedMeta = await detectYoutubeOembedMetadata(url);
    if (detectedMeta) {
      if (!cleanTitle && detectedMeta.title) cleanTitle = detectedMeta.title;
      if (!cleanArtist && detectedMeta.artist) cleanArtist = detectedMeta.artist;
    }
  }

  const effectiveQuery = cleanQ || [cleanArtist, cleanTitle].filter(Boolean).join(' ').trim();
  if (!effectiveQuery && !cleanTitle) {
    return {
      results: [],
      queryUsed: '',
      detectedMeta,
      total: 0,
    };
  }

  let rawMatches = await queryLrcLib({
    q: effectiveQuery,
    title: cleanTitle,
    artist: cleanArtist,
  });

  if (rawMatches.length === 0 && cleanTitle && cleanArtist) {
    rawMatches = await queryLyricsOvh({
      title: cleanTitle,
      artist: cleanArtist,
    });
  }

  const results = rankOpenLyricsResults(rawMatches, {
    title: cleanTitle || effectiveQuery,
    artist: cleanArtist,
    limit: 8,
  });

  return {
    results,
    queryUsed: effectiveQuery,
    detectedMeta,
    total: results.length,
  };
}
