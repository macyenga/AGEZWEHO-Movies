import Link from 'next/link';
import SEOHead from '../components/SEOHead';
import CinematicBackground from '../components/CinematicBackground';
import { ArrowLeft, Film, Compass, Subtitles, Radio } from 'lucide-react';

export default function Custom404() {
  return (
    <div className="min-h-screen bg-deep flex items-center justify-center py-24 px-4">
      <SEOHead
        title="404 — Page Not Found"
        description="The page you are looking for does not exist. Return to Agasobanuye.rw — Rwanda's home for Agasobanuye entertainment."
        canonical="https://agasobanuye.rw/404"
        noIndex
      />
      <CinematicBackground />
      <div
        className="relative z-10 text-center p-8 sm:p-10 max-w-md w-full rounded-2xl"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border2)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5"
          style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
        >
          <Film size={30} style={{ color: 'var(--gold2)' }} />
        </div>
        <h1
          className="font-cinzel text-5xl font-bold mb-2 tabular-nums"
          style={{ fontFamily: 'Cinzel, serif', color: 'var(--gold2)' }}
        >
          404
        </h1>
        <p className="text-sm mb-6 leading-relaxed" style={{ color: 'var(--muted)' }}>
          This page doesn&apos;t exist in our library. Jump back into movies, live TV, or subtitles below.
        </p>

        <div className="flex flex-col gap-2.5">
          <Link href="/" className="btn-primary inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm">
            <ArrowLeft size={14} /> Back to Home
          </Link>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <Link
              href="/finder"
              className="btn-ghost inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium"
            >
              <Compass size={13} /> Finder
            </Link>
            <Link
              href="/subtitles"
              className="btn-ghost inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium"
            >
              <Subtitles size={13} /> Subtitles
            </Link>
            <Link
              href="/live"
              className="btn-ghost inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium"
            >
              <Radio size={13} /> Live TV
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
