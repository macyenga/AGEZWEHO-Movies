import { parseSyncedLyrics } from './music-translator.js';

const YT_NOISE_PATTERNS = [
  /\((?:official\s+)?(?:music\s+)?video\)/gi,
  /\[(?:official\s+)?(?:music\s+)?video\]/gi,
  /\((?:official\s+)?audio\)/gi,
  /\[(?:official\s+)?audio\]/gi,
  /\((?:official\s+)?lyric(?:s)?(?:\s+video)?\)/gi,
  /\[(?:official\s+)?lyric(?:s)?(?:\s+video)?\]/gi,
  /\((?:hd|4k|hq|live(?:\s+(?:version|worship|performance|session))?|remastered)\)/gi,
  /\[(?:hd|4k|hq|live(?:\s+(?:version|worship|performance|session))?|remastered)\]/gi,
  /\|\s*vevo$/gi,
];

const LANGUAGE_TO_ISO = {
  english: 'en',
  french: 'fr',
  swahili: 'sw',
  spanish: 'es',
  korean: 'ko',
  gospel: 'en',
  all: 'en',
};

export function mapMusicLanguageToIsoCode(sourceLanguage = 'English') {
  const key = String(sourceLanguage || '').trim().toLowerCase();
  return LANGUAGE_TO_ISO[key] || 'auto';
}

export function detectOpenTranslatorSourceIso(sourceLanguage = 'English', sampleLines = []) {
  const mapped = mapMusicLanguageToIsoCode(sourceLanguage);
  if (mapped !== 'auto') return mapped;

  const sample = (Array.isArray(sampleLines) ? sampleLines : []).join(' ').toLowerCase();
  if (/\b(na|ya|wa|kwa|mimi|wewe|upendo|mungu|siku)\b/.test(sample)) return 'sw';
  if (/\b(je|tu|nous|vous|avec|pour|dans|mon|ton|est)\b/.test(sample)) return 'fr';
  if (/\b(que|por|con|para|una|pero|amor|corazón|vida)\b/.test(sample)) return 'es';
  return 'en';
}

