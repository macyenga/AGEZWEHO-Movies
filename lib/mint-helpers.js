const LANGUAGE_TO_ISO = {
  english: 'en',
  en: 'en',
  eng: 'en',
  french: 'fr',
  fr: 'fr',
  fre: 'fr',
  fra: 'fr',
  swahili: 'sw',
  kiswahili: 'sw',
  sw: 'sw',
  swa: 'sw',
  spanish: 'es',
  es: 'es',
  spa: 'es',
  kinyarwanda: 'rw',
  rw: 'rw',
  kin: 'rw',
  kirundi: 'rn',
  rn: 'rn',
  run: 'rn',
  luganda: 'lg',
  lg: 'lg',
  lug: 'lg',
  korean: 'ko',
  ko: 'ko',
  kor: 'ko',
  arabic: 'ar',
  ar: 'ar',
  ara: 'ar',
  hindi: 'hi',
  hi: 'hi',
  hin: 'hi',
  japanese: 'ja',
  ja: 'ja',
  jpn: 'ja',
  portuguese: 'pt',
  pt: 'pt',
  por: 'pt',
  german: 'de',
  de: 'de',
  ger: 'de',
  deu: 'de',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function unescapeHtml(str) {
  return String(str ?? '')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&amp;/gi, '&');
}

export function mapLanguageToIsoCode(language = '') {
  const key = String(language || '').trim().toLowerCase();
  if (!key) return 'en';
  if (LANGUAGE_TO_ISO[key]) return LANGUAGE_TO_ISO[key];
  for (const [label, iso] of Object.entries(LANGUAGE_TO_ISO)) {
    if (key.includes(label)) return iso;
  }
  return 'en';
}

export function mapTargetLanguageToMinTCode(targetLanguage = 'rw') {
  return mapLanguageToIsoCode(targetLanguage || 'rw') || 'rw';
}

export function detectOpenTranslatorSourceIso(sourceLanguage = '', sampleLines = []) {
  const explicit = mapLanguageToIsoCode(sourceLanguage);
  if (explicit !== 'en' || String(sourceLanguage || '').toLowerCase().includes('english')) {
    return explicit;
  }
  const combined = (Array.isArray(sampleLines) ? sampleLines : []).join(' ').toLowerCase();
  if (/[áéíóúñ¿¡]/.test(combined) && /\b(el|la|que|por|con|para|como)\b/.test(combined)) {
    return 'es';
  }
  if (/[àâçéèêëîïôùûü]/.test(combined) || /\b(dites|maman|chercher|pourquoi|avec|vous)\b/.test(combined)) {
    return 'fr';
  }
  if (/\b(nakupenda|asante|habari|mbona|sana|wewe|mimi|yako)\b/.test(combined)) {
    return 'sw';
  }
  return explicit;
}

export function buildMinTHtmlPayload(lines = []) {
  const list = Array.isArray(lines) ? lines : [];
  return list
    .map((line, idx) => `<p data-i="${idx}">${escapeHtml(String(line ?? '').replace(/\r?\n/g, ' ').trim())}</p>`)
    .join('\n');
}

export function parseMinTHtmlResponse(html = '', expectedCount = 0) {
  const raw = String(html || '');
  const matches = [...raw.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
  const parsed = matches.map((m) =>
    unescapeHtml(String(m[1] || '').replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim()
  );
  if (!expectedCount) return parsed;
  const out = [];
  for (let i = 0; i < expectedCount; i += 1) {
    out.push(parsed[i] || '');
  }
  return out;
}

export function deduplicateCueTexts(cues = []) {
  const seen = new Set();
  const list = [];
  for (const cue of Array.isArray(cues) ? cues : []) {
    const text = String(cue?.text || '').replace(/\r?\n/g, ' ').trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    list.push(text);
  }
  return list;
}
