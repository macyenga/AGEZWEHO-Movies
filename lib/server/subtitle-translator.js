import { GoogleGenAI, Type } from '@google/genai';
import { mergeTranslatedCues, resolveStudioTargetLanguage } from '../subtitles.js';
import {
  buildMinTHtmlPayload,
  deduplicateCueTexts,
  detectOpenTranslatorSourceIso,
  mapTargetLanguageToMinTCode,
  parseMinTHtmlResponse,
} from '../mint-helpers.js';

const TRANSLATOR_MODEL = 'gemini-4-hydrogen';
const OPEN_TRANSLATOR_MODEL = 'wikimedia-mint-open';
const USER_AGENT = 'AgasobanuyeRW/1.0 (https://agasobanuye.rw)';

function getStudioTranslationCache() {
  if (!global.__aiStudioSubtitleTranslateCache) {
    global.__aiStudioSubtitleTranslateCache = new Map();
  }
  return global.__aiStudioSubtitleTranslateCache;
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

async function translateBatchWithWikimediaMinT(
  lines = [],
  sourceIso = 'en',
  targetIso = 'rw',
  timeoutMs = 15000
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const endpoint = `https://cxserver.wikimedia.org/v2/translate/${encodeURIComponent(
      sourceIso
    )}/${encodeURIComponent(targetIso)}/MinT`;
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

async function translateSubtitleCuesWithMinT({
  cues = [],
  sourceLanguage = 'English',
  resolvedTarget,
}) {
  const sampleLines = cues.slice(0, 8).map((c) => c.text || '');
  const sourceIso = detectOpenTranslatorSourceIso(sourceLanguage, sampleLines);
  const targetIso = mapTargetLanguageToMinTCode(resolvedTarget.id || resolvedTarget.label);

  if (sourceIso === targetIso) {
    const identical = cues.map((cue) => ({
      ...cue,
      translatedText: String(cue.text || '').trim(),
    }));
    return {
      cues: identical,
      model: OPEN_TRANSLATOR_MODEL,
      targetLanguage: resolvedTarget.label,
      targetLanguageCode: resolvedTarget.id,
      translatedCount: identical.length,
    };
  }

  const cache = getStudioTranslationCache();
  const uniqueTexts = deduplicateCueTexts(cues);
  const missingTexts = uniqueTexts.filter(
    (txt) => !cache.has(`${sourceIso}->${targetIso}:${txt}`)
  );

  const batches = [];
  for (let i = 0; i < missingTexts.length; i += 14) {
    batches.push(missingTexts.slice(i, i + 14));
  }

  for (let i = 0; i < batches.length; i += 2) {
    const pair = batches.slice(i, i + 2);
    await Promise.all(
      pair.map(async (batch) => {
        const translatedBatch = await translateBatchWithWikimediaMinT(
          batch,
          sourceIso,
          targetIso,
          15000
        );
        if (Array.isArray(translatedBatch) && translatedBatch.length === batch.length) {
          batch.forEach((origText, idx) => {
            const clean = String(translatedBatch[idx] || '').trim();
            if (clean) {
              cache.set(`${sourceIso}->${targetIso}:${origText}`, clean);
            }
          });
        }
      })
    );
  }

  const merged = cues.map((cue) => {
    const cleanOrig = String(cue.text || '').replace(/\r?\n/g, ' ').trim();
    const translated =
      cache.get(`${sourceIso}->${targetIso}:${cleanOrig}`) || cue.translatedText || cue.text;
    return {
      ...cue,
      translatedText: translated,
    };
  });

  return {
    cues: merged,
    model: OPEN_TRANSLATOR_MODEL,
    targetLanguage: resolvedTarget.label,
    targetLanguageCode: resolvedTarget.id,
    translatedCount: merged.length,
  };
}

export async function translateCues({
  cues,
  movieTitle = '',
  sourceLanguage = 'English',
  targetLanguage = 'Kinyarwanda',
} = {}) {
  if (!Array.isArray(cues) || cues.length === 0) {
    const err = new Error('At least one subtitle cue is required to translate.');
    err.statusCode = 400;
    throw err;
  }

  if (cues.length > 100) {
    const err = new Error('Translation batch size cannot exceed 100 cues per request.');
    err.statusCode = 400;
    throw err;
  }

  const resolvedTarget = resolveStudioTargetLanguage(targetLanguage);
  const targetLabel = resolvedTarget.label;

  const ai = getOptionalGeminiClient();

  if (ai) {
    const compactInput = cues.map((cue) => ({
      index: Number(cue.index),
      text: String(cue.text || '').trim(),
    }));

    const contextLabel = movieTitle ? ` for the film/series "${movieTitle}"` : '';

    const prompt = [
      `Translate these ${sourceLanguage} movie subtitle lines${contextLabel} into natural, idiomatic ${targetLabel} (${resolvedTarget.nativeName}) used by cinema audiences.`,
      'Rules:',
      '- Return one object per cue matching its exact integer index.',
      '- Keep proper names, numbers, and line breaks concise so subtitles fit cleanly on screen.',
      '- Do not include timestamps or commentary in translatedText.',
      '',
      JSON.stringify(compactInput),
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: TRANSLATOR_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            `You are an expert ${targetLabel} audiovisual subtitle translator for Agasobanuye.rw cinema. Output strictly valid JSON matching the requested schema.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                index: {
                  type: Type.INTEGER,
                  description: 'The exact cue index from the input array.',
                },
                translatedText: {
                  type: Type.STRING,
                  description: `The natural ${targetLabel} translation of the cue dialogue.`,
                },
              },
              required: ['index', 'translatedText'],
            },
          },
        },
      });

      const jsonStr = (response.text ?? '[]').trim();
      const parsed = JSON.parse(jsonStr);
      const merged = mergeTranslatedCues(cues, parsed);

      return {
        cues: merged,
        model: TRANSLATOR_MODEL,
        targetLanguage: targetLabel,
        targetLanguageCode: resolvedTarget.id,
        translatedCount: merged.length,
      };
    } catch {
      // Automatically fall back to Wikimedia MinT open-source translation below
    }
  }

  return await translateSubtitleCuesWithMinT({
    cues,
    sourceLanguage,
    resolvedTarget,
  });
}

export const translateCuesToKinyarwanda = translateCues;
