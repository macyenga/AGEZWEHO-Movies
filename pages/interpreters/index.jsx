import Link from 'next/link';
import SEOHead from '../../components/SEOHead';
import CinematicBackground from '../../components/CinematicBackground';
import TrendingSearches from '../../components/TrendingSearches';
import { getMovies } from '../../lib/supabase';
import { INTERPRETER_HUBS, getInterpreterCatalog } from '../../lib/interpreters';
import { resolveSiteBaseUrl, DEFAULT_OG_IMAGE_PATH, SITE_NAME } from '../../lib/movie-seo';
import { Mic2, ArrowRight, Flame, Search, Subtitles } from 'lucide-react';

export default function InterpretersDirectory({ hubsWithCounts = [] }) {
  const baseUrl = resolveSiteBaseUrl();
  const canonical = `${baseUrl}/interpreters`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Rwanda Agasobanuye Interpreters & 2026 Hubs',
      url: canonical,
      description:
        'Browse Rocky Kimomo, Sankara HD, Junior Giti, Agent Kim, B The Great, and Agasobanuye Gashya 2026 Netflix collections on Agasobanuye.rw.',
      inLanguage: 'rw-RW',
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: baseUrl },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Top Agasobanuye Interpreters in Rwanda',
      numberOfItems: hubsWithCounts.length,
      itemListElement: hubsWithCounts.map((hub, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: hub.name,
        url: `${baseUrl}/interpreters/${hub.slug}`,
      })),
    },
  ];

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title="Agasobanuye Interpreters 2026 — Agasobanuye.rw"
        description="Browse Rocky Kimomo, Sankara HD, Junior Giti, Agent Kim, B The Great, and Agasobanuye Gashya 2026 collections with Kinyarwanda subtitles on Agasobanuye.rw."
        keywords="agasobanuye interpreters, rocky kimomo, rocky kirabiranya, sankara 2026, junior giti agasobanuye, agent kim reactivated, b the great, agasobanuye store"
        canonical={canonical}
        ogImage={`${baseUrl}${DEFAULT_OG_IMAGE_PATH}`}
        jsonLd={jsonLd}
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-28 md:pt-24 pb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-8" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] mb-2" style={{ color: 'var(--gold)' }}>
              <Mic2 size={14} />
              <span>Rwanda Agasobanuye Directory</span>
            </div>
            <h1 className="font-cinzel text-2xl sm:text-3xl font-bold tracking-tight mb-2" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
              Top Interpreters & 2026 Breakout Hubs
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text2)' }}>
              Dedicated Rwanda catalog hubs for every top-searched narrator, series curator, and 2026 Netflix &amp; Store release.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/finder"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text)' }}
            >
              <Search size={13} />
              <span>Open Finder</span>
            </Link>
            <Link
              href="/subtitles"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold"
              style={{ background: 'linear-gradient(135deg, var(--gold2), var(--gold))', color: 'var(--accent-ink)' }}
            >
              <Subtitles size={13} />
              <span>Subtitles Studio</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
          {hubsWithCounts.map((hub) => (
            <Link
              key={hub.slug}
              href={`/interpreters/${hub.slug}`}
              data-testid={`interpreter-card-${hub.slug}`}
              className="group rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3 text-xs">
                  <span className="font-semibold" style={{ color: hub.accentColor }}>
                    {hub.badge}
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--muted)' }}>
                    {hub.count} {hub.count === 1 ? 'title' : 'titles'}
                  </span>
                </div>
                <h2 className="font-cinzel text-lg font-bold mb-1.5 group-hover:underline" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
                  {hub.name}
                </h2>
                <p className="text-[11px] font-medium mb-2.5" style={{ color: 'var(--gold2)' }}>
                  {hub.roleLabel}
                </p>
                <p className="text-xs leading-relaxed mb-4" style={{ color: 'var(--text2)' }}>
                  {hub.tagline}
                </p>
              </div>

              <div className="pt-3 flex items-center justify-between gap-2 text-xs font-semibold" style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--gold2)' }}>
                <span className="inline-flex items-center gap-1.5">
                  <Flame size={12} style={{ color: hub.accentColor }} />
                  <span>Explore {hub.shortName}</span>
                </span>
                <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>

        <TrendingSearches />
      </div>
    </div>
  );
}

export async function getServerSideProps() {
  try {
    const movies = await getMovies();
    const hubsWithCounts = INTERPRETER_HUBS.map((hub) => ({
      slug: hub.slug,
      name: hub.name,
      shortName: hub.shortName,
      badge: hub.badge,
      roleLabel: hub.roleLabel,
      tagline: hub.tagline,
      accentColor: hub.accentColor,
      count: getInterpreterCatalog(movies, hub).length,
    }));
    return { props: { hubsWithCounts } };
  } catch {
    return {
      props: {
        hubsWithCounts: INTERPRETER_HUBS.map((hub) => ({
          slug: hub.slug,
          name: hub.name,
          shortName: hub.shortName,
          badge: hub.badge,
          roleLabel: hub.roleLabel,
          tagline: hub.tagline,
          accentColor: hub.accentColor,
          count: 0,
        })),
      },
    };
  }
}
