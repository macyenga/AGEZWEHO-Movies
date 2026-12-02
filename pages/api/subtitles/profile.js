import { supabaseAdmin } from '../../../lib/server/supabase-admin';
import {
  createDefaultSubtitleProfile,
  sanitizeSubtitleProfile,
  sanitizeSubtitlePreferences,
  upsertSavedSubtitleTrack,
  removeSavedSubtitleTrack,
  mergeSubtitleProfiles,
} from '../../../lib/subtitle-profile';

async function authenticateRequest(req, res) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  const user = data?.user;

  if (error || !user || !user.id) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return null;
  }

  return user;
}

async function fetchSubtitleProfile(userId) {
  const { data, error } = await supabaseAdmin
    .from('subtitle_profiles')
    .select('preferences, saved_tracks, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return createDefaultSubtitleProfile();
  }

  return sanitizeSubtitleProfile({
    preferences: data.preferences,
    savedTracks: data.saved_tracks,
    updatedAt: data.updated_at,
  });
}

async function saveSubtitleProfile(userId, nextProfile) {
  const sanitized = sanitizeSubtitleProfile(nextProfile);
  const updatedAtIso = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from('subtitle_profiles')
    .upsert(
      {
        user_id: userId,
        preferences: sanitized.preferences,
        saved_tracks: sanitized.savedTracks,
        updated_at: updatedAtIso,
      },
      { onConflict: 'user_id' }
    )
    .select('preferences, saved_tracks, updated_at')
    .single();

  if (error) {
    throw error;
  }

  return sanitizeSubtitleProfile({
    preferences: data?.preferences ?? sanitized.preferences,
    savedTracks: data?.saved_tracks ?? sanitized.savedTracks,
    updatedAt: data?.updated_at ?? updatedAtIso,
  });
}

export default async function handler(req, res) {
  const user = await authenticateRequest(req, res);
  if (!user) return;

  try {
    if (req.method === 'GET') {
      const profile = await fetchSubtitleProfile(user.id);
      return res.status(200).json({ profile, synced: true });
    }

    if (req.method === 'PUT') {
      const body = req.body || {};
      const mode = body.mode === 'merge' ? 'merge' : 'replace';

      const incoming = body.profile
        ? sanitizeSubtitleProfile(body.profile)
        : sanitizeSubtitleProfile({
            preferences: body.preferences,
            savedTracks: body.savedTracks,
            updatedAt: body.updatedAt || Date.now(),
          });

      const current = await fetchSubtitleProfile(user.id);

      let nextProfile;
      if (mode === 'merge') {
        nextProfile = mergeSubtitleProfiles(incoming, current);
      } else {
        nextProfile = {
          preferences:
            body.preferences || body.profile?.preferences
              ? sanitizeSubtitlePreferences(incoming.preferences)
              : current.preferences,
          savedTracks:
            Array.isArray(body.savedTracks) || Array.isArray(body.profile?.savedTracks)
              ? incoming.savedTracks
              : current.savedTracks,
          updatedAt: Date.now(),
        };
      }

      const saved = await saveSubtitleProfile(user.id, nextProfile);
      return res.status(200).json({ profile: saved, synced: true });
    }

    if (req.method === 'POST') {
      const { track } = req.body || {};
      if (!track || typeof track !== 'object' || !String(track.rawText || '').trim()) {
        return res.status(400).json({ error: 'Subtitle track content is required.' });
      }

      const current = await fetchSubtitleProfile(user.id);
      const updated = upsertSavedSubtitleTrack(current, track, Date.now());
      const saved = await saveSubtitleProfile(user.id, updated);

      return res.status(200).json({
        profile: saved,
        savedTrack: saved.savedTracks[0] || null,
        synced: true,
      });
    }

    if (req.method === 'DELETE') {
      const trackId = typeof req.query?.trackId === 'string' ? req.query.trackId.trim() : '';
      const current = await fetchSubtitleProfile(user.id);

      const nextProfile = trackId
        ? removeSavedSubtitleTrack(current, trackId, Date.now())
        : { ...current, savedTracks: [], updatedAt: Date.now() };

      const saved = await saveSubtitleProfile(user.id, nextProfile);
      return res.status(200).json({ profile: saved, synced: true });
    }

    res.setHeader('Allow', ['GET', 'PUT', 'POST', 'DELETE']);
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[Subtitle Profile API] Error:', err?.message || err);
    return res.status(500).json({ error: 'Failed to sync subtitle profile.' });
  }
}
