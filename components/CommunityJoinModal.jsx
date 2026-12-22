import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check, HeartHandshake, ExternalLink, Lock, Send, MessageCircle } from 'lucide-react';
import {
  CONTRIBUTION_MOMO_DETAILS,
  canProceedToGroupJoin,
  getGroupJoinCopy,
} from '../lib/community-gate';
import { useLanguage } from '../contexts/LanguageContext';
import { useDonate } from '../contexts/DonateContext';

export default function CommunityJoinModal({ open, channel, onClose }) {
  const { language } = useLanguage();
  const { openDonate } = useDonate();
  const [understandsPurpose, setUnderstandsPurpose] = useState(false);
  const [knowsMomoCode, setKnowsMomoCode] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    if (!open) return;
    setUnderstandsPurpose(false);
    setKnowsMomoCode(false);
    setCopiedKey('');
  }, [open, channel?.href]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const copy = getGroupJoinCopy(channel || {}, language);
  const canJoin = canProceedToGroupJoin({ understandsPurpose, knowsMomoCode });
  const isWhatsApp = String(channel?.platform || channel?.id || '').toLowerCase().includes('whatsapp');
  const ChannelIcon = isWhatsApp ? MessageCircle : Send;

  const handleCopy = (key, value) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  return (
    <AnimatePresence>
      {open && channel && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: 'rgba(5, 6, 12, 0.84)', backdropFilter: 'blur(10px)' }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="community-join-gate-title"
          data-testid="community-join-modal"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl overflow-hidden max-h-[90vh] flex flex-col"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border2)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-start justify-between gap-4 px-5 py-4"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: 'var(--accent-bg)',
                    border: '1px solid var(--accent-border)',
                    color: 'var(--gold2)',
                  }}
                >
                  <ChannelIcon size={18} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="community-join-gate-title"
                    className="font-cinzel text-lg font-bold leading-snug"
                    style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}
                  >
                    {copy.title}
                  </h2>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--muted)' }}>
                    {copy.note}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={copy.closeLabel}
                data-testid="close-community-join-btn"
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors hover:bg-[var(--bg-ghost-hover)]"
                style={{ color: 'var(--muted)' }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 overflow-y-auto">
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text2)' }}>
                {copy.intro}
              </p>

              {/* MoMo Pay 156833 Card */}
              <div
                className="p-4 rounded-xl space-y-3"
                style={{
                  background: 'var(--accent-bg)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="text-xs font-medium" style={{ color: 'var(--text2)' }}>
                      {copy.momoLabel}
                    </div>
                    <div
                      data-testid="community-gate-momo-code"
                      className="text-2xl font-bold tracking-wider tabular-nums mt-0.5"
                      style={{ color: 'var(--gold2)' }}
                    >
                      {CONTRIBUTION_MOMO_DETAILS.code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('code', CONTRIBUTION_MOMO_DETAILS.code)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--accent-border)',
                      color: 'var(--gold2)',
                    }}
                  >
                    {copiedKey === 'code' ? <Check size={13} style={{ color: 'var(--green)' }} /> : <Copy size={13} />}
                    <span>{copiedKey === 'code' ? copy.copied : copy.copyCode}</span>
                  </button>
                </div>

                <div
                  className="pt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs"
                  style={{ borderTop: '1px solid var(--border)', color: 'var(--text2)' }}
                >
                  <span>
                    {copy.merchantLabel}:{' '}
                    <strong style={{ color: 'var(--text)' }}>{CONTRIBUTION_MOMO_DETAILS.merchantName}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('ussd', CONTRIBUTION_MOMO_DETAILS.ussd)}
                    className="inline-flex items-center gap-1 font-mono tabular-nums cursor-pointer hover:underline"
                    style={{ color: 'var(--gold2)' }}
                  >
                    <span>{copy.ussdLabel}: {CONTRIBUTION_MOMO_DETAILS.ussd}</span>
                    {copiedKey === 'ussd' ? <Check size={11} style={{ color: 'var(--green)' }} /> : <Copy size={11} />}
                  </button>
                </div>
              </div>

              {/* Required Acknowledgements */}
              <div className="space-y-2.5">
                <label
                  htmlFor="ack-purpose"
                  className="flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-colors"
                  style={{
                    background: understandsPurpose ? 'var(--bg-ghost-hover)' : 'var(--bg-ghost)',
                    border: understandsPurpose ? '1px solid var(--accent-border)' : '1px solid var(--border)',
                  }}
                >
                  <input
                    id="ack-purpose"
                    type="checkbox"
                    checked={understandsPurpose}
                    onChange={(e) => setUnderstandsPurpose(e.target.checked)}
                    data-testid="community-ack-purpose"
                    className="mt-0.5 w-4 h-4 shrink-0 cursor-pointer accent-[#c9a84c]"
                  />
                  <span className="text-xs leading-relaxed" style={{ color: 'var(--text)' }}>
                    {copy.checkboxPurpose}
                  </span>
                </label>

                <label
                  htmlFor="ack-momo"
                  className="flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-colors"
                  style={{
                    background: knowsMomoCode ? 'var(--bg-ghost-hover)' : 'var(--bg-ghost)',
                    border: knowsMomoCode ? '1px solid var(--accent-border)' : '1px solid var(--border)',
                  }}
                >
                  <input
                    id="ack-momo"
                    type="checkbox"
                    checked={knowsMomoCode}
                    onChange={(e) => setKnowsMomoCode(e.target.checked)}
                    data-testid="community-ack-momo"
                    className="mt-0.5 w-4 h-4 shrink-0 cursor-pointer accent-[#c9a84c]"
                  />
                  <span className="text-xs leading-relaxed" style={{ color: 'var(--text)' }}>
                    {copy.checkboxMomo}
                  </span>
                </label>
              </div>
            </div>

            {/* Footer Actions */}
            <div
              className="px-5 py-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
              style={{ borderTop: '1px solid var(--border)' }}
            >
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  openDonate({ defaultAmount: 1000 });
                }}
                data-testid="community-gate-contribute-btn"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--bg-ghost-hover)]"
                style={{
                  background: 'var(--bg-ghost)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              >
                <HeartHandshake size={14} style={{ color: 'var(--gold)' }} />
                <span>{copy.supportNow}</span>
              </button>

              {canJoin ? (
                <a
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onClose?.()}
                  data-testid="community-gate-join-link"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-opacity hover:opacity-90 no-underline"
                  style={{
                    background: 'linear-gradient(135deg, var(--gold2), var(--gold))',
                    color: 'var(--accent-ink)',
                  }}
                >
                  <span>{copy.joinUnlocked}</span>
                  <ExternalLink size={13} />
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  data-testid="community-gate-join-locked"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-not-allowed opacity-65"
                  style={{
                    background: 'var(--bg-ghost)',
                    border: '1px solid var(--border)',
                    color: 'var(--muted)',
                  }}
                >
                  <Lock size={13} />
                  <span className="truncate">{copy.joinLocked}</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
