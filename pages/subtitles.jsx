import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  ArrowLeft,
  Subtitles,
  Download,
  Languages,
  Sparkles,
  Globe,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import CinematicBackground from '../components/CinematicBackground';
import OfficialSubtitleStudio from '../components/OfficialSubtitleStudio';
import SubtitleProfilePanel from '../components/SubtitleProfilePanel';
import { OFFICIAL_SUBTITLE_LANGUAGES, STUDIO_TARGET_LANGUAGES } from '../lib/subtitles';

const SUBTITLES_JSON_LD = [
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Agasobanuye.rw Subtitles Studio',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web',
    url: 'https://agasobanuye.rw/subtitles',
    description:
      'Search, download, and translate official movie and series subtitles (.SRT and .VTT) across Kinyarwanda, English, French, Swahili, Kirundi, Luganda, Spanish, and Arabic.',
    inLanguage: ['rw', 'en', 'fr', 'sw', 'rn', 'lg', 'es', 'ar', 'hi', 'ko', 'ja'],
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'RWF',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Does Agasobanuye.rw serve official movie subtitles in Kinyarwanda and other languages?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Search official OpenSubtitles releases or upload your own .SRT or .VTT subtitle file, translate cue lines while keeping exact timestamps intact, and export ready-to-play Kinyarwanda, English, French, Swahili, Kirundi, Luganda, Spanish, or Arabic files.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I upload my own .SRT or .VTT file and translate it?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Open the Movie & Series Subtitles Studio, upload any local .SRT or .VTT file, select your target language, and download the translated subtitle file.',
        },
      },
    ],
  },
];

export default function SubtitlesPage({ initialQuery = '' }) {
  const router = useRouter();
  const queryText = typeof router.query.q === 'string' ? router.query.q : initialQuery;
  const sourceLanguages = OFFICIAL_SUBTITLE_LANGUAGES.filter((l) => l.id !== 'all');
  const [selectedProfileTrack, setSelectedProfileTrack] = useState(null);

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title="Official Movie & Series Subtitles Studio (.SRT & .VTT)"
        description="Search, download, and translate official movie and series subtitles (.SRT and .VTT) into Kinyarwanda, English, French, Swahili, Kirundi, Luganda, Spanish, and Arabic."
        keywords="movie subtitles Rwanda, agasobanuye subtitles, Kinyarwanda SRT, translate SRT to Kinyarwanda, VTT subtitle translator, OpenSubtitles Rwanda"
        canonical="https://agasobanuye.rw/subtitles"
        jsonLd={SUBTITLES_JSON_LD}
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-28 md:pt-20 pb-24 space-y-6">
        <header className="space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:underline"
            style={{ color: 'var(--text2)' }}
          >
            <ArrowLeft size={13} />
            <span>Back to Catalog</span>
          </Link>

          <div className="flex items-start sm:items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: 'var(--accent-bg)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <Subtitles size={20} style={{ color: 'var(--gold2)' }} />
            </div>
            <div>
              <h1
                className="font-cinzel font-bold text-xl sm:text-2xl tracking-wide leading-tight"
                style={{ fontFamily: 'Cinzel, serif', color: 'var(--gold2)' }}
              >
                Official Movie &amp; Series Subtitles Studio
              </h1>
              <p className="text-xs sm:text-sm mt-0.5 max-w-2xl" style={{ color: 'var(--text2)' }}>
                Search official movie &amp; series subtitles, upload local .SRT or .VTT tracks, translate cue lines while keeping exact timestamps, and export ready-to-play files.
              </p>
            </div>
          </div>
        </header>

        <section
          aria-label="Supported subtitle studio languages"
          className="p-4 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-start gap-3">
            <Globe size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--gold)' }} />
            <div className="space-y-1 text-xs">
              <div className="font-semibold flex flex-wrap items-center gap-3" style={{ color: 'var(--text)' }}>
                <span>Multi-Language Subtitle Studio</span>
                <span className="inline-flex items-center gap-1 font-normal" style={{ color: 'var(--muted)' }}>
                  <Sparkles size={12} style={{ color: 'var(--gold2)' }} /> OpenSubtitles
                </span>
                <span className="inline-flex items-center gap-1 font-normal" style={{ color: 'var(--muted)' }}>
                  <Languages size={12} style={{ color: 'var(--blue)' }} /> 8+ Outputs
                </span>
                <span className="inline-flex items-center gap-1 font-normal" style={{ color: 'var(--muted)' }}>
                  <Download size={12} style={{ color: 'var(--green)' }} /> .SRT &amp; .VTT
                </span>
              </div>
              <p style={{ color: 'var(--text2)' }}>
                <strong style={{ color: 'var(--text)' }}>Catalog Sources:</strong>{' '}
                {sourceLanguages.map((l) => l.label).join(' · ')}
              </p>
              <p style={{ color: 'var(--text2)' }}>
                <strong style={{ color: 'var(--text)' }}>Studio Outputs:</strong>{' '}
                {STUDIO_TARGET_LANGUAGES.map((l) => l.label).join(' · ')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              href="/requests"
              className="text-xs font-semibold hover:underline whitespace-nowrap"
              style={{ color: 'var(--gold2)' }}
            >
              Request a Movie Subtitle →
            </Link>
          </div>
        </section>

        <SubtitleProfilePanel
          onLoadTrackInStudio={(track) => setSelectedProfileTrack({ ...track, _loadNonce: Date.now() })}
        />

        <OfficialSubtitleStudio
          initialQuery={queryText}
          externalTrackToLoad={selectedProfileTrack}
        />
      </div>
    </div>
  );
}

export async function getServerSideProps(context) {
  const rawQuery = typeof context?.query?.q === 'string' ? context.query.q : '';
  return {
    props: {
      initialQuery: rawQuery,
    },
  };
}
