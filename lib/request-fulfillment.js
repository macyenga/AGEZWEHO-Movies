import { normalizeMediaType, normalizeTitleKey } from './requests-helpers.js';

export const UPLOAD_DRAFT_STORAGE_KEY = 'agasobanuye_upload_draft_v1';

export function buildFulfillUploadUrl(request = {}) {
  const params = new URLSearchParams();
  if (request.id !== undefined && request.id !== null && String(request.id).trim()) {
    params.set('request_id', String(request.id).trim());
  }
  if (request.title) params.set('title', String(request.title).trim().slice(0, 140));
  if (request.year) params.set('year', String(request.year).trim().slice(0, 4));
  if (request.type) params.set('type', normalizeMediaType(request.type));
  if (request.language) params.set('language', String(request.language).trim().slice(0, 60));
  if (request.poster_url && /^https?:\/\//i.test(String(request.poster_url).trim())) {
    params.set('poster', String(request.poster_url).trim());
  }
  if (request.note) params.set('note', String(request.note).trim().slice(0, 200));
  const qs = params.toString();
  return qs ? `/submit?${qs}` : '/submit';
}

export function buildRequestShareUrl(request = {}, origin = '') {
  const params = new URLSearchParams();
  if (request.title) params.set('q', String(request.title).trim().slice(0, 120));
  const path = params.toString() ? `/requests?${params.toString()}` : '/requests';
  const cleanOrigin = String(origin || '').replace(/\/+$/, '');
  return cleanOrigin ? `${cleanOrigin}${path}` : path;
}

export function getRequestFundingProgress(request = {}) {
  const funded = Math.max(0, Math.round(Number(request?.donation_total) || 0));
  const goal = Math.max(0, Math.round(Number(request?.donation_goal) || 5000));
  const pct = goal > 0 ? Math.min(100, Math.round((funded / goal) * 100)) : 0;
  return {
    funded,
    goal,
    pct,
    hasBoost: funded > 0,
    goalReached: goal > 0 && funded >= goal,
  };
}

export function getRequestDemandScore(request = {}) {
  const votes = Math.max(0, Number(request?.votes) || 0);
  const funded = Math.max(0, Number(request?.donation_total) || 0);
  // Every 50 RWF boost equals +1 weighted demand point alongside upvotes
  return votes + Math.floor(funded / 50);
}

export function rankRequests(requests = [], sortBy = 'wanted') {
  const list = [...(Array.isArray(requests) ? requests : [])];
  return list.sort((a, b) => {
    if (sortBy === 'votes') {
      const diff = (Number(b?.votes) || 0) - (Number(a?.votes) || 0);
      if (diff !== 0) return diff;
    } else if (sortBy === 'boosted') {
      const diff = (Number(b?.donation_total) || 0) - (Number(a?.donation_total) || 0);
      if (diff !== 0) return diff;
    } else if (sortBy === 'newest') {
      const ta = Date.parse(a?.created_at || 0) || 0;
      const tb = Date.parse(b?.created_at || 0) || 0;
      if (tb !== ta) return tb - ta;
    } else {
      // 'wanted': combined votes + MoMo boost demand
      const diff = getRequestDemandScore(b) - getRequestDemandScore(a);
      if (diff !== 0) return diff;
    }
    const vDiff = (Number(b?.votes) || 0) - (Number(a?.votes) || 0);
    if (vDiff !== 0) return vDiff;
    return (Date.parse(b?.created_at || 0) || 0) - (Date.parse(a?.created_at || 0) || 0);
  });
}

export function filterRequestsAdvanced(
  requests = [],
  { query = '', typeFilter = 'All', statusFilter = 'open', demandFilter = 'all', sortBy = 'wanted' } = {}
) {
  const rawQ = String(query || '').trim().toLowerCase();
  const normQ = normalizeTitleKey(query);
  const typeTarget = typeFilter && typeFilter !== 'All' ? normalizeMediaType(typeFilter) : null;

  const filtered = (Array.isArray(requests) ? requests : []).filter((item) => {
    if (!item) return false;
    if (statusFilter === 'open' && item.fulfilled) return false;
    if (statusFilter === 'fulfilled' && !item.fulfilled) return false;
    if (typeTarget && normalizeMediaType(item.type) !== typeTarget) return false;
    if (demandFilter === 'boosted' && (Number(item.donation_total) || 0) <= 0) return false;
    if (demandFilter === 'noted' && !String(item.note || '').trim()) return false;
    if (demandFilter === 'pending_upload' && !item.pending_upload) return false;

    if (!rawQ) return true;
    const haystack = [item.title, item.language, item.requested_by, item.note, item.year, item.type]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(rawQ) || (normQ && normalizeTitleKey(haystack).includes(normQ));
  });

  return rankRequests(filtered, sortBy);
}

