import { getAllMusicSongs, saveCustomMusicSong, updateMusicSongData } from '../../../lib/server/music-store';

export default function handler(req, res) {
  if (req.method === 'GET') {
    const { q = '', language = 'All', genre = 'All', source = 'all' } = req.query || {};
    const songs = getAllMusicSongs({
      query: String(q || ''),
      language: String(language || 'All'),
      genre: String(genre || 'All'),
      source: String(source || 'all'),
    });
    return res.status(200).json({ songs, total: songs.length });
  }

  if (req.method === 'POST') {
    const saved = saveCustomMusicSong(req.body || {});
    if (!saved.ok) {
      return res.status(400).json({ error: saved.error });
    }
    return res.status(201).json({ song: saved.song });
  }

  if (req.method === 'PATCH') {
    const { songId, cues, meaning, openSourceLabel } = req.body || {};
    const updated = updateMusicSongData({ songId, cues, meaning, openSourceLabel });
    if (!updated.ok) {
      return res.status(updated.status || 400).json({ error: updated.error });
    }
    return res.status(200).json({ song: updated.song });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
