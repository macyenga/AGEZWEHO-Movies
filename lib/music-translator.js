import { classifyPreviewLink } from './media-preview.js';
import { extractYouTubeVideoId } from './trailers.js';
import { computeSubtitleOverlayStyles } from './subtitle-appearance.js';

export const MUSIC_LANGUAGES = [
  'All',
  'English',
  'French',
  'Swahili',
  'Spanish',
  'Gospel',
  'Korean',
];

export const MUSIC_GENRES = [
  'All',
  'Afrobeats',
  'Gospel',
  'Pop',
  'R&B / Soul',
  'Acoustic',
  'Latin',
  'Blues / Classic',
];

export const MUSIC_SOURCES = [
  { id: 'all', label: 'All Sources' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'archive', label: 'Internet Archive' },
  { id: 'peertube', label: 'PeerTube' },
];

export const SUBTITLE_DISPLAY_MODES = [
  { id: 'rw', label: 'Kinyarwanda', shortLabel: 'RW' },
  { id: 'original', label: 'Original', shortLabel: 'ORIG' },
  { id: 'bilingual', label: 'Bilingual (Both)', shortLabel: 'BOTH' },
];

export const MUSIC_SUBTITLE_SIZES = {
  sm: { id: 'sm', label: 'S', name: 'Small', rwFontSize: 'clamp(11px, 3vw, 13px)', origFontSize: 'clamp(10px, 2.5vw, 11px)' },
  md: { id: 'md', label: 'M', name: 'Medium', rwFontSize: 'clamp(12px, 3.4vw, 16px)', origFontSize: 'clamp(11px, 2.8vw, 13px)' },
  lg: { id: 'lg', label: 'L', name: 'Large', rwFontSize: 'clamp(13px, 3.8vw, 20px)', origFontSize: 'clamp(11px, 3vw, 15px)' },
  xl: { id: 'xl', label: 'XL', name: 'Extra Large', rwFontSize: 'clamp(14px, 4.2vw, 24px)', origFontSize: 'clamp(12px, 3.2vw, 17px)' },
};

export const MUSIC_SUBTITLE_COLORS = [
  { id: 'gold', label: 'Agasobanuye Gold', hex: '#fcd34d', secondaryHex: '#f8fafc' },
  { id: 'white', label: 'Crisp White', hex: '#ffffff', secondaryHex: '#fde68a' },
  { id: 'yellow', label: 'Cinema Yellow', hex: '#fef08a', secondaryHex: '#e2e8f0' },
  { id: 'emerald', label: 'Emerald Mint', hex: '#6ee7b7', secondaryHex: '#f1f5f9' },
  { id: 'sky', label: 'Sky Blue', hex: '#7dd3fc', secondaryHex: '#f8fafc' },
];

export const MUSIC_SUBTITLE_BACKDROPS = [
  {
    id: 'glass',
    label: 'Frosted Box',
    background: 'rgba(10, 12, 20, 0.80)',
    border: '1px solid rgba(255, 255, 255, 0.16)',
    textShadow: '0 1px 2px rgba(0, 0, 0, 0.85)',
  },
  {
    id: 'cinema',
    label: 'Cinema Black',
    background: 'rgba(4, 5, 10, 0.94)',
    border: '1px solid rgba(212, 175, 55, 0.34)',
    textShadow: 'none',
  },
  {
    id: 'outline',
    label: 'Clean Shadow',
    background: 'transparent',
    border: '1px solid transparent',
    textShadow: '0 2px 6px rgba(0, 0, 0, 0.96), 0 0 3px rgba(0, 0, 0, 0.98)',
  },
];

export function parseMusicTimestampToSec(ts) {
  if (typeof ts === 'number' && Number.isFinite(ts)) {
    return Math.max(0, ts);
  }
  const clean = String(ts || '')
    .trim()
    .replace(/^\[|\]$/g, '')
    .replace(',', '.');
  if (!clean) return 0;

  if (/^\d+(?:\.\d+)?$/.test(clean)) {
    return Math.max(0, Number(clean) || 0);
  }

  const parts = clean.split(':');
  if (parts.length === 3) {
    const h = Number(parts[0]) || 0;
    const m = Number(parts[1]) || 0;
    const s = Number(parts[2]) || 0;
    return Math.max(0, h * 3600 + m * 60 + s);
  }
  if (parts.length === 2) {
    const m = Number(parts[0]) || 0;
    const s = Number(parts[1]) || 0;
    return Math.max(0, m * 60 + s);
  }
  return 0;
}

