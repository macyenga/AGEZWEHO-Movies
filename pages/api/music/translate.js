import {
  parseSyncedLyrics,
  formatMusicCuesToSrt,
  formatMusicCuesToVtt,
} from '../../../lib/music-translator';
import { translateSongLyricsAndExplain } from '../../../lib/server/music-ai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      title = '',
      artist = '',
      sourceLanguage = 'English',
      targetLanguage = 'Kinyarwanda',
      lyricsText = '',
      cues: inputCues = null,
    } = req.body || {};

    const cues =
      Array.isArray(inputCues) && inputCues.length > 0
        ? inputCues
        : parseSyncedLyrics(String(lyricsText || ''));

    if (!cues || cues.length === 0) {
      return res.status(400).json({
        error: 'Provide lyric lines, LRC ([00:12.00]), SRT, or VTT text to translate.',
      });
    }

    const result = await translateSongLyricsAndExplain({
      title: String(title || '').slice(0, 180),
      artist: String(artist || '').slice(0, 120),
      sourceLanguage: String(sourceLanguage || 'English').slice(0, 50),
      targetLanguage: String(targetLanguage || 'Kinyarwanda').slice(0, 50),
      cues,
    });

    const srt = formatMusicCuesToSrt(result.cues, 'rw');
    const vtt = formatMusicCuesToVtt(result.cues, 'rw');

    return res.status(200).json({
      cues: result.cues,
      meaning: result.meaning,
      model: result.model,
      srt,
      vtt,
    });
  } catch (error) {
    const status = Number.isInteger(error?.statusCode) ? error.statusCode : 500;
    return res.status(status).json({
      error: error?.message || 'Unable to translate song lyrics right now.',
    });
  }
}
