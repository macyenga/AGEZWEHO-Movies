import { sanitizeHttpUrl } from './premium-content.js';

function cleanText(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function sanitizeLinkList(items = [], maxItems = 12) {
  if (!Array.isArray(items)) return [];
  const cleaned = [];
  const seen = new Set();

  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const rawUrl = typeof item.url === 'string' ? item.url.trim() : '';
    const safeUrl = sanitizeHttpUrl(rawUrl);
    if (!safeUrl) continue;

    const key = safeUrl.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const label = cleanText(item.label, 80) || `Mirror ${cleaned.length + 1}`;
    const info = cleanText(item.info, 120);
    const color =
      typeof item.color === 'string' && /^#[0-9a-f]{3,8}$/i.test(item.color.trim())
        ? item.color.trim()
        : '';

    cleaned.push({
      label,
      url: safeUrl,
      ...(info ? { info } : {}),
      ...(color ? { color } : {}),
    });

    if (cleaned.length >= maxItems) break;
  }

  return cleaned;
}

export function validateOptionalHttpUrl(rawValue, fieldLabel = 'URL') {
  const trimmed = typeof rawValue === 'string' ? rawValue.trim() : '';
  if (!trimmed) return { ok: true, url: null };
  const safeUrl = sanitizeHttpUrl(trimmed);
  if (!safeUrl) {
    return {
      ok: false,
      error: `${fieldLabel} must be a valid http:// or https:// URL`,
      url: null,
    };
  }
  return { ok: true, url: safeUrl };
}

export function sanitizeShopSubmission(body = {}) {
  const title = cleanText(body.title, 120);
  if (!title) return { ok: false, error: 'Title is required' };

  const sellerWhatsapp = cleanText(body.seller_whatsapp, 40);
  if (!sellerWhatsapp) return { ok: false, error: 'WhatsApp number is required' };

  const imgCheck = validateOptionalHttpUrl(body.image_url, 'Image URL');
  if (!imgCheck.ok) return { ok: false, error: imgCheck.error };

  return {
    ok: true,
    data: {
      title,
      description: cleanText(body.description, 1000) || null,
      price: cleanText(body.price, 50) || null,
      image_url: imgCheck.url,
      category: cleanText(body.category, 60) || 'Other',
      seller_name: cleanText(body.seller_name, 80) || 'Anonymous',
      seller_whatsapp: sellerWhatsapp,
    },
  };
}

export function sanitizeNewsSubmission(body = {}, authenticatedUser = null) {
  const title = cleanText(body.title, 180);
  if (!title) return { ok: false, error: 'Title is required' };

  const imgCheck = validateOptionalHttpUrl(body.image_url, 'Image URL');
  if (!imgCheck.ok) return { ok: false, error: imgCheck.error };

  return {
    ok: true,
    data: {
      title,
      content: cleanText(body.content, 4000) || null,
      image_url: imgCheck.url,
      category: cleanText(body.category, 60) || 'Amakuru',
      author_name:
        cleanText(body.author_name, 80) ||
        authenticatedUser?.email?.split('@')[0] ||
        'Anonymous',
      // Never trust client-supplied author_id; always derive from verified auth session
      author_id: authenticatedUser?.id || null,
      publisher_momo: cleanText(body.publisher_momo, 30) || null,
    },
  };
}
