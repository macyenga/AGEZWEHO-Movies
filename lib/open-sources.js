export const DEFAULT_OPEN_SYNC_TTL_MS = 30 * 60 * 1000; // 30 minutes

export const OPEN_SOURCE_FEEDS = {
  rwandaNewsRss: [
    {
      name: 'Igihe Amakuru',
      category: 'Amakuru agezweho',
      url: 'https://www.igihe.com/spip.php?page=backend',
    },
    {
      name: 'KT Press Rwanda',
      category: 'Amakuru mashya',
      url: 'https://www.ktpress.rw/feed/',
    },
    {
      name: 'Google News Agasobanuye & Rwanda Cinema',
      category: 'Imyidagaduro',
      url: 'https://news.google.com/rss/search?q=agasobanuye+OR+%22Rocky+Kimomo%22+OR+%22Junior+Giti%22+OR+%22Sankara%22+OR+Rwanda+cinema&hl=en-RW&gl=RW&ceid=RW:en',
    },
  ],
  iptvPlaylists: [
    {
      category: 'Rwanda TV',
      region: 'Rwanda',
      url: 'https://iptv-org.github.io/iptv/countries/rw.m3u',
      limit: 8,
    },
    {
      category: 'Global 24/7 Live',
      region: 'International',
      url: 'https://iptv-org.github.io/iptv/categories/news.m3u',
      limit: 4,
    },
  ],
};

export const ALLOWED_OPEN_SYNC_HOSTS = new Set([
  'news.google.com',
  'www.igihe.com',
  'igihe.com',
  'www.ktpress.rw',
  'ktpress.rw',
  'iptv-org.github.io',
  'rest.opensubtitles.org',
]);

const FALLBACK_POSTER_POOL = [
  'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=500&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=500&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=500&auto=format&fit=crop&q=80',
];

export function isSafeOpenSyncUrl(rawUrl, allowAnyPublicHttps = false) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4Match) {
      const [, a, b] = ipv4Match.map(Number);
      if (a === 10 || a === 127 || a === 0) return false;
      if (a === 169 && b === 254) return false;
      if (a === 172 && b >= 16 && b <= 31) return false;
      if (a === 192 && b === 168) return false;
      if (a >= 224) return false;
    }
    if (allowAnyPublicHttps) {
      return parsed.protocol === 'https:';
    }
    return ALLOWED_OPEN_SYNC_HOSTS.has(host);
  } catch {
    return false;
  }
}

export function decodeHtmlEntities(input = '') {
  return String(input || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 65536 ? String.fromCharCode(code) : '';
    });
}

export function stripHtmlTags(input = '', maxLength = 500) {
  const decoded = decodeHtmlEntities(input);
  const plain = decoded
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return maxLength > 0 ? plain.slice(0, maxLength) : plain;
}

