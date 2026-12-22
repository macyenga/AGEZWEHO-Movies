import Link from 'next/link';
import { Upload, ArrowRight, BookOpen, Wallet, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getUploadGuidanceCopy } from '../lib/upload-guide';
import { UPLOADER_MONETIZATION_CONFIG } from '../lib/uploader-earnings';

export default function UploadCreatorCTA() {
  const { language } = useLanguage();
  const copy = getUploadGuidanceCopy(language);

  return (
    <section
      aria-label={copy.ctaTitle}
      data-testid="home-upload-creator-cta"
      className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10"
    >
      <div
        className="relative overflow-hidden rounded-2xl p-6 sm:p-8"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--accent-border)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div
          className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7"
        >
          <div className="flex-1 min-w-0 space-y-4">
            <div className="space-y-1.5 max-w-2xl">
              <div
                className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: 'var(--gold2)' }}
              >
                <Wallet size={13} aria-hidden="true" />
                <span>{copy.ctaBadge}</span>
              </div>
              <h2
                className="font-cinzel text-xl sm:text-2xl font-bold leading-tight"
                style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
              >
                {copy.ctaTitle}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text2)' }}>
                {copy.ctaSubtitle}
              </p>
            </div>

            {/* 3-step clean unboxed upload flow */}
            <div
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3"
              style={{ borderTop: '1px solid var(--border-subtle)' }}
            >
              {copy.ctaSteps.map((step) => (
                <div key={step.num} className="flex items-start gap-2.5">
                  <span
                    className="text-xs font-mono font-bold tabular-nums shrink-0 mt-0.5"
                    style={{ color: 'var(--gold2)' }}
                  >
                    {step.num}.
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
                      {step.title}
                    </div>
                    <p className="text-[11px] leading-relaxed mt-0.5" style={{ color: 'var(--muted)' }}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Payout summary row */}
            <div
              className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px]"
              style={{ color: 'var(--text2)' }}
            >
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <CheckCircle2 size={12} style={{ color: 'var(--green)' }} aria-hidden="true" />
                <strong style={{ color: 'var(--text)' }}>50%</strong>{' '}
                {language === 'rw' ? 'y’inkunga za Gurira MB' : 'viewer tips'}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <CheckCircle2 size={12} style={{ color: 'var(--green)' }} aria-hidden="true" />
                <strong style={{ color: 'var(--text)' }}>
                  {UPLOADER_MONETIZATION_CONFIG.movieViewBonusPer1k} RWF
                </strong>{' '}
                / 1,000 views
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <CheckCircle2 size={12} style={{ color: 'var(--green)' }} aria-hidden="true" />
                <strong style={{ color: 'var(--text)' }}>70%</strong>{' '}
                {language === 'rw' ? 'Private Vault' : 'vault unlocks'}
              </span>
              <Link
                href="/earnings"
                className="underline font-medium hover:opacity-80 transition-opacity"
                style={{ color: 'var(--gold2)' }}
              >
                {language === 'rw' ? 'Reba Creator Wallet →' : 'View Creator Wallet →'}
              </Link>
            </div>
          </div>

          {/* Primary + Secondary CTAs */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center gap-2.5 flex-shrink-0 lg:min-w-[215px]">
            <Link
              href="/submit"
              data-testid="home-upload-now-btn"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold whitespace-nowrap transition-transform hover:-translate-y-0.5"
              style={{
                background: 'linear-gradient(135deg, var(--gold2), var(--gold))',
                color: 'var(--accent-ink)',
                boxShadow: '0 10px 26px rgba(201,168,76,0.22)',
              }}
            >
              <Upload size={15} aria-hidden="true" />
              <span>{copy.ctaPrimary}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link
              href="/submit#upload-guide"
              data-testid="home-upload-guide-btn"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors hover:opacity-90"
              style={{
                background: 'var(--bg-ghost)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
              }}
            >
              <BookOpen size={13} style={{ color: 'var(--gold2)' }} aria-hidden="true" />
              <span>{copy.ctaSecondary}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
