import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/router';
import Link from 'next/link';
import SEOHead from '../../../components/SEOHead';
import CinematicBackground from '../../../components/CinematicBackground';
import { useAuth } from '../../../contexts/AuthContext';
import { CheckCircle2, XCircle, Clock, Loader2, Home, Film, Gamepad2, Crown, Share2 } from 'lucide-react';

const DONATE_SHARE_TEXT = '🎬 I just supported Agasobanuye.rw — keep the movies FREE, one MoMo tap at a time. Join me:';
const SITE_URL = 'https://agasobanuye.rw';

export default function PaymentReturn() {
  const router = useRouter();
  const { refreshAuthStatus } = useAuth();
  const txRef = Array.isArray(router.query.tx_ref)
    ? router.query.tx_ref[0]
    : (router.query.tx_ref || '');
  const status = router.query.status;
  const reference = router.query.reference;
  const [outcome, setOutcome] = useState('checking'); // checking | success | failed | pending
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!txRef) return;

    let stop = false;
    let count = 0;

    const check = async () => {
      if (stop) return;
      try {
        const res = await fetch(`/api/payments/status?tx_ref=${encodeURIComponent(txRef)}`);
        const data = await res.json().catch(() => ({}));
        if (data.transaction?.status === 'completed') {
          setOutcome('success');
          refreshAuthStatus?.();
          return;
        }
        if (data.transaction?.status === 'failed') {
          setOutcome('failed');
          return;
        }
      } catch {
        // ignore transient errors, keep polling
      }

      count += 1;
      if (count >= 12) {
        setOutcome('pending');
        return;
      }
      setTimeout(check, 3000);
    };

    if (status === 'successful') {
      setOutcome('success');
      refreshAuthStatus?.();
      setTimeout(check, 1200);
    } else if (status === 'failed') {
      setOutcome('failed');
    } else {
      setOutcome('pending');
      check();
    }

    return () => { stop = true; };
  }, [txRef, status, refreshAuthStatus]);

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title="Payment Status"
        description="Payment confirmation for your Agasobanuye.rw donation or Pro membership."
        canonical="https://agasobanuye.rw/payment/return"
        noIndex
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-md mx-auto px-4 sm:px-6 pt-28 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-8 rounded-2xl text-center"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {outcome === 'checking' && (
            <>
              <Loader2 size={42} className="mx-auto mb-4 animate-spin" style={{ color: 'var(--gold)' }} />
              <h1 className="font-cinzel text-lg mb-2" style={{ fontFamily: 'Cinzel,serif', color: 'var(--text)' }}>Confirming payment…</h1>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>Checking MoMo Pay 156833 / Paypack confirmation status. This should take a few seconds.</p>
            </>
          )}

          {outcome === 'success' && (
            <>
              <CheckCircle2 size={48} className="mx-auto mb-4" style={{ color: 'var(--green)' }} />
              <h1 className="font-cinzel text-lg mb-2" style={{ fontFamily: 'Cinzel,serif', color: 'var(--green)' }}>Payment Successful!</h1>
              <p className="text-xs mb-4" style={{ color: 'var(--text2)' }}>
                Your payment was confirmed. Access and vote power have been applied to your account.
              </p>
              {(txRef || reference) && (
                <div
                  className="mb-5 p-3 rounded-xl text-xs break-all"
                  style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)', color: 'var(--text2)' }}
                >
                  {txRef && (
                    <>
                      <span style={{ color: 'var(--muted)' }}>Reference: </span>
                      <span className="font-mono font-semibold" style={{ color: 'var(--gold2)' }}>{txRef}</span>
                      <br />
                    </>
                  )}
                  {reference && (
                    <>
                      <span style={{ color: 'var(--muted)' }}>Gateway: </span>
                      <span className="font-mono font-semibold" style={{ color: 'var(--gold2)' }}>{reference}</span>
                    </>
                  )}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Link href="/" className="btn-primary py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5">
                  <Home size={13} /> Home
                </Link>
                <Link href="/subscribe" className="btn-primary py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5">
                  <Crown size={13} /> Go Pro
                </Link>
                <Link href="/#explore" className="btn-ghost py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5">
                  <Film size={13} /> Movies
                </Link>
                <Link href="/games" className="btn-ghost py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5">
                  <Gamepad2 size={13} /> Vault
                </Link>
              </div>

              <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <div className="section-tag mb-2 flex items-center justify-center gap-1.5">
                  <Share2 size={10} /> Share your support
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${DONATE_SHARE_TEXT} ${SITE_URL}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 rounded-xl text-[10px] font-semibold flex items-center justify-center no-underline"
                    style={{ background: 'var(--green-bg)', border: '1px solid var(--green-border)', color: 'var(--green)' }}
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(SITE_URL)}&text=${encodeURIComponent(DONATE_SHARE_TEXT)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 rounded-xl text-[10px] font-semibold flex items-center justify-center no-underline"
                    style={{ background: 'var(--blue-bg)', border: '1px solid var(--blue-border)', color: 'var(--blue)' }}
                  >
                    Telegram
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(SITE_URL);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className="btn-primary py-2 rounded-xl text-[10px] font-semibold cursor-pointer"
                  >
                    {copiedLink ? 'Copied!' : 'Copy Link'}
                  </button>
                </div>
              </div>
            </>
          )}

          {outcome === 'failed' && (
            <>
              <XCircle size={48} className="mx-auto mb-4" style={{ color: 'var(--danger)' }} />
              <h1 className="font-cinzel text-lg mb-2" style={{ fontFamily: 'Cinzel,serif', color: 'var(--danger)' }}>Payment Failed</h1>
              <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>
                The payment was not completed. You can try again using MTN MoMo or Airtel Money.
              </p>
              <Link href="/" className="btn-primary inline-flex items-center justify-center w-full py-2.5 rounded-xl text-xs font-semibold">
                Back to Home
              </Link>
            </>
          )}

          {outcome === 'pending' && (
            <>
              <Clock size={48} className="mx-auto mb-4" style={{ color: 'var(--warn)' }} />
              <h1 className="font-cinzel text-lg mb-2" style={{ fontFamily: 'Cinzel,serif', color: 'var(--warn)' }}>Payment Still Processing</h1>
              <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>
                We haven&apos;t received confirmation yet. Check your phone for the MoMo prompt, or wait a moment.
              </p>
              <button
                type="button"
                onClick={() => router.reload()}
                className="btn-primary w-full py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Check Again
              </button>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}