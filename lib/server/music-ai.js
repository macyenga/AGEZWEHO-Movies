import { GoogleGenAI, Type } from '@google/genai';
import {
  buildFallbackSongMeaning,
  buildMinTHtmlPayload,
  deduplicateCueTexts,
  detectOpenTranslatorSourceIso,
  parseGoogleTranslateResponse,
  parseMinTHtmlResponse,
} from '../open-lyrics-helpers.js';

const MUSIC_TRANSLATOR_MODEL = 'gemini-4-hydrogen';
const OPEN_TRANSLATE_MODEL = 'open-translate-rw';
const USER_AGENT = 'AgasobanuyeRW/1.0 (https://agasobanuye.rw)';

function getTranslationCache() {
  if (!global.__aiStudioMusicRwCache) {
    global.__aiStudioMusicRwCache = new Map();
  }
  return global.__aiStudioMusicRwCache;
}

function getOptionalGeminiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function translateBatchWithWikimediaMinT(lines = [], sourceIso = 'en', timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const endpoint = `https://cxserver.wikimedia.org/v2/translate/${encodeURIComponent(
      sourceIso
    )}/rw/MinT`;
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        html: buildMinTHtmlPayload(lines),
      }),
    });
    if (!res.ok) {
      throw new Error(`Wikimedia MinT returned HTTP ${res.status}`);
    }
    const data = await res.json();
    const parsed = parseMinTHtmlResponse(data?.contents || '', lines.length);
    if (parsed.length !== lines.length || parsed.every((line) => !line)) {
      throw new Error('Wikimedia MinT returned empty translation batch');
    }
    return parsed;
  } finally {
    clearTimeout(timer);
  }
}

