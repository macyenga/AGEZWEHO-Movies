import { useMemo } from 'react';
import Link from 'next/link';
import { Trophy, ArrowRight, Eye, Film } from 'lucide-react';
import { buildInterpreterDirectory, getInterpreterInitials } from '../lib/interpreters';

function formatCompactViews(value) {
  const num = Number(value) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(num >= 10_000 ? 0 : 1)}K`;
  return num.toLocaleString();
}

export default function InterpretersSpotlightSection({ movies = [] }) {
  const topInterpreters = useMemo(
    () => buildInterpreterDirectory(movies, { includeCollectionHubs: false }).slice(0, 6),
    [movies]
  );

  return (
    <section
      aria-label="Top Rwanda Agasobanuye Interpreters"
      data-testid="interpreters-spotlight-section"
      className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-10"
    >
      <div className="flex items-baseline justify-between gap-4 pb-3 mb-5" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2.5">
          <Trophy size={15} style={{ color: 'var(--gold)' }} />
          <h2 className="font-cinzel text-lg sm:text-xl font-bold tracking-wide" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
            Top Interpreters &amp; Fame Leaderboard
          </h2>
        </div>
        <Link href="/interpreters" className="text-xs font-medium hover:opacity-80 transition-opacity" style={{ color: 'var(--muted)' }}>
          Full leaderboard →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {topInterpreters.map((profile, idx) => (
          <Link
            key={profile.slug}
            href={`/interpreters/${profile.slug}`}
            data-testid={`home-interpreter-${profile.slug}`}
            className="group rounded-2xl p-4 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] mb-2.5">
                <span className="inline-flex items-center gap-1.5 font-bold tabular-nums" style={{ color: profile.accentColor }}>
                  <span>#{profile.rank || idx + 1}</span>
                  <span aria-hidden="true" style={{ color: 'var(--dim)' }}>·</span>
                  <span>{profile.fameTier}</span>
                </span>
                <span className="inline-flex items-center gap-2 tabular-nums" style={{ color: 'var(--muted)' }}>
                  <span className="inline-flex items-center gap-0.5">
                    <Eye size={10} /> {formatCompactViews(profile.totalViews)}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <Film size={10} /> {profile.movieCount}
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-3 mb-2">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center font-cinzel text-xs font-bold shrink-0"
                  style={{
                    fontFamily: 'Cinzel, serif',
                    background: 'var(--bg-ghost)',
                    border: `1px solid ${profile.accentColor}`,
                    color: profile.accentColor,
                  }}
                >
                  {getInterpreterInitials(profile.name)}
                </div>
                <div className="min-w-0">
                  <h3 className="font-cinzel text-sm sm:text-base font-bold truncate group-hover:underline" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
                    {profile.name}
                  </h3>
                  <p className="text-[11px] truncate" style={{ color: 'var(--text2)' }}>
                    {profile.topGenres?.length > 0 ? profile.topGenres.join(' · ') : profile.roleLabel}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-2.5 pt-2.5 flex items-center justify-between text-[11px] font-semibold" style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--gold2)' }}>
              <span>{profile.fameScore.toLocaleString()} fame pts</span>
              <span className="inline-flex items-center gap-1">
                <span>Profile</span>
                <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
