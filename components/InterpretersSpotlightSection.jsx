import Link from 'next/link';
import { Mic2, ArrowRight, Flame } from 'lucide-react';
import { INTERPRETER_HUBS, getInterpreterCatalog } from '../lib/interpreters';

export default function InterpretersSpotlightSection({ movies = [] }) {
  return (
    <section
      aria-label="Top Rwanda Agasobanuye Interpreters"
      data-testid="interpreters-spotlight-section"
      className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-10"
    >
      <div className="flex items-baseline justify-between gap-4 pb-3 mb-5" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2.5">
          <Mic2 size={15} style={{ color: 'var(--gold)' }} />
          <h2 className="font-cinzel text-lg sm:text-xl font-bold tracking-wide" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
            Top Interpreters &amp; 2026 Hubs
          </h2>
        </div>
        <Link href="/interpreters" className="text-xs font-medium hover:opacity-80 transition-opacity" style={{ color: 'var(--muted)' }}>
          All interpreters →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {INTERPRETER_HUBS.map((hub) => {
          const count = getInterpreterCatalog(movies, hub).length;
          return (
            <Link
              key={hub.slug}
              href={`/interpreters/${hub.slug}`}
              data-testid={`home-interpreter-${hub.slug}`}
              className="group rounded-2xl p-4 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
                  <span className="inline-flex items-center gap-1 font-semibold" style={{ color: hub.accentColor }}>
                    <Flame size={11} />
                    <span>{hub.badge}</span>
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--muted)' }}>
                    {count} {count === 1 ? 'title' : 'titles'}
                  </span>
                </div>
                <h3 className="font-cinzel text-sm sm:text-base font-bold mb-1 group-hover:underline" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
                  {hub.name}
                </h3>
                <p className="text-xs line-clamp-2 leading-relaxed" style={{ color: 'var(--text2)' }}>
                  {hub.tagline}
                </p>
              </div>
              <div className="mt-3 pt-2.5 flex items-center justify-between text-[11px] font-semibold" style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--gold2)' }}>
                <span>Browse {hub.shortName}</span>
                <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