export function escapeHtmlText(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function unescapeHtmlText(str = '') {
  return String(str || '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
}

export function buildMinTHtmlPayload(lines = []) {
  const body = (Array.isArray(lines) ? lines : [])
    .map((line, idx) => `<p data-i="${idx}">${escapeHtmlText(String(line || '').trim())}</p>`)
    .join('');
  return `<div>${body}</div>`;
}

export function parseMinTHtmlResponse(html = '', expectedCount = 0) {
  if (!html || typeof html !== 'string') return [];
  const results = new Array(Math.max(0, expectedCount)).fill('');
  const tagRegex = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
  let match;
  let pos = 0;

  while ((match = tagRegex.exec(html)) !== null) {
    const attrs = match[1] || '';
    const inner = unescapeHtmlText(String(match[2] || '').replace(/<[^>]+>/g, ''));
    const idxMatch = attrs.match(/data-i=["']?(\d+)["']?/i);
    const targetIdx = idxMatch ? Number(idxMatch[1]) : pos;
    if (expectedCount === 0 || (targetIdx >= 0 && targetIdx < expectedCount)) {
      results[targetIdx] = inner;
    }
    pos += 1;
  }

  return results;
}

export function deduplicateCueTexts(cues = []) {
  const uniqueLines = [];
  const seen = new Map();
  for (const cue of Array.isArray(cues) ? cues : []) {
    const text = String(cue?.text || '').replace(/\r?\n/g, ' ').trim();
    if (!text) continue;
    if (!seen.has(text)) {
      seen.set(text, uniqueLines.length);
      uniqueLines.push(text);
    }
  }
  return uniqueLines;
}

export function cleanVideoTrackTitle(rawTitle = '') {
  let clean = String(rawTitle || '').trim();
  for (const pattern of YT_NOISE_PATTERNS) {
    clean = clean.replace(pattern, ' ');
  }
  return clean.replace(/\s+/g, ' ').trim();
}

export function parseYoutubeTitleArtist(rawTitle = '', authorName = '') {
  const cleanedTitle = cleanVideoTrackTitle(rawTitle);
  const cleanedAuthor = String(authorName || '')
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .replace(/\s+Official$/i, '')
    .trim();

  if (!cleanedTitle) {
    return { title: '', artist: cleanedAuthor };
  }

  const sepMatch = cleanedTitle.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (sepMatch) {
    const artistPart = sepMatch[1].trim();
    const trackPart = sepMatch[2]
      .replace(/\s*(?:ft\.|feat\.)\s+.+$/i, '')
      .trim();
    return {
      artist: artistPart || cleanedAuthor,
      title: trackPart || cleanedTitle,
    };
  }

  return {
    artist: cleanedAuthor,
    title: cleanedTitle,
  };
}

export function countLyricLines(rawLyrics = '') {
  if (!rawLyrics || typeof rawLyrics !== 'string') return 0;
  return rawLyrics
    .split(/\r?\n/)
    .map((line) => line.replace(/^\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]\s*/, '').trim())
    .filter((line) => line && !/^\[(ti|ar|al|by|offset|re|ve):/i.test(line))
    .length;
}

export function normalizeLrcLibRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const syncedLyrics = typeof raw.syncedLyrics === 'string' ? raw.syncedLyrics.trim() : '';
  const plainLyrics = typeof raw.plainLyrics === 'string' ? raw.plainLyrics.trim() : '';
  if (!syncedLyrics && !plainLyrics) return null;

  const title = String(raw.trackName || raw.name || '').trim();
  const artist = String(raw.artistName || '').trim();
  if (!title) return null;

  const hasSyncedLyrics = Boolean(syncedLyrics);
  const primaryLyrics = syncedLyrics || plainLyrics;

  return {
    id: `lrclib-${raw.id || `${title}-${artist}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title,
    artist: artist || 'Unknown Artist',
    album: String(raw.albumName || '').trim(),
    durationSec: Number.isFinite(Number(raw.duration)) ? Math.round(Number(raw.duration)) : 0,
    instrumental: Boolean(raw.instrumental),
    hasSyncedLyrics,
    syncedLyrics,
    plainLyrics,
    preferredLyrics: primaryLyrics,
    lineCount: countLyricLines(primaryLyrics),
    sourceLabel: 'LRCLIB (Open Source)',
    licenseLabel: 'CC0 Open Lyrics',
  };
}

export function normalizeLyricsOvhRecord({ title = '', artist = '', lyrics = '' } = {}) {
  const plainLyrics = String(lyrics || '').trim();
  const cleanTitle = String(title || '').trim();
  if (!plainLyrics || !cleanTitle) return null;

  return {
    id: `lyricsovh-${`${cleanTitle}-${artist}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title: cleanTitle,
    artist: String(artist || 'Unknown Artist').trim(),
    album: '',
    durationSec: 0,
    instrumental: false,
    hasSyncedLyrics: false,
    syncedLyrics: '',
    plainLyrics,
    preferredLyrics: plainLyrics,
    lineCount: countLyricLines(plainLyrics),
    sourceLabel: 'Lyrics.ovh (Open Source)',
    licenseLabel: 'Open Lyrics Lookup',
  };
}

export function rankOpenLyricsResults(items = [], { title = '', artist = '', limit = 8 } = {}) {
  const targetTitle = String(title || '').trim().toLowerCase();
  const targetArtist = String(artist || '').trim().toLowerCase();

  const deduped = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || !item.title || (!item.syncedLyrics && !item.plainLyrics)) continue;
    const key = `${item.title.toLowerCase()}|${(item.artist || '').toLowerCase()}|${item.hasSyncedLyrics ? 'synced' : 'plain'}`;
    if (!deduped.has(key)) {
      deduped.set(key, item);
    }
  }

  const scored = Array.from(deduped.values()).map((item) => {
    let score = 0;
    const itemTitle = item.title.toLowerCase();
    const itemArtist = (item.artist || '').toLowerCase();

    if (item.hasSyncedLyrics) score += 60;
    if (item.instrumental) score -= 40;
    if (item.lineCount >= 12) score += 15;
    if (targetTitle) {
      if (itemTitle === targetTitle) score += 30;
      else if (itemTitle.includes(targetTitle) || targetTitle.includes(itemTitle)) score += 16;
    }
    if (targetArtist) {
      if (itemArtist === targetArtist) score += 25;
      else if (itemArtist.includes(targetArtist) || targetArtist.includes(itemArtist)) score += 14;
    }

    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(1, limit)).map((entry) => entry.item);
}

export function prepareOpenLyricsCues(rawLyricsText, { maxLines = 160 } = {}) {
  const parsed = parseSyncedLyrics(String(rawLyricsText || ''));
  if (!Array.isArray(parsed) || parsed.length === 0) return [];
  return parsed.slice(0, Math.max(1, maxLines)).map((cue, idx) => ({
    ...cue,
    index: idx + 1,
  }));
}

export function chunkCuesForOpenTranslation(cues = [], maxBatchSize = 20) {
  if (!Array.isArray(cues) || cues.length === 0) return [];
  const size = Math.max(1, Math.min(40, Number(maxBatchSize) || 20));
  const chunks = [];
  for (let i = 0; i < cues.length; i += size) {
    chunks.push(cues.slice(i, i + size));
  }
  return chunks;
}

export function parseGoogleTranslateResponse(payload, expectedLines = 0) {
  if (!Array.isArray(payload) || !Array.isArray(payload[0])) {
    return [];
  }

  const combined = payload[0]
    .map((segment) => (Array.isArray(segment) && typeof segment[0] === 'string' ? segment[0] : ''))
    .join('');

  const lines = combined
    .split(/\r?\n/)
    .map((line) => line.trim());

  if (expectedLines > 0 && lines.length !== expectedLines) {
    return null;
  }

  return lines;
}

export function buildFallbackSongMeaning({
  title = 'Untitled Song',
  artist = 'Artist',
  sourceLanguage = 'International',
  cues = [],
} = {}) {
  const cleanTitle = String(title || 'Untitled Song').trim();
  const cleanArtist = String(artist || 'Artist').trim();
  const cleanLang = String(sourceLanguage || 'International').trim();
  const validCues = Array.isArray(cues) ? cues.filter((c) => c && c.text) : [];

  const samplePhrases = validCues
    .filter((c) => c.text.length >= 12 && c.translatedText && c.translatedText !== c.text)
    .slice(0, 3)
    .map((c) => ({
      phrase: c.text.slice(0, 90),
      meaningRw: c.translatedText.slice(0, 140),
      meaningEn: `Lyric line from "${cleanTitle}" (${cleanLang}).`,
    }));

  return {
    summaryRw: `Indirimbo "${cleanTitle}" ya ${cleanArtist} (${cleanLang}) yahinduwe mu Kinyarwanda hakoreshejwe uburyo bwa Open Lyrics (${validCues.length} imirongo) kugira ngo wumve neza ubutumwa bwayo uko bwuzuye.`,
    summaryEn: `"${cleanTitle}" by ${cleanArtist} (${cleanLang}) has ${validCues.length} synchronized lyric lines translated into Kinyarwanda using open-source lyrics & automated Kinyarwanda translation.`,
    themes: [cleanLang, 'Open Source Lyrics', 'Kinyarwanda Subtitles'],
    culturalNoteRw:
      'Ushobora gukanda ku murongo uwo ari wo wose mu rutonde rw’amagambo kugira ngo ukosore cyangwa unonosore Kinyarwanda irushijeho kuryoha.',
    culturalNoteEn:
      'Click "Correct RW" on any lyric line to refine idioms or poetic Kinyarwanda phrasing with the community.',
    keyPhrases: samplePhrases,
  };
}
