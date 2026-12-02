import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  Sparkles, Star, ChevronLeft, ChevronRight, RefreshCw,
  ExternalLink, Inbox, Search, Film, Eye, X
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getCategoryLabel } from '../lib/i18n';
import MovieSkeleton from './MovieSkeleton';

const GOLD = 'var(--gold)';
const GOLD_LIGHT = 'var(--gold2)';
const MUTED = 'var(--muted)';
const DIM = 'var(--dim)';

export default function RecommendedForYou() {
  const { language, t } = useLanguage();
  const [recommendations, setRecommendations] = useState([]);
  const [recentGenres, setRecentGenres] = useState(['Action', 'Thriller']);
  const [activeGenre, setActiveGenre] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [apiSource, setApiSource] = useState('omdb');
  const scrollRef = useRef(null);

  // Load viewed genres from localStorage or default
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('agezweho_viewed_genres') || '[]');
      if (Array.isArray(stored) && stored.length > 0) {
        setRecentGenres(stored.slice(0, 6));
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchRecommendations = async (genreList, forceActive = activeGenre) => {
    setLoading(true);
    try {
      const targetGenres = forceActive !== 'All'
        ? forceActive
        : (genreList && genreList.length > 0 ? genreList.join(',') : 'Action,Thriller');

      const res = await fetch(`/api/omdb/recommendations?genres=${encodeURIComponent(targetGenres)}&limit=12`);
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data.recommendations || []);
        if (data.source) setApiSource(data.source);
      }
    } catch (err) {
      console.warn('Failed to load OMDB recommendations:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRecommendations(recentGenres, activeGenre);
  }, [activeGenre]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchRecommendations(recentGenres, activeGenre);
  };

  const handleSelectGenre = (genre) => {
    setActiveGenre(genre);
  };

  const scroll = (dir) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
    }
  };

  return (
    <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-14">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 mb-4" style={{ borderBottom: '1px solid var(--border)' }}>
        <div>
          <div className="flex items-baseline gap-3 mb-1">
            <h2 className="font-cinzel text-lg sm:text-xl font-bold tracking-wide" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
              {t.recommended.heading}
            </h2>
            <span className="text-xs font-semibold" style={{ color: GOLD_LIGHT }}>
              {t.recommended.badge}
            </span>
          </div>
          <p className="text-xs" style={{ color: MUTED }}>
            {t.recommended.subtitle}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors hover:opacity-85"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              color: 'var(--text2)',
            }}
            title={t.recommended.refresh}
          >
            <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
            <span>{t.recommended.refresh}</span>
          </button>
        </div>
      </div>

      {/* Genre Segmented Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-2.5 mb-4">
        <span className="text-[11px] font-medium mr-1.5 flex-shrink-0" style={{ color: MUTED }}>
          {t.recommended.yourGenres}
        </span>
        <button
          type="button"
          onClick={() => handleSelectGenre('All')}
          className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
          style={
            activeGenre === 'All'
              ? { background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: GOLD_LIGHT }
              : { background: 'var(--bg-card)', border: '1px solid var(--border)', color: MUTED }
          }
        >
          {t.recommended.allRecentlyViewed}
        </button>
        {recentGenres.map((g) => (
          <button
            type="button"
            key={g}
            onClick={() => handleSelectGenre(g)}
            className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            style={
              activeGenre === g
                ? { background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: GOLD_LIGHT }
                : { background: 'var(--bg-card)', border: '1px solid var(--border)', color: MUTED }
            }
          >
            {getCategoryLabel(g, language)}
          </button>
        ))}
      </div>

      {/* Carousel */}
      <div className="relative group">
        {recommendations.length > 4 && (
          <>
            <button
              type="button"
              onClick={() => scroll(-1)}
              aria-label="Scroll recommendations left"
              className="absolute left-0 top-0 bottom-0 z-20 w-10 flex items-center justify-start opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              style={{ background: 'linear-gradient(90deg, var(--bg), transparent)' }}
            >
              <ChevronLeft size={20} style={{ color: GOLD }} />
            </button>
            <button
              type="button"
              onClick={() => scroll(1)}
              aria-label="Scroll recommendations right"
              className="absolute right-0 top-0 bottom-0 z-20 w-10 flex items-center justify-end opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              style={{ background: 'linear-gradient(270deg, var(--bg), transparent)' }}
            >
              <ChevronRight size={20} style={{ color: GOLD }} />
            </button>
          </>
        )}

        {loading ? (
          <div className="flex gap-3.5 overflow-hidden pb-3" role="status" aria-label="Loading recommendations">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex-shrink-0" style={{ width: 'clamp(155px, 17vw, 195px)' }}>
                <MovieSkeleton />
              </div>
            ))}
          </div>
        ) : recommendations.length === 0 ? (
          <div
            className="p-8 rounded-xl text-center"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <Film size={28} className="mx-auto mb-2" style={{ color: DIM }} />
            <p className="text-xs" style={{ color: MUTED }}>
              {t.recommended.empty}
            </p>
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 pt-1"
            style={{ scrollBehavior: 'smooth', WebkitOverflowScrolling: 'touch' }}
          >
            {recommendations.map((movie, idx) => (
              <motion.div
                key={movie.id || movie.imdbID || idx}
                data-movie-reveal-card="true"
                whileHover={{ scale: 1.03, y: -3 }}
                onClick={() => setSelectedMovie(movie)}
                className="flex-shrink-0 cursor-pointer rounded-xl overflow-hidden group/card transition-colors hover:border-[var(--border2)]"
                style={{
                  width: 'clamp(155px, 17vw, 195px)',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                {/* Poster */}
                <div className="relative aspect-[2/3] overflow-hidden" style={{ background: 'var(--bg3)' }}>
                  {movie.poster_url ? (
                    <img
                      src={movie.poster_url}
                      alt={movie.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div
                    className="w-full h-full items-center justify-center flex-col gap-1.5 px-3 text-center"
                    style={{
                      display: movie.poster_url ? 'none' : 'flex',
                      background: 'var(--bg3)',
                    }}
                  >
                    <Film size={24} style={{ color: GOLD, opacity: 0.45 }} />
                    <span className="text-[11px] font-medium line-clamp-2" style={{ color: 'var(--text2)' }}>
                      {movie.title}
                    </span>
                  </div>

                  {/* Gradient overlay */}
                  <div className="absolute inset-0 poster-fade" />

                  {movie.year && (
                    <span
                      className="absolute top-2.5 right-2.5 z-10 text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded"
                      style={{ background: 'rgba(10,10,16,0.75)', color: '#e8e4d8' }}
                    >
                      {movie.year}
                    </span>
                  )}

                  {/* Hover action prompt */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/card:opacity-100 transition-opacity flex items-center justify-center p-3">
                    <span
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-lg"
                      style={{
                        background: 'rgba(201,168,76,0.9)',
                        color: '#0a0a0f',
                      }}
                    >
                      <Eye size={12} /> {t.recommended.viewDetails}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-3">
                  <h4 className="font-semibold text-xs leading-snug mb-1 line-clamp-1" style={{ color: 'var(--text)' }}>
                    {movie.title}
                  </h4>
                  <div className="flex items-center justify-between text-[10px]" style={{ color: MUTED }}>
                    <span className="line-clamp-1">{movie.genre || movie.matchedGenre || 'Similar'}</span>
                    {movie.rating && (
                      <span className="flex items-center gap-0.5 flex-shrink-0 font-semibold" style={{ color: GOLD_LIGHT }}>
                        <Star size={9} fill="currentColor" /> {movie.rating}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Modal for Recommendation Details & Action */}
      <AnimatePresence>
        {selectedMovie && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.78)', backdropFilter: 'blur(8px)' }}
            onClick={() => setSelectedMovie(null)}
            role="dialog"
            aria-modal="true"
            aria-label={selectedMovie.title}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 12 }}
              transition={{ duration: 0.18 }}
              className="relative w-full max-w-lg rounded-2xl overflow-hidden"
              style={{
                background: 'var(--bg3)',
                border: '1px solid var(--border2)',
                boxShadow: 'var(--shadow-card)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="flex items-center justify-between px-5 py-4"
                style={{ borderBottom: '1px solid var(--border)' }}
              >
                <div className="flex items-center gap-2">
                  <Sparkles size={14} style={{ color: GOLD }} />
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: GOLD_LIGHT }}>
                    {t.recommended.modalTitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMovie(null)}
                  aria-label="Close recommendation details"
                  className="p-1.5 rounded-lg transition-colors cursor-pointer"
                  style={{ color: 'var(--muted)', background: 'var(--bg-ghost)' }}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 flex flex-col sm:flex-row gap-5">
                <div
                  className="w-28 sm:w-36 flex-shrink-0 rounded-xl overflow-hidden shadow-md"
                  style={{ border: '1px solid var(--border)' }}
                >
                  <img
                    src={selectedMovie.poster_url}
                    alt={selectedMovie.title}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[2/3] object-cover"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=500&auto=format&fit=crop&q=80';
                    }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {selectedMovie.matchedGenre && (
                      <span className="badge badge-gold text-[9px]">Matched: {selectedMovie.matchedGenre}</span>
                    )}
                    {selectedMovie.year && (
                      <span
                        className="text-[10px] px-2 py-0.5 rounded tabular-nums"
                        style={{ background: 'var(--bg-ghost)', color: 'var(--text2)', border: '1px solid var(--border)' }}
                      >
                        {selectedMovie.year}
                      </span>
                    )}
                    {selectedMovie.rating && (
                      <span className="flex items-center gap-1 text-[11px] font-semibold tabular-nums" style={{ color: GOLD_LIGHT }}>
                        <Star size={10} fill="currentColor" /> {selectedMovie.rating}
                      </span>
                    )}
                  </div>

                  <h3 className="font-cinzel text-base sm:text-lg font-bold leading-tight mb-2" style={{ color: 'var(--text)' }}>
                    {selectedMovie.title}
                  </h3>

                  <p className="text-xs leading-relaxed mb-4 line-clamp-3" style={{ color: 'var(--muted)' }}>
                    {selectedMovie.overview ||
                      `Recommended because you recently explored ${selectedMovie.matchedGenre || 'movies'} on Agasobanuye.rw.`}
                  </p>

                  <div className="flex flex-col gap-2 pt-2">
                    <Link
                      href={`/requests?title=${encodeURIComponent(selectedMovie.title)}&year=${encodeURIComponent(
                        selectedMovie.year || ''
                      )}`}
                      className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold"
                    >
                      <Inbox size={13} /> {t.recommended.requestTranslation}
                    </Link>

                    <div className="flex gap-2">
                      <Link
                        href={`/finder?q=${encodeURIComponent(selectedMovie.title)}`}
                        className="btn-ghost flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-medium"
                      >
                        <Search size={11} /> {t.recommended.searchLibrary}
                      </Link>

                      {selectedMovie.imdbID && (
                        <a
                          href={`https://www.imdb.com/title/${selectedMovie.imdbID}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-[11px] font-semibold"
                          style={{
                            background: 'var(--warn-bg)',
                            border: '1px solid var(--warn-border)',
                            color: 'var(--warn)',
                          }}
                        >
                          IMDb <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