export function cleanAgasobanuyeSearchTitle(rawTitle = '') {
  return String(rawTitle || '')
    .replace(/^Agasobanuye\s*:\s*/i, '')
    .replace(/\b(Rocky|Sankara|Gashya|Junior Giti|B The Great|Agent Kim|Savimbi)\s*20\d{2}\b/gi, '')
    .replace(/\s*[—–-]\s*(The Agent|Bloodline|Agasobanuye).*$/i, '')
    .replace(/Season\s+\d+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyRecordId(prefix, rawValue) {
  const clean = String(rawValue || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${prefix}-${clean || 'item'}`;
}

export function shouldRefreshSync(lastSyncedAtMs, ttlMs = DEFAULT_OPEN_SYNC_TTL_MS, nowMs = Date.now()) {
  if (!lastSyncedAtMs || typeof lastSyncedAtMs !== 'number' || Number.isNaN(lastSyncedAtMs)) {
    return true;
  }
  return nowMs - lastSyncedAtMs >= Math.max(1000, ttlMs);
}

function extractXmlTag(block, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
  const match = block.match(regex);
  return match ? match[1].trim() : '';
}

function extractXmlAttribute(block, tagName, attrName) {
  const escapedTag = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedAttr = attrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`<${escapedTag}[^>]*\\s${escapedAttr}=["']([^"']+)["'][^>]*>`, 'i');
  const match = block.match(regex);
  return match ? decodeHtmlEntities(match[1]).trim() : '';
}

function extractImageFromHtml(htmlText = '') {
  const match = String(htmlText || '').match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  return match && isSafeOpenSyncUrl(match[1], true) ? match[1] : null;
}

function toSafeIsoDate(rawDate) {
  if (!rawDate) return new Date().toISOString();
  const parsed = Date.parse(rawDate);
  if (Number.isNaN(parsed)) return new Date().toISOString();
  return new Date(parsed).toISOString();
}

export function parseRssOrAtomFeed(
  xmlText,
  { sourceName = 'Open Feed', defaultCategory = 'Amakuru agezweho', limit = 8 } = {}
) {
  if (!xmlText || typeof xmlText !== 'string') return [];

  const items = [];
  const itemMatches = xmlText.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const entryMatches = xmlText.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  const blocks = itemMatches.length > 0 ? itemMatches : entryMatches;

  for (let i = 0; i < blocks.length && items.length < limit; i++) {
    const block = blocks[i];
    const title = stripHtmlTags(extractXmlTag(block, 'title'), 180);
    if (!title) continue;

    let link = stripHtmlTags(extractXmlTag(block, 'link'), 400);
    if (!link) {
      link = extractXmlAttribute(block, 'link', 'href');
    }
    if (link && !isSafeOpenSyncUrl(link, true)) {
      link = '';
    }

    const rawDesc =
      extractXmlTag(block, 'description') ||
      extractXmlTag(block, 'summary') ||
      extractXmlTag(block, 'content:encoded') ||
      extractXmlTag(block, 'media:description');
    const summary = stripHtmlTags(rawDesc, 650) || `${title} — updated from ${sourceName}.`;

    const pubRaw =
      extractXmlTag(block, 'pubDate') ||
      extractXmlTag(block, 'published') ||
      extractXmlTag(block, 'updated') ||
      extractXmlTag(block, 'dc:date');

    const mediaThumb =
      extractXmlAttribute(block, 'media:thumbnail', 'url') ||
      extractXmlAttribute(block, 'media:content', 'url') ||
      extractXmlAttribute(block, 'enclosure', 'url') ||
      extractImageFromHtml(rawDesc);

    const safeImage =
      mediaThumb && isSafeOpenSyncUrl(mediaThumb, true)
        ? mediaThumb
        : FALLBACK_POSTER_POOL[items.length % FALLBACK_POSTER_POOL.length];

    const guid = stripHtmlTags(extractXmlTag(block, 'guid') || extractXmlTag(block, 'id') || link || title, 120);

    items.push({
      id: slugifyRecordId('open-news', `${sourceName}-${guid || title}`),
      title,
      content: link ? `${summary} (${sourceName})` : summary,
      image_url: safeImage,
      category: defaultCategory,
      author_name: sourceName,
      source_url: link || null,
      likes: 0,
      status: 'approved',
      source: 'open-rss',
      created_at: toSafeIsoDate(pubRaw),
    });
  }

  return items;
}

export function parseM3uChannels(
  m3uText,
  { category = 'Rwanda TV', region = 'Rwanda', limit = 8 } = {}
) {
  if (!m3uText || typeof m3uText !== 'string' || !m3uText.includes('#EXTM3U')) return [];

  const lines = m3uText.split(/\r?\n/);
  const channels = [];
  const seenUrls = new Set();
  let pendingMeta = null;

  for (const rawLine of lines) {
    if (channels.length >= limit) break;
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const commaIdx = line.lastIndexOf(',');
      const label = commaIdx >= 0 ? stripHtmlTags(line.slice(commaIdx + 1), 64) : '';
      const groupMatch = line.match(/group-title="([^"]+)"/i);
      const langMatch = line.match(/tvg-language="([^"]+)"/i);
      pendingMeta = {
        label: label || 'Open Live Channel',
        badge: stripHtmlTags(groupMatch?.[1] || 'Open IPTV', 32) || 'Open IPTV',
        lang: stripHtmlTags(langMatch?.[1] || 'ENG', 20) || 'ENG',
      };
      continue;
    }

    if (line.startsWith('#')) continue;

    if (isSafeOpenSyncUrl(line, true) && /\.m3u8(\?|$)/i.test(line) && !seenUrls.has(line)) {
      seenUrls.add(line);
      const meta = pendingMeta || { label: 'Open Live Stream', badge: 'Open IPTV', lang: 'ENG' };
      channels.push({
        id: slugifyRecordId('open-tv', meta.label),
        label: meta.label,
        category,
        lang: meta.lang.toUpperCase().slice(0, 12),
        badge: meta.badge,
        region,
        quality: 'HD',
        url: line,
        source: 'iptv-org',
        description: `Auto-synced open broadcast stream (${meta.badge}) via IPTV-Org directory.`,
      });
      pendingMeta = null;
    } else {
      pendingMeta = null;
    }
  }

  return channels;
}

export function mergeUniqueRecords(existing = [], incoming = [], keyField = 'id') {
  const list = Array.isArray(existing) ? [...existing] : [];
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return { merged: list, addedCount: 0 };
  }

  const seenKeys = new Set();
  const seenTitles = new Set();

  for (const item of list) {
    if (item?.[keyField]) seenKeys.add(String(item[keyField]).toLowerCase());
    if (item?.title) seenTitles.add(String(item.title).trim().toLowerCase());
    if (item?.url) seenKeys.add(String(item.url).trim().toLowerCase());
  }

  let addedCount = 0;
  for (const item of incoming) {
    if (!item) continue;
    const keyVal = item[keyField] ? String(item[keyField]).toLowerCase() : '';
    const titleVal = item.title ? String(item.title).trim().toLowerCase() : '';
    const urlVal = item.url ? String(item.url).trim().toLowerCase() : '';

    if ((keyVal && seenKeys.has(keyVal)) || (titleVal && seenTitles.has(titleVal)) || (urlVal && seenKeys.has(urlVal))) {
      continue;
    }

    if (keyVal) seenKeys.add(keyVal);
    if (titleVal) seenTitles.add(titleVal);
    if (urlVal) seenKeys.add(urlVal);
    list.push(item);
    addedCount += 1;
  }

  return { merged: list, addedCount };
}
