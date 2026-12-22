import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Search, X, Film, Tv, Star, ArrowRight, Loader2, Inbox } from 'lucide-react';
import { searchTitles } from '../lib/movie-filters';
import { shouldFocusGlobalSearch } from '../lib/watch-experience';
import { useLanguage } from '../contexts/LanguageContext';

export default function GlobalSearchInput({
  className = '',
  placeholder,
  inputId = 'global-search-input',
  onNavigate = null,
  enableGlobalShortcut = false,
}) {
  const router = useRouter();
  const { t, tr } = useLanguage();
  const resolvedPlaceholder = placeholder || t.search.desktopPlaceholder;
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    setOpen(false);
    setActiveIndex(-1);
  }, [router.asPath]);

  // Global Cmd/Ctrl+K or '/' shortcut to focus desktop search
  useEffect(() => {
    if (!enableGlobalShortcut || typeof window === 'undefined') return undefined;
    const handleGlobalShortcut = (e) => {
      if (!shouldFocusGlobalSearch(e)) return;
      const el = inputRef.current;
      if (!el || el.offsetParent === null) return;
      e.preventDefault();
      el.focus();
      el.select?.();
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, [enableGlobalShortcut]);

  // Debounced live title search against /api/search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        const data = await res.json();
        if (!cancelled) {
          const movies = Array.isArray(data?.movies) ? data.movies : [];
          const ranked = searchTitles(movies, trimmed, 6);
          setResults(ranked.length > 0 ? ranked : movies.slice(0, 6));
          setActiveIndex(-1);
          setOpen(true);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const navigateToResult = (movie) => {
    setOpen(false);
    setActiveIndex(-1);
    if (typeof onNavigate === 'function') onNavigate();
    router.push(`/movies/${movie.id}`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (open && activeIndex >= 0 && results[activeIndex]) {
      navigateToResult(results[activeIndex]);
      return;
    }
    const trimmed = query.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    setOpen(false);
    setActiveIndex(-1);
    if (typeof onNavigate === 'function') onNavigate();
    router.push(`/finder?q=${encodeURIComponent(trimmed)}`);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
      return;
    }

    if (!results.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
    }
  };

  const showDropdown = open && query.trim().length > 0;
  const listboxId = `${inputId}-results`;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} role="search" aria-label={t.search.formAria}>
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all"
          style={{
            background: focused ? 'var(--bg-card)' : 'var(--bg-input)',
            border: focused
              ? '1px solid var(--gold)'
              : '1px solid var(--border)',
            boxShadow: focused ? '0 0 0 2px var(--accent-bg)' : 'none',
          }}
        >
          <Search
            size={14}
            className="flex-shrink-0"
            style={{ color: focused ? 'var(--gold)' : 'var(--muted)' }}
          />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={showDropdown ? listboxId : undefined}
            aria-activedescendant={
              showDropdown && activeIndex >= 0 && results[activeIndex]
                ? `${inputId}-option-${results[activeIndex].id}`
                : undefined
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim()) setOpen(true);
            }}
            onFocus={() => {
              setFocused(true);
              if (query.trim()) setOpen(true);
            }}
            onBlur={() => setFocused(false)}
            onKeyDown={handleKeyDown}
            placeholder={resolvedPlaceholder}
            aria-label={t.search.inputAria}
            autoComplete="off"
            className="w-full min-w-0 bg-transparent outline-none text-xs [&::-webkit-search-cancel-button]:hidden"
            style={{ color: 'var(--text)' }}
          />
          {loading ? (
            <Loader2 size={13} className="animate-spin flex-shrink-0" style={{ color: 'var(--gold)' }} />
          ) : query ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label={t.search.clearAria}
              className="flex-shrink-0 p-0.5 rounded cursor-pointer transition-colors hover:opacity-80"
              style={{ color: 'var(--muted)' }}
            >
              <X size={13} />
            </button>
          ) : null}
        </div>
      </form>

      {/* Instant Live Results Dropdown */}
      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Search results"
          className="absolute left-0 right-0 top-full mt-2 rounded-xl overflow-hidden z-[80]"
          style={{
            background: 'var(--bg-dropdown)',
            border: '1px solid var(--border2)',
            boxShadow: 'var(--shadow-card)',
            backdropFilter: 'blur(20px)',
            minWidth: '280px',
          }}
        >
          <div
            className="px-3 py-2 flex items-center justify-between text-[10px]"
            style={{ borderBottom: '1px solid var(--border-subtle)' }}
          >
            <span className="uppercase tracking-wider font-semibold" style={{ color: 'var(--gold2)' }}>
              {t.search.dropdownTitle}
            </span>
            <span className="tabular-nums" style={{ color: 'var(--muted)' }}>
              {loading
                ? t.search.searching
                : results.length === 1
                ? t.search.matchSingular
                : tr('search.matchPlural', { count: results.length })}
            </span>
          </div>

          {results.length > 0 ? (
            <div className="max-h-72 overflow-y-auto">
              {results.map((movie, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <Link
                    key={movie.id}
                    href={`/movies/${movie.id}`}
                    onClick={() => {
                      setOpen(false);
                      setActiveIndex(-1);
                      if (typeof onNavigate === 'function') onNavigate();
                    }}
                  >
                    <div
                      id={`${inputId}-option-${movie.id}`}
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className="flex items-center gap-3 px-3 py-2.5 transition-colors cursor-pointer"
                      style={{
                        background: isActive ? 'var(--bg-ghost-hover)' : 'transparent',
                        borderBottom:
                          idx < results.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                      }}
                    >
                      <div
                        className="w-9 h-12 rounded-md overflow-hidden flex-shrink-0 flex items-center justify-center"
                        style={{
                          background: 'var(--bg3)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        {movie.poster_url ? (
                          <img
                            src={movie.poster_url}
                            alt={movie.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : movie.type === 'Series' ? (
                          <Tv size={14} style={{ color: 'var(--blue)' }} />
                        ) : (
                          <Film size={14} style={{ color: 'var(--gold)' }} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>
                          {movie.title}
                        </p>
                        <div
                          className="flex items-center gap-1.5 mt-0.5 text-[10px] flex-wrap"
                          style={{ color: 'var(--muted)' }}
                        >
                          <span
                            className="px-1.5 py-0.5 rounded font-semibold uppercase text-[9px]"
                            style={{
                              background:
                                movie.type === 'Series' ? 'var(--blue-bg)' : 'var(--accent-bg)',
                              color: movie.type === 'Series' ? 'var(--blue)' : 'var(--gold2)',
                            }}
                          >
                            {movie.type || 'Movie'}
                          </span>
                          {movie.year && <span className="tabular-nums">{movie.year}</span>}
                          {movie.genre && <span className="truncate">· {movie.genre}</span>}
                          {movie.rating && (
                            <span
                              className="inline-flex items-center gap-0.5 font-semibold tabular-nums"
                              style={{ color: 'var(--gold2)' }}
                            >
                              <Star size={9} fill="currentColor" /> {movie.rating}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : !loading ? (
            <div className="px-4 py-5 text-center space-y-2">
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                {tr('search.noMatch', { query: query.trim() })}
              </p>
              <Link
                href="/requests"
                onClick={() => {
                  setOpen(false);
                  if (typeof onNavigate === 'function') onNavigate();
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold hover:underline"
                style={{ color: 'var(--gold2)' }}
              >
                <Inbox size={12} /> {t.search.requestTitle}
              </Link>
            </div>
          ) : null}

          <Link
            href={`/finder?q=${encodeURIComponent(query.trim())}`}
            onClick={() => {
              setOpen(false);
              setActiveIndex(-1);
              if (typeof onNavigate === 'function') onNavigate();
            }}
            className="flex items-center justify-between px-3 py-2.5 text-[11px] font-semibold transition-colors hover:opacity-90"
            style={{
              background: 'var(--accent-bg)',
              color: 'var(--gold2)',
              borderTop: '1px solid var(--border)',
            }}
          >
            <span className="truncate">{tr('search.searchAllResults', { query: query.trim() })}</span>
            <ArrowRight size={13} className="flex-shrink-0" />
          </Link>
        </div>
      )}
    </div>
  );
}