async function translateBatchWithGtxFallback(lines = [], sourceIso = 'auto') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const endpoint = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sourceIso
    )}&tl=rw&dt=t&q=${encodeURIComponent(lines.join('\n'))}`;
    const res = await fetch(endpoint, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('json') && !contentType.includes('javascript')) {
      return null;
    }
    const payload = await res.json();
    return parseGoogleTranslateResponse(payload, lines.length);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function translateCuesWithOpenFallback({
  title = '',
  artist = '',
  sourceLanguage = 'English',
  cues = [],
}) {
  const sampleLines = cues.slice(0, 8).map((c) => c.text || '');
  const sourceIso = detectOpenTranslatorSourceIso(sourceLanguage, sampleLines);
  const cache = getTranslationCache();
  const uniqueTexts = deduplicateCueTexts(cues);

  const missingTexts = uniqueTexts.filter((txt) => !cache.has(`${sourceIso}:${txt}`));

  const batches = [];
  for (let i = 0; i < missingTexts.length; i += 14) {
    batches.push(missingTexts.slice(i, i + 14));
  }

  // Run up to 2 Wikimedia MinT batches concurrently for fast, reliable full-song Kinyarwanda translation
  for (let i = 0; i < batches.length; i += 2) {
    const pair = batches.slice(i, i + 2);
    await Promise.all(
      pair.map(async (batch) => {
        let translatedBatch = null;
        try {
          translatedBatch = await translateBatchWithWikimediaMinT(batch, sourceIso, 15000);
        } catch {
          translatedBatch = await translateBatchWithGtxFallback(batch, sourceIso);
        }

        if (Array.isArray(translatedBatch) && translatedBatch.length === batch.length) {
          batch.forEach((origText, idx) => {
            const cleanRw = String(translatedBatch[idx] || '').trim();
            if (cleanRw) {
              cache.set(`${sourceIso}:${origText}`, cleanRw);
            }
          });
        }
      })
    );
  }

  const mergedCues = cues.map((cue, idx) => {
    const cueIndex = Number.isFinite(Number(cue.index)) ? Number(cue.index) : idx + 1;
    const cleanOrig = String(cue.text || '').replace(/\r?\n/g, ' ').trim();
    const translated = cache.get(`${sourceIso}:${cleanOrig}`) || cue.translatedText || cleanOrig;
    return {
      ...cue,
      index: cueIndex,
      aiTranslatedText: translated,
      translatedText: translated,
    };
  });

  const meaning = buildFallbackSongMeaning({
    title,
    artist,
    sourceLanguage,
    cues: mergedCues,
  });

  return {
    cues: mergedCues,
    meaning,
    model: OPEN_TRANSLATE_MODEL,
  };
}

export async function translateSongLyricsAndExplain({
  title = '',
  artist = '',
  sourceLanguage = 'English',
  targetLanguage = 'Kinyarwanda',
  cues = [],
} = {}) {
  if (!Array.isArray(cues) || cues.length === 0) {
    const err = new Error('At least one lyric line is required for translation.');
    err.statusCode = 400;
    throw err;
  }

  if (cues.length > 160) {
    const err = new Error('Song lyric translation cannot exceed 160 lines per request.');
    err.statusCode = 400;
    throw err;
  }

  const ai = getOptionalGeminiClient();

  if (ai) {
    const compactLines = cues.map((cue, idx) => ({
      index: Number.isFinite(Number(cue.index)) ? Number(cue.index) : idx + 1,
      text: String(cue.text || '').trim(),
    }));

    const songContext = [title ? `"${title}"` : '', artist ? `by ${artist}` : '']
      .filter(Boolean)
      .join(' ');

    const prompt = [
      `Translate these ${sourceLanguage} song lyrics${songContext ? ` (${songContext})` : ''} into poetic, natural ${targetLanguage} while keeping the emotional tone and rhythm clear for music listeners in Rwanda.`,
      'Also analyze the song meaning and key phrases so listeners understand cultural nuances and metaphors.',
      'Rules:',
      '- Match every exact cue index in translations[].',
      '- Keep each translatedText concise enough to read comfortably as a synchronized video subtitle.',
      '- Write summaryRw and culturalNoteRw in clear, natural Kinyarwanda; write summaryEn and culturalNoteEn in clear English.',
      '- Provide 2 to 4 helpful keyPhrases from the lyrics with Kinyarwanda and English explanations.',
      '',
      JSON.stringify(compactLines),
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: MUSIC_TRANSLATOR_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an expert bilingual music lyricist and Kinyarwanda cultural translator for Agasobanuye.rw. Output strictly valid JSON matching the requested schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    index: { type: Type.INTEGER },
                    translatedText: { type: Type.STRING },
                  },
                  required: ['index', 'translatedText'],
                },
              },
              meaning: {
                type: Type.OBJECT,
                properties: {
                  summaryRw: { type: Type.STRING },
                  summaryEn: { type: Type.STRING },
                  themes: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  culturalNoteRw: { type: Type.STRING },
                  culturalNoteEn: { type: Type.STRING },
                  keyPhrases: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        phrase: { type: Type.STRING },
                        meaningRw: { type: Type.STRING },
                        meaningEn: { type: Type.STRING },
                      },
                      required: ['phrase', 'meaningRw', 'meaningEn'],
                    },
                  },
                },
                required: ['summaryRw', 'summaryEn', 'themes', 'culturalNoteRw', 'culturalNoteEn', 'keyPhrases'],
              },
            },
            required: ['translations', 'meaning'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim() || '{}');
      const byIndex = new Map();
      for (const item of Array.isArray(parsed.translations) ? parsed.translations : []) {
        if (item && Number.isFinite(Number(item.index)) && typeof item.translatedText === 'string') {
          byIndex.set(Number(item.index), item.translatedText.trim());
        }
      }

      const mergedCues = cues.map((cue, idx) => {
        const cueIndex = Number.isFinite(Number(cue.index)) ? Number(cue.index) : idx + 1;
        const aiText = byIndex.get(cueIndex) || cue.translatedText || cue.text;
        return {
          ...cue,
          index: cueIndex,
          aiTranslatedText: aiText,
          translatedText: aiText,
        };
      });

      return {
        cues: mergedCues,
        meaning: parsed.meaning || null,
        model: MUSIC_TRANSLATOR_MODEL,
      };
    } catch {
      // Automatically fall back to Wikimedia MinT open-source neural Kinyarwanda translation
    }
  }

  return await translateCuesWithOpenFallback({
    title,
    artist,
    sourceLanguage,
    cues,
  });
}