export function formatSecToClock(sec) {
  const safe = Number.isFinite(Number(sec)) ? Math.max(0, Math.floor(Number(sec))) : 0;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatSecToSrtTimestamp(sec) {
  const safe = Number.isFinite(Number(sec)) ? Math.max(0, Number(sec)) : 0;
  const totalMs = Math.round(safe * 1000);
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const seconds = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function formatSecToVttTimestamp(sec) {
  return formatSecToSrtTimestamp(sec).replace(',', '.');
}

function normalizeMusicCue(cue, idx) {
  const startSec = Number.isFinite(Number(cue.startSec))
    ? Math.max(0, Number(cue.startSec))
    : parseMusicTimestampToSec(cue.startTime);
  const rawEnd = Number.isFinite(Number(cue.endSec))
    ? Number(cue.endSec)
    : cue.endTime
      ? parseMusicTimestampToSec(cue.endTime)
      : startSec + 4;
  const endSec = Math.max(startSec + 0.5, rawEnd);

  return {
    index: Number.isFinite(Number(cue.index)) ? Number(cue.index) : idx + 1,
    startSec,
    endSec,
    startTime: formatSecToSrtTimestamp(startSec),
    endTime: formatSecToSrtTimestamp(endSec),
    text: String(cue.text || '').trim(),
    translatedText: String(cue.translatedText || '').trim(),
  };
}

export function parseSyncedLyrics(rawText, { defaultLineDurationSec = 4 } = {}) {
  if (!rawText || typeof rawText !== 'string') return [];
  const normalized = rawText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  if (!normalized) return [];

  const duration = Math.max(1.5, Math.min(15, Number(defaultLineDurationSec) || 4));

  // 1. Detect SRT / VTT blocks
  if (normalized.includes('-->')) {
    const blocks = normalized.split(/\n{2,}/);
    const cues = [];
    for (const block of blocks) {
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0 || /^WEBVTT/i.test(lines[0]) || /^NOTE\b/i.test(lines[0])) continue;
      const timingIdx = lines.findIndex((line) => line.includes('-->'));
      if (timingIdx === -1) continue;
      const [startRaw, endRawWithMeta] = lines[timingIdx].split('-->');
      const endRaw = (endRawWithMeta || '').trim().split(/\s+/)[0];
      const text = lines.slice(timingIdx + 1).join(' ').trim();
      if (!text) continue;

      const startSec = parseMusicTimestampToSec(startRaw);
      const endSec = Math.max(startSec + 0.5, parseMusicTimestampToSec(endRaw));
      cues.push(
        normalizeMusicCue(
          {
            index: cues.length + 1,
            startSec,
            endSec,
            text,
          },
          cues.length
        )
      );
    }
    if (cues.length > 0) return cues;
  }

  // 2. Detect LRC format: [00:12.34] Line
  const lrcTagRegex = /\[(\d{1,2}:\d{2}(?:[.:]\d{1,3})?)\]/g;
  const lrcLines = [];
  const rawLines = normalized.split('\n');
  let sawLrcTimestamp = false;

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;
    // Skip LRC metadata tags like [ar:Artist] or [ti:Title]
    if (/^\[(ti|ar|al|by|offset|re|ve):/i.test(line)) continue;

    const tags = [...line.matchAll(lrcTagRegex)];
    if (tags.length > 0) {
      sawLrcTimestamp = true;
      const lyricText = line.replace(lrcTagRegex, '').trim();
      if (!lyricText) continue;
      for (const match of tags) {
        lrcLines.push({
          startSec: parseMusicTimestampToSec(match[1]),
          text: lyricText,
        });
      }
    }
  }

  if (sawLrcTimestamp && lrcLines.length > 0) {
    lrcLines.sort((a, b) => a.startSec - b.startSec);
    return lrcLines.map((item, idx) => {
      const nextStart = lrcLines[idx + 1]?.startSec;
      const computedEnd =
        nextStart && nextStart > item.startSec + 0.5
          ? Math.min(nextStart - 0.1, item.startSec + 8)
          : item.startSec + duration;
      return normalizeMusicCue(
        {
          index: idx + 1,
          startSec: item.startSec,
          endSec: computedEnd,
          text: item.text,
        },
        idx
      );
    });
  }

  // 3. Plain multi-line lyrics fallback with progressive auto-timing
  const plainLines = rawLines
    .map((l) => l.trim())
    .filter((l) => l && !/^\[.*\]$/.test(l));

  return plainLines.map((line, idx) => {
    const startSec = idx * duration + 2;
    const endSec = startSec + duration - 0.2;
    return normalizeMusicCue(
      {
        index: idx + 1,
        startSec,
        endSec,
        text: line,
      },
      idx
    );
  });
}

export function findActiveMusicCue(cues, currentSec, offsetSec = 0) {
  if (!Array.isArray(cues) || cues.length === 0) return null;
  const safeCurrent = Number.isFinite(Number(currentSec)) ? Number(currentSec) : 0;
  const safeOffset = Number.isFinite(Number(offsetSec)) ? Number(offsetSec) : 0;
  const effectiveSec = Math.max(0, safeCurrent + safeOffset);

  for (const cue of cues) {
    const start = Number(cue.startSec) || 0;
    const end = Number(cue.endSec) || start + 4;
    if (effectiveSec >= start && effectiveSec <= end) {
      return cue;
    }
  }

  return null;
}

export function filterMusicSongs(
  songs,
  { query = '', language = 'All', genre = 'All', source = 'all' } = {}
) {
  if (!Array.isArray(songs)) return [];
  const q = String(query || '').trim().toLowerCase();
  const langFilter = String(language || 'All').trim().toLowerCase();
  const genreFilter = String(genre || 'All').trim().toLowerCase();
  const sourceFilter = String(source || 'all').trim().toLowerCase();

  return songs.filter((song) => {
    if (!song || typeof song !== 'object') return false;

    if (langFilter && langFilter !== 'all') {
      const songLang = String(song.sourceLanguage || '').toLowerCase();
      const songGenre = String(song.genre || '').toLowerCase();
      const matchesLang =
        songLang === langFilter ||
        (langFilter === 'gospel' && (songGenre.includes('gospel') || songLang.includes('gospel')));
      if (!matchesLang) return false;
    }

    if (genreFilter && genreFilter !== 'all') {
      const songGenre = String(song.genre || '').toLowerCase();
      if (!songGenre.includes(genreFilter)) return false;
    }

    if (sourceFilter && sourceFilter !== 'all') {
      if (String(song.sourceType || '').toLowerCase() !== sourceFilter) return false;
    }

    if (q) {
      const haystack = [
        song.title,
        song.artist,
        song.sourceLanguage,
        song.genre,
        song.sourceType,
        ...(Array.isArray(song.tags) ? song.tags : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

export function applyCommunityCorrectionsToCues(cues, corrections = []) {
  if (!Array.isArray(cues)) return [];
  const grouped = new Map();

  for (const corr of Array.isArray(corrections) ? corrections : []) {
    if (!corr || !Number.isFinite(Number(corr.cueIndex)) || !String(corr.correctedRwText || '').trim()) {
      continue;
    }
    const idx = Number(corr.cueIndex);
    if (!grouped.has(idx)) grouped.set(idx, []);
    grouped.get(idx).push({
      id: corr.id || `corr-${idx}-${grouped.get(idx).length + 1}`,
      cueIndex: idx,
      correctedRwText: String(corr.correctedRwText).trim(),
      contributorName: String(corr.contributorName || 'Community Member').trim(),
      note: String(corr.note || '').trim(),
      votes: Number(corr.votes) || 1,
      createdAt: corr.createdAt || new Date().toISOString(),
    });
  }

  return cues.map((cue, idx) => {
    const cueNum = Number(cue.index) || idx + 1;
    const list = (grouped.get(cueNum) || []).slice().sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    const aiTranslatedText = cue.aiTranslatedText || cue.translatedText || '';
    const activeText = list.length > 0 ? list[0].correctedRwText : aiTranslatedText;

    return {
      ...cue,
      index: cueNum,
      aiTranslatedText,
      translatedText: activeText,
      communityCorrections: list,
      hasCommunityEdit: list.length > 0,
    };
  });
}

export function formatMusicCuesToSrt(cues, mode = 'rw') {
  if (!Array.isArray(cues) || cues.length === 0) return '';
  return (
    cues
      .map((cue, idx) => {
        const orig = String(cue.text || '').trim();
        const rw = String(cue.translatedText || orig).trim();
        let body = rw;
        if (mode === 'original') body = orig;
        else if (mode === 'bilingual' && orig && rw && orig !== rw) body = `${rw}\n${orig}`;
        return `${idx + 1}\n${formatSecToSrtTimestamp(cue.startSec)} --> ${formatSecToSrtTimestamp(cue.endSec)}\n${body}`;
      })
      .join('\n\n') + '\n'
  );
}

export function formatMusicCuesToVtt(cues, mode = 'rw') {
  if (!Array.isArray(cues) || cues.length === 0) return 'WEBVTT\n\n';
  const blocks = cues.map((cue) => {
    const orig = String(cue.text || '').trim();
    const rw = String(cue.translatedText || orig).trim();
    let body = rw;
    if (mode === 'original') body = orig;
    else if (mode === 'bilingual' && orig && rw && orig !== rw) body = `${rw}\n${orig}`;
    return `${formatSecToVttTimestamp(cue.startSec)} --> ${formatSecToVttTimestamp(cue.endSec)}\n${body}`;
  });
  return `WEBVTT\n\n${blocks.join('\n\n')}\n`;
}

export function getMusicCaptionStyleProps(styleInput = {}) {
  const {
    fontSize = 'lg',
    colorId,
    textColorId,
    backdropId,
    bgOpacity,
    bgColorId,
    textOutline,
  } = styleInput || {};

  if (bgOpacity !== undefined && bgOpacity !== null) {
    const computed = computeSubtitleOverlayStyles({
      fontSize,
      textColorId: textColorId ?? colorId ?? 'gold',
      bgColorId: bgColorId || 'black',
      bgOpacity,
      textOutline,
    });
    return {
      rwFontSize: computed.rwFontSize,
      origFontSize: computed.origFontSize,
      primaryColor: computed.primaryColor,
      secondaryColor: computed.secondaryColor,
      background: computed.backgroundColor,
      border: computed.border,
      textShadow: computed.textShadow,
      backdropFilter: computed.backdropFilter,
    };
  }

  const sizeSpec = MUSIC_SUBTITLE_SIZES[fontSize] || MUSIC_SUBTITLE_SIZES.lg;
  const resolvedColor = textColorId ?? colorId ?? 'gold';
  const colorSpec =
    MUSIC_SUBTITLE_COLORS.find((c) => c.id === resolvedColor) || MUSIC_SUBTITLE_COLORS[0];
  const backdropSpec =
    MUSIC_SUBTITLE_BACKDROPS.find((b) => b.id === (backdropId || 'glass')) ||
    MUSIC_SUBTITLE_BACKDROPS[0];

  return {
    rwFontSize: sizeSpec.rwFontSize,
    origFontSize: sizeSpec.origFontSize,
    primaryColor: colorSpec.hex,
    secondaryColor: colorSpec.secondaryHex,
    background: backdropSpec.background,
    border: backdropSpec.border,
    textShadow: backdropSpec.textShadow,
    backdropFilter: backdropSpec.id === 'glass' ? 'blur(8px)' : 'none',
  };
}

export function buildCustomMusicSong({
  title,
  artist = 'Unknown Artist',
  sourceLanguage = 'English',
  genre = 'Pop',
  url,
  lyricsText = '',
  cues = null,
  meaning = null,
} = {}) {
  const cleanTitle = String(title || '').trim();
  const cleanUrl = String(url || '').trim();
  if (!cleanTitle) {
    return { ok: false, error: 'Please enter the song title.' };
  }
  if (!cleanUrl) {
    return { ok: false, error: 'Please paste a YouTube, Internet Archive, or PeerTube link.' };
  }

  const classified = classifyPreviewLink(cleanUrl, cleanTitle);
  if (!classified.playable || !classified.embedUrl) {
    return {
      ok: false,
      error: 'Unsupported URL. Use a valid YouTube, Internet Archive, PeerTube, or direct video link.',
    };
  }

  const parsedCues =
    Array.isArray(cues) && cues.length > 0
      ? cues.map((c, idx) => normalizeMusicCue(c, idx))
      : parseSyncedLyrics(lyricsText);

  if (parsedCues.length === 0) {
    return {
      ok: false,
      error: 'Paste song lyrics (plain lines, LRC [00:12.00], SRT, or VTT) to sync and translate.',
    };
  }

  const youtubeId = classified.kind === 'youtube' ? extractYouTubeVideoId(cleanUrl) : null;
  const lastCueEnd = parsedCues[parsedCues.length - 1]?.endSec || 180;
  const sourceType =
    classified.kind === 'youtube' || classified.kind === 'archive' || classified.kind === 'peertube'
      ? classified.kind
      : 'youtube';

  return {
    ok: true,
    song: {
      id: `song-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      artist: String(artist || 'Independent Artist').trim(),
      sourceLanguage: String(sourceLanguage || 'English').trim(),
      genre: String(genre || 'Pop').trim(),
      sourceType,
      sourceUrl: cleanUrl,
      embedUrl: classified.embedUrl,
      youtubeId,
      thumbnailUrl: youtubeId
        ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
        : 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
      durationSec: Math.max(60, Math.ceil(lastCueEnd + 10)),
      tags: ['Community Import', sourceLanguage, genre],
      cues: parsedCues,
      meaning: meaning || {
        summaryRw: `Iyi ndirimbo "${cleanTitle}" ya ${artist || 'umuhanzi'} yahinduwe mu Kinyarwanda ikoresheje AI kugira ngo abakunzi ba muzika mu Rwanda basobanukirwe ubutumwa bwayo.`,
        summaryEn: `"${cleanTitle}" by ${artist || 'this artist'} was added for Kinyarwanda lyric synchronization and meaning analysis.`,
        themes: [genre || 'Music', sourceLanguage || 'International'],
        culturalNoteRw: 'Kanda "Generate AI Meaning" hejuru kugira ngo AI igusesengurire ubutumwa burambuye bw’iyi ndirimbo.',
        culturalNoteEn: 'Click "Generate AI Meaning" to analyze deeper lyrical metaphors and themes with Gemini AI.',
        keyPhrases: [],
      },
      isCustom: true,
      created_at: new Date().toISOString(),
    },
  };
}

export const CURATED_MUSIC_SONGS = [
  {
    id: 'stromae-papaoutai',
    title: 'Papaoutai',
    artist: 'Stromae',
    sourceLanguage: 'French',
    genre: 'Pop',
    sourceType: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=oiKj0Z_Xnjc',
    embedUrl: 'https://www.youtube.com/embed/oiKj0Z_Xnjc?autoplay=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1',
    youtubeId: 'oiKj0Z_Xnjc',
    thumbnailUrl: 'https://i.ytimg.com/vi/oiKj0Z_Xnjc/hqdefault.jpg',
    durationSec: 232,
    tags: ['Rwandan Heritage', 'Stromae', 'Francophone', 'Hit'],
    cues: [
      {
        index: 1,
        startSec: 10,
        endSec: 17,
        startTime: '00:00:10,000',
        endTime: '00:00:17,000',
        text: "Dites-moi d'où il vient, enfin je saurai où je vais",
        translatedText: 'Mumbwire aho akomoka, nibura nmenye aho ngana',
      },
      {
        index: 2,
        startSec: 17.5,
        endSec: 25,
        startTime: '00:00:17,500',
        endTime: '00:00:25,000',
        text: 'Maman dit que lorsqu’on cherche bien, on finit toujours par trouver',
        translatedText: 'Mama avuga ko iyo ushatse neza, ugeraho ukabona icyo ushaka',
      },
      {
        index: 3,
        startSec: 25.5,
        endSec: 33,
        startTime: '00:00:25,500',
        endTime: '00:00:33,000',
        text: 'Elle dit qu’il n’est jamais très loin, qu’il part très souvent travailler',
        translatedText: 'Avuga ko atajya kure cyane, ko akunda kujya mu kazi kenshi',
      },
      {
        index: 4,
        startSec: 33.5,
        endSec: 42,
        startTime: '00:00:33,500',
        endTime: '00:00:42,000',
        text: 'Maman dit « travailler c’est bien », bien mieux qu’être mal accompagné',
        translatedText: 'Mama ati « gukora ni byiza », biruta kugendana n’abantu babi',
      },
      {
        index: 5,
        startSec: 44,
        endSec: 52,
        startTime: '00:00:44,000',
        endTime: '00:00:52,000',
        text: 'Où est ton papa ? Dis-moi où est ton papa ?',
        translatedText: 'Papa wawe ari hehe? Mbwira, papa wawe ari hehe?',
      },
      {
        index: 6,
        startSec: 52.5,
        endSec: 61,
        startTime: '00:00:52,500',
        endTime: '00:01:01,000',
        text: 'Sans même devoir lui parler, il sait ce qui ne va pas',
        translatedText: 'Nta n’ubwo bisaba kumuvugisha, ahita amenya ikitagenda neza',
      },
      {
        index: 7,
        startSec: 61.5,
        endSec: 70,
        startTime: '00:01:01,500',
        endTime: '00:01:10,000',
        text: 'Sacré papa, dis-moi où es-tu caché ?',
        translatedText: 'Papa mwiza, mbwira aho wihishe ni hehe?',
      },
      {
        index: 8,
        startSec: 70.5,
        endSec: 80,
        startTime: '00:01:10,500',
        endTime: '00:01:20,000',
        text: 'Ça doit faire au moins mille fois que j’ai compté mes doigts',
        translatedText: 'Birashoboka ko nabaruye intoki zanjye nibura inshuro igihumbi',
      },
    ],
    meaning: {
      summaryRw:
        'Indirimbo "Papaoutai" (Papa uri hehe?) ya Stromae ivuga ku gahinda k’umwana udasobanukirwa impamvu se atari hafi ye, ikagaragaza n’akamaro k’uruhare rw’umubyeyi mu mikurire y’umwana.',
      summaryEn:
        'Stromae ("Papa, où t\'es?") blends infectious electro-pop rhythm with deeply emotional storytelling about growing up with an absent father and questioning what makes someone a true parent.',
      themes: ['Family & Fatherhood', 'Identity', 'Resilience'],
      culturalNoteRw:
        'Stromae (Paul Van Haver) afite inkomoko mu Rwanda binyuze kuri se Pierre Rutare; iyi ndirimbo ikunzwe cyane mu Rwanda kandi yibutsa akamaro k’ababyeyi mu muryango.',
      culturalNoteEn:
        'Stromae has Rwandan heritage through his father, Pierre Rutare, making this track especially resonant across Rwanda and the Francophone world.',
      keyPhrases: [
        {
          phrase: 'Papaoutai (Papa, où es-tu ?)',
          meaningRw: 'Papa, uri hehe? (Imvugo y’ubwana igaragaza ikimenyetso cyo kubura umubyeyi)',
          meaningEn: 'Colloquial French contraction for "Dad, where are you?"',
        },
        {
          phrase: 'Tout le monde sait comment on fait des bébés',
          meaningRw: 'Buri wese azi uko abana bavuka, ariko kurera umwana bisaba umutima n’ubwitange',
          meaningEn: 'Anyone can father a child biologically, but raising a child requires real presence.',
        },
      ],
    },
  },
  {
    id: 'sinach-way-maker',
    title: 'Way Maker (Live Worship)',
    artist: 'Sinach',
    sourceLanguage: 'Gospel',
    genre: 'Gospel',
    sourceType: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=iJCV_2H9xD0',
    embedUrl: 'https://www.youtube.com/embed/iJCV_2H9xD0?autoplay=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1',
    youtubeId: 'iJCV_2H9xD0',
    thumbnailUrl: 'https://i.ytimg.com/vi/iJCV_2H9xD0/hqdefault.jpg',
    durationSec: 344,
    tags: ['Gospel', 'Worship', 'Inspirational', 'Africa'],
    cues: [
      {
        index: 1,
        startSec: 12,
        endSec: 21,
        startTime: '00:00:12,000',
        endTime: '00:00:21,000',
        text: 'You are here, moving in our midst',
        translatedText: 'Uri hano, urimo gukorera hagati muri twebwe',
      },
      {
        index: 2,
        startSec: 21.5,
        endSec: 30,
        startTime: '00:00:21,500',
        endTime: '00:00:30,000',
        text: 'I worship You, I worship You',
        translatedText: 'Ndaguhimbaza, ndakuramya Mana',
      },
      {
        index: 3,
        startSec: 30.5,
        endSec: 39,
        startTime: '00:00:30,500',
        endTime: '00:00:39,000',
        text: 'You are here, working in this place',
        translatedText: 'Uri hano, urimo gukora ibitangaza aha hantu',
      },
      {
        index: 4,
        startSec: 40,
        endSec: 50,
        startTime: '00:00:40,000',
        endTime: '00:00:50,000',
        text: 'Way maker, miracle worker, promise keeper',
        translatedText: 'Uca inzira aho itari, ukora ibitangaza, usohoza amasezerano',
      },
      {
        index: 5,
        startSec: 50.5,
        endSec: 60,
        startTime: '00:00:50,500',
        endTime: '00:01:00,000',
        text: 'Light in the darkness, my God, that is who You are',
        translatedText: 'Urumuri mu mwijima, Mana yanjye, uko ni ko uri',
      },
      {
        index: 6,
        startSec: 61,
        endSec: 71,
        startTime: '00:01:01,000',
        endTime: '00:01:11,000',
        text: "Even when I don't see it, You're working",
        translatedText: 'N’ubwo ntabibona n’amaso, uba urimo gukora',
      },
      {
        index: 7,
        startSec: 71.5,
        endSec: 82,
        startTime: '00:01:11,500',
        endTime: '00:01:22,000',
        text: 'You never stop, You never stop working',
        translatedText: 'Ntujya uhagarara, ntujya uhwema gukora ibyiza',
      },
    ],
    meaning: {
      summaryRw:
        'Indirimbo yo kuramya "Way Maker" ya Sinach itanga ihumure ko Imana itajya itererana abayo, ikaca inzira aho bitashobokaga kandi igasohoza amasezerano yayo no mu bihe bigoye.',
      summaryEn:
        'Nigerian gospel classic "Way Maker" declares unwavering faith in God as a miracle worker and light in darkness, even when answers are not yet visible.',
      themes: ['Faith & Hope', 'Worship', 'Encouragement'],
      culturalNoteRw:
        'Yanditswe n’umuramyi wo muri Nijeriya Sinach, ikaba iririmbwa mu nsengero z’i Kigali n’ahandi henshi ku isi mu ndimi zirenga 50.',
      culturalNoteEn:
        'Written by Nigerian worship leader Sinach, it is widely sung in churches across Rwanda and translated into over 50 languages.',
      keyPhrases: [
        {
          phrase: 'Way Maker',
          meaningRw: 'Uca inzira aho bitashobokaga',
          meaningEn: 'One who opens impossible paths forward.',
        },
        {
          phrase: 'Promise Keeper',
          meaningRw: 'Usohoza amasezerano ye iteka',
          meaningEn: 'Faithful to every word spoken.',
        },
      ],
    },
  },
  {
    id: 'sauti-sol-suzanna',
    title: 'Suzanna',
    artist: 'Sauti Sol',
    sourceLanguage: 'Swahili',
    genre: 'Afrobeats',
    sourceType: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=mFBJtuQ1Llc',
    embedUrl: 'https://www.youtube.com/embed/mFBJtuQ1Llc?autoplay=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1',
    youtubeId: 'mFBJtuQ1Llc',
    thumbnailUrl: 'https://i.ytimg.com/vi/mFBJtuQ1Llc/hqdefault.jpg',
    durationSec: 235,
    tags: ['East Africa', 'Swahili', 'Afropop', 'Kenya'],
    cues: [
      {
        index: 1,
        startSec: 15,
        endSec: 23,
        startTime: '00:00:15,000',
        endTime: '00:00:23,000',
        text: 'Suzanna, mbona siku hizi haushiki simu?',
        translatedText: 'Suzanna, kuki muri iyi minsi utakitaba telefoni?',
      },
      {
        index: 2,
        startSec: 23.5,
        endSec: 31,
        startTime: '00:00:23,500',
        endTime: '00:00:31,000',
        text: 'Suzanna, nilikuona kwa TV umevaa nguo nusu',
        translatedText: 'Suzanna, nakubonye kuri televiziyo wambaye imyenda migufi cyane',
      },
      {
        index: 3,
        startSec: 31.5,
        endSec: 40,
        startTime: '00:00:31,500',
        endTime: '00:00:40,000',
        text: 'Na najua siku hizi uko London, una-sponsor ni mzuri',
        translatedText: 'Kandi nzi ko muri iyi minsi uri i London, ufite ugufasha mu buryo bw’amafaranga',
      },
      {
        index: 4,
        startSec: 41,
        endSec: 49,
        startTime: '00:00:41,000',
        endTime: '00:00:49,000',
        text: 'Oh Suzanna, siwezi amini, umeniacha mimi',
        translatedText: 'Oh Suzanna, sinshobora kubyemera ko wantaye',
      },
      {
        index: 5,
        startSec: 50,
        endSec: 58,
        startTime: '00:00:50,000',
        endTime: '00:00:58,000',
        text: 'Rudi nyumbani mama, nakungoja mimi',
        translatedText: 'Garuka mu rugo mukunzi, ndagutegereje',
      },
      {
        index: 6,
        startSec: 58.5,
        endSec: 67,
        startTime: '00:00:58,500',
        endTime: '00:01:07,000',
        text: 'Mapenzi ya kweli hayauzwi na pesa',
        translatedText: 'Urukundo nyarwo ntirugurwa n’amafaranga',
      },
    ],
    meaning: {
      summaryRw:
        'Itsinda rya Sauti Sol ryo muri Kenya riburira Suzanna wahindutse nyuma yo kujya i Burayi agakururwa n’ubutunzi bw’akanya gato, rikamwibutsa ko urukundo nyarwo rutagurwa amafaranga.',
      summaryEn:
        'Kenyan band Sauti Sol playfully yet poignantly reflects on a lover dazzled by luxury abroad, reminding her that genuine affection beats fleeting materialism.',
      themes: ['East African Culture', 'Love & Loyalty', 'Modern Life'],
      culturalNoteRw:
        'Igiswahili ni ururimi ruvugwa cyane mu Muryango wa Afurika y’Iburasirazuba (EAC) harimo n’u Rwanda — kuyobora amagambo mu Kinyarwanda byoroshya kumva ubutumwa bwose.',
      culturalNoteEn:
        'Swahili connects audiences across the East African Community, blending coastal rhythm with storytelling familiar to Rwandan fans.',
      keyPhrases: [
        {
          phrase: 'Haushiki simu',
          meaningRw: 'Ntiwitaba telefoni',
          meaningEn: 'Not picking up phone calls.',
        },
        {
          phrase: 'Rudi nyumbani',
          meaningRw: 'Garuka mu rugo / garuka aho wakuriye',
          meaningEn: 'Come back home.',
        },
      ],
    },
  },
  {
    id: 'john-legend-all-of-me',
    title: 'All of Me',
    artist: 'John Legend',
    sourceLanguage: 'English',
    genre: 'R&B / Soul',
    sourceType: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=450p7goxZqg',
    embedUrl: 'https://www.youtube.com/embed/450p7goxZqg?autoplay=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1',
    youtubeId: '450p7goxZqg',
    thumbnailUrl: 'https://i.ytimg.com/vi/450p7goxZqg/hqdefault.jpg',
    durationSec: 270,
    tags: ['Love', 'Ballad', 'Piano', 'English'],
    cues: [
      {
        index: 1,
        startSec: 12,
        endSec: 20,
        startTime: '00:00:12,000',
        endTime: '00:00:20,000',
        text: "What would I do without your smart mouth?",
        translatedText: 'Nakora iki ntafite utugambo twawe twiza dusetsa?',
      },
      {
        index: 2,
        startSec: 20.5,
        endSec: 28,
        startTime: '00:00:20,500',
        endTime: '00:00:28,000',
        text: 'Drawing me in, and you kicking me out',
        translatedText: 'Unyiyegereza, ukongera ukanyigizayo',
      },
      {
        index: 3,
        startSec: 28.5,
        endSec: 36,
        startTime: '00:00:28,500',
        endTime: '00:00:36,000',
        text: "You've got my head spinning, no kidding, I can't pin you down",
        translatedText: 'Umutwe wanjye urazenguruka, ntabeshye sinshobora kugusobanukirwa neza',
      },
      {
        index: 4,
        startSec: 44,
        endSec: 53,
        startTime: '00:00:44,000',
        endTime: '00:00:53,000',
        text: "'Cause all of me loves all of you",
        translatedText: 'Kuko umutima wanjye wose ukunda uko uri kose',
      },
      {
        index: 5,
        startSec: 53.5,
        endSec: 63,
        startTime: '00:00:53,500',
        endTime: '00:01:03,000',
        text: 'Love your curves and all your edges, all your perfect imperfections',
        translatedText: 'Nkunda imiterere yawe n’intege nke zawe, ibyo wita inenge byose kuri njye ni byiza',
      },
      {
        index: 6,
        startSec: 64,
        endSec: 74,
        startTime: '00:01:04,000',
        endTime: '00:01:14,000',
        text: "Give your all to me, I'll give my all to you",
        translatedText: 'Mpa umutima wawe wose, nanjye ndaguha uwanjye wose',
      },
    ],
    meaning: {
      summaryRw:
        'Indirimbo "All of Me" ya John Legend ivuga ku rukundo rwuzuye rwakira umuntu uko ari—n’ibyiza bye ndetse n’amakosa cyangwa intege nke ze.',
      summaryEn:
        'A piano ballad celebrating unconditional love—embracing a partner completely, flaws and strengths alike.',
      themes: ['Unconditional Love', 'Devotion', 'Wedding Favorite'],
      culturalNoteRw:
        'Ikunzwe cyane mu birori by’ubukwe no kwiyemeza kubana mu Rwanda kubera amagambo yayo yoroshye kandi afite ireme.',
      culturalNoteEn:
        'Frequently chosen as a wedding dedication worldwide for its sincerity and memorable chorus.',
      keyPhrases: [
        {
          phrase: 'All your perfect imperfections',
          meaningRw: 'Ibintu wita ko bituzuye ariko kuri njye bikakugira mwiza by’umwihariko',
          meaningEn: 'The endearing flaws that make someone uniquely lovable.',
        },
      ],
    },
  },
  {
    id: 'luis-fonsi-despacito',
    title: 'Despacito',
    artist: 'Luis Fonsi ft. Daddy Yankee',
    sourceLanguage: 'Spanish',
    genre: 'Latin',
    sourceType: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk',
    embedUrl: 'https://www.youtube.com/embed/kJQP7kiw5Fk?autoplay=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1',
    youtubeId: 'kJQP7kiw5Fk',
    thumbnailUrl: 'https://i.ytimg.com/vi/kJQP7kiw5Fk/hqdefault.jpg',
    durationSec: 281,
    tags: ['Spanish', 'Reggaeton', 'Latin Pop', 'Dance'],
    cues: [
      {
        index: 1,
        startSec: 28,
        endSec: 36,
        startTime: '00:00:28,000',
        endTime: '00:00:36,000',
        text: 'Sí, sabes que ya llevo un rato mirándote',
        translatedText: 'Yego, uzi ko maze akanya nitegereza ubwiza bwawe',
      },
      {
        index: 2,
        startSec: 36.5,
        endSec: 44,
        startTime: '00:00:36,500',
        endTime: '00:00:44,000',
        text: 'Tengo que bailar contigo hoy',
        translatedText: 'Uyu munsi ngomba kubyinana nawe',
      },
      {
        index: 3,
        startSec: 45,
        endSec: 53,
        startTime: '00:00:45,000',
        endTime: '00:00:53,000',
        text: 'Tú, tú eres el imán y yo soy el metal',
        translatedText: 'Wowe uri nk’urumuri rukurura, nanjye ndi nk’icyuma kikwirukira',
      },
      {
        index: 4,
        startSec: 65,
        endSec: 74,
        startTime: '00:01:05,000',
        endTime: '00:01:14,000',
        text: 'Despacito, quiero respirar tu cuello despacito',
        translatedText: 'Buhoro buhoro, reka twegerane mu ituze buhoro buhoro',
      },
      {
        index: 5,
        startSec: 74.5,
        endSec: 84,
        startTime: '00:01:14,500',
        endTime: '00:01:24,000',
        text: 'Deja que te diga cosas al oído para que te acuerdes si no estás conmigo',
        translatedText: 'Reka nkubwire amagambo meza mu gutwi kugira ngo ujye uyibuka n’iyo tutari kumwe',
      },
    ],
    meaning: {
      summaryRw:
        '"Despacito" mu cyesipanyoli bisobanura "Buhoro buhoro". Indirimbo ishimangira kwishimira ibihe by’urukundo n’imbyino mu buryo butihutirwa kandi bushimishije.',
      summaryEn:
        'Built around the Spanish word "Despacito" (Slowly), this global Latin hit celebrates savoring romance, music, and dancing without rushing.',
      themes: ['Latin Rhythm', 'Romance', 'Dance'],
      culturalNoteRw:
        'Amagambo y’Icyesipanyoli akunze kuba ahuza n’injyana yihuta; kuyasoma mu Kinyarwanda bifasha kumenya icyo buri gice cy’indirimbo kivuga.',
      culturalNoteEn:
        'Fast Spanish verses become effortless to follow when paired with synchronized Kinyarwanda subtitles.',
      keyPhrases: [
        {
          phrase: 'Despacito',
          meaningRw: 'Buhoro buhoro / mu ituze',
          meaningEn: 'Slowly, gently, taking one’s time.',
        },
        {
          phrase: 'Tú eres el imán y yo soy el metal',
          meaningRw: 'Uri nk’ubukuruzi naho njye nkaba icyuma gikururwa nawe',
          meaningEn: 'You are the magnet and I am the metal.',
        },
      ],
    },
  },
  {
    id: 'sita-sings-the-blues-mean-to-me',
    title: 'Mean to Me (Sita Sings the Blues)',
    artist: 'Annette Hanshaw / Nina Paley (CC0)',
    sourceLanguage: 'English',
    genre: 'Blues / Classic',
    sourceType: 'archive',
    sourceUrl: 'https://archive.org/details/Sita_Sings_the_Blues',
    embedUrl: 'https://archive.org/embed/Sita_Sings_the_Blues',
    youtubeId: null,
    thumbnailUrl: 'https://archive.org/services/img/Sita_Sings_the_Blues',
    durationSec: 180,
    tags: ['Internet Archive', 'Public Domain', 'CC0', 'Jazz'],
    cues: [
      {
        index: 1,
        startSec: 6,
        endSec: 14,
        startTime: '00:00:06,000',
        endTime: '00:00:14,000',
        text: "You're mean to me, why must you be mean to me?",
        translatedText: 'Urambabaza, kuki uhora unteza agahinda?',
      },
      {
        index: 2,
        startSec: 14.5,
        endSec: 23,
        startTime: '00:00:14,500',
        endTime: '00:00:23,000',
        text: "Gee, honey, it seems to me you love to see me crying",
        translatedText: 'Mukunzi, mbona bisa nk’aho wishimira kumbona ndira',
      },
      {
        index: 3,
        startSec: 24,
        endSec: 33,
        startTime: '00:00:24,000',
        endTime: '00:00:33,000',
        text: "I don't know why I stay home each night when you say you'll phone",
        translatedText: 'Sinzi impamvu nguma mu rugo buri joro utegereje ko umpamagara',
      },
      {
        index: 4,
        startSec: 34,
        endSec: 44,
        startTime: '00:00:34,000',
        endTime: '00:00:44,000',
        text: "You don't, and I'm left alone, singing the blues and sighing",
        translatedText: 'Ntubikora, nkasigara njyenyine ndirimba agahinda n’umutima uremerewe',
      },
    ],
    meaning: {
      summaryRw:
        'Iyi ndirimbo ya kera ya Jazz/Blues iboneka ku buntu kuri Internet Archive (CC0) igaragaza agahinda k’umukunzi wihanganira kutitabwaho ariko agakomeza kwizera.',
      summaryEn:
        'Hosted openly in the Public Domain on Internet Archive, Annette Hanshaw’s 1929 jazz classic expresses heartache and longing.',
      themes: ['Public Domain (CC0)', 'Classic Jazz', 'Heartbreak'],
      culturalNoteRw:
        'Internet Archive itanga amashusho n’indirimbo zifite uruhushya rwa Public Domain (CC0) zishobora kwerekanwa mu buryo bwemewe n’amategeko.',
      culturalNoteEn:
        'Streamed directly via Internet Archive’s legal CC0 public-domain embed player.',
      keyPhrases: [
        {
          phrase: 'Singing the blues',
          meaningRw: 'Kugaragaza agahinda binyuze mu ndirimbo',
          meaningEn: 'Expressing sorrow and melancholy through music.',
        },
      ],
    },
  },
  {
    id: 'opposite-side-of-earth',
    title: 'The Opposite Side of the Earth (Lyric Video)',
    artist: 'MakerTube Open Music',
    sourceLanguage: 'English',
    genre: 'Acoustic',
    sourceType: 'peertube',
    sourceUrl: 'https://makertube.net/videos/watch/f541c291-f18c-455e-bace-27f5ae84c9c1',
    embedUrl: 'https://makertube.net/videos/embed/whxY3yK7pc3SR7PDxVgPCV?api=1',
    youtubeId: null,
    thumbnailUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
    durationSec: 324,
    tags: ['PeerTube', 'Creative Commons', 'Acoustic', 'Fediverse'],
    cues: [
      {
        index: 1,
        startSec: 8,
        endSec: 16,
        startTime: '00:00:08,000',
        endTime: '00:00:16,000',
        text: 'Across the ocean and beneath the evening sky',
        translatedText: 'Hakurya y’inyanja munsi y’ijuru ry’umugoroba',
      },
      {
        index: 2,
        startSec: 16.5,
        endSec: 25,
        startTime: '00:00:16,500',
        endTime: '00:00:25,000',
        text: 'Different languages, yet our melodies align',
        translatedText: 'Indimi ziratandukanye, nyamara injyana zacu zirahura',
      },
      {
        index: 3,
        startSec: 25.5,
        endSec: 34,
        startTime: '00:00:25,500',
        endTime: '00:00:34,000',
        text: 'From one corner of the earth you hear my song',
        translatedText: 'Ku rundi ruhande rw’isi wumva indirimbo yanjye',
      },
      {
        index: 4,
        startSec: 35,
        endSec: 44,
        startTime: '00:00:35,000',
        endTime: '00:00:44,000',
        text: 'Music carries every heart where it belongs',
        translatedText: 'Umuziki utwara buri mutima aho ukwiriye kuba',
      },
    ],
    meaning: {
      summaryRw:
        'Indirimbo ituruka ku rubuga rufunguye rwa PeerTube igaragaza ko umuziki uhuza abantu bo ku mpande zose z’isi n’iyo baba bavuga indimi zitandukanye.',
      summaryEn:
        'An open-licensed PeerTube acoustic song celebrating how music bridges continents and languages.',
      themes: ['Global Connection', 'Open Culture', 'Acoustic'],
      culturalNoteRw:
        'PeerTube ni urubuga rw’amashusho rwigenga rwemerera abahanzi gusangiza indirimbo zabo mu buryo bwemewe ku zindi mbuga.',
      culturalNoteEn:
        'Streamed directly from an open-source PeerTube creator node supporting federated embedding.',
      keyPhrases: [
        {
          phrase: 'Melodies align',
          meaningRw: 'Injyana zihuza imitima',
          meaningEn: 'Harmonizing across distance.',
        },
      ],
    },
  },
];
