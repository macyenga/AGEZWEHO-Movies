import { useState, useEffect } from 'react';
import {
  QrCode,
  Zap,
  Smartphone,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  ExternalLink,
  Globe,
  Send,
  Copy,
  Check,
  Mail,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  PAYPACK_CLIENT_CONFIG,
  formatRwf,
  normalizeRwandaPhone,
  isValidRwandaPhone,
  buildWhatsAppConfirmationUrl,
} from '../lib/paypack-client';
import { ABROAD_TRANSFER_APPS, getSocialConfig } from '../lib/social-config';
import { useLanguage } from '../contexts/LanguageContext';
import { useCommunityGate } from '../contexts/CommunityGateContext';
import MomoPayManualPanel from './MomoPayManualPanel';

export default function UnifiedPaymentFlow({
  amount = 1000,
  minAmount = 100,
  merchantName = PAYPACK_CLIENT_CONFIG.merchantName || 'Iradukunda Didier',
  purpose = 'Support Agasobanuye.rw',
  requestId = null,
  movieId = null,
  gameId = null,
  subscriptionPlan = null,
  months = 1,
  defaultPhone = '',
  defaultEmail = '',
  showEmail = false,
  showPayerName = true,
  compact = false,
  showWhatsappButton = true,
  showFooter = true,
  whatsappButtonText = '',
  onSubmitted = null,
  onConfirmed = null,
  onDone = null,
  onStatusChange = null,
  resetTrigger = null,
}) {
  const { t, tr } = useLanguage();
  const { openGroupJoin } = useCommunityGate();

  // Unified tabs: 'manual' (MoMo Pay 156833 & QR) | 'paypack' (Auto Push via Paypack) | 'abroad' (Diaspora & Direct Chat)
  const [paymentMethod, setPaymentMethod] = useState('manual');
  const [phone, setPhone] = useState(defaultPhone);
  const [payerName, setPayerName] = useState('');
  const [email, setEmail] = useState(defaultEmail);
  const [copiedPhone, setCopiedPhone] = useState(false);

  // Paypack states: 'idle' | 'initiating' | 'waiting_pin' | 'completed' | 'manual_needed' | 'failed'
  const [status, setStatus] = useState('idle');
  const [txRef, setTxRef] = useState('');
  const [paypackRef, setPaypackRef] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const socialCfg = getSocialConfig({ merchantName });

  const effectiveAmount = Number.isFinite(Number(amount)) ? Math.round(Number(amount)) : 0;
  const resolvedWhatsappButtonText =
    whatsappButtonText || tr('donateModal.confirmWhatsApp', { merchant: merchantName });

  useEffect(() => {
    if (defaultEmail && !email) setEmail(defaultEmail);
  }, [defaultEmail, email]);

  useEffect(() => {
    setPaymentMethod('manual');
    setStatus('idle');
    setTxRef('');
    setPaypackRef('');
    setErrorMessage('');
    setInfoMessage('');
  }, [resetTrigger]);

  useEffect(() => {
    if (typeof onStatusChange === 'function') {
      onStatusChange({ paymentMethod, status, txRef });
    }
  }, [paymentMethod, status, txRef, onStatusChange]);

  const normalizedPhone = normalizeRwandaPhone(phone);
  const isMtn = /^07[89]/.test(normalizedPhone);
  const isAirtel = /^07[23]/.test(normalizedPhone);

  const resolvedWhatsappUrl = buildWhatsAppConfirmationUrl({
    whatsappLink: PAYPACK_CLIENT_CONFIG.whatsappLink,
    merchantName,
    amount: effectiveAmount,
    phone: normalizedPhone || phone,
    email,
    txRef,
    paypackRef,
    purpose,
  });

  // Poll transaction status while waiting for Paypack PIN approval
  useEffect(() => {
    if (paymentMethod !== 'paypack' || status !== 'waiting_pin' || !txRef) return;

    let attempts = 0;
    const maxAttempts = 36;

    const interval = setInterval(async () => {
      attempts += 1;
      try {
        const res = await fetch(`/api/payments/status?tx_ref=${encodeURIComponent(txRef)}`);
        const data = await res.json();
        if (data?.transaction?.status === 'completed') {
          setStatus('completed');
          if (typeof onConfirmed === 'function') onConfirmed(data.transaction);
          clearInterval(interval);
        } else if (data?.transaction?.status === 'failed') {
          setStatus('failed');
          setErrorMessage('Payment was cancelled or declined on your phone.');
          clearInterval(interval);
        }
      } catch {
        // transient network retry
      }

      if (attempts >= maxAttempts) {
        clearInterval(interval);
        setStatus('manual_needed');
        setInfoMessage(
          `Waiting timed out. If you approved the prompt for "${merchantName}", confirm on WhatsApp below.`
        );
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [paymentMethod, status, txRef, merchantName, onConfirmed]);

  const handlePaypackSubmit = async (e) => {
    e.preventDefault();
    if (effectiveAmount < minAmount) {
      setErrorMessage(`Minimum amount is ${formatRwf(minAmount)}.`);
      return;
    }
    if (!isValidRwandaPhone(phone)) {
      setErrorMessage('Please enter a valid Rwandan MTN (078/079) or Airtel (072/073) number.');
      return;
    }

    setStatus('initiating');
    setErrorMessage('');
    setInfoMessage('');

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token || '';
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/payments/paypack', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          amount: effectiveAmount,
          phone: normalizedPhone,
          name: payerName,
          payer_name: payerName,
          email,
          donor_email: email,
          purpose,
          request_id: requestId,
          movie_id: movieId,
          game_id: gameId,
          subscription_plan: subscriptionPlan,
          months,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to start Paypack payment');
      }

      setTxRef(data.tx_ref || '');
      setPaypackRef(data.reference || '');
      if (typeof onSubmitted === 'function') {
        onSubmitted(data);
      }

      if (data.mode === 'prompt') {
        setStatus('waiting_pin');
        setInfoMessage(
          data.message ||
            `Prompt sent! Check your phone to enter your PIN to pay "${merchantName}" via Paypack.`
        );
      } else {
        setStatus('manual_needed');
        setInfoMessage(data.message || '');
      }
    } catch (err) {
      setStatus('failed');
      setErrorMessage(
        err.message || 'Could not reach Paypack gateway. Confirm directly via WhatsApp below.'
      );
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setErrorMessage('');
    setInfoMessage('');
    setTxRef('');
    setPaypackRef('');
  };

  const phoneInputId = `paypack-phone-${gameId || requestId || subscriptionPlan || 'default'}`;

  return (
    <div data-testid="unified-payment-flow" className="space-y-4">
      {/* Unified Payment Method Switcher */}
      {status === 'idle' && (
        <div
          role="tablist"
          aria-label="Payment method"
          className="grid grid-cols-3 gap-1.5 p-1 rounded-xl"
          style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)' }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={paymentMethod === 'manual'}
            data-testid="payment-tab-manual"
            onClick={() => {
              setPaymentMethod('manual');
              setErrorMessage('');
            }}
            className="py-2 px-1.5 sm:px-2 rounded-lg text-[10px] sm:text-[11px] font-semibold flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            style={
              paymentMethod === 'manual'
                ? { background: 'var(--accent-bg)', color: 'var(--gold2)', border: '1px solid var(--accent-border)' }
                : { background: 'transparent', color: 'var(--muted)', border: '1px solid transparent' }
            }
          >
            <QrCode size={12} className="shrink-0" />
            <span className="sm:hidden">MoMo 156833</span>
            <span className="hidden sm:inline">{t.momoManual.tabManual}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={paymentMethod === 'paypack'}
            data-testid="payment-tab-paypack"
            onClick={() => {
              setPaymentMethod('paypack');
              setErrorMessage('');
            }}
            className="py-2 px-1.5 sm:px-2 rounded-lg text-[10px] sm:text-[11px] font-semibold flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            style={
              paymentMethod === 'paypack'
                ? { background: 'var(--accent-bg)', color: 'var(--gold2)', border: '1px solid var(--accent-border)' }
                : { background: 'transparent', color: 'var(--muted)', border: '1px solid transparent' }
            }
          >
            <Zap size={12} className="shrink-0" />
            <span className="sm:hidden">Auto Push</span>
            <span className="hidden sm:inline">{t.momoManual.tabGateway}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={paymentMethod === 'abroad'}
            data-testid="payment-tab-abroad"
            onClick={() => {
              setPaymentMethod('abroad');
              setErrorMessage('');
            }}
            className="py-2 px-1.5 sm:px-2 rounded-lg text-[10px] sm:text-[11px] font-semibold flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            style={
              paymentMethod === 'abroad'
                ? { background: 'var(--blue-bg)', color: 'var(--blue)', border: '1px solid var(--blue-border)' }
                : { background: 'transparent', color: 'var(--muted)', border: '1px solid transparent' }
            }
          >
            <Globe size={12} className="shrink-0" />
            <span className="sm:hidden">Abroad</span>
            <span className="hidden sm:inline">Abroad / Global</span>
          </button>
        </div>
      )}

      {paymentMethod === 'manual' ? (
        <MomoPayManualPanel
          amount={effectiveAmount}
          minAmount={minAmount}
          merchantName={merchantName}
          purpose={purpose}
          requestId={requestId}
          movieId={movieId}
          gameId={gameId}
          subscriptionPlan={subscriptionPlan}
          months={months}
          defaultPhone={defaultPhone}
          defaultEmail={defaultEmail}
          showEmail={showEmail}
          compact={compact}
          onSubmitted={onSubmitted}
          onConfirmed={onConfirmed}
          onDone={onDone}
        />
      ) : paymentMethod === 'abroad' ? (
        <div
          data-testid="abroad-support-panel"
          className="p-4 sm:p-5 rounded-xl space-y-4"
          style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--blue-border)' }}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--blue)' }}>
              <Globe size={14} />
              <span>Support From Abroad (Diaspora &amp; International)</span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text2)' }}>
              Outside Rwanda? Send support via{' '}
              <strong style={{ color: 'var(--gold2)' }}>{ABROAD_TRANSFER_APPS.join(', ')}</strong> directly to Rwanda MTN Mobile Money, or talk to us directly on Telegram for card/PayPal/Wise help.
            </p>
          </div>

          <div
            className="p-3.5 rounded-xl space-y-2 text-xs"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: 'var(--muted)' }}>Country / Network</span>
              <span className="font-semibold" style={{ color: 'var(--text)' }}>Rwanda · MTN Mobile Money</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: 'var(--muted)' }}>Recipient Name</span>
              <span className="font-semibold" style={{ color: 'var(--gold2)' }}>{merchantName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: 'var(--muted)' }}>MoMo Pay Code</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold tabular-nums" style={{ color: 'var(--gold2)' }}>{socialCfg.momoCode}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(socialCfg.momoCode);
                    setCopiedPhone(true);
                    setTimeout(() => setCopiedPhone(false), 2000);
                  }}
                  className="btn-ghost inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer"
                >
                  {copiedPhone ? <Check size={11} style={{ color: 'var(--green)' }} /> : <Copy size={11} />}
                  <span>{copiedPhone ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: 'var(--muted)' }}>USSD</span>
              <span className="font-mono tabular-nums" style={{ color: 'var(--text)' }}>{socialCfg.momoUssd}</span>
            </div>
          </div>

          <div className={`grid grid-cols-1 ${socialCfg.whatsappUrl ? 'sm:grid-cols-2' : ''} gap-2.5`}>
            <button
              type="button"
              onClick={() =>
                openGroupJoin({
                  id: 'telegram',
                  name: 'Telegram',
                  href: socialCfg.telegramUrl,
                  platform: 'telegram',
                })
              }
              data-testid="abroad-telegram-direct-link"
              className="py-2.5 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90"
              style={{
                background: 'linear-gradient(135deg, #229ED9, #1d4ed8)',
                color: '#ffffff',
              }}
            >
              <Send size={14} />
              <span>Join Telegram Group</span>
            </button>

            {socialCfg.whatsappUrl && (
              <button
                type="button"
                onClick={() =>
                  openGroupJoin({
                    id: 'whatsapp',
                    name: 'WhatsApp',
                    href: socialCfg.whatsappUrl,
                    platform: 'whatsapp',
                  })
                }
                data-testid="abroad-whatsapp-direct-link"
                className="py-2.5 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90"
                style={{
                  background: 'linear-gradient(135deg, #25D366, #128C7E)',
                  color: '#ffffff',
                }}
              >
                <MessageCircle size={14} />
                <span>Join WhatsApp Group</span>
              </button>
            )}
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px]"
            style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--muted)' }}
          >
            <a
              href={`mailto:${socialCfg.contactEmail}`}
              className="inline-flex items-center gap-1.5 hover:underline"
              style={{ color: 'var(--gold2)' }}
            >
              <Mail size={12} />
              <span>{socialCfg.contactEmail}</span>
            </a>
            <span>Mention your email after transfer so we activate Pro/Vault!</span>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {status === 'idle' || status === 'initiating' ? (
            <form onSubmit={handlePaypackSubmit} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor={phoneInputId}
                    className="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
                    style={{ color: 'var(--text2)' }}
                  >
                    <Smartphone size={13} style={{ color: 'var(--gold)' }} /> {t.donateModal.phoneLabel}
                  </label>
                  {isMtn && (
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{ background: 'var(--warn-bg)', color: 'var(--warn)', border: '1px solid var(--warn-border)' }}
                    >
                      MTN MoMo
                    </span>
                  )}
                  {isAirtel && (
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{ background: 'var(--danger-bg)', color: 'var(--danger)', border: '1px solid var(--danger-border)' }}
                    >
                      Airtel Money
                    </span>
                  )}
                </div>

                <input
                  id={phoneInputId}
                  type="tel"
                  required
                  placeholder={t.supportForm.phonePlaceholder}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={status === 'initiating'}
                  className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
                <p className="text-[10px] mt-1.5" style={{ color: 'var(--muted)' }}>
                  {t.donateModal.paypackPromptHelp}{' '}
                  <strong style={{ color: 'var(--gold2)' }}>&quot;{merchantName}&quot;</strong>.
                </p>
              </div>

              {(showPayerName || showEmail) && (
                <div className={`grid grid-cols-1 ${showPayerName && showEmail ? 'sm:grid-cols-2' : ''} gap-2.5`}>
                  {showPayerName && (
                    <input
                      type="text"
                      aria-label={t.supportForm.namePlaceholder}
                      placeholder={t.supportForm.namePlaceholder}
                      value={payerName}
                      onChange={(e) => setPayerName(e.target.value)}
                      className="input-dark w-full rounded-xl px-3.5 py-2 text-xs"
                    />
                  )}
                  {showEmail && (
                    <input
                      type="email"
                      aria-label={t.supportForm.emailPlaceholder}
                      placeholder={t.supportForm.emailPlaceholder}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-dark w-full rounded-xl px-3.5 py-2 text-xs"
                    />
                  )}
                </div>
              )}

              {errorMessage && (
                <div
                  className="p-3 rounded-xl text-xs flex items-start gap-2"
                  style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger)' }}
                >
                  <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={status === 'initiating' || effectiveAmount < minAmount}
                className="w-full py-3.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                style={{
                  background: 'linear-gradient(135deg, var(--gold2), var(--gold))',
                  color: 'var(--accent-ink)',
                  boxShadow: '0 8px 24px rgba(201,168,76,0.28)',
                }}
              >
                {status === 'initiating' ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{t.supportForm.connecting}</span>
                  </>
                ) : (
                  <>
                    <Zap size={16} />
                    <span>{tr('donateModal.payViaPaypack', { amount: formatRwf(effectiveAmount) })}</span>
                  </>
                )}
              </button>
            </form>
          ) : status === 'waiting_pin' ? (
            <div
              className="p-5 rounded-xl text-center space-y-3"
              style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
            >
              <div
                className="w-12 h-12 rounded-full mx-auto flex items-center justify-center animate-pulse"
                style={{ background: 'var(--warn-bg)', border: '1px solid var(--warn-border)' }}
              >
                <Smartphone size={24} style={{ color: 'var(--gold2)' }} />
              </div>
              <h4 className="font-bold text-sm" style={{ color: 'var(--gold2)' }}>{t.supportForm.approveTitle}</h4>
              <p className="text-xs" style={{ color: 'var(--text2)' }}>
                {normalizedPhone || phone} · <strong>{formatRwf(effectiveAmount)}</strong> →{' '}
                <strong>&quot;{merchantName}&quot;</strong>
              </p>
              <div className="flex items-center justify-center gap-2 text-[11px]" style={{ color: 'var(--gold2)' }}>
                <Loader2 size={13} className="animate-spin" />
                <span>{t.donateModal.waitingConfirmation}</span>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost px-3 py-1.5 rounded-lg text-xs cursor-pointer"
              >
                {t.supportForm.changeNumber}
              </button>
            </div>
          ) : status === 'completed' ? (
            <div
              className="p-5 rounded-xl text-center space-y-3"
              style={{ background: 'var(--green-bg)', border: '1px solid var(--green-border)' }}
            >
              <CheckCircle2 size={36} className="mx-auto" style={{ color: 'var(--green)' }} />
              <h4 className="font-bold text-base" style={{ color: 'var(--green)' }}>{t.supportForm.successTitle}</h4>
              <p className="text-xs" style={{ color: 'var(--text2)' }}>
                Murakoze cyane! <strong>{formatRwf(effectiveAmount)}</strong> →{' '}
                <strong>{merchantName}</strong>
              </p>
              {paypackRef && (
                <div
                  className="text-[11px] font-mono px-3 py-1.5 rounded-lg inline-block"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--green)' }}
                >
                  Ref: {paypackRef}
                </div>
              )}
              <div>
                <button
                  type="button"
                  onClick={onDone || handleReset}
                  className="w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  style={{ background: 'var(--green-bg)', border: '1px solid var(--green-border)', color: 'var(--green)' }}
                >
                  {onDone ? t.donateModal.done : t.supportForm.sendAnother}
                </button>
              </div>
            </div>
          ) : (
            <div
              className="p-4 rounded-xl space-y-3"
              style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle size={18} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--warn)' }} />
                <div>
                  <h4 className="text-xs font-bold" style={{ color: 'var(--text)' }}>{t.supportForm.noticeTitle}</h4>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>
                    {infoMessage || errorMessage || resolvedWhatsappButtonText}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs underline cursor-pointer"
                style={{ color: 'var(--gold2)' }}
              >
                {t.supportForm.tryAnotherNumber}
              </button>
            </div>
          )}

          {showWhatsappButton && (
            <div className="pt-3" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <a
                href={resolvedWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer no-underline"
                style={{
                  background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                  color: '#ffffff',
                  boxShadow: '0 6px 20px rgba(37,211,102,0.22)',
                }}
              >
                <MessageCircle size={16} />
                <span>{resolvedWhatsappButtonText}</span>
                <ExternalLink size={12} className="opacity-80" />
              </a>
            </div>
          )}
        </div>
      )}

      {showFooter && (
        <div
          className="pt-3 flex items-center justify-between text-[10px]"
          style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--muted)' }}
        >
          <a
            href="https://payments.paypack.rw"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 transition-colors hover:underline"
            style={{ color: 'var(--muted)' }}
          >
            <span>{t.supportForm.poweredBy} (payments.paypack.rw)</span>
            <ExternalLink size={9} />
          </a>
          <span>{t.supportForm.networks}</span>
        </div>
      )}
    </div>
  );
}
