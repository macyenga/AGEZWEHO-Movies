import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Circle,
  BookOpen,
  Film,
  ChevronDown,
  AlertCircle,
  ArrowUpRight,
  Subtitles,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { PLATFORM_GUIDES, getUploadGuidanceCopy } from '../lib/upload-guide';

export default function UploadGuidancePanel({
  readiness,
  preview = {},
  id = 'upload-guide',
}) {
  const { language } = useLanguage();
  const isRw = language === 'rw';
  const copy = getUploadGuidanceCopy(language);
  const [activeHost, setActiveHost] = useState(PLATFORM_GUIDES[0].id);
  const [openFaq, setOpenFaq] = useState(0);

  const guide = PLATFORM_GUIDES.find((g) => g.id === activeHost) || PLATFORM_GUIDES[0];

  return (
    <aside
      id={id}
      aria-label={copy.guideHeading}
      data-testid="upload-guidance-panel"
      className="space-y-4"
    >
      {/* 1. Live Readiness Tracker */}
      <div
        className="p-4 sm:p-5 rounded-2xl space-y-3.5"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--gold2)' }}>
            {copy.readinessTitle}
          </h2>
          <span
            data-testid="upload-readiness-score"
            className="text-sm font-mono font-bold tabular-nums"
            style={{ color: readiness.score >= 65 ? 'var(--green)' : 'var(--gold2)' }}
          >
            {readiness.score}%
          </span>
        </div>

        <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-ghost)' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${readiness.score}%`,
              background:
                readiness.score >= 65
                  ? 'var(--green)'
                  : 'linear-gradient(90deg, var(--gold), var(--gold2))',
            }}
          />
        </div>

        <p className="text-xs leading-relaxed" style={{ color: 'var(--text2)' }}>
          {isRw ? readiness.nextTipRw : readiness.nextTipEn}
        </p>

        <ul className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {readiness.checks.map((item) => (
            <li key={item.id} className="py-2 flex items-start gap-2.5 text-xs">
              {item.done ? (
                <CheckCircle2 size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--green)' }} />
              ) : (
                <Circle size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--muted)' }} />
              )}
              <div className="min-w-0">
                <div
                  className="font-medium leading-snug"
                  style={{ color: item.done ? 'var(--text)' : 'var(--text2)' }}
                >
                  {isRw ? item.labelRw : item.labelEn}
                  {item.required && !item.done && (
                    <span className="ml-1 text-[10px]" style={{ color: 'var(--warn)' }}>
                      ({isRw ? 'bikenewe' : 'required'})
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* 2. Live Listing Card Preview */}
      <div
        className="p-4 rounded-2xl space-y-3"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
        }}
      >
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
          {copy.previewTitle}
        </div>
        <div className="flex items-center gap-3">
          <div
            className="w-14 h-20 rounded-lg overflow-hidden shrink-0 flex items-center justify-center"
            style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)' }}
          >
            {preview.poster_url ? (
              <img
                src={preview.poster_url}
                alt={preview.title || 'Poster preview'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <Film size={18} style={{ color: 'var(--muted)' }} />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-sm font-bold truncate" style={{ color: 'var(--text)' }}>
              {preview.title || (isRw ? 'Izina rya Filime' : 'Your Movie Title')}
            </div>
            <div className="text-xs tabular-nums flex flex-wrap items-center gap-x-2" style={{ color: 'var(--muted)' }}>
              <span>{preview.year || '2026'}</span>
              <span>·</span>
              <span>{preview.type || 'Movie'}</span>
              {preview.genre && (
                <>
                  <span>·</span>
                  <span>{preview.genre}</span>
                </>
              )}
            </div>
            <div className="text-[11px] truncate" style={{ color: 'var(--gold2)' }}>
              {isRw ? 'Yashyizweho na ' : 'Uploaded by '}
              <span className="font-semibold">{preview.uploaded_by || (isRw ? 'wowe' : 'you')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Step-by-Step Host Link Guide */}
      <div
        className="p-4 sm:p-5 rounded-2xl space-y-4"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--accent-border)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-start gap-2.5">
          <BookOpen size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--gold2)' }} />
          <div>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
              {copy.guideHeading}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
              {copy.guideSubheading}
            </p>
          </div>
        </div>

        {/* Host tabs */}
        <div
          role="tablist"
          aria-label="Upload hosting platforms"
          className="flex flex-wrap gap-1.5"
        >
          {PLATFORM_GUIDES.map((p) => {
            const active = p.id === activeHost;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`upload-guide-tab-${p.id}`}
                onClick={() => setActiveHost(p.id)}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
                style={
                  active
                    ? {
                        background: 'var(--gold)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        background: 'var(--bg-ghost)',
                        border: '1px solid var(--border)',
                        color: 'var(--text2)',
                      }
                }
              >
                {p.name}
              </button>
            );
          })}
        </div>

        {/* Active Host Steps */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold" style={{ color: 'var(--text)' }}>
              {guide.name}
            </span>
            <span className="text-[11px] font-medium" style={{ color: 'var(--gold2)' }}>
              {isRw ? guide.badgeRw : guide.badgeEn}
            </span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text2)' }}>
            {isRw ? guide.bestForRw : guide.bestForEn}
          </p>

          <ol className="space-y-2.5">
            {(isRw ? guide.stepsRw : guide.stepsEn).map((step, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed" style={{ color: 'var(--text)' }}>
                <span
                  className="font-mono text-[11px] font-bold shrink-0 mt-0.5 tabular-nums"
                  style={{ color: 'var(--gold2)' }}
                >
                  {idx + 1}.
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div
            className="px-3 py-2 rounded-lg text-[11px] font-mono break-all"
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              color: 'var(--text2)',
            }}
          >
            {isRw ? 'Urugero: ' : 'Example: '}
            {guide.exampleUrl}
          </div>

          <div className="flex items-start gap-2 text-[11px] leading-relaxed" style={{ color: 'var(--warn)' }}>
            <AlertCircle size={13} className="shrink-0 mt-0.5" />
            <span style={{ color: 'var(--text2)' }}>{isRw ? guide.tipRw : guide.tipEn}</span>
          </div>

          {guide.id === 'subtitles' && (
            <Link
              href="/subtitles"
              className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
              style={{ color: 'var(--gold2)' }}
            >
              <Subtitles size={13} />
              <span>{isRw ? 'Fungura Subtitles Studio' : 'Open Subtitles Studio'}</span>
              <ArrowUpRight size={12} />
            </Link>
          )}
        </div>
      </div>

      {/* 4. Quick FAQ */}
      <div
        className="p-4 sm:p-5 rounded-2xl space-y-2.5"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
        }}
      >
        <h3 className="text-xs font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
          {copy.faqTitle}
        </h3>
        <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {copy.faqs.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div key={idx} className="py-2.5 first:pt-1 last:pb-0">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? -1 : idx)}
                  aria-expanded={open}
                  className="w-full flex items-center justify-between gap-2 text-left text-xs font-semibold cursor-pointer bg-transparent border-0 p-0"
                  style={{ color: 'var(--text)' }}
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={13}
                    className="shrink-0 transition-transform"
                    style={{
                      color: 'var(--muted)',
                      transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}
                  />
                </button>
                {open && (
                  <p className="text-xs leading-relaxed mt-1.5" style={{ color: 'var(--text2)' }}>
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