export function getTopOpenRequestsForUpload(requests = [], limit = 4) {
  const open = (Array.isArray(requests) ? requests : []).filter(
    (r) => r && !r.fulfilled && !r.matched_movie_id
  );
  return rankRequests(open, 'wanted').slice(0, Math.max(1, limit));
}

export function findMatchingOpenRequest(requests = [], title = '', type = '') {
  const targetTitle = normalizeTitleKey(title);
  if (!targetTitle || targetTitle.length < 2) return null;
  const targetType = type ? normalizeMediaType(type) : null;

  const open = (Array.isArray(requests) ? requests : []).filter((r) => r && !r.fulfilled);
  const exactBoth = targetType
    ? open.find(
        (r) =>
          normalizeTitleKey(r.title) === targetTitle &&
          normalizeMediaType(r.type) === targetType
      )
    : null;
  if (exactBoth) return exactBoth;

  return open.find((r) => normalizeTitleKey(r.title) === targetTitle) || null;
}

export function computeRequestStats(requests = []) {
  const list = Array.isArray(requests) ? requests : [];
  let pendingCount = 0;
  let fulfilledCount = 0;
  let pendingUploadCount = 0;
  let totalVotes = 0;
  let totalBoostedRwf = 0;

  for (const r of list) {
    if (!r) continue;
    if (r.fulfilled) fulfilledCount += 1;
    else pendingCount += 1;
    if (!r.fulfilled && r.pending_upload) pendingUploadCount += 1;
    totalVotes += Math.max(0, Number(r.votes) || 0);
    totalBoostedRwf += Math.max(0, Math.round(Number(r.donation_total) || 0));
  }

  return {
    pendingCount,
    fulfilledCount,
    pendingUploadCount,
    totalVotes,
    totalBoostedRwf,
  };
}

export function attachPendingUploadStatusToRequests(requests = [], pendingMovies = []) {
  const pendingMap = new Map();
  for (const m of pendingMovies || []) {
    if (!m?.title) continue;
    const key = normalizeTitleKey(m.title);
    if (key) pendingMap.set(key, true);
  }

  return (requests || []).map((req) => {
    const isPendingUpload = !req.fulfilled && !req.matched_movie_id && pendingMap.has(normalizeTitleKey(req.title));
    return {
      ...req,
      pending_upload: Boolean(req.pending_upload || isPendingUpload),
    };
  });
}

export function serializeUploadDraft(draft = {}) {
  const form = draft.form && typeof draft.form === 'object' ? draft.form : {};
  const payload = {
    form: {
      title: String(form.title || '').slice(0, 160),
      year: String(form.year || '').slice(0, 4),
      type: String(form.type || 'Movie').slice(0, 40),
      language: String(form.language || '').slice(0, 60),
      genre: String(form.genre || '').slice(0, 100),
      rating: String(form.rating || '').slice(0, 16),
      poster_url: String(form.poster_url || '').slice(0, 500),
      overview: String(form.overview || '').slice(0, 2000),
      uploaded_by: String(form.uploaded_by || '').slice(0, 80),
      uploader_momo_number: String(form.uploader_momo_number || '').slice(0, 30),
      trailer_url: String(form.trailer_url || '').slice(0, 500),
    },
    links: Array.isArray(draft.links) ? draft.links.slice(0, 12) : [],
    watchLinks: Array.isArray(draft.watchLinks) ? draft.watchLinks.slice(0, 8) : [],
    subtitles: Array.isArray(draft.subtitles) ? draft.subtitles.slice(0, 8) : [],
    requestId: draft.requestId ? String(draft.requestId).slice(0, 80) : '',
    savedAt: Date.now(),
  };

  const hasMeaningfulContent =
    Boolean(payload.form.title.trim()) ||
    Boolean(payload.form.uploaded_by.trim()) ||
    payload.links.length > 0 ||
    payload.watchLinks.length > 0 ||
    payload.subtitles.length > 0;

  return hasMeaningfulContent ? JSON.stringify(payload) : '';
}

export function parseUploadDraft(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.form || typeof parsed.form !== 'object') {
      return null;
    }
    return {
      form: parsed.form,
      links: Array.isArray(parsed.links) ? parsed.links : [],
      watchLinks: Array.isArray(parsed.watchLinks) ? parsed.watchLinks : [],
      subtitles: Array.isArray(parsed.subtitles) ? parsed.subtitles : [],
      requestId: typeof parsed.requestId === 'string' ? parsed.requestId : '',
      savedAt: Number(parsed.savedAt) || 0,
    };
  } catch {
    return null;
  }
}
