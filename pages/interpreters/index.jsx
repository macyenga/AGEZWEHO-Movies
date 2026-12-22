import { useMemo, useState } from 'react';
import Link from 'next/link';
import SEOHead from '../../components/SEOHead';
import CinematicBackground from '../../components/CinematicBackground';
import TrendingSearches from '../../components/TrendingSearches';
import { getMovies } from '../../lib/supabase';
import {
  buildInterpreterDirectory,
  serializeInterpreterSummary,
  sortInterpreters,
  filterInterpreters,
  computeInterpreterDirectoryStats,
  getInterpreterInitials,
} from '../../lib/interpreters';
import { resolveSiteBaseUrl, DEFAULT_OG_IMAGE_PATH, SITE_NAME } from '../../lib/movie-seo';
import {
  Mic2,
  ArrowRight,
  Flame,
  Search,
  Upload,
  Trophy,
  Eye,
  Film,
  Star,
  Sparkles,
  Users,
  ArrowUpDown,
} from 'lucide-react';

function formatCompactViews(value) {
  const num = Number(value) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(num >= 10_000 ? 0 : 1)}K`;
  return num.toLocaleString();
}

const SORT_OPTIONS = [
  { value: 'fame', label: 'Most Famous (Fame Score)' },
  { value: 'views', label: 'Most Views' },
  { value: 'titles', label: 'Most Movies' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'newest', label: 'Newest Activity' },
];

const TIER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'community', label: 'Community' },
  { id: 'featured', label: 'Featured' },
  { id: 'legends', label: 'Legends' },
  { id: 'rising', label: 'Rising & New' },
];

export default function InterpretersDirectory({ profiles = [] }) {
  const baseUrl = resolveSiteBaseUrl();
  const canonical = `${baseUrl}/interpreters`;

  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('fame');
  const [tier, setTier] = useState('all');

  const stats = useMemo(() => computeInterpreterDirectoryStats(profiles), [profiles]);
  const creatorProfiles = useMemo(
    () => profiles.filter((p) => !p.isCollectionHub),
    [profiles]
  );
  const collectionHubs = useMemo(
    () => profiles.filter((p) => p.isCollectionHub),
    [profiles]
  );

  const maxFameScore = useMemo(
    () => Math.max(1, ...creatorProfiles.map((p) => Number(p.fameScore) || 0)),
    [creatorProfiles]
  );

  const topPodium = useMemo(
    () => sortInterpreters(creatorProfiles, 'fame').filter((p) => p.totalViews > 0 || p.movieCount > 0).slice(0, 3),
    [creatorProfiles]
  );

  const filteredCreators = useMemo(() => {
    const filtered = filterInterpreters(creatorProfiles, { query, tier });
    return sortInterpreters(filtered, sortBy);
  }, [creatorProfiles, query, tier, sortBy]);

  const showPodium = !query.trim() && tier === 'all' && sortBy === 'fame' && topPodium.length >= 2;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Rwanda Agasobanuye Interpreters & Fame Leaderboard',
      url: canonical,
      description:
        'Explore every Agasobanuye interpreter and community uploader in Rwanda ranked by fame, views, ratings, and movies uploaded on Agasobanuye.rw.',
      inLanguage: 'rw-RW',
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: baseUrl },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Top Agasobanuye Interpreters in Rwanda',
      numberOfItems: creatorProfiles.length,
      itemListElement: creatorProfiles.slice(0, 20).map((profile, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: profile.name,
        url: `${baseUrl}/interpreters/${profile.slug}`,
      })),
    },
  ];

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title="Agasobanuye Interpreters Leaderboard — Agasobanuye.rw"
        description="Explore every Agasobanuye interpreter and community uploader in Rwanda ranked by fame, total views, ratings, and indexed releases on Agasobanuye.rw."
        keywords="agasobanuye interpreters, rocky kimomo, sankara 2026, junior giti agasobanuye, agent kim reactivated, b the great, interpreter leaderboard"
        canonical={canonical}
        ogImage={`${baseUrl}${DEFAULT_OG_IMAGE_PATH}`}
        jsonLd={jsonLd}
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-28 md:pt-24 pb-20">
        {/* Header */}
        <div
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-6"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div className="max-w-2xl">
            <div
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] mb-2"
              style={{ color: 'var(--gold)' }}
            >
              <Trophy size={14} />
              <span>Interpreters &amp; Creator Fame Leaderboard</span>
            </div>
            <h1
              className="font-cinzel text-2xl sm:text-3xl font-bold tracking-tight mb-2"
              style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
            >
              Every Uploader Is an Interpreter
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text2)' }}>
              Anyone who uploads a movie automatically earns a public profile page ranked live by Fame Score, views, ratings, and releases.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/requests"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text)' }}
            >
              <Flame size={13} style={{ color: 'var(--gold)' }} />
              <span>Most Wanted</span>
            </Link>
            <Link
              href="/submit"
              data-testid="interpreters-upload-cta"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold"
              style={{ background: 'linear-gradient(135deg, var(--gold2), var(--gold))', color: 'var(--accent-ink)' }}
            >
              <Upload size={13} />
              <span>Upload &amp; Claim Profile</span>
            </Link>
          </div>
        </div>

        {/* Live Stats Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
          {[
            { label: 'Total Interpreters', value: stats.totalInterpreters.toLocaleString(), icon: Mic2 },
            { label: 'Total Views', value: formatCompactViews(stats.totalViews), icon: Eye },
            { label: 'Indexed Titles', value: stats.totalTitles.toLocaleString(), icon: Film },
            { label: 'Community Creators', value: stats.communityCount.toLocaleString(), icon: Users },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-xl px-4 py-3.5 flex items-center gap-3"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
                >
                  <Icon size={15} style={{ color: 'var(--gold2)' }} />
                </div>
                <div className="min-w-0">
                  <div className="text-lg font-bold tabular-nums leading-tight" style={{ color: 'var(--text)' }}>
                    {stat.value}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--muted)' }}>
                    {stat.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Top 3 Fame Podium */}
        {showPodium && (
          <section aria-label="Top Ranked Interpreters" data-testid="interpreters-podium" className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={14} style={{ color: 'var(--gold)' }} />
              <h2
                className="font-cinzel text-sm sm:text-base font-bold uppercase tracking-wider"
                style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
              >
                Top Fame Podium
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {topPodium.map((profile, idx) => {
                const isFirst = idx === 0;
                const medalColor = idx === 0 ? '#f5d061' : idx === 1 ? '#cbd5e1' : '#fb923c';
                return (
                  <Link
                    key={profile.slug}
                    href={`/interpreters/${profile.slug}`}
                    data-testid={`podium-card-${idx + 1}`}
                    className="group relative rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5"
                    style={{
                      background: isFirst
                        ? 'linear-gradient(145deg, var(--accent-bg), var(--bg-card))'
                        : 'var(--bg-card)',
                      border: isFirst ? '1px solid var(--accent-border)' : '1px solid var(--border)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold tabular-nums"
                          style={{ color: medalColor }}
                        >
                          <Trophy size={13} />
                          <span>#{idx + 1}</span>
                        </span>
                        <span className="text-[11px] font-semibold" style={{ color: profile.accentColor }}>
                          {profile.fameTier}
                        </span>
                      </div>

                      <div className="flex items-center gap-3.5 mb-4">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center font-cinzel text-base font-bold shrink-0"
                          style={{
                            fontFamily: 'Cinzel, serif',
                            background: 'var(--bg-ghost)',
                            border: `1.5px solid ${profile.accentColor}`,
                            color: profile.accentColor,
                          }}
                        >
                          {getInterpreterInitials(profile.name)}
                        </div>
                        <div className="min-w-0">
                          <h3
                            className="font-cinzel text-base sm:text-lg font-bold truncate group-hover:underline"
                            style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
                          >
                            {profile.name}
                          </h3>
                          <p className="text-[11px] truncate" style={{ color: 'var(--muted)' }}>
                            {profile.isCommunity ? 'Community Interpreter' : profile.roleLabel}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div
                      className="grid grid-cols-3 gap-2 pt-3 text-center tabular-nums"
                      style={{ borderTop: '1px solid var(--border-subtle)' }}
                    >
                      <div>
                        <div className="text-xs font-bold" style={{ color: 'var(--gold2)' }}>
                          {profile.fameScore.toLocaleString()}
                        </div>
                        <div className="text-[10px]" style={{ color: 'var(--muted)' }}>Fame</div>
                      </div>
                      <div>
                        <div className="text-xs font-bold" style={{ color: 'var(--text)' }}>
                          {formatCompactViews(profile.totalViews)}
                        </div>
                        <div className="text-[10px]" style={{ color: 'var(--muted)' }}>Views</div>
                      </div>
                      <div>
                        <div className="text-xs font-bold" style={{ color: 'var(--text)' }}>
                          {profile.movieCount}
                        </div>
                        <div className="text-[10px]" style={{ color: 'var(--muted)' }}>Titles</div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Filter & Sort Toolbar */}
        <section
          aria-label="Filter and sort interpreters"
          className="rounded-2xl p-4 mb-6 space-y-3"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--muted)' }}
              />
              <input
                type="text"
                data-testid="interpreters-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search interpreter name, alias, genre, or language..."
                className="input-dark w-full pl-9 pr-3 py-2.5 rounded-xl text-xs sm:text-sm"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <ArrowUpDown size={13} style={{ color: 'var(--gold)' }} />
              <label htmlFor="interpreters-sort-select" className="sr-only">
                Sort interpreters
              </label>
              <select
                id="interpreters-sort-select"
                data-testid="interpreters-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input-dark px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by creator tier">
              {TIER_TABS.map((tab) => {
                const active = tier === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`interpreters-tier-${tab.id}`}
                    onClick={() => setTier(tab.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                    style={
                      active
                        ? { background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }
                        : { background: 'var(--bg-ghost)', border: '1px solid var(--border)', color: 'var(--text2)' }
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <div className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
              Showing <strong style={{ color: 'var(--text)' }}>{filteredCreators.length}</strong>{' '}
              {filteredCreators.length === 1 ? 'interpreter' : 'interpreters'}
            </div>
          </div>
        </section>

        {/* Ranked Directory Grid */}
        {filteredCreators.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
            {filteredCreators.map((profile, idx) => {
              const displayRank = sortBy === 'fame' && profile.rank > 0 ? profile.rank : idx + 1;
              const famePct = Math.min(100, Math.round(((Number(profile.fameScore) || 0) / maxFameScore) * 100));
              return (
                <Link
                  key={profile.slug}
                  href={`/interpreters/${profile.slug}`}
                  data-testid={`interpreter-card-${profile.slug}`}
                  className="group rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold tabular-nums" style={{ color: 'var(--text2)' }}>
                        <span style={{ color: displayRank <= 3 ? 'var(--gold2)' : 'var(--muted)' }}>
                          #{displayRank}
                        </span>
                        <span aria-hidden="true" style={{ color: 'var(--dim)' }}>·</span>
                        <span style={{ color: profile.accentColor }}>{profile.fameTier}</span>
                      </span>
                      <span className="text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
                        {profile.isCommunity ? 'Community' : 'Featured'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center font-cinzel text-sm font-bold shrink-0"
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
                        <h2
                          className="font-cinzel text-base font-bold truncate group-hover:underline"
                          style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
                        >
                          {profile.name}
                        </h2>
                        <p className="text-[11px] truncate" style={{ color: 'var(--text2)' }}>
                          {profile.topGenres?.length > 0 ? profile.topGenres.join(' · ') : profile.roleLabel}
                        </p>
                      </div>
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-3 gap-2 mb-3 text-xs tabular-nums">
                      <div className="rounded-lg px-2.5 py-1.5" style={{ background: 'var(--bg-ghost)' }}>
                        <div className="font-bold flex items-center gap-1" style={{ color: 'var(--text)' }}>
                          <Eye size={11} style={{ color: 'var(--gold2)' }} />
                          <span>{formatCompactViews(profile.totalViews)}</span>
                        </div>
                        <div className="text-[10px]" style={{ color: 'var(--muted)' }}>Views</div>
                      </div>
                      <div className="rounded-lg px-2.5 py-1.5" style={{ background: 'var(--bg-ghost)' }}>
                        <div className="font-bold flex items-center gap-1" style={{ color: 'var(--text)' }}>
                          <Film size={11} style={{ color: profile.accentColor }} />
                          <span>{profile.movieCount}</span>
                        </div>
                        <div className="text-[10px]" style={{ color: 'var(--muted)' }}>Titles</div>
                      </div>
                      <div className="rounded-lg px-2.5 py-1.5" style={{ background: 'var(--bg-ghost)' }}>
                        <div className="font-bold flex items-center gap-1" style={{ color: 'var(--text)' }}>
                          <Star size={11} style={{ color: 'var(--gold)' }} />
                          <span>{profile.avgRating > 0 ? profile.avgRating.toFixed(1) : '—'}</span>
                        </div>
                        <div className="text-[10px]" style={{ color: 'var(--muted)' }}>Rating</div>
                      </div>
                    </div>

                    {/* Fame Meter */}
                    <div className="mb-3.5">
                      <div className="flex items-center justify-between text-[10px] mb-1 tabular-nums">
                        <span style={{ color: 'var(--muted)' }}>Fame Score</span>
                        <span className="font-semibold" style={{ color: 'var(--gold2)' }}>
                          {profile.fameScore.toLocaleString()} pts
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'var(--bg-ghost)' }}>
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(4, famePct)}%`, background: profile.accentColor }}
                        />
                      </div>
                    </div>
                  </div>

                  <div
                    className="pt-3 flex items-center justify-between gap-2 text-xs font-semibold"
                    style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--gold2)' }}
                  >
                    <span>View Profile</span>
                    <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div
            className="text-center py-12 px-6 rounded-2xl mb-10"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <p className="text-sm font-semibold mb-2" style={{ color: 'var(--text)' }}>
              No interpreters match your filter.
            </p>
            <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>
              Try clearing your search or upload a movie under a new name to create a brand-new profile instantly.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setTier('all');
                }}
                className="btn-ghost px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
              <Link
                href="/submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold"
                style={{ background: 'var(--gold)', color: 'var(--accent-ink)' }}
              >
                <Upload size={13} />
                <span>Upload a Movie</span>
              </Link>
            </div>
          </div>
        )}

        {/* Curated Collection Hubs (kept separate from human leaderboard rankings) */}
        {collectionHubs.length > 0 && (
          <section className="mb-10">
            <div className="flex items-center gap-2 mb-3">
              <Flame size={14} style={{ color: 'var(--gold)' }} />
              <h2
                className="font-cinzel text-sm sm:text-base font-bold uppercase tracking-wider"
                style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
              >
                Special Release Collections
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {collectionHubs.map((hub) => (
                <Link
                  key={hub.slug}
                  href={`/interpreters/${hub.slug}`}
                  data-testid={`interpreter-card-${hub.slug}`}
                  className="group rounded-2xl p-5 flex items-center justify-between gap-4 transition-all hover:-translate-y-0.5"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--accent-border)' }}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold mb-1" style={{ color: hub.accentColor }}>
                      {hub.badge} · {hub.movieCount} titles · {formatCompactViews(hub.totalViews)} views
                    </div>
                    <h3 className="font-cinzel text-base font-bold truncate group-hover:underline" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
                      {hub.name}
                    </h3>
                    <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text2)' }}>
                      {hub.tagline}
                    </p>
                  </div>
                  <ArrowRight size={16} className="shrink-0" style={{ color: 'var(--gold2)' }} />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Creator Onboarding Banner */}
        <section
          className="rounded-2xl p-6 mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4"
          style={{
            background: 'linear-gradient(135deg, var(--accent-bg), var(--bg-card))',
            border: '1px solid var(--accent-border)',
          }}
        >
          <div className="max-w-xl">
            <h2 className="font-cinzel text-lg font-bold mb-1" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
              Want Your Name on the Leaderboard?
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text2)' }}>
              Every creator who submits an approved movie automatically gets a dedicated profile page at{' '}
              <span className="font-mono text-xs" style={{ color: 'var(--gold2)' }}>/interpreters/your-name</span>,
              50% MoMo fan tips, and 250 RWF per 1,000 views.
            </p>
          </div>
          <Link
            href="/submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold shrink-0"
            style={{ background: 'linear-gradient(135deg, var(--gold2), var(--gold))', color: 'var(--accent-ink)' }}
          >
            <Upload size={14} />
            <span>Start Uploading Free</span>
          </Link>
        </section>

        <TrendingSearches />
      </div>
    </div>
  );
}

export async function getServerSideProps() {
  try {
    const movies = await getMovies();
    const directory = buildInterpreterDirectory(movies, { includeCollectionHubs: true });
    return {
      props: {
        profiles: directory.map(serializeInterpreterSummary),
      },
    };
  } catch {
    const directory = buildInterpreterDirectory([], { includeCollectionHubs: true });
    return {
      props: {
        profiles: directory.map(serializeInterpreterSummary),
      },
    };
  }
}
