import { useEffect, useState } from 'react';
import { Heart, Shield, Sparkles } from 'lucide-react';
import { PAYPACK_CLIENT_CONFIG, formatRwf } from '../lib/paypack-client';
import { useLanguage } from '../contexts/LanguageContext';
import UnifiedPaymentFlow from './UnifiedPaymentFlow';

const DEFAULT_PRESET_AMOUNTS = [500, 1000, 2000, 5000, 10000];

export default function SupportUs({
  variant = 'full', // 'full' | 'card' | 'compact'
  title,
  subtitle,
  merchantName = PAYPACK_CLIENT_CONFIG.merchantName || 'Iradukunda Didier',
  defaultAmount = 1000,
  presetAmounts = DEFAULT_PRESET_AMOUNTS,
  purpose = 'Donation / Support Us',
  defaultPhone = '',
  defaultEmail = '',
  whatsappButtonText,
  showWhatsappButton = true,
  requestId = null,
  movieId = null,
  gameId = null,
  onSuccess = null,
  className = '',
}) {
  const { t } = useLanguage();
  const resolvedTitle = title || t.supportForm.defaultTitle;
  const resolvedSubtitle = subtitle || t.supportForm.defaultSubtitle;
  const resolvedWhatsappButtonText = whatsappButtonText || t.supportForm.whatsappDefaultText;
  const [amount, setAmount] = useState(defaultAmount);
  const [customAmount, setCustomAmount] = useState('');

  useEffect(() => {
    setAmount(defaultAmount);
    setCustomAmount('');
  }, [defaultAmount]);

  const effectiveAmount = customAmount ? parseInt(customAmount, 10) || 0 : amount;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl glass-card transition-all ${
        variant === 'compact' ? 'p-4 sm:p-5' : 'p-5 sm:p-7'
      } ${className}`}
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--accent-border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Ambient background glow */}
      <div
        className="absolute -top-24 -right-24 w-64 h-64 rounded-full pointer-events-none opacity-15 blur-3xl"
        style={{ background: 'var(--gold)' }}
      />

      {/* Header */}
      <div className="relative z-10 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{
                background: 'var(--accent-bg)',
                border: '1px solid var(--accent-border)',
                color: 'var(--gold2)',
              }}
            >
              <Heart size={17} />
            </div>
            <div>
              <span
                className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5"
                style={{ color: 'var(--gold2)' }}
              >
                <Sparkles size={11} /> {t.supportForm.badge}
              </span>
              <h3 className="font-cinzel text-lg sm:text-xl font-bold" style={{ color: 'var(--text)' }}>
                {resolvedTitle}
              </h3>
            </div>
          </div>

          {/* Merchant Badge */}
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium"
            style={{
              background: 'var(--accent-bg)',
              border: '1px solid var(--accent-border)',
              color: 'var(--gold2)',
            }}
          >
            <Shield size={12} />
            <span>
              {t.supportForm.merchantLabel} <strong>{merchantName}</strong>
            </span>
          </div>
        </div>

        {resolvedSubtitle && (
          <p className="text-xs max-w-xl" style={{ color: 'var(--muted)' }}>
            {resolvedSubtitle}
          </p>
        )}
      </div>

      {/* Amount Selector */}
      <div className="relative z-10 mb-5">
        <label
          className="block text-[11px] font-semibold uppercase tracking-wider mb-2"
          style={{ color: 'var(--text2)' }}
        >
          {t.supportForm.selectAmount}
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-2">
          {presetAmounts.map((amt) => {
            const isSelected = !customAmount && amount === amt;
            return (
              <button
                key={amt}
                type="button"
                onClick={() => {
                  setAmount(amt);
                  setCustomAmount('');
                }}
                className="py-2 px-1.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap tabular-nums transition-all cursor-pointer"
                style={
                  isSelected
                    ? {
                        background: 'var(--accent-bg)',
                        border: '1px solid var(--gold)',
                        color: 'var(--gold2)',
                      }
                    : {
                        background: 'var(--bg-card-subtle)',
                        border: '1px solid var(--border)',
                        color: 'var(--text2)',
                      }
                }
              >
                {formatRwf(amt)}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <input
            type="number"
            min="100"
            step="100"
            placeholder={t.supportForm.customAmountPlaceholder}
            aria-label={t.supportForm.customAmountPlaceholder}
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            className="input-dark w-full rounded-xl px-3 py-2 text-xs"
          />
          {customAmount && (
            <span
              className="absolute right-3 top-2.5 text-[10px] font-semibold tabular-nums"
              style={{ color: 'var(--gold2)' }}
            >
              = {formatRwf(parseInt(customAmount, 10) || 0)}
            </span>
          )}
        </div>
      </div>

      {/* Unified Payment Area: Manual MoMo 156833 QR + Proof OR Paypack Push */}
      <div className="relative z-10">
        <UnifiedPaymentFlow
          amount={effectiveAmount}
          minAmount={100}
          merchantName={merchantName}
          purpose={purpose}
          requestId={requestId}
          movieId={movieId}
          gameId={gameId}
          defaultPhone={defaultPhone}
          defaultEmail={defaultEmail}
          showEmail={variant === 'full'}
          showPayerName={variant === 'full'}
          compact={variant === 'compact'}
          showWhatsappButton={showWhatsappButton}
          whatsappButtonText={resolvedWhatsappButtonText}
          onConfirmed={onSuccess}
        />
      </div>
    </div>
  );
}
