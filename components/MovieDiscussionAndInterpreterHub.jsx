import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  MessageCircle,
  Send,
  Star,
  HeartHandshake,
  Copy,
  Check,
  Mic2,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useDonate } from '../contexts/DonateContext';
import { useCommunityGate } from '../contexts/CommunityGateContext';
import { useInterpreterRatings } from '../hooks/useInterpreterRatings';
import { getSocialConfig, getAllSocialLinks } from '../lib/social-config';
import { slugifyInterpreterName, getInterpreterInitials } from '../lib/interpreters';
import {
  QUICK_DONATE_AMOUNTS,
  buildSocialDiscussionPrompt,
} from '../lib/interpreter-ratings';

export default function MovieDiscussionAndInterpreterHub({
  movieId = null,
  movieTitle = '',
  interpreterName = '',
  baseRating = null,
  pageUrl = '',
  compact = false,
}) {
  const { language } = useLanguage();
  const isRw = language === 'rw';
  const { openDonate } = useDonate();
  const { openGroupJoin } = useCommunityGate();
  const { rateInterpreter, getInterpreterRatingSummary } = useInterpreterRatings();

  const socialConfig = useMemo(() => getSocialConfig(), []);
  const socialChannels = useMemo(() => getAllSocialLinks(), []);
  const groupChannels = useMemo(
    () => socialChannels.filter((ch) => ch.isGroupChat),
    [socialChannels]
  );
  const publicSocialPages = useMemo(
    () => socialChannels.filter((ch) => !ch.isGroupChat),
    [socialChannels]
  );

  const displayInterpreter = String(interpreterName || '').trim() || 'Agasobanuye.rw';
  const hasNamedInterpreter = Boolean(String(interpreterName || '').trim());
  const interpreterSlug = hasNamedInterpreter ? slugifyInterpreterName(displayInterpreter) : '';

  const [commentText, setCommentText] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [hoverStar, setHoverStar] = useState(0);

  const ratingSummary = getInterpreterRatingSummary(
    displayInterpreter,
    baseRating
  );

  const discussionPrompt = useMemo(
    () =>
      buildSocialDiscussionPrompt({
        movieTitle,
        interpreterName: hasNamedInterpreter ? displayInterpreter : '',
        comment: commentText,
        pageUrl,
      }),
    [movieTitle, hasNamedInterpreter, displayInterpreter, commentText, pageUrl]
  );

  const copyPromptToClipboard = async () => {
    if (!discussionPrompt || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(discussionPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleGroupCommentClick = (channel) => {
    if (discussionPrompt && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(discussionPrompt).catch(() => {});
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    }
    openGroupJoin({
      id: channel.id,
      name: channel.name,
      href: channel.href,
      platform: channel.id,
    });
  };

  const handleDonate = (amount = 1000) => {
    openDonate({
      title: isRw
        ? `Shyigikira ${displayInterpreter}`
        : `Support ${displayInterpreter}`,
      subtitle: movieTitle
        ? isRw
          ? `Inkunga yawe kuri "${movieTitle}" (50% ijya kwa ${displayInterpreter}).`
          : `Support "${movieTitle}" (50% goes directly to ${displayInterpreter}).`
        : isRw
        ? `Inkunga yawe ifasha ${displayInterpreter} gukomeza gukora Agasobanuye.`
        : `Back ${displayInterpreter} to keep producing Agasobanuye releases.`,
      purpose: movieTitle
        ? `Support Interpreter ${displayInterpreter} — ${movieTitle}`
        : `Support Interpreter: ${displayInterpreter}`,
      movieId: movieId || undefined,
      defaultAmount: amount,
    });
  };

  const activeStars = hoverStar || ratingSummary.userStars;

  return (
    <section
      aria-label={isRw ? 'Ibitekerezo, Amanota & Inkunga' : 'Comments, Interpreter Rating & Support'}
      data-testid="movie-discussion-interpreter-hub"
      className={`rounded-2xl ${compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'} space-y-5`}
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* 1. Comments Directed to Social Media Groups */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-semibold flex items-center gap-2" style={{ color: 'var(--text)' }}>
              <MessageCircle size={16} style={{ color: 'var(--gold2)' }} />
              <span>
                {isRw
                  ? 'Ibitekerezo Kuri Iyi Filime — Mu Matsinda Yacu'
                  : 'Movie Comments — Direct in Our Groups'}
              </span>
            </h2>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--muted)' }}>
              {isRw
                ? 'Ibitekerezo byose, amasubiramo n’ibyifuzo bishyirwa mu matsinda yacu ya Telegram na WhatsApp.'
                : 'All movie comments, reviews, and discussions go directly to our official social media groups.'}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <textarea
            rows={compact ? 2 : 3}
            data-testid="social-comment-draft-input"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={
              isRw
                ? `Andika igitekerezo cyawe kuri ${movieTitle || 'iyi filime'} ubundi ugifungure muri Telegram cyangwa WhatsApp...`
                : `Write your comment on ${movieTitle || 'this movie'} to copy & share in Telegram or WhatsApp...`
            }
            className="input-dark w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm resize-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            {groupChannels.map((channel) => {
              const isWa = channel.id.includes('whatsapp');
              const Icon = isWa ? MessageCircle : Send;
              return (
                <button
                  key={channel.id}
                  type="button"
                  data-testid={`discussion-group-${channel.id}`}
                  onClick={() => handleGroupCommentClick(channel)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    background: channel.bgColor || 'var(--accent-bg)',
                    border: `1px solid ${channel.borderColor || 'var(--accent-border)'}`,
                    color: channel.accentColor || 'var(--gold2)',
                  }}
                >
                  <Icon size={13} />
                  <span>
                    {isRw
                      ? `Tanga Igitekerezo kuri ${channel.name}`
                      : `Comment on ${channel.name} Group`}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={copyPromptToClipboard}
              data-testid="copy-comment-prompt-btn"
              className="btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer"
            >
              {copiedPrompt ? <Check size={13} style={{ color: 'var(--green)' }} /> : <Copy size={13} />}
              <span>{copiedPrompt ? (isRw ? 'Byakopiwe' : 'Copied!') : (isRw ? 'Kopiya' : 'Copy Comment')}</span>
            </button>
          </div>

          {publicSocialPages.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-[11px]" style={{ color: 'var(--muted)' }}>
              <span>{isRw ? 'Cyangwa ku mbuga zacu:' : 'Or comment on our pages:'}</span>
              {publicSocialPages.map((page) => (
                <a
                  key={page.id}
                  href={page.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium hover:underline"
                  style={{ color: 'var(--text2)' }}
                >
                  <span>{page.name}</span>
                  <ExternalLink size={10} />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2. Rate the Interpreter + Donate to Support */}
      <div
        className={`grid grid-cols-1 ${compact ? 'gap-4' : 'md:grid-cols-2 gap-4'} pt-4`}
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        {/* Rate Interpreter Card */}
        <div
          data-testid="rate-interpreter-card"
          className="rounded-xl p-4 space-y-3"
          style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center font-cinzel text-xs font-bold shrink-0"
                style={{
                  fontFamily: 'Cinzel, serif',
                  background: 'var(--accent-bg)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--gold2)',
                }}
              >
                {hasNamedInterpreter ? getInterpreterInitials(displayInterpreter) : <Mic2 size={14} />}
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
                  {isRw ? 'Ha Amanota Umusobanuzi' : 'Rate Interpreter'}
                </div>
                {interpreterSlug ? (
                  <Link
                    href={`/interpreters/${interpreterSlug}`}
                    className="text-sm font-semibold truncate block hover:underline"
                    style={{ color: 'var(--gold2)' }}
                  >
                    {displayInterpreter}
                  </Link>
                ) : (
                  <div className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>
                    {displayInterpreter}
                  </div>
                )}
              </div>
            </div>

            {ratingSummary.average > 0 && (
              <div className="text-right shrink-0 tabular-nums">
                <div className="text-sm font-bold flex items-center justify-end gap-1" style={{ color: 'var(--gold2)' }}>
                  <Star size={12} fill="currentColor" />
                  <span>{ratingSummary.average.toFixed(1)} / 5</span>
                </div>
                <div className="text-[10px]" style={{ color: 'var(--muted)' }}>
                  {ratingSummary.userStars > 0
                    ? isRw ? 'Amanota yawe abitswe' : 'Your vote saved'
                    : isRw ? 'Amanota rusange' : 'Catalog avg'}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label={`Rate ${displayInterpreter}`}
              onMouseLeave={() => setHoverStar(0)}
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= activeStars;
                return (
                  <button
                    key={star}
                    type="button"
                    data-testid={`rate-interpreter-star-${star}`}
                    aria-label={`${star} star${star === 1 ? '' : 's'} for ${displayInterpreter}`}
                    aria-pressed={ratingSummary.userStars === star}
                    onMouseEnter={() => setHoverStar(star)}
                    onClick={() => rateInterpreter(displayInterpreter, star)}
                    className="p-1 rounded-md cursor-pointer transition-transform hover:scale-110"
                    style={{ color: filled ? 'var(--gold2)' : 'var(--dim)' }}
                  >
                    <Star size={20} fill={filled ? 'currentColor' : 'none'} />
                  </button>
                );
              })}
            </div>

            {ratingSummary.userStars > 0 ? (
              <button
                type="button"
                onClick={() => rateInterpreter(displayInterpreter, 0)}
                className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer hover:underline"
                style={{ color: 'var(--muted)' }}
              >
                <RotateCcw size={11} />
                <span>{isRw ? 'Siba' : 'Clear'}</span>
              </button>
            ) : (
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
                {isRw ? 'Kanda inyenyeri' : 'Tap a star'}
              </span>
            )}
          </div>
        </div>

        {/* Donate to Support Interpreter Card */}
        <div
          data-testid="donate-interpreter-card"
          className="rounded-xl p-4 space-y-3"
          style={{
            background: 'linear-gradient(145deg, var(--accent-bg), var(--bg-ghost))',
            border: '1px solid var(--accent-border)',
          }}
        >
          <div>
            <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--gold2)' }}>
              <HeartHandshake size={14} />
              <span>
                {isRw
                  ? `Shyigikira ${displayInterpreter}`
                  : `Donate to Support ${displayInterpreter}`}
              </span>
            </div>
            <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text2)' }}>
              {isRw
                ? `MoMo Pay ${socialConfig.momoCode} (${socialConfig.momoMerchantName}) · 50% ifasha umusobanuzi gukomeza gukora.`
                : `MTN MoMo Pay ${socialConfig.momoCode} (${socialConfig.momoMerchantName}) · 50% supports the interpreter directly.`}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {QUICK_DONATE_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                data-testid={`donate-interpreter-${amt}`}
                onClick={() => handleDonate(amt)}
                className="py-1.5 px-1 rounded-lg text-[11px] font-bold tabular-nums cursor-pointer transition-colors hover:opacity-90"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--gold2)',
                }}
              >
                {amt.toLocaleString()}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="donate-interpreter-cta"
            onClick={() => handleDonate(1000)}
            className="w-full py-2 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90"
            style={{
              background: 'linear-gradient(135deg, var(--gold2), var(--gold))',
              color: 'var(--accent-ink)',
            }}
          >
            <HeartHandshake size={13} />
            <span>
              {isRw
                ? `Tanga Inkunga · ${socialConfig.momoUssd}`
                : `Donate via MoMo Pay ${socialConfig.momoCode}`}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
