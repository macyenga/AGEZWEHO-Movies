import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Heart,
  ArrowRight,
  ArrowLeft,
  Shield,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { PAYPACK_CLIENT_CONFIG, formatRwf } from '../lib/paypack-client';
import { useLanguage } from '../contexts/LanguageContext';
import UnifiedPaymentFlow from './UnifiedPaymentFlow';

const DONATION_AMOUNTS = [500, 1000, 2000, 5000, 10000, 25000];

export default function DonateModal({ isOpen, onClose, options = {} }) {
  const { t, tr } = useLanguage();
  const {
    title = t.donateModal.defaultTitle,
    subtitle = t.donateModal.defaultSubtitle,
    merchantName = PAYPACK_CLIENT_CONFIG.merchantName || 'Iradukunda Didier',
    defaultAmount = 1000,
    purpose = 'Donation / Support Agasobanuye.rw',
    requestId = null,
    movieId = null,
    gameId = null,
    onSuccess = null,
  } = options;

  // Step 1: 'amount' (select donation amount) -> Step 2: 'gateway' (MoMo Pay 156833 QR/Proof or Paypack Auto Push)
  const [step, setStep] = useState('amount');
  const [selectedAmount, setSelectedAmount] = useState(defaultAmount);
  const [customAmount, setCustomAmount] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Reset modal state cleanly whenever opened with new options
  useEffect(() => {
    if (isOpen) {
      setStep('amount');
      setSelectedAmount(defaultAmount || 1000);
      setCustomAmount('');
      setErrorMessage('');
    }
  }, [isOpen, defaultAmount]);

  // Close modal on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const effectiveAmount = customAmount ? parseInt(customAmount, 10) || 0 : selectedAmount;

  const handleProceedToGateway = () => {
    if (effectiveAmount < 100) {
      setErrorMessage('Minimum donation amount is 100 RWF.');
      return;
    }
    setErrorMessage('');
    setStep('gateway');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          style={{ background: 'rgba(5, 5, 10, 0.82)', backdropFilter: 'blur(10px)' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="donate-modal-title"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl"
            style={{
              background: 'var(--bg3)',
              border: '1px solid var(--accent-border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            {/* Ambient Glow */}
            <div
              className="absolute -top-20 -right-20 w-52 h-52 rounded-full pointer-events-none opacity-15 blur-3xl"
              style={{ background: 'var(--gold)' }}
            />

            {/* Header */}
            <div
              className="relative z-10 px-6 pt-5 pb-4 flex items-start justify-between gap-3"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{
                    background: 'var(--accent-bg)',
                    border: '1px solid var(--accent-border)',
                    color: 'var(--gold2)',
                  }}
                >
                  <Heart size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"
                      style={{ color: 'var(--gold2)' }}
                    >
                      <Sparkles size={10} /> {t.donateModal.gatewayBadge}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold"
                      style={{
                        background: 'var(--accent-bg)',
                        border: '1px solid var(--accent-border)',
                        color: 'var(--gold2)',
                      }}
                    >
                      <Shield size={9} /> {merchantName}
                    </span>
                  </div>
                  <h2 id="donate-modal-title" className="font-cinzel text-lg font-bold mt-0.5" style={{ color: 'var(--text)' }}>
                    {title}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={t.donateModal.closeAria}
                className="btn-ghost p-1.5 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Step Indicator */}
            <div className="relative z-10 px-6 pt-3 pb-1 flex items-center gap-2 text-[11px]">
              <span
                className="px-2.5 py-1 rounded-md font-semibold"
                style={
                  step === 'amount'
                    ? { background: 'var(--accent-bg)', color: 'var(--gold2)', border: '1px solid var(--accent-border)' }
                    : { background: 'var(--green-bg)', color: 'var(--green)', border: '1px solid var(--green-border)' }
                }
              >
                {t.donateModal.step1}
              </span>
              <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
              <span
                className="px-2.5 py-1 rounded-md font-semibold"
                style={
                  step === 'gateway'
                    ? { background: 'var(--accent-bg)', color: 'var(--gold2)', border: '1px solid var(--accent-border)' }
                    : { background: 'var(--bg-ghost)', color: 'var(--muted)', border: '1px solid var(--border)' }
                }
              >
                {t.donateModal.step2}
              </span>
            </div>

            {/* Body */}
            <div className="relative z-10 p-6 pt-4">
              {subtitle && step === 'amount' && (
                <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>{subtitle}</p>
              )}

              {/* STEP 1: Select Donation Amount */}
              {step === 'amount' && (
                <div className="space-y-4">
                  <div>
                    <label
                      className="block text-[11px] font-semibold uppercase tracking-wider mb-2"
                      style={{ color: 'var(--text2)' }}
                    >
                      {t.donateModal.selectAmountLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {DONATION_AMOUNTS.map((tierAmount) => {
                        const isSelected = !customAmount && selectedAmount === tierAmount;
                        return (
                          <button
                            key={tierAmount}
                            type="button"
                            onClick={() => {
                              setSelectedAmount(tierAmount);
                              setCustomAmount('');
                              setErrorMessage('');
                            }}
                            className="p-3 rounded-xl text-left transition-all cursor-pointer"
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
                                    color: 'var(--text)',
                                  }
                            }
                          >
                            <div className="text-sm font-bold tabular-nums">{formatRwf(tierAmount)}</div>
                            <div className="text-[10px] mt-0.5" style={{ color: 'var(--muted)' }}>
                              {t.donateModal.tiers[tierAmount]}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="donate-custom-amount"
                      className="block text-[10px] uppercase tracking-wider mb-1.5"
                      style={{ color: 'var(--muted)' }}
                    >
                      {t.donateModal.customAmountLabel}
                    </label>
                    <div className="relative">
                      <input
                        id="donate-custom-amount"
                        type="number"
                        min="100"
                        step="100"
                        placeholder={t.donateModal.customAmountPlaceholder}
                        value={customAmount}
                        onChange={(e) => {
                          setCustomAmount(e.target.value);
                          setErrorMessage('');
                        }}
                        className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
                      />
                      {customAmount && (
                        <span
                          className="absolute right-3.5 top-3 text-xs font-semibold tabular-nums"
                          style={{ color: 'var(--gold2)' }}
                        >
                          {formatRwf(parseInt(customAmount, 10) || 0)}
                        </span>
                      )}
                    </div>
                    {customAmount !== '' && effectiveAmount < 100 && (
                      <p className="text-[11px] mt-1.5" style={{ color: 'var(--warn)' }}>
                        {t.donateModal.minAmountError}
                      </p>
                    )}
                  </div>

                  {errorMessage && (
                    <div
                      className="p-2.5 rounded-xl text-xs flex items-center gap-2"
                      style={{
                        background: 'var(--danger-bg)',
                        border: '1px solid var(--danger-border)',
                        color: 'var(--danger)',
                      }}
                    >
                      <AlertCircle size={14} className="flex-shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleProceedToGateway}
                    disabled={effectiveAmount < 100}
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    style={{
                      background: 'linear-gradient(135deg, var(--gold2), var(--gold))',
                      color: 'var(--accent-ink)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <span>{tr('donateModal.proceedWith', { amount: formatRwf(effectiveAmount) })}</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              )}

              {/* STEP 2: Unified MoMo Pay 156833 QR / Manual Proof & Paypack Auto Push */}
              {step === 'gateway' && (
                <div className="space-y-4">
                  {/* Selected Amount Summary Bar */}
                  <div
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl"
                    style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
                  >
                    <div>
                      <span className="text-[10px] uppercase tracking-wider block" style={{ color: 'var(--muted)' }}>
                        {t.donateModal.donationAmountLabel}
                      </span>
                      <span className="text-base font-bold tabular-nums" style={{ color: 'var(--gold2)' }}>
                        {formatRwf(effectiveAmount)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStep('amount');
                        setErrorMessage('');
                      }}
                      className="btn-ghost flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <ArrowLeft size={12} /> {t.donateModal.change}
                    </button>
                  </div>

                  <UnifiedPaymentFlow
                    amount={effectiveAmount}
                    minAmount={100}
                    merchantName={merchantName}
                    purpose={purpose}
                    requestId={requestId}
                    movieId={movieId}
                    gameId={gameId}
                    compact
                    showEmail={false}
                    resetTrigger={`${isOpen}-${step}`}
                    onConfirmed={(tx) => {
                      if (typeof onSuccess === 'function') onSuccess(tx);
                    }}
                    onDone={onClose}
                  />
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
