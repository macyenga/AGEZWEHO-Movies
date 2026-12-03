import { searchOpenSourceLyrics } from '../../../lib/server/open-lyrics';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { q = '', title = '', artist = '', url = '' } = req.query || {};
    const payload = await searchOpenSourceLyrics({
      q: String(q || ''),
      title: String(title || ''),
      artist: String(artist || ''),
      url: String(url || ''),
    });

    return res.status(200).json(payload);
  } catch (error) {
    return res.status(502).json({
      error: error?.message || 'Unable to reach open-source lyrics databases right now.',
      results: [],
      total: 0,
    });
  }
}
