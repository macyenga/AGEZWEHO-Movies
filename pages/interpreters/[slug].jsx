import { useMemo, useState } from 'react';
import Link from 'next/link';
import SEOHead from '../../components/SEOHead';
import CinematicBackground from '../../components/CinematicBackground';
import MovieCard from '../../components/MovieCard';
import MovieDiscussionAndInterpreterHub from '../../components/MovieDiscussionAndInterpreterHub';
import { getMovies } from '../../lib/supabase';
import { useDonate } from '../../contexts/DonateContext';
import {
  buildInterpreterDirectory,
  resolveInterpreterProfile,
  serializeInterpreterSummary,
  buildInterpreterSeoMetadata,
  getInterpreterInitials,
} from '../../lib/interpreters';
import { getQueryUrl } from '../../lib/trending';
import {
  ArrowLeft,
  Search,
  Subtitles,
  Inbox,
  Flame,
  HelpCircle,
  Film,
  Trophy,
  Eye,
  Star,
  Upload,
  HeartHandshake,
  Share2,
  Check,
  ArrowUpDown,
} from 'lucide-react';

function formatCompactViews(value) {
  const num = Number(value) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(num >= 10_000 ? 0 : 1)}K`;
  return num.toLocaleString();
}

export default function InterpreterHubPage({ profile, movies = [], peers = [], seo }) {
  const { openDonate } = useDonate();
  const [filmSort, setFilmSort] = useState('views');
  const [copied, setCopied] = useState(false);

  const sortedMovies = useMemo(() => {
    const list = Array.isArray(movies) ? [...movies] : [];
    list.sort((a, b) => {
      if (filmSort === 'rating') {
        const diff = (Number(b.rating) || 0) - (Number(a.rating) || 0);
        if (diff !== 0) return diff;
        return (Number(b.views) || 0) - (Number(a.views) || 0);
      }
      if (filmSort === 'newest') {
        const yearDiff = (parseInt(String(b.year || ''), 10) || 0) - (parseInt(String(a.year || ''), 10) || 0);
        if (yearDiff !== 0) return yearDiff;
        return String(b.created_at || '').localeCompare(String(a.created_at || ''));
      }
      return (Number(b.views) || 0) - (Number(a.views) || 0);
    });
    return list;
  }, [movies, filmSort]);

  if (!profile) return null;

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title={seo.title}
        description={seo.description}
        keywords={seo.keywords}
        canonical={seo.canonical}
        ogImage={seo.ogImage}
        jsonLd={seo.jsonLd}
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 md:pt-24 pb-20">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs mb-6" style={{ color: 'var(--muted)' }}>
          <Link href="/" className="hover:underline">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/interpreters" className="hover:underline">Interpreters</Link>
          <span aria-hidden="true">/</span>
          <span className="truncate" style={{ color: 'var(--gold2)' }}>{profile.name}</span>
        </nav>

        {/* Creator Profile Hero */}
        <section
          data-testid="interpreter-profile-hero"
          className="rounded-2xl p-6 sm:p-8 mb-6"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--accent-border)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start gap-5 max-w-3xl">
              {/* Monogram Avatar */}
              <div
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl flex items-center justify-center font-cinzel text-2xl sm:text-3xl font-bold shrink-0"
                style={{
                  fontFamily: 'Cinzel, serif',
                  background: 'var(--bg-ghost)',
                  border: `2px solid ${profile.accentColor}`,
                  color: profile.accentColor,
                }}
              >
                {getInterpreterInitials(profile.name)}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5 text-xs mb-2">
                  {!profile.isCollectionHub && profile.rank > 0 && (
                    <span
                      data-testid="interpreter-rank-badge"
                      className="inline-flex items-center gap-1 font-extrabold tabular-nums"
                      style={{ color: 'var(--gold2)' }}
                    >
                      <Trophy size={12} />
                      <span>Rank #{profile.rank} of {profile.totalRanked}</span>
                    </span>
                  )}
                  <span aria-hidden="true" style={{ color: 'var(--dim)' }}>·</span>
                  <span className="font-semibold uppercase tracking-wider" style={{ color: profile.accentColor }}>
                    {profile.fameTier}
                  </span>
                  <span aria-hidden="true" style={{ color: 'var(--dim)' }}>·</span>
                  <span style={{ color: 'var(--text2)' }}>
                    {profile.isCommunity ? 'Community Interpreter' : profile.roleLabel}
                  </span>
                </div>

                <h1
                  className="font-cinzel text-2xl sm:text-4xl font-bold tracking-tight mb-2"
                  style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
                >
                  {profile.name}
                </h1>

                {profile.aka?.length > 0 && (
                  <p className="text-[11px] mb-2" style={{ color: 'var(--muted)' }}>
                    Also credited as: {profile.aka.slice(0, 4).join(', ')}
                  </p>
                )}

                <p className="text-xs sm:text-sm leading-relaxed mb-4" style={{ color: 'var(--text2)' }}>
                  {profile.description}
                </p>

                {/* Genres / Languages / Featured Queries */}
                {profile.featuredQueries?.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--gold)' }}>
                      <Flame size={12} /> Top Searches:
                    </span>
                    {profile.featuredQueries.map((q) => (
                      <Link
                        key={q.query}
                        href={getQueryUrl(q.query)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors hover:opacity-90"
                        style={{
                          background: 'var(--bg-ghost)',
                          border: '1px solid var(--border)',
                          color: 'var(--text)',
                        }}
                      >
                        <Search size={10} style={{ color: profile.accentColor }} />
                        <span>{q.query}</span>
                        <span className="text-[10px] font-semibold" style={{ color: profile.accentColor }}>
                          {q.trend}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  (profile.topGenres?.length > 0 || profile.topLanguages?.length > 0) && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px]" style={{ color: 'var(--text2)' }}>
                      {profile.topGenres?.map((g) => (
                        <span
                          key={g}
                          className="px-2.5 py-1 rounded-lg"
                          style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)' }}
                        >
                          {g}
                        </span>
                      ))}
                      {profile.topLanguages?.map((l) => (
                        <span
                          key={l}
                          className="px-2.5 py-1 rounded-lg"
                          style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }}
                        >
                          {l}
                        </span>
                      ))}
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Action Rail */}
            <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0">
              {!profile.isCollectionHub && (
                <button
                  type="button"
                  onClick={() =>
                    openDonate({
                      title: `Support ${profile.name}`,
                      subtitle: `Back ${profile.name}'s translations on Agasobanuye.rw (50% supports the creator directly).`,
                      purpose: `Creator Support: ${profile.name}`,
                      defaultAmount: 1000,
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, var(--gold2), var(--gold))', color: 'var(--accent-ink)' }}
                >
                  <HeartHandshake size={14} />
                  <span>Support {profile.shortName}</span>
                </button>
              )}
              <Link
                href={`/submit?uploader=${encodeURIComponent(profile.name)}`}
                data-testid="interpreter-upload-as-link"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap"
                style={{
                  background: profile.isCollectionHub
                    ? 'linear-gradient(135deg, var(--gold2), var(--gold))'
                    : 'var(--bg-ghost)',
                  border: profile.isCollectionHub ? 'none' : '1px solid var(--border)',
                  color: profile.isCollectionHub ? 'var(--accent-ink)' : 'var(--text)',
                }}
              >
                <Upload size={13} />
                <span>Upload as {profile.shortName}</span>
              </Link>
              <div className="flex gap-2">
                <Link
                  href={`/subtitles?q=${encodeURIComponent(profile.shortName)}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap"
                  style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)', color: 'var(--text)' }}
                >
                  <Subtitles size={13} />
                  <span>Subtitles</span>
                </Link>
                <button
                  type="button"
                  onClick={handleShare}
                  data-testid="interpreter-share-btn"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
                  style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)', color: copied ? 'var(--green)' : 'var(--text)' }}
                >
                  {copied ? <Check size={13} /> : <Share2 size={13} />}
                  <span>{copied ? 'Copied' : 'Share'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Live Performance Metrics */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {[
            { label: 'Total Views', value: formatCompactViews(profile.totalViews), icon: Eye },
            { label: 'Uploaded Titles', value: profile.movieCount.toLocaleString(), icon: Film },
            { label: 'Average Rating', value: profile.avgRating > 0 ? `${profile.avgRating.toFixed(1)} / 10` : '—', icon: Star },
            {
              label: profile.isCollectionHub ? 'Avg Views / Title' : 'Fame Score',
              value: profile.isCollectionHub
                ? formatCompactViews(profile.avgViews)
                : `${profile.fameScore.toLocaleString()} pts`,
              icon: Trophy,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-xl px-4 py-3.5 flex items-center gap-3"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <Icon size={16} style={{ color: profile.accentColor }} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-base sm:text-lg font-bold tabular-nums leading-tight" style={{ color: 'var(--text)' }}>
                    {stat.value}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--muted)' }}>
                    {stat.label}
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {!profile.isCollectionHub && (
          <div className="mb-10">
            <MovieDiscussionAndInterpreterHub
              interpreterName={profile.name}
              baseRating={profile.avgRating || null}
              pageUrl={seo?.canonical || ''}
            />
          </div>
        )}

        {/* Catalog Grid with Sorting */}
        <section className="mb-12">
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-5"
            style={{ borderBottom: '1px solid var(--border)' }}
          >
            <div className="flex items-center gap-2">
              <Film size={15} style={{ color: profile.accentColor }} />
              <h2 className="font-cinzel text-lg sm:text-xl font-bold" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
                Releases by {profile.shortName}
              </h2>
              <span className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                ({sortedMovies.length})
              </span>
            </div>

            {sortedMovies.length > 1 && (
              <div className="flex items-center gap-2">
                <ArrowUpDown size={13} style={{ color: 'var(--gold)' }} />
                <label htmlFor="profile-film-sort" className="sr-only">
                  Sort releases
                </label>
                <select
                  id="profile-film-sort"
                  data-testid="interpreter-film-sort"
                  value={filmSort}
                  onChange={(e) => setFilmSort(e.target.value)}
                  className="input-dark px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <option value="views">Most Viewed</option>
                  <option value="rating">Highest Rated</option>
                  <option value="newest">Newest Releases</option>
                </select>
              </div>
            )}
          </div>

          {sortedMovies.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {sortedMovies.map((movie, idx) => (
                <MovieCard key={movie.id} movie={movie} index={idx} />
              ))}
            </div>
          ) : (
            <div
              className="text-center py-12 px-6 rounded-2xl"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <p className="text-sm font-medium mb-3" style={{ color: 'var(--text)' }}>
                No titles indexed yet for {profile.name}.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <Link
                  href={`/submit?uploader=${encodeURIComponent(profile.name)}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold"
                  style={{ background: 'var(--gold)', color: 'var(--accent-ink)' }}
                >
                  <Upload size={13} />
                  <span>Upload First Title</span>
                </Link>
                <Link
                  href="/requests"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold"
                  style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }}
                >
                  <Inbox size={13} />
                  <span>Request a Title</span>
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Fellow Top Interpreters Switcher */}
        {peers.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-cinzel text-base font-bold" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
                Top Interpreters Leaderboard
              </h2>
              <Link href="/interpreters" className="text-xs font-semibold hover:underline" style={{ color: 'var(--gold2)' }}>
                See full ranking →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {peers.map((item) => {
                const active = item.slug === profile.slug;
                return (
                  <Link
                    key={item.slug}
                    href={`/interpreters/${item.slug}`}
                    className="px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors truncate flex items-center justify-between gap-2"
                    style={
                      active
                        ? { background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }
                        : { background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text2)' }
                    }
                  >
                    <span className="truncate">{item.shortName}</span>
                    {!item.isCollectionHub && item.rank > 0 && (
                      <span className="text-[10px] tabular-nums shrink-0" style={{ color: 'var(--muted)' }}>
                        #{item.rank}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Structured FAQ */}
        {seo.faqs?.length > 0 && (
          <section className="rounded-2xl p-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <div className="flex items-center gap-2 mb-4">
              <HelpCircle size={16} style={{ color: 'var(--gold)' }} />
              <h2 className="font-cinzel text-lg font-bold" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
                Frequently Asked Questions
              </h2>
            </div>
            <div className="space-y-4">
              {seo.faqs.map((faq) => (
                <div key={faq.question} className="pb-3 last:pb-0" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <h3 className="text-xs sm:text-sm font-semibold mb-1" style={{ color: 'var(--text)' }}>
                    {faq.question}
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text2)' }}>
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8">
          <Link href="/interpreters" className="inline-flex items-center gap-2 text-xs font-medium hover:underline" style={{ color: 'var(--muted)' }}>
            <ArrowLeft size={13} />
            <span>Back to Interpreters Leaderboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export async function getServerSideProps({ params }) {
  let allMovies = [];
  try {
    allMovies = await getMovies();
  } catch {
    allMovies = [];
  }

  const resolved = resolveInterpreterProfile(allMovies, params?.slug);
  if (!resolved) {
    return { notFound: true };
  }

  const matchedMovies = resolved.movies || [];
  const profile = serializeInterpreterSummary(resolved);
  const directory = buildInterpreterDirectory(allMovies, { includeCollectionHubs: false });
  const peers = directory.slice(0, 6).map(serializeInterpreterSummary);
  const seo = buildInterpreterSeoMetadata(resolved, matchedMovies);

  return {
    props: {
      profile,
      movies: matchedMovies,
      peers,
      seo,
    },
  };
}
