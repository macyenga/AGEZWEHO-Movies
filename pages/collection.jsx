import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import SEOHead from '../components/SEOHead';
import CinematicBackground from '../components/CinematicBackground';
import TonightsPickModal from '../components/TonightsPickModal';
import { useCollection } from '../hooks/useCollection';
import { Heart, Trash2, Film, ArrowRight, Star, BookOpen, Cloud, LogIn, Search, Shuffle, X } from 'lucide-react';
import { MovieGridSkeleton } from '../components/MovieSkeleton';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { getMediaTypeLabel } from '../lib/i18n';
import { getUserContactSummary } from '../lib/auth-helpers';

const TYPE_FILTERS = ['All', 'Movie', 'Series', 'Anime'];

export default function Collection() {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const { collection, removeFromCollection, clearCollection, loaded, syncing, syncedToProfile } = useCollection();
  const [confirmClear, setConfirmClear] = useState(false);
  const [pickOpen, setPickOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const isRw = language === 'rw';
  const filteredCollection = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return collection.filter((movie) => {
      const matchesType = typeFilter === 'All' || (movie.type || 'Movie') === typeFilter;
      const matchesQuery =
        !q ||
        String(movie.title || '').toLowerCase().includes(q) ||
        String(movie.genre || '').toLowerCase().includes(q) ||
        String(movie.uploaded_by || '').toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [collection, searchQuery, typeFilter]);

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title="My Watchlist"
        description="Your saved Watchlist on Agasobanuye.rw — keep track of your favourite Agasobanuye movies, series, and anime."
        canonical="https://agasobanuye.rw/collection"
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-28 md:pt-24 pb-24">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--accent-bg)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--gold2)',
                }}
              >
                <Heart size={18} />
              </div>
              <div>
                <h1
                  className="font-cinzel font-bold text-2xl tracking-wider"
                  style={{ fontFamily: 'Cinzel,serif', color: 'var(--gold2)' }}
                >
                  {t.pages.collection.title}
                </h1>
                <p className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--muted)' }} data-testid="watchlist-sync-subtitle">
                  {syncing
                    ? t.pages.collection.syncingProfile
                    : user && syncedToProfile
                    ? `${t.pages.collection.syncedProfile}${getUserContactSummary(user).primaryContact ? ` (${getUserContactSummary(user).primaryContact})` : ''}`
                    : t.pages.collection.savedBrowser}{' '}
                  · {collection.length} {collection.length === 1 ? t.homeSections.titleSingular : t.homeSections.titlePlural}
                </p>
              </div>
            </div>

            {collection.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickOpen(true)}
                  data-testid="watchlist-pick-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--bg-ghost-hover)]"
                  style={{
                    background: 'var(--bg-ghost)',
                    border: '1px solid var(--border)',
                    color: 'var(--text)',
                  }}
                >
                  <Shuffle size={12} style={{ color: 'var(--gold)' }} />
                  <span>{isRw ? 'Hitirwamo' : 'Pick from Watchlist'}</span>
                </button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setConfirmClear(true)}
                  className="btn-danger flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 size={12} /> {t.pages.collection.clearAll}
                </motion.button>
              </div>
            )}
          </div>

          {/* Info banner */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            data-testid="watchlist-storage-banner"
            className="mt-4 flex items-center justify-between flex-wrap gap-3 px-4 py-3 rounded-xl text-xs"
            style={{
              background: user && syncedToProfile ? 'var(--green-bg)' : 'var(--bg-card)',
              border: `1px solid ${user && syncedToProfile ? 'var(--green-border)' : 'var(--accent-border)'}`,
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex items-start gap-2.5 flex-1 min-w-0">
              {user && syncedToProfile ? (
                <Cloud size={14} style={{ color: 'var(--green)', flexShrink: 0, marginTop: 1 }} />
              ) : (
                <BookOpen size={13} style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 1 }} />
              )}
              <span style={{ color: 'var(--text2)' }}>
                {user && syncedToProfile ? (
                  <>
                    {t.pages.collection.profileBannerPrefix}{' '}
                    <span className="font-semibold" style={{ color: 'var(--green)' }}>
                      {t.pages.collection.profileBannerHighlight}
                    </span>{' '}
                    {t.pages.collection.profileBannerSuffix}
                  </>
                ) : (
                  <>
                    {t.pages.collection.bannerPrefix}{' '}
                    <span className="font-semibold" style={{ color: 'var(--gold2)' }}>
                      {t.pages.collection.bannerHighlight}
                    </span>{' '}
                    {t.pages.collection.bannerSuffix}
                  </>
                )}
              </span>
            </div>
            {!user && (
              <Link
                href="/auth/login?redirect=/collection"
                className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold shrink-0"
              >
                <LogIn size={12} />
                <span>{t.pages.collection.signInToSync}</span>
              </Link>
            )}
          </motion.div>
        </motion.div>

        {/* Confirm clear modal */}
        <AnimatePresence>
          {confirmClear && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center px-4"
              style={{ background: 'rgba(4,4,13,0.82)', backdropFilter: 'blur(10px)' }}
              onClick={() => setConfirmClear(false)}
              role="dialog"
              aria-modal="true"
              aria-label={t.pages.collection.clearConfirmTitle}
            >
              <motion.div
                initial={{ scale: 0.92, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92 }}
                onClick={(e) => e.stopPropagation()}
                className="max-w-sm w-full p-6 rounded-2xl text-center"
                style={{
                  background: 'var(--bg3)',
                  border: '1px solid var(--danger-border)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Trash2 size={32} className="mx-auto mb-3" style={{ color: 'var(--danger)' }} />
                <h3 className="font-cinzel text-base font-bold mb-2" style={{ fontFamily: 'Cinzel,serif', color: 'var(--text)' }}>
                  {t.pages.collection.clearConfirmTitle}
                </h3>
                <p className="text-xs mb-6 tabular-nums" style={{ color: 'var(--muted)' }}>
                  {collection.length} {collection.length === 1 ? t.homeSections.titleSingular : t.homeSections.titlePlural}
                </p>
                <div className="flex gap-3 justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      clearCollection();
                      setConfirmClear(false);
                    }}
                    className="btn-danger flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    <Trash2 size={13} /> {t.pages.collection.clearAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="btn-ghost px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
                  >
                    {t.pages.collection.cancel}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading skeleton */}
        {!loaded && (
          <MovieGridSkeleton
            count={5}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8"
          />
        )}

        {/* Empty state */}
        {loaded && collection.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20 px-6 rounded-2xl"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div
              className="w-16 h-16 rounded-full mx-auto mb-5 flex items-center justify-center"
              style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
            >
              <Heart size={28} style={{ color: 'var(--gold)' }} />
            </div>
            <h2 className="font-cinzel text-xl font-bold mb-2" style={{ fontFamily: 'Cinzel,serif', color: 'var(--text)' }}>
              {t.pages.collection.emptyTitle}
            </h2>
            <p className="text-sm mb-6 max-w-md mx-auto" style={{ color: 'var(--muted)' }}>
              {t.pages.collection.emptyDesc}
            </p>
            <Link href="/" className="btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm">
              <Film size={14} /> {t.pages.collection.browseBtn} <ArrowRight size={13} />
            </Link>
          </motion.div>
        )}

        {/* Filter toolbar (shown when user has > 1 saved title) */}
        {loaded && collection.length > 1 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-xl flex-1 sm:max-w-xs"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)' }}
            >
              <Search size={14} style={{ color: 'var(--muted)' }} className="shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isRw ? 'Shaka mu bubiko...' : 'Filter watchlist...'}
                aria-label={isRw ? 'Shaka mu bubiko' : 'Filter watchlist'}
                className="w-full min-w-0 bg-transparent outline-none text-xs [&::-webkit-search-cancel-button]:hidden"
                style={{ color: 'var(--text)' }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear filter"
                  className="cursor-pointer shrink-0"
                  style={{ color: 'var(--muted)' }}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {TYPE_FILTERS.map((typeKey) => {
                const active = typeFilter === typeKey;
                return (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => setTypeFilter(typeKey)}
                    aria-pressed={active}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    style={{
                      background: active ? 'var(--accent-bg)' : 'var(--bg-ghost)',
                      border: active ? '1px solid var(--accent-border)' : '1px solid var(--border)',
                      color: active ? 'var(--gold2)' : 'var(--text2)',
                    }}
                  >
                    {typeKey === 'All' ? (isRw ? 'Zose' : 'All') : getMediaTypeLabel(typeKey, language)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Filtered empty state */}
        {loaded && collection.length > 0 && filteredCollection.length === 0 && (
          <div
            className="text-center py-12 px-6 rounded-2xl mb-6 space-y-3"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              {isRw ? 'Nta filime ihuye n\'ibyo ushakisha.' : 'No saved titles match that filter.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('All');
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              style={{
                background: 'var(--accent-bg)',
                border: '1px solid var(--accent-border)',
                color: 'var(--gold2)',
              }}
            >
              {isRw ? 'Garura Zose' : 'Reset Filters'}
            </button>
          </div>
        )}

        {/* Collection grid */}
        {loaded && filteredCollection.length > 0 && (
          <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            <AnimatePresence>
              {filteredCollection.map((movie, i) => (
                <motion.div
                  key={movie.id}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.88, transition: { duration: 0.16 } }}
                  transition={{ duration: 0.22, delay: Math.min(i * 0.03, 0.25) }}
                  whileHover={{ y: -4 }}
                  layout
                  data-testid={`watchlist-card-${movie.id}`}
                  className="relative hover:z-20"
                >
                  <div
                    className="group relative rounded-xl overflow-hidden transition-colors duration-200 hover:border-[var(--border2)]"
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    {/* Remove button */}
                    <button
                      type="button"
                      onClick={() => removeFromCollection(movie.id)}
                      data-testid={`remove-watchlist-${movie.id}`}
                      aria-label={`Remove ${movie.title} from watchlist`}
                      className="absolute top-2 left-2 z-20 w-7 h-7 rounded-full flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                      style={{ background: 'rgba(185,28,28,0.9)', backdropFilter: 'blur(4px)' }}
                      title="Remove from watchlist"
                    >
                      <Trash2 size={11} color="#fff" />
                    </button>

                    {/* Saved heart badge */}
                    <div
                      aria-hidden="true"
                      className="absolute top-2 right-2 z-20 w-7 h-7 rounded-full flex items-center justify-center"
                      style={{ background: 'rgba(10,10,16,0.82)', border: '1px solid rgba(245,208,97,0.6)', backdropFilter: 'blur(6px)' }}
                    >
                      <Heart size={11} fill="#f5d061" style={{ color: '#f5d061' }} />
                    </div>

                    <Link href={`/movies/${movie.id}`} className="block">
                      <div className="relative aspect-[2/3] overflow-hidden" style={{ background: 'var(--bg3)' }}>
                        {movie.poster_url ? (
                          <img
                            src={movie.poster_url}
                            alt={movie.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = 'flex';
                            }}
                          />
                        ) : null}
                        <div
                          className="w-full h-full items-center justify-center flex-col gap-1 px-3 text-center"
                          style={{
                            display: movie.poster_url ? 'none' : 'flex',
                            background: 'var(--bg3)',
                          }}
                        >
                          <Film size={28} style={{ color: 'var(--dim)' }} />
                          <span className="text-[11px] font-medium line-clamp-2" style={{ color: 'var(--muted)' }}>
                            {movie.title}
                          </span>
                        </div>
                        <div className="absolute inset-0 poster-fade" />
                        {movie.type && (
                          <div className="absolute bottom-2 left-2 z-10">
                            <span
                              className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider"
                              style={{ background: 'rgba(10,10,16,0.84)', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.16)' }}
                            >
                              {getMediaTypeLabel(movie.type, language)}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-3">
                        <h3 className="font-semibold text-sm leading-snug mb-1 line-clamp-2" style={{ color: 'var(--text)' }}>
                          {movie.title}
                        </h3>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] truncate tabular-nums" style={{ color: 'var(--muted)' }}>
                            {movie.year}
                            {movie.language ? ` · ${movie.language}` : ''}
                          </span>
                          {movie.rating && (
                            <span className="flex items-center gap-0.5 text-[11px] font-semibold tabular-nums shrink-0" style={{ color: 'var(--gold2)' }}>
                              <Star size={9} fill="currentColor" />
                              {movie.rating}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <TonightsPickModal
        open={pickOpen}
        onClose={() => setPickOpen(false)}
        movies={collection}
        heading={isRw ? 'Hitirwamo mu Bubiko Bwawe' : 'Pick from Your Watchlist'}
      />
    </div>
  );
}
