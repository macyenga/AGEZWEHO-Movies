import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import SEOHead from '../components/SEOHead';
import CinematicBackground from '../components/CinematicBackground';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, Crown, CheckCircle2, Smartphone } from 'lucide-react';
import SupportUs from '../components/SupportUs';
import UnifiedPaymentFlow from '../components/UnifiedPaymentFlow';
import { getUserContactSummary } from '../lib/auth-helpers';
import { PRO_SUBSCRIPTION_PLANS, formatRwf } from '../lib/paypack-client';

const PRO_BENEFITS = [
  'No ads on the entire site',
  'Full access to Private Premium Videos & Downloads',
  'Faster content loading & priority movie requests',
  'Support Agasobanuye.rw creators & subtitles',
  'Exclusive Pro badge on your profile',
];

export default function Subscribe() {
  const { user, isPro, loading: authLoading, refreshAuthStatus } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState(PRO_SUBSCRIPTION_PLANS[0]);

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title="Pro Membership — Agasobanuye.rw"
        description="Subscribe to Agasobanuye.rw Pro — remove all ads, get free votes, and unlock premium content on Rwanda's home for Agasobanuye entertainment."
        keywords="Agasobanuye.rw Pro, membership Rwanda, remove ads, premium movies, ad-free streaming Rwanda"
        canonical="https://agasobanuye.rw/subscribe"
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-xl mx-auto px-4 sm:px-6 pt-28 md:pt-24 pb-24">
        <motion.div initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:underline"
            style={{ color: 'var(--text2)' }}
          >
            <ArrowLeft size={13} /> Back
          </Link>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
          >
            <Crown size={28} style={{ color: 'var(--gold2)' }} />
          </motion.div>
          <h1
            className="font-cinzel font-bold text-2xl sm:text-3xl mb-3"
            style={{ fontFamily: 'Cinzel,serif', color: 'var(--gold2)' }}
          >
            Pro Membership
          </h1>
          <div className="divider-gold w-20 mx-auto mb-4" />
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text2)' }}>
            Go Pro to remove all ads and unlock private VIP releases on Agasobanuye.rw.
          </p>
        </motion.div>

        {isPro ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 rounded-2xl text-center space-y-4"
            style={{
              background: 'var(--green-bg)',
              border: '1px solid var(--green-border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <CheckCircle2 size={40} style={{ color: 'var(--green)' }} className="mx-auto" />
            <div>
              <h2 className="font-cinzel font-semibold text-lg mb-1.5" style={{ fontFamily: 'Cinzel,serif', color: 'var(--green)' }}>
                You are Pro!
              </h2>
              <p className="text-xs" style={{ color: 'var(--text2)' }}>
                You have an active Pro membership. Enjoy ad-free streaming and Private VIP Vault access.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <Link href="/games" className="btn-primary px-4 py-2 rounded-xl text-xs font-semibold">
                Open Private Vault
              </Link>
              <Link href="/" className="btn-ghost px-4 py-2 rounded-xl text-xs font-semibold">
                Browse Catalog
              </Link>
            </div>
          </motion.div>
        ) : (
          <>
            {/* Benefits */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="p-6 rounded-2xl mb-6"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--accent-border)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <h2 className="font-cinzel font-semibold text-base mb-4" style={{ fontFamily: 'Cinzel,serif', color: 'var(--gold2)' }}>
                Why go Pro?
              </h2>
              <div className="space-y-3">
                {PRO_BENEFITS.map((benefit, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--green)' }} />
                    <span className="text-xs" style={{ color: 'var(--text2)' }}>
                      {benefit}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Plan Duration Selector */}
            <section aria-label="Choose Pro Plan Duration" className="mb-6">
              <h2 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--muted)' }}>
                Choose Your Plan
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {PRO_SUBSCRIPTION_PLANS.map((plan) => {
                  const active = selectedPlan.id === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      data-testid={`pro-plan-${plan.id}`}
                      onClick={() => setSelectedPlan(plan)}
                      aria-pressed={active}
                      className="p-3.5 rounded-xl text-left transition-all cursor-pointer relative flex flex-col justify-between gap-1.5"
                      style={{
                        background: active ? 'var(--accent-bg)' : 'var(--bg-card)',
                        border: `1.5px solid ${active ? 'var(--gold)' : 'var(--border)'}`,
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold" style={{ color: active ? 'var(--gold2)' : 'var(--text)' }}>
                          {plan.label}
                        </span>
                        {plan.badge && (
                          <span
                            className="text-[9px] px-1.5 py-0.5 rounded font-bold uppercase whitespace-nowrap"
                            style={{ background: 'var(--green-bg)', color: 'var(--green)', border: '1px solid var(--green-border)' }}
                          >
                            {plan.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-sm sm:text-base font-extrabold tabular-nums" style={{ color: active ? 'var(--gold2)' : 'var(--text)' }}>
                        {formatRwf(plan.amount)}
                      </div>
                      <div className="text-[10px]" style={{ color: plan.savingsLabel ? 'var(--green)' : 'var(--muted)' }}>
                        {plan.savingsLabel || 'Standard monthly rate'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Pro Account Subscription via MoMo Pay 156833 or Paypack */}
            {authLoading ? (
              <div
                className="p-6 rounded-2xl mb-6 text-center text-xs"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  color: 'var(--muted)',
                }}
              >
                Checking account status…
              </div>
            ) : user ? (
              <>
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-6 rounded-2xl mb-6"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border2)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
                    >
                      <Smartphone size={24} style={{ color: 'var(--gold2)' }} />
                    </div>
                    <div>
                      <h2 className="font-cinzel font-semibold text-lg leading-tight" style={{ fontFamily: 'Cinzel,serif', color: 'var(--gold2)' }}>
                        Activate {selectedPlan.label} Pro
                      </h2>
                      <p className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                        {formatRwf(selectedPlan.amount)} — MoMo Pay ID 156833 (Iradukunda Didier)
                      </p>
                    </div>
                  </div>

                  <UnifiedPaymentFlow
                    amount={selectedPlan.amount}
                    minAmount={selectedPlan.amount}
                    purpose={selectedPlan.purpose}
                    subscriptionPlan="pro"
                    months={selectedPlan.months}
                    defaultEmail={getUserContactSummary(user).email || ''}
                    showEmail
                    onConfirmed={async () => {
                      await refreshAuthStatus?.();
                    }}
                  />
                </motion.div>

                <div className="text-center text-xs" style={{ color: 'var(--muted)' }}>
                  Want to send a general tip without changing your plan?{' '}
                  <Link href="/support" className="font-semibold hover:underline" style={{ color: 'var(--gold2)' }}>
                    Visit Support Us
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div
                  className="p-5 rounded-2xl mb-6 text-center"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--blue-border)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <p className="text-xs mb-3" style={{ color: 'var(--text2)' }}>
                    Sign in to link your {selectedPlan.label} Pro membership ({formatRwf(selectedPlan.amount)}) to your account, or support us below.
                  </p>
                  <Link
                    href="/auth/login?redirect=/subscribe"
                    className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold"
                  >
                    Sign In to Subscribe
                  </Link>
                </div>

                <SupportUs
                  variant="card"
                  title="MoMo Pay 156833 / Support"
                  subtitle="Send a support transfer or donation via MoMo Pay 156833 (QR / USSD) or Paypack to merchant Iradukunda Didier."
                  defaultAmount={selectedPlan.amount}
                  presetAmounts={[2000, 5000, 18000]}
                  purpose={selectedPlan.purpose}
                  defaultEmail=""
                  merchantName="Iradukunda Didier"
                />
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
