import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/router';
import CinematicBackground from './CinematicBackground';
import { useAuth } from '../contexts/AuthContext';
import { useCommunityGate } from '../contexts/CommunityGateContext';
import {
  AUTH_COUNTRY_CODES,
  applyDialCodeToPhone,
  parseAuthIdentifier,
  normalizeAuthPhone,
  isValidAuthEmail,
  getPasswordStrength,
} from '../lib/auth-helpers';
import { SOCIAL_DEFAULTS } from '../lib/social-config';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  Lock,
  Mail,
  Phone,
  Send,
  Shield,
  User,
} from 'lucide-react';

const REMEMBERED_CONTACT_KEY = 'agasobanuye_last_auth_identifier';

const SIGNUP_METHODS = [
  { id: 'phone', label: 'Phone Number' },
  { id: 'email', label: 'Email Address' },
  { id: 'both', label: 'Phone + Email' },
];

export default function AuthPortalShell({ initialMode = 'login' }) {
  const { user, loading: authLoading, login, signup, isAdmin } = useAuth();
  const { openGroupJoin } = useCommunityGate();
  const router = useRouter();

  const redirectPath =
    typeof router.query.redirect === 'string' && router.query.redirect.startsWith('/')
      ? router.query.redirect
      : '/games';

  useEffect(() => {
    if (authLoading) return;
    if (user) {
      router.replace(redirectPath);
    }
  }, [user, authLoading, redirectPath, router]);

  const [mode, setMode] = useState(initialMode === 'signup' ? 'signup' : 'login');
  const [signupMethod, setSignupMethod] = useState('phone');
  const [countryDial, setCountryDial] = useState('+250');

  // Shared & mode-specific form state
  const [identifier, setIdentifier] = useState('');
  const [rememberContact, setRememberContact] = useState(true);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [signupDone, setSignupDone] = useState(false);
  const [studioImgError, setStudioImgError] = useState(false);

  useEffect(() => {
    setMode(initialMode === 'signup' ? 'signup' : 'login');
    setError('');
  }, [initialMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(REMEMBERED_CONTACT_KEY);
      if (saved) setIdentifier(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  const detectedLogin = useMemo(() => parseAuthIdentifier(identifier), [identifier]);
  const isLoginPhone = detectedLogin.kind === 'phone';

  const phoneCheck = useMemo(() => (phone.trim() ? normalizeAuthPhone(phone) : null), [phone]);
  const emailCheck = useMemo(() => (email.trim() ? isValidAuthEmail(email) : null), [email]);
  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const selectedCountry = useMemo(
    () => AUTH_COUNTRY_CODES.find((c) => c.dial === countryDial) || AUTH_COUNTRY_CODES[0],
    [countryDial]
  );

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    if (nextMode === 'signup' && identifier.trim()) {
      if (detectedLogin.kind === 'email' && !email) {
        setEmail(identifier.trim());
        setSignupMethod('email');
      } else if (detectedLogin.kind === 'phone' && !phone) {
        setPhone(identifier.trim());
        setSignupMethod('phone');
      }
    } else if (nextMode === 'login' && !identifier.trim()) {
      const candidate = phone.trim() || email.trim();
      if (candidate) setIdentifier(candidate);
    }
  };

  const handleDialChange = (newDial, target) => {
    setCountryDial(newDial);
    if (target === 'login') {
      setIdentifier((prev) => applyDialCodeToPhone(prev, newDial));
    } else {
      setPhone((prev) => applyDialCodeToPhone(prev, newDial));
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const rawId = identifier.trim();
    if (!rawId || !password) {
      setError('Enter your phone number or email address and your password.');
      return;
    }
    if (!detectedLogin.valid) {
      setError(detectedLogin.error || 'Enter a valid phone number or email address.');
      return;
    }

    setLoading(true);
    try {
      await login(rawId, password);
      if (typeof window !== 'undefined') {
        try {
          if (rememberContact) {
            window.localStorage.setItem(REMEMBERED_CONTACT_KEY, rawId);
          } else {
            window.localStorage.removeItem(REMEMBERED_CONTACT_KEY);
          }
        } catch {
          // ignore storage errors
        }
      }
      router.push(redirectPath);
    } catch (err) {
      setError(err.message || 'Sign in failed. Check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const showPhone = signupMethod === 'phone' || signupMethod === 'both';
    const showEmail = signupMethod === 'email' || signupMethod === 'both';

    const payload = {
      name: name.trim(),
      phone: showPhone ? phone.trim() : '',
      email: showEmail ? email.trim() : '',
      password,
    };

    if (showPhone && !payload.phone) {
      setError('Enter your phone number (e.g. 0788123456 or +1 415...).');
      return;
    }
    if (showPhone && phoneCheck && !phoneCheck.valid) {
      setError(phoneCheck.error);
      return;
    }
    if (showEmail && !payload.email) {
      setError('Enter your email address.');
      return;
    }
    if (showEmail && emailCheck && !emailCheck.valid) {
      setError(emailCheck.error);
      return;
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await signup(payload);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(
            REMEMBERED_CONTACT_KEY,
            payload.phone || payload.email
          );
        } catch {
          // ignore storage errors
        }
      }
      setSignupDone(true);
      setTimeout(() => {
        router.replace(redirectPath);
      }, 450);
    } catch (err) {
      setError(err.message || 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  const strengthColors = {
    empty: 'var(--border)',
    weak: 'var(--danger)',
    fair: 'var(--warn)',
    good: 'var(--blue)',
    strong: 'var(--green)',
  };

  const showPhoneField = signupMethod === 'phone' || signupMethod === 'both';
  const showEmailField = signupMethod === 'email' || signupMethod === 'both';

  return (
    <div className="min-h-screen bg-deep pt-28 md:pt-24 pb-16 px-4 sm:px-6 lg:px-8 flex items-center">
      <CinematicBackground />

      <div className="relative z-10 w-full max-w-[1140px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Column: Architectural Editorial Cinema Showcase */}
          <motion.aside
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            aria-label="Agasobanuye membership highlights"
            className="hidden lg:flex lg:col-span-6 relative rounded-2xl overflow-hidden flex-col justify-between min-h-[620px]"
            style={{
              background: '#0a0d14',
              border: '1px solid var(--border)',
            }}
          >
            {!studioImgError && (
              <img
                src="/images/auth_cinema_studio_1796032438127.jpg"
                alt="Agasobanuye cinema screening lounge and sound mixing studio"
                referrerPolicy="no-referrer"
                onError={() => setStudioImgError(true)}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            )}

            {/* Measured dark contrast scrim ensuring >= 4.5:1 text readability */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(7,9,15,0.52) 0%, rgba(7,9,15,0.68) 48%, rgba(7,9,15,0.95) 100%)',
              }}
            />

            {/* Top Brand Anchor (Quiet Unboxed Text) */}
            <div className="relative z-10 p-8 flex items-center justify-between text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <Film size={16} style={{ color: '#f5d061' }} />
                <span className="font-semibold tracking-wide text-slate-100">
                  Agasobanuye Studio
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-300">Kigali &amp; Diaspora</span>
              </div>
            </div>

            {/* Bottom Editorial Narrative & Numbered Capabilities */}
            <div className="relative z-10 p-8 space-y-6">
              <div className="space-y-3">
                <h2
                  className="font-cinzel font-bold leading-tight text-white"
                  style={{
                    fontFamily: 'Cinzel, serif',
                    fontSize: 'clamp(1.75rem, 2.5vw, 2.35rem)',
                    textWrap: 'balance',
                  }}
                >
                  One account for Rwanda Cinema, Live TV, and Private Vault.
                </h2>
                <p className="text-sm leading-relaxed text-slate-300 max-w-md">
                  Sign in across mobile or desktop using your Rwanda phone number, international dialing code, or email address.
                </p>
              </div>

              <div className="divide-y divide-white/15 border-t border-b border-white/15">
                <div className="py-3.5 flex items-baseline gap-3">
                  <span className="text-xs font-mono tabular-nums shrink-0" style={{ color: '#f5d061' }}>01.</span>
                  <div>
                    <div className="text-sm font-semibold text-white">Rwanda &amp; Global Sign-In</div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Instant normalization for 078/073/072 numbers, diaspora +1/+44/+32 lines, or email.
                    </p>
                  </div>
                </div>
                <div className="py-3.5 flex items-baseline gap-3">
                  <span className="text-xs font-mono tabular-nums shrink-0" style={{ color: '#f5d061' }}>02.</span>
                  <div>
                    <div className="text-sm font-semibold text-white">Synced Watchlist &amp; MoMo 156833</div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Keep saved movies, Private Video Vault approvals, and Pro status tied to your profile.
                    </p>
                  </div>
                </div>
                <div className="py-3.5 flex items-baseline gap-3">
                  <span className="text-xs font-mono tabular-nums shrink-0" style={{ color: '#f5d061' }}>03.</span>
                  <div>
                    <div className="text-sm font-semibold text-white">Subtitles Studio &amp; Live Channels</div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Stream live broadcasts and export multi-language .SRT or .VTT subtitle tracks.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Need direct support abroad or locally?</span>
                <button
                  type="button"
                  data-testid="auth-aside-telegram"
                  onClick={() =>
                    openGroupJoin({
                      id: 'telegram',
                      name: 'Telegram Group',
                      href: SOCIAL_DEFAULTS.telegramUrl,
                      platform: 'telegram',
                    })
                  }
                  className="inline-flex items-center gap-1.5 font-semibold hover:underline whitespace-nowrap cursor-pointer bg-transparent border-0 p-0"
                  style={{ color: '#f5d061' }}
                >
                  <Send size={12} />
                  <span>Join Telegram · MoMo {SOCIAL_DEFAULTS.momoCode}</span>
                </button>
              </div>
            </div>
          </motion.aside>

          {/* Right Column: Clean Interactive Auth Workspace */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            aria-label={mode === 'login' ? 'Sign in form' : 'Create account form'}
            className="lg:col-span-6 rounded-2xl p-6 sm:p-8 lg:p-9 flex flex-col justify-between"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div>
              {/* Top Utility Bar: Quiet Back Link + Seamless Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline whitespace-nowrap"
                  style={{ color: 'var(--muted)' }}
                >
                  <ArrowLeft size={13} />
                  <span>Back to Catalog</span>
                </Link>

                <div
                  role="tablist"
                  aria-label="Account mode"
                  className="inline-flex items-center gap-1 p-1 rounded-xl"
                  style={{
                    background: 'var(--bg-ghost)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    data-testid="auth-mode-login"
                    onClick={() => switchMode('login')}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                    style={
                      mode === 'login'
                        ? {
                            background: 'var(--gold)',
                            color: 'var(--accent-ink)',
                          }
                        : {
                            background: 'transparent',
                            color: 'var(--text2)',
                          }
                    }
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signup'}
                    data-testid="auth-mode-signup"
                    onClick={() => switchMode('signup')}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                    style={
                      mode === 'signup'
                        ? {
                            background: 'var(--gold)',
                            color: 'var(--accent-ink)',
                          }
                        : {
                            background: 'transparent',
                            color: 'var(--text2)',
                          }
                    }
                  >
                    Create Account
                  </button>
                </div>
              </div>

              {/* Dynamic Header */}
              <div className="mb-6">
                <h1
                  className="font-cinzel text-2xl sm:text-[28px] font-bold leading-tight"
                  style={{ fontFamily: 'Cinzel, serif', color: 'var(--gold2)', textWrap: 'balance' }}
                >
                  {mode === 'login' ? 'Welcome back' : 'Create your account'}
                </h1>
                <p className="text-sm mt-1.5" style={{ color: 'var(--muted)' }}>
                  {mode === 'login'
                    ? 'Enter your phone number or email address to continue.'
                    : 'Start with a phone number, an email, or both — signed in immediately.'}
                </p>
              </div>

              {/* Error Alert */}
              {error && (
                <div
                  role="alert"
                  className="mb-5 px-4 py-3 rounded-xl text-xs font-medium"
                  style={{
                    background: 'var(--danger-bg)',
                    border: '1px solid var(--danger-border)',
                    color: 'var(--danger)',
                  }}
                >
                  {error}
                </div>
              )}

              {/* Success Confirmation */}
              {signupDone ? (
                <div className="py-10 text-center space-y-3">
                  <CheckCircle2 size={44} className="mx-auto" style={{ color: 'var(--green)' }} />
                  <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
                    Account created and signed in
                  </h2>
                  <p className="text-sm" style={{ color: 'var(--muted)' }}>
                    Redirecting you now...
                  </p>
                </div>
              ) : mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label
                        htmlFor="login-identifier"
                        className="text-xs font-semibold"
                        style={{ color: 'var(--text2)' }}
                      >
                        Phone number or email
                      </label>
                      <select
                        aria-label="Choose country dialing code"
                        value={countryDial}
                        onChange={(e) => handleDialChange(e.target.value, 'login')}
                        className="text-xs font-medium rounded-lg px-2 py-1 outline-none cursor-pointer tabular-nums"
                        style={{
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          color: 'var(--text)',
                        }}
                      >
                        {AUTH_COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.dial}>
                            {c.code} {c.dial}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="relative">
                      {isLoginPhone ? (
                        <Phone
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2"
                          style={{ color: 'var(--gold2)' }}
                        />
                      ) : (
                        <Mail
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2"
                          style={{ color: 'var(--muted)' }}
                        />
                      )}
                      <input
                        id="login-identifier"
                        type="text"
                        autoComplete="username"
                        inputMode={isLoginPhone ? 'tel' : 'email'}
                        className="w-full pl-10 pr-3.5 py-3 rounded-xl text-sm outline-none transition-colors tabular-nums"
                        style={{
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          color: 'var(--text)',
                        }}
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={`${selectedCountry.placeholder} or name@email.com`}
                      />
                    </div>

                    {/* Clean unboxed inline parsed feedback */}
                    <div
                      data-testid="identifier-detected-badge"
                      className="mt-1.5 text-xs flex items-center gap-1.5 min-h-[18px]"
                      style={{
                        color: identifier.trim()
                          ? detectedLogin.valid
                            ? 'var(--green)'
                            : 'var(--muted)'
                          : 'var(--muted)',
                      }}
                    >
                      {identifier.trim() ? (
                        detectedLogin.valid ? (
                          <>
                            <CheckCircle2 size={12} />
                            <span className="tabular-nums">
                              {isLoginPhone
                                ? `${detectedLogin.isRwanda ? 'Rwanda phone' : 'International phone'} · ${detectedLogin.display}`
                                : `Email · ${detectedLogin.value}`}
                            </span>
                          </>
                        ) : (
                          <span>Enter full phone digits (e.g. 0788123456) or email</span>
                        )
                      ) : (
                        <span>Supports Rwanda 078/073/072 numbers, global codes, or email</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label
                        htmlFor="login-password"
                        className="text-xs font-semibold"
                        style={{ color: 'var(--text2)' }}
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        data-testid="auth-forgot-telegram"
                        onClick={() =>
                          openGroupJoin({
                            id: 'telegram',
                            name: 'Telegram Group',
                            href: SOCIAL_DEFAULTS.telegramUrl,
                            platform: 'telegram',
                          })
                        }
                        className="text-xs font-medium hover:underline cursor-pointer bg-transparent border-0 p-0"
                        style={{ color: 'var(--gold2)' }}
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div className="relative">
                      <Lock
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2"
                        style={{ color: 'var(--muted)' }}
                      />
                      <input
                        id="login-password"
                        type={showPwd ? 'text' : 'password'}
                        autoComplete="current-password"
                        className="w-full pl-10 pr-11 py-3 rounded-xl text-sm outline-none transition-colors"
                        style={{
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          color: 'var(--text)',
                        }}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((prev) => !prev)}
                        aria-label={showPwd ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md cursor-pointer"
                        style={{ color: 'var(--muted)' }}
                      >
                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="remember-contact"
                      className="inline-flex items-center gap-2 text-xs cursor-pointer select-none"
                      style={{ color: 'var(--text2)' }}
                    >
                      <input
                        id="remember-contact"
                        type="checkbox"
                        checked={rememberContact}
                        onChange={(e) => setRememberContact(e.target.checked)}
                        className="rounded accent-amber-500 w-3.5 h-3.5"
                      />
                      <span>Remember my phone or email on this device</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-6 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-opacity disabled:opacity-60 min-h-[46px]"
                    style={{
                      background: 'var(--gold)',
                      color: 'var(--accent-ink)',
                    }}
                  >
                    <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                    {!loading && <ArrowRight size={15} />}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSignupSubmit} className="space-y-4">
                  {/* Method Segmented Control */}
                  <div
                    role="tablist"
                    aria-label="Choose signup contact method"
                    className="grid grid-cols-3 gap-1 p-1 rounded-xl"
                    style={{
                      background: 'var(--bg-ghost)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {SIGNUP_METHODS.map((m) => {
                      const active = signupMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setSignupMethod(m.id);
                            setError('');
                          }}
                          className="py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap truncate"
                          style={
                            active
                              ? {
                                  background: 'var(--accent-bg)',
                                  border: '1px solid var(--accent-border)',
                                  color: 'var(--gold2)',
                                }
                              : {
                                  background: 'transparent',
                                  border: '1px solid transparent',
                                  color: 'var(--muted)',
                                }
                          }
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <label
                      htmlFor="signup-name"
                      className="block text-xs font-semibold mb-1.5"
                      style={{ color: 'var(--text2)' }}
                    >
                      Your name <span className="font-normal opacity-75">(optional)</span>
                    </label>
                    <div className="relative">
                      <User
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2"
                        style={{ color: 'var(--muted)' }}
                      />
                      <input
                        id="signup-name"
                        type="text"
                        autoComplete="name"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm outline-none"
                        style={{
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          color: 'var(--text)',
                        }}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Jean Paul or Kigali Fan"
                      />
                    </div>
                  </div>

                  {showPhoneField && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="signup-phone"
                          className="text-xs font-semibold"
                          style={{ color: 'var(--text2)' }}
                        >
                          Phone number
                        </label>
                        <select
                          aria-label="Country calling code"
                          value={countryDial}
                          onChange={(e) => handleDialChange(e.target.value, 'signup')}
                          className="text-xs font-medium rounded-lg px-2 py-1 outline-none cursor-pointer tabular-nums"
                          style={{
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border)',
                            color: 'var(--text)',
                          }}
                        >
                          {AUTH_COUNTRY_CODES.map((c) => (
                            <option key={c.code} value={c.dial}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="relative">
                        <Phone
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2"
                          style={{ color: 'var(--gold2)' }}
                        />
                        <input
                          id="signup-phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm outline-none tabular-nums"
                          style={{
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border)',
                            color: 'var(--text)',
                          }}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder={selectedCountry.placeholder}
                        />
                      </div>

                      {phoneCheck?.valid && (
                        <div className="mt-1 text-xs flex items-center gap-1.5 tabular-nums" style={{ color: 'var(--green)' }}>
                          <CheckCircle2 size={12} />
                          <span>Ready · {phoneCheck.formatted}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {showEmailField && (
                    <div>
                      <label
                        htmlFor="signup-email"
                        className="block text-xs font-semibold mb-1.5"
                        style={{ color: 'var(--text2)' }}
                      >
                        Email address
                      </label>
                      <div className="relative">
                        <Mail
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2"
                          style={{ color: 'var(--muted)' }}
                        />
                        <input
                          id="signup-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm outline-none"
                          style={{
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border)',
                            color: 'var(--text)',
                          }}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="your@gmail.com"
                        />
                      </div>

                      {emailCheck?.valid && (
                        <div className="mt-1 text-xs flex items-center gap-1.5" style={{ color: 'var(--green)' }}>
                          <CheckCircle2 size={12} />
                          <span>Valid email address</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="signup-password"
                        className="text-xs font-semibold"
                        style={{ color: 'var(--text2)' }}
                      >
                        Password
                      </label>
                      {password && (
                        <span className="text-xs font-semibold" style={{ color: strengthColors[strength.level] }}>
                          {strength.label}
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <Lock
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2"
                        style={{ color: 'var(--muted)' }}
                      />
                      <input
                        id="signup-password"
                        type={showPwd ? 'text' : 'password'}
                        autoComplete="new-password"
                        className="w-full pl-10 pr-11 py-2.5 rounded-xl text-sm outline-none"
                        style={{
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          color: 'var(--text)',
                        }}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((prev) => !prev)}
                        aria-label={showPwd ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md cursor-pointer"
                        style={{ color: 'var(--muted)' }}
                      >
                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 mt-2">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className="h-1 rounded-full transition-colors"
                          style={{
                            background:
                              strength.score >= step ? strengthColors[strength.level] : 'var(--border)',
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-6 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-opacity disabled:opacity-60 min-h-[46px]"
                    style={{
                      background: 'var(--gold)',
                      color: 'var(--accent-ink)',
                    }}
                  >
                    <span>{loading ? 'Creating & signing in...' : 'Create Account & Continue'}</span>
                    {!loading && <ArrowRight size={15} />}
                  </button>
                </form>
              )}

              {isAdmin && (
                <div className="mt-4">
                  <Link
                    href="/admin"
                    className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold"
                    style={{
                      background: 'var(--danger-bg)',
                      border: '1px solid var(--danger-border)',
                      color: 'var(--danger)',
                    }}
                  >
                    <Shield size={13} />
                    <span>Admin Panel</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Quiet Bottom Support & Cross-Route Footer */}
            <div
              className="mt-7 pt-5 flex flex-wrap items-center justify-between gap-2 text-xs"
              style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--muted)' }}
            >
              <span>
                {mode === 'login' ? 'No account yet?' : 'Already registered?'}{' '}
                <button
                  type="button"
                  onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                  className="font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--gold2)' }}
                >
                  {mode === 'login' ? 'Create free account' : 'Sign in instead'}
                </button>
              </span>

              <button
                type="button"
                data-testid="auth-footer-telegram"
                onClick={() =>
                  openGroupJoin({
                    id: 'telegram',
                    name: 'Telegram Group',
                    href: SOCIAL_DEFAULTS.telegramUrl,
                    platform: 'telegram',
                  })
                }
                className="inline-flex items-center gap-1 hover:underline whitespace-nowrap cursor-pointer bg-transparent border-0 p-0"
                style={{ color: 'var(--text2)' }}
              >
                <Send size={11} />
                <span>Support: Telegram Group</span>
              </button>
            </div>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
