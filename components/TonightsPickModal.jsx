import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Shuffle, Play, Bookmark, Info, Star, Film } from 'lucide-react';
import {
  TONIGHT_MOODS,
  getAvailableInterpreters,
  pickTonightsMovie,
} from '../lib/watch-experience';
import { useCollection } from '../hooks/useCollection';
import { useLanguage } from '../contexts/LanguageContext';

export default function TonightsPickModal({
  open,
  onClose,
  movies = [],
  heading,
}) {
  const { language, t } = useLanguage();
  const { toggleWatchlist, isInWatchlist } = useCollection();
  const isRw = language === 'rw';

  const [mood, setMood] = useState('any');
  const [interpreter, setInterpreter] = useState('All');
  const [seenIds, setSeenIds] = useState([]);
  const [picked, setPicked] = useState(null);

  const interpreters = useMemo(() => getAvailableInterpreters(movies, 6), [movies]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const initialPick = pickTonightsMovie(movies, { mood, interpreter });
    setPicked(initialPick);
    setSeenIds(initialPick ? [initialPick.id] : []);
  }, [open, movies, mood, interpreter]);

  const handleSpinAgain = () => {
    const nextPick = pickTonightsMovie(movies, {
      mood,
      interpreter,
      excludeIds: seenIds,
    });
    if (!nextPick) {
      setPicked(null);
      return;
    }
    setPicked(nextPick);
    setSeenIds((prev) => {
      if (prev.includes(nextPick.id)) return [nextPick.id];
      return [...prev, nextPick.id];
    });
  };

  const saved = picked ? isInWatchlist(picked.id) : false;
  const resolvedHeading = heading || (isRw ? 'Hitirwamo Filime yo Kureba' : 'Pick Something to Watch');
  const subtitle = isRw
    ? 'Hitamo umwuka cyangwa umusobanuzi, tukwereke agasobanuye kagezweho mu bubiko.'
    : 'Choose a vibe or interpreter to pick a title directly from the Agasobanuye catalog.';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          style={{ background: 'rgba(5, 6, 12, 0.80)', backdropFilter: 'blur(10px)' }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={resolvedHeading}
          data-testid="tonights-pick-modal"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl overflow-hidden max-h-[90vh] flex flex-col"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border2)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-start justify-between gap-4 px-5 py-4"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <div className="min-w-0">
                <h2
                  className="font-cinzel text-lg sm:text-xl font-bold"
                  style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
                >
                  {resolvedHeading}
                </h2>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--muted)' }}>
                  {subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isRw ? 'Funga' : 'Close dialog'}
                data-testid="close-tonights-pick-btn"
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors hover:bg-[var(--bg-ghost-hover)]"
                style={{ color: 'var(--muted)' }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto">
              {/* Mood Filter Controls */}
              <div className="space-y-2">
                <p className="text-xs font-semibold" style={{ color: 'var(--text2)' }}>
                  {isRw ? 'Umwuka' : 'Mood'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {TONIGHT_MOODS.map((item) => {
                    const active = mood === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setMood(item.id)}
                        aria-pressed={active}
                        data-testid={`pick-mood-${item.id}`}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        style={{
                          background: active ? 'var(--accent-bg)' : 'var(--bg-ghost)',
                          border: active ? '1px solid var(--accent-border)' : '1px solid var(--border)',
                          color: active ? 'var(--gold2)' : 'var(--text2)',
                        }}
                      >
                        {isRw ? item.labelRw : item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interpreter Filter Controls */}
              {interpreters.length > 1 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold" style={{ color: 'var(--text2)' }}>
                    {isRw ? 'Umusobanuzi' : 'Interpreter'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setInterpreter('All')}
                      aria-pressed={interpreter === 'All'}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      style={{
                        background: interpreter === 'All' ? 'var(--accent-bg)' : 'var(--bg-ghost)',
                        border: interpreter === 'All' ? '1px solid var(--accent-border)' : '1px solid var(--border)',
                        color: interpreter === 'All' ? 'var(--gold2)' : 'var(--text2)',
                      }}
                    >
                      {isRw ? 'Bose' : 'All'}
                    </button>
                    {interpreters.map((entry) => {
                      const active = interpreter === entry.name;
                      return (
                        <button
                          key={entry.name}
                          type="button"
                          onClick={() => setInterpreter(entry.name)}
                          aria-pressed={active}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors tabular-nums"
                          style={{
                            background: active ? 'var(--accent-bg)' : 'var(--bg-ghost)',
                            border: active ? '1px solid var(--accent-border)' : '1px solid var(--border)',
                            color: active ? 'var(--gold2)' : 'var(--text2)',
                          }}
                        >
                          {entry.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Picked Title Display */}
              <div
                className="pt-4"
                style={{ borderTop: '1px solid var(--border-subtle)' }}
              >
                {picked ? (
                  <div className="grid grid-cols-1 sm:grid-cols-[150px_minmax(0,1fr)] gap-5 items-stretch">
                    <div
                      className="aspect-[2/3] w-full max-w-[180px] mx-auto sm:mx-0 rounded-xl overflow-hidden flex items-center justify-center"
                      style={{ background: 'var(--bg3)', border: '1px solid var(--border)' }}
                    >
                      {picked.poster_url ? (
                        <img
                          src={picked.poster_url}
                          alt={picked.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className="w-full h-full items-center justify-center px-3 text-center flex-col gap-2"
                        style={{ display: picked.poster_url ? 'none' : 'flex' }}
                      >
                        <Film size={24} style={{ color: 'var(--dim)' }} />
                        <span className="text-xs" style={{ color: 'var(--muted)' }}>{picked.title}</span>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between gap-4 min-w-0">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                          {picked.type && <span>{picked.type}</span>}
                          {picked.year && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{picked.year}</span>
                            </>
                          )}
                          {picked.uploaded_by && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span style={{ color: 'var(--gold2)', fontWeight: 600 }}>{picked.uploaded_by}</span>
                            </>
                          )}
                          {picked.rating && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--gold2)' }}>
                                <Star size={11} fill="currentColor" />
                                {picked.rating}
                              </span>
                            </>
                          )}
                        </div>

                        <h3
                          data-testid="tonights-pick-title"
                          className="font-cinzel text-xl sm:text-2xl font-bold leading-snug"
                          style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)', textWrap: 'balance' }}
                        >
                          {picked.title}
                        </h3>

                        {picked.genre && (
                          <p className="text-xs" style={{ color: 'var(--text2)' }}>
                            {picked.genre}
                          </p>
                        )}

                        {picked.overview && (
                          <p className="text-xs sm:text-sm leading-relaxed line-clamp-3" style={{ color: 'var(--muted)' }}>
                            {picked.overview}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          href={`/watch/${picked.id}`}
                          onClick={onClose}
                          data-testid="tonights-pick-watch-link"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                          style={{
                            background: 'linear-gradient(135deg, var(--gold2), var(--gold))',
                            color: 'var(--accent-ink)',
                          }}
                        >
                          <Play size={13} fill="currentColor" />
                          <span>{isRw ? 'Reba Nonaha' : 'Watch Now'}</span>
                        </Link>

                        <button
                          type="button"
                          onClick={handleSpinAgain}
                          data-testid="tonights-pick-spin-btn"
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-[var(--bg-ghost-hover)]"
                          style={{
                            background: 'var(--bg-ghost)',
                            border: '1px solid var(--border)',
                            color: 'var(--text)',
                          }}
                        >
                          <Shuffle size={13} />
                          <span>{isRw ? 'Hitamo Indi' : 'Pick Another'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleWatchlist(picked)}
                          aria-pressed={saved}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-[var(--bg-ghost-hover)]"
                          style={{
                            background: saved ? 'var(--accent-bg)' : 'transparent',
                            border: saved ? '1px solid var(--accent-border)' : '1px solid var(--border)',
                            color: saved ? 'var(--gold2)' : 'var(--text2)',
                          }}
                        >
                          <Bookmark size={12} fill={saved ? 'currentColor' : 'none'} />
                          <span>{saved ? t.card.inWatchlist : t.card.saveToWatchlist}</span>
                        </button>

                        <Link
                          href={`/movies/${picked.id}`}
                          onClick={onClose}
                          className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-80"
                          style={{ color: 'var(--muted)' }}
                        >
                          <Info size={12} />
                          <span>{isRw ? 'Ibisobanuro' : 'Details'}</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-10 text-center space-y-3">
                    <p className="text-sm" style={{ color: 'var(--muted)' }}>
                      {isRw
                        ? 'Nta filime ihuye n\'amahitamo yawe yabonetse.'
                        : 'No titles match that mood and interpreter combination.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMood('any');
                        setInterpreter('All');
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
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
