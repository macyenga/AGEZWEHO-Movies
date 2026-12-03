import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Music2,
  Search,
  Languages,
  ShieldCheck,
  PlayCircle,
  Archive,
  Radio,
  Users,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import CinematicBackground from '../components/CinematicBackground';
import MusicVideoPlayer from '../components/music/MusicVideoPlayer';
import SyncedLyricsPanel from '../components/music/SyncedLyricsPanel';
import SongMeaningPanel from '../components/music/SongMeaningPanel';
import CustomSongImporter from '../components/music/CustomSongImporter';
import {
  MUSIC_GENRES,
  MUSIC_LANGUAGES,
  MUSIC_SOURCES,
  filterMusicSongs,
} from '../lib/music-translator';
import { getAllMusicSongs } from '../lib/server/music-store';
import { useSubtitleSettings } from '../hooks/useSubtitleSettings';

const MUSIC_JSON_LD = [
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Agasobanuye.rw AI Music Translator (Kinyarwanda Subtitles)',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web',
    url: 'https://agasobanuye.rw/music',
    description:
      'Watch international music videos from YouTube, Internet Archive, and PeerTube with synchronized Kinyarwanda subtitles, original-language switching, customizable font/color controls, AI song meaning explanations, and community translation edits.',
    inLanguage: ['rw', 'en', 'fr', 'sw', 'es'],
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'RWF',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How does Agasobanuye.rw stream music videos legally with Kinyarwanda subtitles?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Agasobanuye.rw uses official YouTube player embeds, open-licensed Internet Archive recordings, and creator-embeddable PeerTube streams without downloading or redistributing copyrighted audio files.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I switch between Kinyarwanda and the original song lyrics?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Switch live between Kinyarwanda subtitles, Original Language lyrics, or Bilingual mode showing both simultaneously, and customize subtitle font size, color, and backdrop.',
        },
      },
    ],
  },
];

