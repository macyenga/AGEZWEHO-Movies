import { useRef } from 'react';
import Link from 'next/link';
import { Play, X, Film, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useWatchHistory } from '../hooks/useWatchHistory';
import { useLanguage } from '../contexts/LanguageContext';
import { formatRelativeWatchTime } from '../lib/watch-experience';

export default function ContinueWatchingShelf() {
  const { history, loaded, removeFromHistory, clearHistory } = useWatchHistory();
  const { language } = useLanguage();
  const rowRef = useRef(null);

  if (!loaded || history.length === 0) return null;

  const isRw = language === 'rw';
  const heading = isRw ? 'Komeza Kureba' : 'Continue Watching';
  const clearLabel = isRw ? 'Siba byose' : 'Clear';

  const scrollByAmount = (dir) => {
    if (rowRef.current) {
      rowRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
    }
  };

  return (
    <section
      aria-label={heading}
      data-testid="continue-watching-shelf"
      className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-2"
    >
      <div
        className="flex items-baseline justify-between gap-4 pb-3 mb-4"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <RotateCcw size={15} style={{ color: 'var(--gold)' }} aria-hidden="true" />
          <h2
            className="font-cinzel text-lg sm:text-xl font-bold tracking-wide truncate"
            style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
          >
            {heading}
          </h2>
          <span className="text-xs tabular-nums shrink-0" style={{ color: 'var(--muted)' }}>
            {history.length}
          </span>
        </div>

        <button
          type="button"
          onClick={clearHistory}
          data-testid="clear-watch-history-btn"
          className="text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-80"
          style={{ color: 'var(--muted)' }}
        >
          {clearLabel}
        </button>
      </div>

      <div className="relative group">
        {history.length > 3 && (
          <>
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label={isRw ? 'Jya ibumoso' : 'Scroll left'}
              className="hidden sm:flex absolute left-0 top-0 bottom-0 z-20 w-9 items-center justify-start opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              style={{ background: 'linear-gradient(90deg,var(--bg),transparent)' }}
            >
              <ChevronLeft size={18} style={{ color: 'var(--gold)' }} />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label={isRw ? 'Jya iburyo' : 'Scroll right'}
              className="hidden sm:flex absolute right-0 top-0 bottom-0 z-20 w-9 items-center justify-end opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              style={{ background: 'linear-gradient(270deg,var(--bg),transparent)' }}
            >
              <ChevronRight size={18} style={{ color: 'var(--gold)' }} />
            </button>
          </>
        )}

        <div
          ref={rowRef}
          className="flex gap-3.5 overflow-x-auto scrollbar-hide pb-2"
          style={{ scrollBehavior: 'smooth', WebkitOverflowScrolling: 'touch' }}
        >
          {history.map((item) => {
            const relTime = formatRelativeWatchTime(item.watchedAt, Date.now(), language);
            const metaParts = [
              item.uploaded_by || item.year || item.type || 'Movie',
              relTime,
            ].filter(Boolean);

            return (
              <article
                key={item.id}
                data-testid={`continue-card-${item.id}`}
                className="relative flex-shrink-0 w-[240px] sm:w-[264px] rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Link
                  href={item.lastPath || `/watch/${item.id}`}
                  className="flex items-center gap-3 p-2.5 pr-9 h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] rounded-xl"
                >
                  <div
                    className="relative w-14 h-20 rounded-lg overflow-hidden shrink-0 flex items-center justify-center"
                    style={{ background: 'var(--bg3)' }}
                  >
                    {item.poster_url ? (
                      <img
                        src={item.poster_url}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className="w-full h-full items-center justify-center"
                      style={{ display: item.poster_url ? 'none' : 'flex' }}
                    >
                      <Film size={16} style={{ color: 'var(--dim)' }} />
                    </div>
                    <div
                      className="absolute inset-0 flex items-center justify-center"
                      style={{ background: 'rgba(8,8,14,0.32)' }}
                    >
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center"
                        style={{
                          background: 'rgba(10,10,16,0.82)',
                          border: '1px solid rgba(232,200,122,0.55)',
                          color: '#e8c87a',
                        }}
                      >
                        <Play size={11} fill="currentColor" />
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3
                      className="text-xs sm:text-[13px] font-semibold leading-snug line-clamp-2"
                      style={{ color: 'var(--text)' }}
                    >
                      {item.title}
                    </h3>
                    <p
                      className="text-[11px] truncate tabular-nums"
                      style={{ color: 'var(--muted)' }}
                    >
                      {metaParts.join(' · ')}
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    removeFromHistory(item.id);
                  }}
                  data-testid={`remove-history-${item.id}`}
                  aria-label={isRw ? `Kura ${item.title}` : `Remove ${item.title} from Continue Watching`}
                  className="absolute top-2 right-2 w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--bg-ghost-hover)]"
                  style={{ color: 'var(--muted)' }}
                >
                  <X size={13} />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
