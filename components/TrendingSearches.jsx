import { motion } from 'framer-motion';
import Link from 'next/link';
import { Search, TrendingUp, Flame, ArrowRight, Sparkles } from 'lucide-react';
import {
  TOP_QUERIES,
  RISING_QUERIES,
  TRENDING_TOPICS,
  TRENDING_STATS_WINDOW,
  getQueryUrl,
} from '../lib/trending';

const BreakoutBadge = () => (
  <span
    className="text-[9px] px-1.5 py-0.5 rounded font-semibold shrink-0"
    style={{ background: 'var(--danger-bg)', color: 'var(--danger)', border: '1px solid var(--danger-border)' }}
  >
    Breakout
  </span>
);

const RisingBadge = ({ percent }) => (
  <span
    className="text-[9px] px-1.5 py-0.5 rounded font-semibold shrink-0 tabular-nums"
    style={{ background: 'var(--accent-bg)', color: 'var(--gold2)', border: '1px solid var(--accent-border)' }}
  >
    {percent}
  </span>
);

function QueryItem({ q, index }) {
  const isBreakout = q.trend === 'Breakout';
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: Math.min(index * 0.025, 0.2) }}
      className="flex items-center justify-between gap-3 py-1"
    >
      <Link href={getQueryUrl(q.query)} className="flex-1 min-w-0">
        <span className="text-xs font-medium truncate block hover:underline" style={{ color: 'var(--text2)' }}>
          {q.query}
        </span>
      </Link>
      <div className="flex items-center gap-2 shrink-0">
        {isBreakout ? <BreakoutBadge /> : <RisingBadge percent={q.trend} />}
        <span className="text-[10px] tabular-nums w-6 text-right" style={{ color: 'var(--muted)' }}>
          {q.interest}
        </span>
      </div>
    </motion.div>
  );
}

export default function TrendingSearches({ compact = false }) {
  if (compact) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 mb-8">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <TrendingUp size={12} style={{ color: 'var(--gold)' }} />
            <span className="section-tag" style={{ color: 'var(--gold)' }}>
              Trending in Rwanda
            </span>
          </div>
          <Link href="/interpreters" className="text-[11px] font-medium hover:underline" style={{ color: 'var(--gold2)' }}>
            All Interpreters →
          </Link>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TOP_QUERIES.slice(0, 6).map((q, i) => (
            <motion.a
              key={q.query}
              href={getQueryUrl(q.query)}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-opacity hover:opacity-90"
              style={{
                background: 'var(--accent-bg)',
                border: '1px solid var(--accent-border)',
                color: 'var(--gold2)',
              }}
            >
              <Search size={10} /> {q.query}
            </motion.a>
          ))}
          <Link href="/interpreters">
            <span className="btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer">
              <ArrowRight size={10} /> Interpreters
            </span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Trending Rwanda Agasobanuye Searches"
      data-testid="trending-searches-section"
      className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-14"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 mb-5" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2.5 flex-wrap">
          <Flame size={15} style={{ color: 'var(--gold)' }} />
          <h2 className="font-cinzel text-lg sm:text-xl font-bold tracking-wide" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
            Rwanda Top &amp; Breakout Searches
          </h2>
          <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
            {TRENDING_STATS_WINDOW}
          </span>
        </div>
        <Link href="/finder" className="text-xs font-medium hover:underline" style={{ color: 'var(--muted)' }}>
          Search all →
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Top Queries */}
        <div className="rounded-2xl p-4 sm:p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={13} style={{ color: 'var(--gold)' }} />
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--gold2)' }}>
              Top Search Volume
            </h3>
          </div>
          <div className="space-y-1.5">
            {TOP_QUERIES.slice(0, 8).map((q, i) => (
              <QueryItem key={q.query} q={q} index={i} />
            ))}
          </div>
        </div>

        {/* Rising & Breakout Queries */}
        <div className="rounded-2xl p-4 sm:p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--warn-border)', boxShadow: 'var(--shadow-card)' }}>
          <div className="flex items-center gap-2 mb-3">
            <Flame size={13} style={{ color: 'var(--warn)' }} />
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--warn)' }}>
              Breakout &amp; Fastest Rising
            </h3>
          </div>
          <div className="space-y-1.5">
            {RISING_QUERIES.slice(0, 8).map((q, i) => (
              <QueryItem key={q.query} q={q} index={i} />
            ))}
          </div>
        </div>

        {/* Breakout Topics & Series */}
        <div className="rounded-2xl p-4 sm:p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={13} style={{ color: 'var(--blue)' }} />
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--blue)' }}>
              Trending Series &amp; Topics
            </h3>
          </div>
          <div className="space-y-1.5">
            {TRENDING_TOPICS.slice(0, 8).map((item) => (
              <div key={item.topic} className="flex items-center justify-between gap-2 py-1">
                <Link href={item.hubSlug ? `/interpreters/${item.hubSlug}` : getQueryUrl(item.query)} className="min-w-0 flex-1">
                  <span className="text-xs font-medium truncate block hover:underline" style={{ color: 'var(--text2)' }}>
                    {item.topic}
                  </span>
                </Link>
                {item.trend === 'Breakout' ? <BreakoutBadge /> : <RisingBadge percent={item.trend} />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}