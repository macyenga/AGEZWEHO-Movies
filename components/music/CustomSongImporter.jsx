import { useState } from 'react';
import {
  PlusCircle,
  Sparkles,
  Play,
  Loader2,
  AlertCircle,
  FileText,
  Search,
  Check,
} from 'lucide-react';
import {
  MUSIC_GENRES,
  MUSIC_LANGUAGES,
  formatSecToClock,
  parseSyncedLyrics,
} from '../../lib/music-translator';
import { prepareOpenLyricsCues } from '../../lib/open-lyrics-helpers';

const SAMPLE_LRC = `[00:08.00] When the night feels heavy and the road is long
[00:14.00] Keep your head up high and sing a hopeful song
[00:20.00] Tomorrow brings the sunrise after every storm
[00:26.00] Together we stand stronger, keeping every heart warm`;

export default function CustomSongImporter({ onSongAdded }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState('English');
  const [genre, setGenre] = useState('Pop');
  const [url, setUrl] = useState('');
  const [lyricsText, setLyricsText] = useState('');

  const [openSearchQuery, setOpenSearchQuery] = useState('');
  const [searchingLyrics, setSearchingLyrics] = useState(false);
  const [openResults, setOpenResults] = useState([]);
  const [openSearchNote, setOpenSearchNote] = useState('');
  const [selectedOpenSourceLabel, setSelectedOpenSourceLabel] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [aiWarning, setAiWarning] = useState('');

  const languageOptions = MUSIC_LANGUAGES.filter((l) => l !== 'All');
  const genreOptions = MUSIC_GENRES.filter((g) => g !== 'All');

  const fillSample = () => {
    setTitle('Hope Across Borders');
    setArtist('Kigali Acoustic Collective');
    setSourceLanguage('English');
    setGenre('Acoustic');
    setUrl('https://www.youtube.com/watch?v=450p7goxZqg');
    setLyricsText(SAMPLE_LRC);
    setSelectedOpenSourceLabel('');
    setOpenSearchNote('');
    setError('');
    setAiWarning('');
  };

  const handleSearchOpenLyrics = async () => {
    const querySeed = openSearchQuery.trim() || [artist.trim(), title.trim()].filter(Boolean).join(' ');
    if (!querySeed && !url.trim()) {
      setError('Type a song title/artist or paste a YouTube link first to search free open-source lyrics.');
      return;
    }

    setError('');
    setAiWarning('');
    setOpenSearchNote('');
    setSearchingLyrics(true);

    try {
      const params = new URLSearchParams();
      if (openSearchQuery.trim()) params.set('q', openSearchQuery.trim());
      if (title.trim()) params.set('title', title.trim());
      if (artist.trim()) params.set('artist', artist.trim());
      if (url.trim()) params.set('url', url.trim());

      const res = await fetch(`/api/music/lyrics?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || 'Could not search open-source lyrics right now.');
        setOpenResults([]);
        return;
      }

      if (data?.detectedMeta) {
        if (!title.trim() && data.detectedMeta.title) setTitle(data.detectedMeta.title);
        if (!artist.trim() && data.detectedMeta.artist) setArtist(data.detectedMeta.artist);
      }

      const list = Array.isArray(data?.results) ? data.results : [];
      setOpenResults(list);
      if (list.length === 0) {
        setOpenSearchNote(
          'No open-source lyrics found for that query. Try simplifying the song title or paste lyrics manually below.'
        );
      } else {
        setOpenSearchNote(
          `Found ${list.length} open-source lyric match${list.length > 1 ? 'es' : ''}${
            data?.queryUsed ? ` for "${data.queryUsed}"` : ''
          }.`
        );
      }
    } catch {
      setError('Network error searching open-source lyrics databases.');
    } finally {
      setSearchingLyrics(false);
    }
  };

  const handleApplyOpenLyric = (item) => {
    const chosen = item?.syncedLyrics || item?.plainLyrics || '';
    if (!chosen) return;
    setLyricsText(chosen);
    if (!title.trim() && item.title) setTitle(item.title);
    if (!artist.trim() && item.artist) setArtist(item.artist);
    setSelectedOpenSourceLabel(item.sourceLabel || 'Open Lyrics');
    setOpenSearchNote(
      `Loaded ${item.lineCount || ''} ${item.hasSyncedLyrics ? 'synchronized .LRC' : 'plain'} lines from ${
        item.sourceLabel || 'Open Lyrics'
      }.`
    );
    setError('');
  };

  const saveSongToCatalog = async ({ useAi }) => {
    setError('');
    setAiWarning('');

    let effectiveTitle = title.trim();
    let effectiveArtist = artist.trim();
    let effectiveLyrics = lyricsText.trim();

    if (!url.trim()) {
      setError('Paste a valid YouTube, Internet Archive, or PeerTube link.');
      return;
    }

    setSubmitting(true);
    try {
      // Auto-resolve open-source lyrics & YouTube metadata if lyrics box was left blank
      if (!effectiveLyrics) {
        const params = new URLSearchParams();
        if (openSearchQuery.trim()) params.set('q', openSearchQuery.trim());
        if (effectiveTitle) params.set('title', effectiveTitle);
        if (effectiveArtist) params.set('artist', effectiveArtist);
        params.set('url', url.trim());

        const autoRes = await fetch(`/api/music/lyrics?${params.toString()}`);
        const autoData = await autoRes.json();
        if (autoRes.ok) {
          if (autoData?.detectedMeta) {
            if (!effectiveTitle && autoData.detectedMeta.title) {
              effectiveTitle = autoData.detectedMeta.title;
              setTitle(effectiveTitle);
            }
            if (!effectiveArtist && autoData.detectedMeta.artist) {
              effectiveArtist = autoData.detectedMeta.artist;
              setArtist(effectiveArtist);
            }
          }
          const topMatch = Array.isArray(autoData?.results) ? autoData.results[0] : null;
          if (topMatch?.preferredLyrics) {
            effectiveLyrics = topMatch.preferredLyrics;
            setLyricsText(effectiveLyrics);
            setSelectedOpenSourceLabel(topMatch.sourceLabel || 'LRCLIB (Open Source)');
          }
        }
      }

      const parsedCues = prepareOpenLyricsCues(effectiveLyrics, { maxLines: 160 });
      if (!effectiveTitle || parsedCues.length === 0) {
        const fallbackCues = parseSyncedLyrics(effectiveLyrics);
        if (!effectiveTitle || fallbackCues.length === 0) {
          setError(
            'Enter a song title and either click "Find Free Open Lyrics" or paste lyrics below.'
          );
          setSubmitting(false);
          return;
        }
      }

      let finalCues = parsedCues;
      let meaning = null;

      if (useAi) {
        const aiRes = await fetch('/api/music/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: effectiveTitle,
            artist: effectiveArtist,
            sourceLanguage,
            targetLanguage: 'Kinyarwanda',
            cues: parsedCues,
          }),
        });
        const aiData = await aiRes.json();
        if (!aiRes.ok) {
          setAiWarning(
            `${aiData?.error || 'Translation unavailable right now.'} You can click "Play Original Lyrics" below to load it immediately.`
          );
          setSubmitting(false);
          return;
        }
        finalCues = aiData.cues || parsedCues;
        meaning = aiData.meaning || null;
      }

      const saveRes = await fetch('/api/music/songs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: effectiveTitle,
          artist: effectiveArtist || 'Independent Artist',
          sourceLanguage,
          genre,
          url: url.trim(),
          cues: finalCues,
          meaning,
        }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok) {
        setError(saveData?.error || 'Could not add this song to the player.');
        return;
      }

      const savedSong = selectedOpenSourceLabel
        ? { ...saveData.song, openSourceLabel: selectedOpenSourceLabel }
        : saveData.song;

      onSongAdded?.(savedSong);
      setTitle('');
      setArtist('');
      setUrl('');
      setLyricsText('');
      setOpenSearchQuery('');
      setOpenResults([]);
      setOpenSearchNote('');
      setSelectedOpenSourceLabel('');
      setOpen(false);
    } catch {
      setError('Network error adding custom song.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Import custom music video for Kinyarwanda translation"
      className="rounded-2xl overflow-hidden"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold" style={{ color: 'var(--text)' }}>
            Translate Any Song From YouTube, Internet Archive, or PeerTube
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text2)' }}>
            Search free open-source synced lyrics (LRCLIB &amp; Lyrics.ovh) or paste .LRC/.SRT lines to watch with Kinyarwanda subtitles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          data-testid="music-toggle-importer-btn"
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          style={{
            background: 'var(--accent-bg)',
            border: '1px solid var(--accent-border)',
            color: 'var(--gold2)',
          }}
        >
          <PlusCircle size={14} />
          <span>{open ? 'Hide Importer' : 'Add Song URL & Lyrics'}</span>
        </button>
      </div>

      {open && (
        <div
          className="px-5 pb-5 pt-4 space-y-4"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
              Embeds officially without downloading audio files · Free open-source lyrics lookup built in.
            </span>
            <button
              type="button"
              onClick={fillSample}
              data-testid="music-fill-sample-btn"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              style={{
                background: 'var(--bg-ghost)',
                border: '1px solid var(--border)',
                color: 'var(--gold2)',
              }}
            >
              <FileText size={12} />
              <span>Fill Sample LRC</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label htmlFor="custom-song-title" className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>
                Song Title
              </label>
              <input
                id="custom-song-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Shape of You"
                className="w-full px-3 py-2 rounded-xl text-xs"
                style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)', color: 'var(--text)' }}
              />
            </div>

            <div>
              <label htmlFor="custom-song-artist" className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>
                Artist
              </label>
              <input
                id="custom-song-artist"
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="e.g. Ed Sheeran"
                className="w-full px-3 py-2 rounded-xl text-xs"
                style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)', color: 'var(--text)' }}
              />
            </div>

            <div>
              <label htmlFor="custom-song-lang" className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>
                Song Language
              </label>
              <select
                id="custom-song-lang"
                value={sourceLanguage}
                onChange={(e) => setSourceLanguage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs"
                style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)', color: 'var(--text)' }}
              >
                {languageOptions.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="custom-song-genre" className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>
                Genre
              </label>
              <select
                id="custom-song-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs"
                style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)', color: 'var(--text)' }}
              >
                {genreOptions.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="custom-song-url" className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>
              Official Video Link (YouTube, Internet Archive, or PeerTube)
            </label>
            <input
              id="custom-song-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or https://archive.org/details/..."
              className="w-full px-3 py-2 rounded-xl text-xs"
              style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)', color: 'var(--text)' }}
            />
          </div>

          {/* Free Open-Source Lyrics Finder */}
          <div
            className="p-3.5 rounded-xl space-y-3"
            style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
              <div className="flex-1">
                <label htmlFor="open-lyrics-query" className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>
                  Find Free Open-Source Synced Lyrics (LRCLIB &amp; Lyrics.ovh)
                </label>
                <input
                  id="open-lyrics-query"
                  type="search"
                  value={openSearchQuery}
                  onChange={(e) => setOpenSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearchOpenLyrics();
                    }
                  }}
                  placeholder="Search artist & song title, or leave blank to use Title/YouTube link above"
                  data-testid="music-open-lyrics-query"
                  className="w-full px-3 py-2 rounded-xl text-xs"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text)' }}
                />
              </div>

              <button
                type="button"
                disabled={searchingLyrics}
                onClick={handleSearchOpenLyrics}
                data-testid="music-fetch-open-lyrics-btn"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                style={{
                  background: 'var(--accent-bg)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--gold2)',
                }}
              >
                {searchingLyrics ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
                <span>{searchingLyrics ? 'Searching Open Lyrics...' : 'Find Free Open Lyrics'}</span>
              </button>
            </div>

            {openSearchNote && (
              <p className="text-xs font-medium flex items-center gap-1.5" style={{ color: 'var(--green)' }}>
                <Check size={13} className="shrink-0" />
                <span>{openSearchNote}</span>
              </p>
            )}

            {openResults.length > 0 && (
              <ul
                data-testid="music-open-lyrics-results"
                className="divide-y max-h-56 overflow-y-auto rounded-lg"
                style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-card)' }}
              >
                {openResults.map((item, idx) => (
                  <li
                    key={item.id}
                    className="px-3 py-2.5 flex items-center justify-between gap-3"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate" style={{ color: 'var(--text)' }}>
                        {item.title} — {item.artist}
                      </div>
                      <div className="text-[11px] truncate mt-0.5 tabular-nums" style={{ color: 'var(--muted)' }}>
                        <span style={{ color: item.hasSyncedLyrics ? 'var(--green)' : 'var(--text2)' }}>
                          {item.hasSyncedLyrics ? 'Synced .LRC' : 'Plain Lyrics'}
                        </span>
                        {item.durationSec > 0 && ` · ${formatSecToClock(item.durationSec)}`}
                        {item.lineCount > 0 && ` · ${item.lineCount} lines`}
                        {` · ${item.sourceLabel}`}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleApplyOpenLyric(item)}
                      data-testid={`music-use-open-lyric-${idx}`}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                      style={{
                        background: 'var(--bg-ghost)',
                        border: '1px solid var(--border)',
                        color: 'var(--gold2)',
                      }}
                    >
                      Use Lyrics
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label htmlFor="custom-song-lyrics" className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>
              Lyrics (.LRC timestamps, .SRT, .VTT, or plain lines)
            </label>
            <textarea
              id="custom-song-lyrics"
              rows={5}
              value={lyricsText}
              onChange={(e) => setLyricsText(e.target.value)}
              placeholder={'[00:10.00] First line of the song...\n[00:15.00] Or leave empty and click Translate to auto-fetch open-source lyrics!'}
              className="w-full px-3 py-2 rounded-xl text-xs font-mono"
              style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)', color: 'var(--text)' }}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl text-xs flex items-start gap-2"
              style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#fca5a5' }}
            >
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {aiWarning && (
            <div
              role="status"
              className="p-3 rounded-xl text-xs flex items-start gap-2"
              style={{ background: 'rgba(245, 158, 11, 0.14)', border: '1px solid rgba(245, 158, 11, 0.35)', color: 'var(--gold2)' }}
            >
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{aiWarning}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => saveSongToCatalog({ useAi: true })}
              data-testid="music-submit-ai-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              style={{
                background: 'var(--accent-bg)',
                border: '1px solid var(--accent-border)',
                color: 'var(--gold2)',
              }}
            >
              {submitting ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
              <span>{submitting ? 'Translating & Adding...' : 'Translate to Kinyarwanda & Play'}</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => saveSongToCatalog({ useAi: false })}
              data-testid="music-submit-direct-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              style={{
                background: 'var(--bg-ghost)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
              }}
            >
              <Play size={13} />
              <span>Play Original Lyrics</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
