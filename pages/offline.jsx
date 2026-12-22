import Link from 'next/link';
import { WifiOff, RefreshCw, Home, Heart, Subtitles } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import CinematicBackground from '../components/CinematicBackground';

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-deep flex items-center justify-center px-4 py-24">
      <SEOHead
        title="Offline Mode — Agasobanuye.rw"
        description="You are currently offline. Reconnect to stream and browse the latest Agasobanuye movies."
        noIndex
      />
      <CinematicBackground />

      <div
        className="relative z-10 w-full max-w-md rounded-2xl p-6 sm:p-8 text-center space-y-5"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div
          className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
          style={{
            background: 'var(--accent-bg)',
            border: '1px solid var(--accent-border)',
          }}
        >
          <WifiOff size={24} style={{ color: 'var(--gold2)' }} />
        </div>

        <div className="space-y-2">
          <h1
            className="font-cinzel font-bold text-xl sm:text-2xl"
            style={{ fontFamily: 'Cinzel, serif', color: 'var(--gold2)' }}
          >
            You Are Offline
          </h1>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text2)' }}>
            Internet connection is unavailable right now. Cached pages and your saved watchlist remain accessible — reconnect to stream videos or search new releases.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') window.location.reload();
            }}
            data-testid="offline-retry-btn"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
            style={{
              background: 'var(--accent-bg)',
              border: '1px solid var(--accent-border)',
              color: 'var(--gold2)',
            }}
          >
            <RefreshCw size={14} />
            <span>Try Reconnecting</span>
          </button>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold"
            style={{
              background: 'var(--bg-ghost)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
            }}
          >
            <Home size={14} />
            <span>Home</span>
          </Link>
        </div>

        <div
          className="pt-4 flex items-center justify-center gap-5 text-xs"
          style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--text2)' }}
        >
          <Link href="/collection" className="inline-flex items-center gap-1.5 hover:underline">
            <Heart size={13} style={{ color: 'var(--gold)' }} />
            <span>Saved Watchlist</span>
          </Link>
          <Link href="/subtitles" className="inline-flex items-center gap-1.5 hover:underline">
            <Subtitles size={13} style={{ color: 'var(--blue)' }} />
            <span>Subtitles Studio</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
