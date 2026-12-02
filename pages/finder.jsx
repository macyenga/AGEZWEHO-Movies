import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/router';
import SEOHead from '../components/SEOHead';
import CinematicBackground from '../components/CinematicBackground';
import TrendingSearches from '../components/TrendingSearches';
import FilterNav from '../components/FilterNav';
import {
  Search, ArrowLeft, ExternalLink, Film, Gamepad2, Newspaper, ShoppingBag,
  AlertTriangle, ChevronRight, Compass, Tv,
} from 'lucide-react';
import AdBanner from '../components/ads/AdBanner';
import { useLanguage } from '../contexts/LanguageContext';

const SITES = [
  { name: 'NCDTV',             color: '#22c55e', icon: '📺', badge: 'Very Active', url: q => `https://www.ncdtv.net/search?q=${encodeURIComponent(q)}` },
  { name: 'AgasobanuyeKose',   color: '#f59e0b', icon: '🔥', badge: 'Very Active', url: q => `https://agasobanuyekose.com/search.php?q=${encodeURIComponent(q)}` },
  { name: 'AgasobanuyeNow',    color: '#a855f7', icon: '▶️', badge: 'Very Active', url: q => `https://agasobanuyenow.com/search.php?q=${encodeURIComponent(q)}` },
  { name: 'KinyaFilms',        color: '#8b5cf6', icon: '🎬', badge: 'Active',      url: q => `https://www.kinyafilms.com/?s=${encodeURIComponent(q)}` },
  { name: 'Agasobanuye.info',  color: '#3b82f6', icon: 'ℹ️', badge: 'Active',      url: q => `https://agasobanuye.info/?s=${encodeURIComponent(q)}` },
  { name: 'OSHAkur Films',     color: '#ef4444', icon: '🎞️', badge: 'Active',      url: q => `https://oshakurfilms.com/?s=${encodeURIComponent(q)}` },
  { name: 'CineBeta',          color: '#06b6d4', icon: '🌍', badge: 'Active',      url: q => `https://www.cinebeta.com/reba?s=${encodeURIComponent(q)}` },
  { name: 'HotPluss',          color: '#f97316', icon: '⭐', badge: 'Active',      url: q => `https://hotpluss.com/search?q=${encodeURIComponent(q)}` },
  { name: 'Agasobanuye Filmz', color: '#ec4899', icon: '🎥', badge: 'Active',      url: q => `https://www.agasobanuyefilmz.com/?s=${encodeURIComponent(q)}` },
  { name: 'RebaMovie',         color: '#14b8a6', icon: '📱', badge: 'Active',      url: q => `https://www.rebamovie.com/search?q=${encodeURIComponent(q)}` },
  { name: 'reba.rw',           color: '#e11d48', icon: '🇷🇼', badge: 'Active',      url: q => `https://reba.rw/?s=${encodeURIComponent(q)}` },
  { name: 'Agasobanuye Films', color: '#6366f1', icon: '🎦', badge: 'Active',      url: q => `https://agasobanuyefilms.com/movie/search?q=${encodeURIComponent(q)}` },
  { name: 'Agasobanuye Times', color: '#f43f5e', icon: '📰', badge: 'Active',      url: q => `https://www.agasobanuyetimes.com/search?q=${encodeURIComponent(q)}` },
  { name: 'MihetoFilms',       color: '#0ea5e9', icon: '🎭', badge: 'Active',      url: q => `https://mihetofilms.com/?s=${encodeURIComponent(q)}` },
  { name: 'RujamaFilms',       color: '#d946ef', icon: '🎪', badge: 'Active',      url: q => `https://rujamafilms.com/?s=${encodeURIComponent(q)}` },
];

const TABS = [
  { id: 'site', label: 'Search Site', icon: Compass },
  { id: 'movies', label: 'Movie Finder', icon: Film },
];

