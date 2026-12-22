import { UPLOADER_MONETIZATION_CONFIG } from './uploader-earnings.js';
import { sanitizeHttpUrl } from './premium-content.js';

export const PRIVATE_DRAFT_STORAGE_KEY = 'agasobanuye_private_draft_v1';

export const PRIVATE_PRICE_PRESETS = [500, 1000, 2000, 5000, 10000];

export const PRIVATE_OVERVIEW_TEMPLATES = {
  Video: 'Exclusive full-length video release available inside the Agasobanuye.rw Private Vault. Includes HD playback, clear audio, and instant member access after unlock.',
  Series: 'Complete private season bundle with organized episodes for vault members. Stream directly or download verified mirrors after unlock.',
  Course: 'Step-by-step private tutorial series covering key techniques from start to finish. Includes downloadable reference files and vault playback after unlock.',
  Game: 'Verified game release package with installation instructions, version notes, and tested download mirrors for unlocked members.',
  App: 'Verified app package with installation guide, device compatibility details, and tested download mirrors for vault members.',
  Mod: 'Tested mod release with version changelog, setup steps, and clean mirror downloads inside the Private Vault.',
  Resource: 'Exclusive downloadable resource pack curated for vault members. Includes verified archive links and usage instructions.',
};

export function getPrivateOverviewTemplate(type) {
  const key = String(type || 'Video').trim();
  return PRIVATE_OVERVIEW_TEMPLATES[key] || PRIVATE_OVERVIEW_TEMPLATES.Video;
}

/**
 * Calculates exact creator payout projections using the platform's 70% private-vault revenue share.
 */
export function calculateCreatorUnlockProjection(rawPrice, isPremium = true) {
  const share = Number(UPLOADER_MONETIZATION_CONFIG.gameCreatorShare) || 0.7;
  const minPayout = Number(UPLOADER_MONETIZATION_CONFIG.minPayoutRwf) || 2000;
  const price = isPremium ? Math.max(50, Math.round(Number(rawPrice) || 50)) : 0;
  const perUnlockRwf = isPremium ? Math.round(price * share) : 0;
  const platformFeeRwf = isPremium ? Math.max(0, price - perUnlockRwf) : 0;
  const unlocksForMinPayout = perUnlockRwf > 0 ? Math.ceil(minPayout / perUnlockRwf) : 0;

  return {
    price,
    sharePct: Math.round(share * 100),
    perUnlockRwf,
    platformFeeRwf,
    minPayoutRwf: minPayout,
    unlocksForMinPayout,
    projected10: perUnlockRwf * 10,
    projected50: perUnlockRwf * 50,
    projected100: perUnlockRwf * 100,
  };
}

/**
 * Scores submission completeness (0-100) and returns an actionable checklist for creators.
 */
export function evaluatePrivateReadiness(form = {}, links = []) {
  const hasTitle = Boolean(String(form.title || '').trim());
  const hasCategory = Boolean(String(form.category || '').trim());
  const hasValidVideo = Boolean(sanitizeHttpUrl(String(form.video_url || '').trim()));
  const validLinksCount = (Array.isArray(links) ? links : []).filter((l) =>
    Boolean(sanitizeHttpUrl(String(l?.url || '').trim()))
  ).length;
  const hasMedia = hasValidVideo || validLinksCount > 0;
  const hasCover = Boolean(sanitizeHttpUrl(String(form.cover_url || '').trim()));
  const hasOverview = String(form.overview || '').trim().length >= 25;
  const needsMomo = form.premium !== false;
  const hasMomo = !needsMomo || Boolean(String(form.uploader_momo_number || '').trim());

  const checks = [
    { id: 'title', label: 'Title added', ok: hasTitle, weight: 20, required: true },
    { id: 'category', label: 'Category selected', ok: hasCategory, weight: 15, required: true },
    { id: 'media', label: 'Private video or mirror link', ok: hasMedia, weight: 30, required: true },
    { id: 'cover', label: 'Cover image URL', ok: hasCover, weight: 15, required: false },
    { id: 'overview', label: 'Description (25+ chars)', ok: hasOverview, weight: 10, required: false },
    { id: 'momo', label: needsMomo ? 'Creator MoMo payout number' : 'Free release (no MoMo needed)', ok: hasMomo, weight: 10, required: false },
  ];

  const score = checks.reduce((sum, c) => sum + (c.ok ? c.weight : 0), 0);
  const readyToSubmit = hasTitle && hasCategory && hasMedia;

  return {
    score,
    readyToSubmit,
    hasValidVideo,
    validLinksCount,
    checks,
  };
}

export function serializePrivateDraft({ form = {}, links = [] } = {}) {
  const hasAny =
    Boolean(String(form.title || '').trim()) ||
    Boolean(String(form.video_url || '').trim()) ||
    Boolean(String(form.overview || '').trim()) ||
    Boolean(String(form.cover_url || '').trim()) ||
    Boolean(String(form.category || '').trim()) ||
    (Array.isArray(links) && links.some((l) => String(l?.url || '').trim()));

  if (!hasAny) return null;

  return JSON.stringify({
    form: {
      title: String(form.title || ''),
      type: String(form.type || 'Video'),
      category: String(form.category || ''),
      version: String(form.version || ''),
      rating: String(form.rating || ''),
      cover_url: String(form.cover_url || ''),
      video_url: String(form.video_url || ''),
      overview: String(form.overview || ''),
      premium: form.premium !== false,
      price: Number(form.price) || 500,
      uploader_momo_number: String(form.uploader_momo_number || ''),
    },
    links: Array.isArray(links) ? links.slice(0, 12) : [],
    savedAt: Date.now(),
  });
}

export function parsePrivateDraft(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.form || typeof parsed.form !== 'object') {
      return null;
    }
    const f = parsed.form;
    return {
      form: {
        title: String(f.title || ''),
        type: String(f.type || 'Video'),
        category: String(f.category || ''),
        version: String(f.version || ''),
        rating: String(f.rating || ''),
        cover_url: String(f.cover_url || ''),
        video_url: String(f.video_url || ''),
        overview: String(f.overview || ''),
        premium: f.premium !== false,
        price: Number.isFinite(Number(f.price)) ? Math.max(50, Math.round(Number(f.price))) : 500,
        uploader_momo_number: String(f.uploader_momo_number || ''),
      },
      links: Array.isArray(parsed.links)
        ? parsed.links
            .filter((l) => l && typeof l === 'object')
            .map((l) => ({
              label: String(l.label || ''),
              info: String(l.info || ''),
              url: String(l.url || ''),
              ...(l.color ? { color: String(l.color) } : {}),
            }))
        : [],
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : null,
    };
  } catch {
    return null;
  }
}

export function moveArrayItem(list = [], fromIndex, toIndex) {
  const arr = Array.isArray(list) ? [...list] : [];
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= arr.length || toIndex >= arr.length) {
    return arr;
  }
  const [item] = arr.splice(fromIndex, 1);
  arr.splice(toIndex, 0, item);
  return arr;
}
