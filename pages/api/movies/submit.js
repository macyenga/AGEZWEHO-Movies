import { supabaseAdmin } from '../../../lib/server/supabase-admin';
import { isValidRwandaPhone, normalizeRwandaPhone } from '../../../lib/paypack-client';
import { normalizeSubtitles } from '../../../lib/media-preview';
import { sanitizeLinkList, validateOptionalHttpUrl } from '../../../lib/submission-security';

async function getOptionalUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user?.id) return null;
    return data.user;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : '';
    const year = typeof body.year === 'string' || typeof body.year === 'number' ? String(body.year).trim().slice(0, 16) : '';

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }
    if (!year) {
      return res.status(400).json({ error: 'Year is required' });
    }

    const posterCheck = validateOptionalHttpUrl(body.poster_url, 'Poster URL');
    if (!posterCheck.ok) {
      return res.status(400).json({ error: posterCheck.error });
    }

    const trailerCheck = validateOptionalHttpUrl(body.trailer_url, 'Trailer URL');
    if (!trailerCheck.ok) {
      return res.status(400).json({ error: trailerCheck.error });
    }

    const rawMomo = typeof body.uploader_momo_number === 'string' ? body.uploader_momo_number.trim() : '';
    let normalizedMomo = null;
    if (rawMomo) {
      normalizedMomo = normalizeRwandaPhone(rawMomo);
      if (!isValidRwandaPhone(normalizedMomo)) {
        return res.status(400).json({ error: 'Invalid Rwandan MoMo number (e.g. 0788123456)' });
      }
    }

    const user = await getOptionalUser(req);

    const safeLinks = sanitizeLinkList(body.links);
    const safeWatchLinks = sanitizeLinkList(body.watch_links);
    const safeSubtitles = normalizeSubtitles(body.subtitles, body.subtitle_url, body.language || 'Kinyarwanda');

    const payload = {
      title,
      year,
      type: typeof body.type === 'string' && body.type.trim() ? body.type.trim().slice(0, 40) : 'Movie',
      language: typeof body.language === 'string' && body.language.trim() ? body.language.trim().slice(0, 60) : null,
      genre: typeof body.genre === 'string' && body.genre.trim() ? body.genre.trim().slice(0, 100) : null,
      rating: typeof body.rating === 'string' || typeof body.rating === 'number' ? String(body.rating).trim().slice(0, 16) || null : null,
      poster_url: posterCheck.url,
      overview: typeof body.overview === 'string' && body.overview.trim() ? body.overview.trim().slice(0, 2000) : null,
      trailer_url: trailerCheck.url,
      subtitles: safeSubtitles,
      uploaded_by:
        (typeof body.uploaded_by === 'string' && body.uploaded_by.trim().slice(0, 80)) ||
        user?.email?.split('@')[0] ||
        null,
      uploader_momo_number: normalizedMomo,
      uploader_id: user?.id || null,
      uploader_email: user?.email || null,
      uploader_earnings: 0,
      views: 0,
      links: safeLinks,
      watch_links: safeWatchLinks,
      featured: false,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    const { data, error } = await supabaseAdmin
      .from('movies')
      .insert([payload])
      .select('id, title, status')
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    let linkedRequest = null;
    const rawRequestId = typeof body.request_id === 'string' || typeof body.request_id === 'number'
      ? String(body.request_id).trim()
      : '';
    if (rawRequestId) {
      try {
        const { data: reqRow } = await supabaseAdmin
          .from('requests')
          .select('id, title, fulfilled')
          .eq('id', rawRequestId)
          .maybeSingle();
        if (reqRow && !reqRow.fulfilled) {
          linkedRequest = { id: reqRow.id, title: reqRow.title };
        }
      } catch {
        // Optional lookup failure never blocks movie submission
      }
    }

    return res.status(201).json({ success: true, movie: data, linkedRequest });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
}
