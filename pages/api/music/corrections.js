import {
  getCorrectionsForSong,
  submitMusicCorrection,
  upvoteMusicCorrection,
} from '../../../lib/server/music-store';

export default function handler(req, res) {
  if (req.method === 'GET') {
    const songId = String(req.query?.songId || '').trim();
    if (!songId) {
      return res.status(400).json({ error: 'songId query parameter is required.' });
    }
    const corrections = getCorrectionsForSong(songId);
    return res.status(200).json({ corrections });
  }

  if (req.method === 'POST') {
    const result = submitMusicCorrection(req.body || {});
    if (!result.ok) {
      return res.status(result.status || 400).json({ error: result.error });
    }
    return res.status(201).json({
      correction: result.correction,
      cues: result.cues,
      correctionCount: result.correctionCount,
    });
  }

  if (req.method === 'PATCH') {
    const result = upvoteMusicCorrection(req.body || {});
    if (!result.ok) {
      return res.status(result.status || 400).json({ error: result.error });
    }
    return res.status(200).json({
      correction: result.correction,
      cues: result.cues,
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
