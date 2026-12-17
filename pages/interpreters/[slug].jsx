import Link from 'next/link';
import SEOHead from '../../components/SEOHead';
import CinematicBackground from '../../components/CinematicBackground';
import MovieCard from '../../components/MovieCard';
import { getMovies } from '../../lib/supabase';
import {
  INTERPRETER_HUBS,
  getInterpreterBySlug,
  getInterpreterCatalog,
  buildInterpreterSeoMetadata,
} from '../../lib/interpreters';
import { getQueryUrl } from '../../lib/trending';
import { ArrowLeft, Search, Subtitles, Inbox, Flame, HelpCircle, Film } from 'lucide-react';

export default function InterpreterHubPage({ hub, movies = [], seo }) {
  if (!hub) return null;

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
          <span style={{ color: 'var(--gold2)' }}>{hub.name}</span>
        </nav>

        {/* Hub Hero Banner */}
        <section
          className="rounded-2xl p-6 sm:p-8 mb-8"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--accent-border)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5 text-xs mb-2">
                <span className="font-semibold uppercase tracking-wider" style={{ color: hub.accentColor }}>
                  {hub.badge}
                </span>
                <span aria-hidden="true" style={{ color: 'var(--dim)' }}>·</span>
                <span style={{ color: 'var(--text2)' }}>{hub.roleLabel}</span>
                {hub.aka?.length > 0 && (
                  <>
                    <span aria-hidden="true" style={{ color: 'var(--dim)' }}>·</span>
                    <span style={{ color: 'var(--muted)' }}>Also searched: {hub.aka.slice(0, 3).join(', ')}</span>
                  </>
                )}
              </div>

              <h1
                className="font-cinzel text-2xl sm:text-4xl font-bold tracking-tight mb-3"
                style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
              >
                {hub.name} — Agasobanuye Hub
              </h1>

              <p className="text-xs sm:text-sm leading-relaxed mb-4" style={{ color: 'var(--text2)' }}>
                {hub.description}
              </p>

              {/* Rwanda Trending Queries for this Hub */}
              {hub.featuredQueries?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--gold)' }}>
                    <Flame size={12} /> Rwanda Top Searches:
                  </span>
                  {hub.featuredQueries.map((q) => (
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
                      <Search size={10} style={{ color: hub.accentColor }} />
                      <span>{q.query}</span>
                      <span className="text-[10px] font-semibold" style={{ color: hub.accentColor }}>
                        {q.trend}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0">
              <Link
                href={`/finder?q=${encodeURIComponent(hub.shortName)}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap"
                style={{ background: 'linear-gradient(135deg, var(--gold2), var(--gold))', color: 'var(--accent-ink)' }}
              >
                <Search size={13} />
                <span>Search {hub.shortName}</span>
              </Link>
              <Link
                href={`/subtitles?q=${encodeURIComponent(hub.shortName)}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap"
                style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)', color: 'var(--text)' }}
              >
                <Subtitles size={13} />
                <span>Kinyarwanda Subtitles</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Catalog Grid */}
        <section className="mb-12">
          <div className="flex items-baseline justify-between gap-4 pb-3 mb-5" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="flex items-center gap-2">
              <Film size={15} style={{ color: hub.accentColor }} />
              <h2 className="font-cinzel text-lg sm:text-xl font-bold" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
                Indexed Releases
              </h2>
            </div>
            <span className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
              {movies.length} {movies.length === 1 ? 'title' : 'titles'}
            </span>
          </div>

          {movies.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {movies.map((movie, idx) => (
                <MovieCard key={movie.id} movie={movie} index={idx} />
              ))}
            </div>
          ) : (
            <div
              className="text-center py-12 px-6 rounded-2xl"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <p className="text-sm font-medium mb-3" style={{ color: 'var(--text)' }}>
                No titles indexed directly yet for {hub.name}.
              </p>
              <Link
                href="/requests"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold"
                style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }}
              >
                <Inbox size={13} />
                <span>Request a {hub.shortName} Title</span>
              </Link>
            </div>
          )}
        </section>

        {/* Other Interpreter Hubs Switcher */}
        <section className="mb-12">
          <h2 className="font-cinzel text-base font-bold mb-3" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
            Switch Interpreter Hub
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {INTERPRETER_HUBS.map((item) => {
              const active = item.slug === hub.slug;
              return (
                <Link
                  key={item.slug}
                  href={`/interpreters/${item.slug}`}
                  className="px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors truncate"
                  style={
                    active
                      ? { background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }
                      : { background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text2)' }
                  }
                >
                  {item.shortName}
                </Link>
              );
            })}
          </div>
        </section>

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
            <span>Back to All Interpreters</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export async function getServerSideProps({ params }) {
  const hub = getInterpreterBySlug(params?.slug);
  if (!hub) {
    return { notFound: true };
  }

  let matchedMovies = [];
  try {
    const allMovies = await getMovies();
    matchedMovies = getInterpreterCatalog(allMovies, hub);
  } catch {
    matchedMovies = [];
  }

  const seo = buildInterpreterSeoMetadata(hub, matchedMovies);
  return {
    props: {
      hub,
      movies: matchedMovies,
      seo,
    },
  };
}