const RESULT_CONFIG = {
  movies: { icon: Film, color: '#3b82f6', link: (i) => `/movies/${i.id}`, label: (i) => `${i.title}${i.year ? ` (${i.year})` : ''}`, section: 'Agasobanuye' },
  games: { icon: Gamepad2, color: '#a855f7', link: (i) => `/games/${i.id}`, label: (i) => i.title, section: 'Exclusive Games' },
  news: { icon: Newspaper, color: '#38bdf8', link: (i) => `/news/${i.id}`, label: (i) => i.title, section: 'Amakuru / News' },
  shop: { icon: ShoppingBag, color: '#fbbf24', link: (i) => `/shop/${i.id}`, label: (i) => `${i.title}${i.price ? ` — ${i.price}` : ''}`, section: 'Shop' },
};

export default function Finder() {
  const { t } = useLanguage();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('site');
  const [searched, setSearched] = useState('');
  const [clicked, setClicked] = useState({});
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (router.query.q) {
      setQuery(router.query.q);
      setSearched(router.query.q);
      if (tab === 'site') handleSiteSearch(router.query.q);
    }
  }, [router.query.q]);

  const handleSiteSearch = async (q) => {
    const searchTerm = q || query;
    if (!searchTerm.trim()) return;
    setSearched(searchTerm.trim());
    setLoading(true);
    setResults(null);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(searchTerm.trim())}`);
      const data = await res.json();
      setResults(data);
    } catch { setResults({ movies: [], games: [], news: [], shop: [] }); }
    finally { setLoading(false); }
  };

  const handleMovieSearch = () => {
    if (!query.trim()) return;
    setSearched(query.trim());
    setClicked({});
  };

  const markSiteOpened = (site) => {
    setClicked(c => ({ ...c, [site.name]: true }));
  };

  const sections = results ? Object.entries(results).filter(([, items]) => items.length > 0) : [];
  const totalResults = results ? Object.values(results).reduce((s, arr) => s + arr.length, 0) : 0;

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title="Finder — Agasobanuye Rocky 2026, Sankara & Amakuru Search"
        description="Search movies, games, news, shop and 15+ Kinyarwanda sites. Find agasobanuye rocky 2026, sankara, agent kim, mujyosi store, agasobanuye gashya 2026 netflix, amakuru agezweho, igihe amakuru mashya, amazina, M23 updates."
        keywords="agasobanuye rocky 2026, agasobanuye sankara 2026, agasobanuye agent kim, agent kim reactivated, mujyosi store download, agasobanuye gashya 2026 netflix, agasobanuye by rocky kimomo, agasobanuye by sankara, agasobanuye by fey 2025, agasobanuye by junior giti, agasobanuye by yanga, agasobanuye live.com, amakuru agezweho, igihe amakuru, amazina agezweho, M23 Rwanda, kigali today, movie finder, Rwanda movies"
        canonical="https://agasobanuye.rw/finder"
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 pt-28 md:pt-24 pb-24">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
          <div className="flex items-center gap-3 mb-3">
            <Link
              href="/"
              aria-label="Back to Home"
              className="p-1.5 rounded-lg transition-colors hover:opacity-80"
              style={{ color: 'var(--muted)' }}
            >
              <ArrowLeft size={14} />
            </Link>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
            >
              <Search size={20} style={{ color: 'var(--gold2)' }} />
            </div>
            <div>
              <h1 className="font-cinzel font-bold text-lg" style={{ fontFamily: 'Cinzel,serif', color: 'var(--gold2)' }}>
                {t.pages.finder.heading}
              </h1>
              <p className="text-[11px]" style={{ color: 'var(--muted)' }}>{t.pages.finder.subheading}</p>
            </div>
          </div>
          <div className="divider-gold w-16" />
        </motion.div>

        {/* Sticky tabs */}
        <FilterNav
          accent="var(--gold)"
          maxWidth="3xl"
          active={tab}
          onSelect={(id) => {
            setTab(id);
            setResults(null);
            setSearched('');
          }}
          items={TABS.map(t => ({ id: t.id, label: t.label, icon: t.icon }))}
        />
        <div className="pt-4" />

        {/* Search bar */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
              <input
                className="input-dark w-full pl-9 pr-4 py-3.5 rounded-xl text-sm"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (tab === 'site' ? handleSiteSearch() : handleMovieSearch())}
                placeholder={tab === 'site' ? 'Search movies, games, news, shop...' : 'Enter a movie or series name...'}
                aria-label={tab === 'site' ? 'Search movies, games, news, shop' : 'Enter a movie or series name'}
                autoFocus
              />
            </div>
            <button
              type="button"
              data-testid="finder-submit-btn"
              onClick={() => (tab === 'site' ? handleSiteSearch() : handleMovieSearch())}
              className="btn-primary flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold flex-shrink-0 cursor-pointer"
            >
              <Search size={16} /> Search
            </button>
          </div>
        </motion.div>

        <TrendingSearches compact />

        {/* Site Search Results */}
        {tab === 'site' && (
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="space-y-4">
                <div className="h-4 shimmer rounded w-1/3 mb-2" />
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-4 rounded-xl"
                    style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
                  >
                    <div className="w-10 h-10 shimmer rounded-lg flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 shimmer rounded w-3/4" />
                      <div className="h-2 shimmer rounded w-1/3" />
                    </div>
                  </div>
                ))}
              </motion.div>
            ) : results && sections.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center py-14 px-6 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
                >
                  <AlertTriangle size={24} style={{ color: 'var(--gold2)' }} />
                </div>
                <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>No results on Agasobanuye.rw</p>
                <p className="text-xs mt-1 mb-5" style={{ color: 'var(--muted)' }}>
                  Try searching across 15+ external movie sites with Movie Finder
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTab('movies');
                  }}
                  className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <Film size={14} />
                  <span>Try Movie Finder for &ldquo;{searched}&rdquo;</span>
                </button>
              </motion.div>
            ) : results && sections.length > 0 ? (
              <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                {/* Results header */}
                <div className="flex items-center gap-3 mb-2">
                  <span
                    className="text-[10px] px-2 py-0.5 rounded font-semibold uppercase tracking-wider tabular-nums"
                    style={{ background: 'var(--accent-bg)', color: 'var(--gold2)', border: '1px solid var(--accent-border)' }}
                  >
                    {totalResults} result{totalResults !== 1 ? 's' : ''}
                  </span>
                  <span className="text-xs font-semibold" style={{ color: 'var(--text)' }}>"{searched}"</span>
                  <div className="flex-1" style={{ borderBottom: '1px solid var(--border)' }} />
                </div>
                {sections.map(([type, items]) => {
                  const cfg = RESULT_CONFIG[type];
                  return (
                    <div key={type}>
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-1 h-4 rounded-full" style={{ background: cfg.color }} />
                        <cfg.icon size={13} style={{ color: cfg.color }} />
                        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: cfg.color }}>
                          {cfg.section}
                        </span>
                        <span className="text-[10px] tabular-nums" style={{ color: 'var(--muted)' }}>({items.length})</span>
                      </div>
                      <div className="space-y-2">
                        {items.map(item => (
                          <Link key={item.id} href={cfg.link(item)}>
                            <div
                              className="flex items-center gap-3 p-3 rounded-xl transition-all cursor-pointer hover:border-[var(--border2)]"
                              style={{
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border)',
                                boxShadow: 'var(--shadow-card)',
                              }}
                            >
                              {item.poster_url || item.cover_url || item.image_url ? (
                                <img
                                  src={item.poster_url || item.cover_url || item.image_url}
                                  alt={item.title || ''}
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                                  onError={e => e.target.style.display = 'none'}
                                />
                              ) : (
                                <div
                                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                                  style={{ background: 'var(--bg-ghost)' }}
                                >
                                  <cfg.icon size={16} style={{ color: cfg.color }} />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>{cfg.label(item)}</p>
                                <p className="text-[11px] truncate" style={{ color: 'var(--muted)' }}>
                                  {item.category || item.author_name || item.seller_name || ''}
                                </p>
                              </div>
                              <ChevronRight size={14} style={{ color: 'var(--muted)' }} />
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            ) : searched && !results ? null : (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-14 px-6 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
                >
                  <Compass size={26} style={{ color: 'var(--gold2)' }} />
                </div>
                <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>Movies, games, news, shop — all in one place</p>
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* Movie Finder Results */}
        {tab === 'movies' && (
          <AnimatePresence>
            {searched ? (
              <motion.div key="results" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="flex items-center gap-3 mb-2">
                  <span
                    className="text-[10px] px-2 py-0.5 rounded font-semibold uppercase tracking-wider tabular-nums"
                    style={{ background: 'var(--accent-bg)', color: 'var(--gold2)', border: '1px solid var(--accent-border)' }}
                  >
                    {SITES.length} sites
                  </span>
                  <span className="text-xs font-semibold" style={{ color: 'var(--text)' }}>"{searched}"</span>
                  <div className="flex-1" style={{ borderBottom: '1px solid var(--border)' }} />
                </div>

                <div className="flex items-center gap-2 mb-4 mt-4">
                  <div className="w-1 h-4 rounded-full" style={{ background: 'var(--green)' }} />
                  <Tv size={13} style={{ color: 'var(--green)' }} />
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--green)' }}>Agasobanuye</span>
                  <span className="text-[10px] tabular-nums" style={{ color: 'var(--muted)' }}>({SITES.length} sites)</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {SITES.map((site, i) => (
                    <motion.a
                      key={site.name}
                      href={site.url(searched)}
                      target="_blank"
                      rel="noopener noreferrer"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i * 0.02, 0.2) }}
                      whileHover={{ y: -2 }}
                      onClick={() => markSiteOpened(site)}
                      className="relative flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-medium text-left overflow-hidden transition-all cursor-pointer no-underline"
                      style={{
                        background: clicked[site.name] ? 'var(--accent-bg)' : 'var(--bg-card)',
                        border: `1px solid ${clicked[site.name] ? 'var(--accent-border)' : 'var(--border)'}`,
                        color: clicked[site.name] ? 'var(--gold2)' : 'var(--text)',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      <span className="text-lg flex-shrink-0">{site.icon}</span>
                      <div className="flex-1 min-w-0 relative z-10">
                        <div className="font-semibold text-xs truncate">{site.name}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className="text-[9px] px-1.5 py-0.5 rounded font-semibold"
                            style={{
                              background: site.badge === 'Very Active' ? 'var(--green-bg)' : 'var(--blue-bg)',
                              color: site.badge === 'Very Active' ? 'var(--green)' : 'var(--blue)',
                            }}
                          >
                            {site.badge}
                          </span>
                          {clicked[site.name] && (
                            <span className="text-[9px] font-semibold" style={{ color: 'var(--gold2)' }}>Opened ✓</span>
                          )}
                        </div>
                      </div>
                      <ExternalLink size={12} className="relative z-10 flex-shrink-0" style={{ color: 'var(--muted)' }} />
                    </motion.a>
                  ))}
                </div>

                <p className="text-[11px] mt-5 text-center" style={{ color: 'var(--muted)' }}>
                  Click any verified directory card above to search directly in a new tab.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-14 px-6 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
                >
                  <Film size={26} style={{ color: 'var(--gold2)' }} />
                </div>
                <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>Search across 15+ Kinyarwanda movie sites</p>
              </motion.div>
            )}
          </AnimatePresence>
        )}

        <AdBanner size="728x90" className="mt-8" />
      </div>
    </div>
  );
}