function SourceMiniLabel({ sourceType }) {
  if (sourceType === 'archive') {
    return (
      <span className="inline-flex items-center gap-1" style={{ color: 'var(--blue)' }}>
        <Archive size={11} aria-hidden="true" />
        <span>Archive.org</span>
      </span>
    );
  }
  if (sourceType === 'peertube') {
    return (
      <span className="inline-flex items-center gap-1" style={{ color: 'var(--green)' }}>
        <Radio size={11} aria-hidden="true" />
        <span>PeerTube</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1" style={{ color: 'var(--gold2)' }}>
      <PlayCircle size={11} aria-hidden="true" />
      <span>YouTube</span>
    </span>
  );
}

export default function MusicTranslatorPage({ initialSongs = [] }) {
  const [songs, setSongs] = useState(initialSongs);
  const [activeSongId, setActiveSongId] = useState(initialSongs[0]?.id || '');

  const [query, setQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [genreFilter, setGenreFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('all');

  const [currentSec, setCurrentSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [offsetSec, setOffsetSec] = useState(0);
  const [seekSignal, setSeekSignal] = useState(null);
  const {
    settings: subtitleSettings,
    updateSettings: updateSubtitleSettings,
    setMode: setSubtitleMode,
    resetDefaults: resetSubtitleDefaults,
  } = useSubtitleSettings();
  const displayMode = subtitleSettings.mode;

  const filteredSongs = useMemo(
    () =>
      filterMusicSongs(songs, {
        query,
        language: languageFilter,
        genre: genreFilter,
        source: sourceFilter,
      }),
    [songs, query, languageFilter, genreFilter, sourceFilter]
  );

  const activeSong = useMemo(() => {
    const exact = songs.find((s) => s.id === activeSongId);
    if (exact) return exact;
    return filteredSongs[0] || songs[0] || null;
  }, [songs, filteredSongs, activeSongId]);

  const handleSelectSong = (song) => {
    setActiveSongId(song.id);
    setCurrentSec(0);
    setIsPlaying(false);
    setOffsetSec(0);
    setSeekSignal(null);
  };

  const handleSeekCue = (sec) => {
    const safeSec = Math.max(0, Number(sec) || 0);
    setCurrentSec(safeSec);
    setSeekSignal({ sec: safeSec, autoplay: true, nonce: Date.now() });
    setIsPlaying(true);
  };

  const handleUpdateSongCues = (songId, nextCues, extraPatch = {}) => {
    setSongs((prev) =>
      prev.map((item) => {
        if (item.id !== songId) return item;
        return {
          ...item,
          cues: nextCues,
          ...extraPatch,
        };
      })
    );
  };

  const handleSongAdded = (newSong) => {
    setSongs((prev) => [newSong, ...prev]);
    setQuery('');
    setLanguageFilter('All');
    setGenreFilter('All');
    setSourceFilter('all');
    handleSelectSong(newSong);
  };

  const resetFilters = () => {
    setQuery('');
    setLanguageFilter('All');
    setGenreFilter('All');
    setSourceFilter('all');
  };

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title="AI Music Translator — Watch Global Songs with Kinyarwanda Subtitles"
        description="Watch English, French, Swahili, Spanish, and Gospel music videos from official YouTube, Internet Archive, and PeerTube streams with AI-translated Kinyarwanda subtitles, meaning explanations, and community edits."
        keywords="Kinyarwanda music subtitles, AI music translator Rwanda, watch songs with Kinyarwanda lyrics, French to Kinyarwanda songs, Swahili to Kinyarwanda lyrics, agasobanuye music"
        canonical="https://agasobanuye.rw/music"
        jsonLd={MUSIC_JSON_LD}
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-28 md:pt-20 pb-24 space-y-4">
        {/* Top Hero Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:underline"
              style={{ color: 'var(--text2)' }}
            >
              <ArrowLeft size={13} />
              <span>Back to Agasobanuye.rw</span>
            </Link>

            <div className="flex items-start sm:items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--accent-bg)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                <Music2 size={20} style={{ color: 'var(--gold2)' }} />
              </div>
              <div>
                <h1
                  className="font-cinzel font-bold text-xl sm:text-2xl lg:text-[28px] tracking-wide leading-tight"
                  style={{ fontFamily: 'Cinzel, serif', color: 'var(--gold2)' }}
                >
                  AI Music Translator — Kinyarwanda Subtitles
                </h1>
                <p className="text-xs sm:text-sm mt-1 max-w-2xl" style={{ color: 'var(--text2)' }}>
                  Watch English, French, Swahili, Spanish, and Gospel music videos with synchronized Kinyarwanda subtitles, meaning insights, and community edits.
                </p>
              </div>
            </div>
          </div>

          <div
            className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 rounded-xl text-xs"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              color: 'var(--text2)',
            }}
          >
            <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--green)' }}>
              <ShieldCheck size={14} />
              Official Embeds Only
            </span>
            <span>YouTube · Internet Archive · PeerTube</span>
          </div>
        </header>

        {/* Search + Filter Controls */}
        <section
          aria-label="Filter international songs"
          className="rounded-2xl p-4 space-y-3"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5">
              <label htmlFor="music-search-input" className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text2)' }}>
                Search Song, Artist, or Theme
              </label>
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--muted)' }}
                />
                <input
                  id="music-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Stromae, Sinach, Swahili, Gospel..."
                  data-testid="music-search-input"
                  className="w-full pl-9 pr-3 py-2 rounded-xl text-xs"
                  style={{
                    background: 'var(--bg-card-subtle)',
                    border: '1px solid var(--border)',
                    color: 'var(--text)',
                  }}
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="music-language-select" className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text2)' }}>
                Language
              </label>
              <select
                id="music-language-select"
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
                data-testid="music-language-select"
                className="w-full px-3 py-2 rounded-xl text-xs"
                style={{
                  background: 'var(--bg-card-subtle)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              >
                {MUSIC_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang === 'All' ? 'All Languages' : `${lang} → Kinyarwanda`}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="music-genre-select" className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text2)' }}>
                Genre
              </label>
              <select
                id="music-genre-select"
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
                data-testid="music-genre-select"
                className="w-full px-3 py-2 rounded-xl text-xs"
                style={{
                  background: 'var(--bg-card-subtle)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              >
                {MUSIC_GENRES.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre === 'All' ? 'All Genres' : genre}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="music-source-select" className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text2)' }}>
                Streaming Source
              </label>
              <select
                id="music-source-select"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                data-testid="music-source-select"
                className="w-full px-3 py-2 rounded-xl text-xs"
                style={{
                  background: 'var(--bg-card-subtle)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              >
                {MUSIC_SOURCES.map((src) => (
                  <option key={src.id} value={src.id}>
                    {src.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Language Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick language filter">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold mr-1" style={{ color: 'var(--muted)' }}>
                <Languages size={13} />
                Quick Filter:
              </span>
              {['All', 'English', 'French', 'Swahili', 'Spanish', 'Gospel'].map((lang) => {
                const active = languageFilter === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguageFilter(lang)}
                    data-testid={`music-quick-lang-${lang.toLowerCase()}`}
                    aria-pressed={active}
                    className="px-2.5 py-1 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                    style={
                      active
                        ? {
                            background: 'var(--accent-bg)',
                            border: '1px solid var(--accent-border)',
                            color: 'var(--gold2)',
                          }
                        : {
                            background: 'var(--bg-card-subtle)',
                            border: '1px solid var(--border)',
                            color: 'var(--text2)',
                          }
                    }
                  >
                    {lang}
                  </button>
                );
              })}
            </div>

            <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--muted)' }}>
              Showing {filteredSongs.length} of {songs.length} songs
            </span>
          </div>

          {/* Catalog Selector Cards */}
          {filteredSongs.length === 0 ? (
            <div
              className="p-6 rounded-xl text-center space-y-2"
              style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border-subtle)' }}
            >
              <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                No songs matched those filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                style={{
                  background: 'var(--accent-bg)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--gold2)',
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1.5 pt-0.5">
              {filteredSongs.map((song) => {
                const isSelected = activeSong?.id === song.id;
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => handleSelectSong(song)}
                    data-testid={`music-song-card-${song.id}`}
                    aria-pressed={isSelected}
                    className="flex items-center gap-2.5 p-2 rounded-xl text-left cursor-pointer transition-all shrink-0 w-[236px]"
                    style={
                      isSelected
                        ? {
                            background: 'var(--accent-bg)',
                            border: '1px solid var(--accent-border)',
                          }
                        : {
                            background: 'var(--bg-card-subtle)',
                            border: '1px solid var(--border-subtle)',
                          }
                    }
                  >
                    <img
                      src={song.thumbnailUrl}
                      alt={song.title}
                      className="w-14 h-10 rounded-lg object-cover shrink-0 bg-black"
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-xs font-bold truncate"
                        style={{ color: isSelected ? 'var(--gold2)' : 'var(--text)' }}
                      >
                        {song.title}
                      </div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--text2)' }}>
                        {song.artist}
                      </div>
                      <div className="flex items-center gap-1 text-[10px] mt-0.5 truncate" style={{ color: 'var(--muted)' }}>
                        <SourceMiniLabel sourceType={song.sourceType} />
                        <span>·</span>
                        <span>{song.sourceLanguage}</span>
                        {song.correctionCount > 0 && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5" style={{ color: 'var(--green)' }}>
                              <Users size={10} />
                              {song.correctionCount}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Active Music Video Player + Synced Lyrics 2-Column Theater */}
        {activeSong && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7">
              <MusicVideoPlayer
                song={activeSong}
                cues={activeSong.cues || []}
                currentSec={currentSec}
                isPlaying={isPlaying}
                offsetSec={offsetSec}
                displayMode={displayMode}
                subtitleStyle={subtitleSettings}
                seekSignal={seekSignal}
                onTimeUpdate={setCurrentSec}
                onPlayingChange={setIsPlaying}
                onOffsetChange={setOffsetSec}
                onDisplayModeChange={setSubtitleMode}
                onStyleChange={(patch) => {
                  const mapped = { ...(patch || {}) };
                  if (mapped.colorId && !mapped.textColorId) {
                    mapped.textColorId = mapped.colorId;
                    delete mapped.colorId;
                  }
                  if (mapped.backdropId === 'cinema') {
                    mapped.bgOpacity = 95;
                    mapped.bgColorId = 'black';
                  } else if (mapped.backdropId === 'outline') {
                    mapped.bgOpacity = 0;
                    mapped.textOutline = true;
                  } else if (mapped.backdropId === 'glass') {
                    mapped.bgOpacity = 80;
                  }
                  delete mapped.backdropId;
                  updateSubtitleSettings(mapped);
                }}
                onResetSubtitleSettings={resetSubtitleDefaults}
              />
            </div>

            <div className="lg:col-span-5">
              <SyncedLyricsPanel
                song={activeSong}
                cues={activeSong.cues || []}
                currentSec={currentSec}
                offsetSec={offsetSec}
                displayMode={displayMode}
                onSeekCue={handleSeekCue}
                onCorrectionSubmitted={(updatedCues) =>
                  handleUpdateSongCues(activeSong.id, updatedCues, {
                    correctionCount: (activeSong.correctionCount || 0) + 1,
                  })
                }
                onCorrectionUpvoted={(updatedCues) =>
                  handleUpdateSongCues(activeSong.id, updatedCues)
                }
                onOpenLyricsLoaded={({ cues: nextCues, meaning: nextMeaning, openSourceLabel }) =>
                  handleUpdateSongCues(activeSong.id, nextCues || activeSong.cues, {
                    meaning: nextMeaning || activeSong.meaning,
                    openSourceLabel: openSourceLabel || activeSong.openSourceLabel,
                  })
                }
              />
            </div>
          </div>
        )}

        {/* AI Song Meaning & Key Idioms Panel */}
        {activeSong && (
          <SongMeaningPanel
            song={activeSong}
            cues={activeSong.cues || []}
            onAiRefreshed={({ cues: nextCues, meaning: nextMeaning }) =>
              handleUpdateSongCues(activeSong.id, nextCues || activeSong.cues, {
                meaning: nextMeaning || activeSong.meaning,
              })
            }
          />
        )}

        {/* Custom Song URL + Lyrics Importer */}
        <CustomSongImporter onSongAdded={handleSongAdded} />
      </div>
    </div>
  );
}

export async function getServerSideProps() {
  const initialSongs = getAllMusicSongs();
  return {
    props: {
      initialSongs,
    },
  };
}
