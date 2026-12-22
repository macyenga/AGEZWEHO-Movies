import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { isValidRwandaPhone, normalizeRwandaPhone } from '../lib/paypack-client';
import { UPLOADER_MONETIZATION_CONFIG } from '../lib/uploader-earnings';
import { PREMIUM_CONTENT_TYPES, sanitizeHttpUrl } from '../lib/premium-content';
import { classifyPreviewLink } from '../lib/media-preview';
import {
  PRIVATE_DRAFT_STORAGE_KEY,
  PRIVATE_PRICE_PRESETS,
  calculateCreatorUnlockProjection,
  evaluatePrivateReadiness,
  getPrivateOverviewTemplate,
  serializePrivateDraft,
  parsePrivateDraft,
  moveArrayItem,
} from '../lib/private-upload';
import SEOHead from '../components/SEOHead';
import CinematicBackground from '../components/CinematicBackground';
import SmartMediaPlayer from '../components/SmartMediaPlayer';
import { CATEGORY_GROUPS } from '../lib/categories';
import {
  Plus,
  Trash2,
  Save,
  ArrowLeft,
  CheckCircle2,
  Package,
  Lock,
  Loader2,
  AlertTriangle,
  Image as ImageIcon,
  Globe,
  DollarSign,
  Phone,
  FileText,
  Hash,
  Star,
  ChevronDown,
  ChevronUp,
  Wallet,
  ArrowRight,
  Video,
  Eye,
  Sparkles,
  RotateCcw,
  ShieldCheck,
  Check,
  Circle,
  Unlock,
} from 'lucide-react';

const PLATFORMS = [
  { name: 'Direct MP4', color: '#22c55e' },
  { name: 'Google Drive', color: '#4285F4' },
  { name: 'Mega.nz', color: '#D9272E' },
  { name: 'MediaFire', color: '#1B82E4' },
  { name: 'Dropbox', color: '#0061FF' },
  { name: 'OneDrive', color: '#0078D4' },
  { name: 'Custom Mirror', color: '#c9a84c' },
];

const EMPTY = {
  title: '',
  type: 'Video',
  category: '',
  version: '',
  rating: '',
  cover_url: '',
  video_url: '',
  overview: '',
  premium: true,
  price: 1000,
  uploader_momo_number: '',
};

const validateUrl = (u) => !u || Boolean(sanitizeHttpUrl(u));
const validateMomo = (n) => !n || isValidRwandaPhone(normalizeRwandaPhone(n));

export default function SubmitGame() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const isRw = language === 'rw';

  const [form, setForm] = useState(EMPTY);
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submittedTitle, setSubmittedTitle] = useState('');
  const [submittedPrice, setSubmittedPrice] = useState(0);
  const [errors, setErrors] = useState({});
  const [catOpen, setCatOpen] = useState(false);
  const [previewVideoOpen, setPreviewVideoOpen] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  // Hydrate saved localStorage draft on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const restored = parsePrivateDraft(window.localStorage.getItem(PRIVATE_DRAFT_STORAGE_KEY));
      if (restored) {
        setForm((prev) => ({ ...prev, ...restored.form }));
        setLinks(restored.links);
        setDraftRestored(true);
      }
    } catch {
      // Ignore storage access errors
    }
    setDraftHydrated(true);
  }, []);

  // Auto-save draft while editing
  useEffect(() => {
    if (!draftHydrated || success || typeof window === 'undefined') return;
    try {
      const serialized = serializePrivateDraft({ form, links });
      if (serialized) {
        window.localStorage.setItem(PRIVATE_DRAFT_STORAGE_KEY, serialized);
      } else {
        window.localStorage.removeItem(PRIVATE_DRAFT_STORAGE_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }, [form, links, draftHydrated, success]);

  const clearDraft = () => {
    setForm(EMPTY);
    setLinks([]);
    setErrors({});
    setPreviewVideoOpen(false);
    setCoverFailed(false);
    setDraftRestored(false);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(PRIVATE_DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  };

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '', submit: '' }));
    if (k === 'cover_url') setCoverFailed(false);
  };

  const addLink = () => setLinks((l) => [...l, { label: '', info: '', url: '' }]);
  const setLink = (i, k, v) => setLinks((l) => l.map((x, idx) => (idx === i ? { ...x, [k]: v } : x)));
  const removeLink = (i) => setLinks((l) => l.filter((_, idx) => idx !== i));
  const moveLink = (from, to) => setLinks((l) => moveArrayItem(l, from, to));
  const applyPlatform = (i, p) =>
    setLinks((l) => l.map((x, idx) => (idx === i ? { ...x, label: p.name, color: p.color } : x)));

  const videoAnalysis = useMemo(() => {
    const trimmed = form.video_url.trim();
    if (!trimmed) return null;
    if (!sanitizeHttpUrl(trimmed)) return { valid: false, label: 'Must start with https:// or http://' };
    const classified = classifyPreviewLink(trimmed, 'Private Video Preview');
    return {
      valid: true,
      playable: classified.playable,
      label: classified.playable ? `${classified.label} detected — ready to preview inline` : 'External video URL verified',
    };
  }, [form.video_url]);

  const readiness = useMemo(() => evaluatePrivateReadiness(form, links), [form, links]);
  const projection = useMemo(
    () => calculateCreatorUnlockProjection(form.price, form.premium),
    [form.price, form.premium]
  );

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = isRw ? 'Izina rirakenewe' : 'Title is required';
    if (!form.category) errs.category = isRw ? 'Hitamo icyiciro' : 'Category is required';
    if (form.cover_url.trim() && !validateUrl(form.cover_url)) {
      errs.cover_url = 'Cover URL must start with http:// or https://';
    }
    if (form.video_url.trim() && !validateUrl(form.video_url)) {
      errs.video_url = 'Video URL must start with http:// or https://';
    }
    links.forEach((l, i) => {
      if (l.url && !validateUrl(l.url)) errs[`link_${i}`] = 'Must start with http:// or https://';
    });
    const validLinksCount = links.filter((l) => l.url?.trim() && validateUrl(l.url)).length;
    if (!form.video_url.trim() && validLinksCount === 0) {
      errs.submit = isRw
        ? 'Shyiramo link ya video cyangwa byibura link imwe ya download.'
        : 'Please attach a Private Video URL or at least one valid Download/Resource Link.';
    }
    if (form.uploader_momo_number && !validateMomo(form.uploader_momo_number)) {
      errs.uploader_momo_number = 'Invalid MoMo format (e.g. 0788123456)';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      const finalPrice = form.premium ? Math.max(50, parseInt(form.price, 10) || 50) : 0;
      const res = await fetch('/api/games/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...form,
          uploader_momo_number: form.uploader_momo_number.trim()
            ? normalizeRwandaPhone(form.uploader_momo_number)
            : '',
          price: finalPrice,
          links: links.filter((l) => l.url?.trim()),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      setSubmittedTitle(form.title.trim());
      setSubmittedPrice(finalPrice);
      setSuccess(true);
      setForm(EMPTY);
      setLinks([]);
      setPreviewVideoOpen(false);
      setDraftRestored(false);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(PRIVATE_DRAFT_STORAGE_KEY);
        } catch {
          // Ignore storage errors
        }
      }
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    const shareProjection = calculateCreatorUnlockProjection(submittedPrice, submittedPrice > 0);
    return (
      <div className="min-h-screen bg-deep flex items-center justify-center px-4 py-24">
        <CinematicBackground />
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 w-full max-w-lg rounded-2xl p-6 sm:p-8 text-center space-y-5"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--accent-border)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <CheckCircle2 size={52} className="mx-auto" style={{ color: 'var(--green)' }} />
          <div className="space-y-1.5">
            <h2 className="font-cinzel text-2xl font-bold" style={{ fontFamily: 'Cinzel,serif', color: 'var(--gold2)' }}>
              {isRw ? 'Byajyanywe mu Bugenzuzi!' : 'Submitted for Review'}
            </h2>
            <p className="text-sm" style={{ color: 'var(--text2)' }}>
              <strong style={{ color: 'var(--text)' }}>{submittedTitle || 'Your private release'}</strong> is queued for admin approval and hidden until approved.
            </p>
            {submittedPrice > 0 && (
              <p className="text-xs font-semibold tabular-nums" style={{ color: 'var(--green)' }}>
                You earn {shareProjection.perUnlockRwf.toLocaleString()} RWF (70%) on every {submittedPrice.toLocaleString()} RWF unlock.
              </p>
            )}
          </div>

          <div className="text-left p-4 rounded-xl space-y-2 text-xs" style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)' }}>
            <div className="font-semibold uppercase tracking-wider" style={{ color: 'var(--gold2)' }}>
              What Happens Next
            </div>
            <p style={{ color: 'var(--text2)' }}>01. Admin verifies your private video URL or mirror links.</p>
            <p style={{ color: 'var(--text2)' }}>02. Once approved, it goes live inside the paid Private Vault.</p>
            <p style={{ color: 'var(--text2)' }}>03. Track unlocks and request MoMo payouts from your Creator Wallet.</p>
          </div>

          <div className="flex gap-2.5 justify-center flex-wrap">
            <Link href="/earnings" className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold">
              <Wallet size={14} /> Track in Creator Wallet
            </Link>
            <Link href="/games" className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold">
              <Package size={14} /> Open Private Vault
            </Link>
            <button
              type="button"
              onClick={() => setSuccess(false)}
              className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Plus size={14} /> Add Another
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title="Add Private Content & Video"
        description="Submit private videos, series, courses, games, or exclusive files to the Agasobanuye.rw paid-member vault and keep 70% of every unlock."
        canonical="https://agasobanuye.rw/submit-game"
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 md:pt-24 pb-24">
        {/* Top Navigation */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <Link href="/games" className="inline-flex items-center gap-1.5 text-xs hover:opacity-80 transition-opacity" style={{ color: 'var(--muted)' }}>
            <ArrowLeft size={13} /> Back to Private Vault
          </Link>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <Link href="/submit" className="font-medium hover:underline" style={{ color: 'var(--gold2)' }}>
              Upload Public Movie
            </Link>
            <Link href="/earnings" className="font-medium hover:underline" style={{ color: 'var(--text2)' }}>
              Creator Wallet
            </Link>
          </div>
        </div>

        {/* Studio Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 mb-6" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-start gap-3.5 max-w-2xl">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
            >
              <Video size={22} style={{ color: 'var(--gold2)' }} />
            </div>
            <div>
              <h1
                className="font-cinzel font-bold text-xl sm:text-3xl tracking-tight"
                style={{ fontFamily: 'Cinzel,serif', color: 'var(--text)' }}
              >
                Add Private Content &amp; Video
              </h1>
              <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: 'var(--text2)' }}>
                Publish exclusive videos, courses, series, games, or resource packs inside the locked Private Vault. Keep{' '}
                <strong style={{ color: 'var(--green)' }}>70%</strong> of every paid unlock.
              </p>
            </div>
          </div>

          {!user && (
            <Link
              href="/auth/login?redirect=/submit-game"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold shrink-0"
              style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }}
            >
              <Lock size={12} />
              <span>Sign in to link payouts</span>
            </Link>
          )}
        </div>

        {/* Draft Restored Banner */}
        {draftRestored && (
          <div
            data-testid="private-draft-banner"
            className="mb-5 px-4 py-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ background: 'var(--blue-bg)', border: '1px solid var(--blue-border)', color: 'var(--text)' }}
          >
            <span>
              {isRw ? 'Draft yari ibitswe yasubijweho.' : 'Saved draft restored automatically so you can continue where you left off.'}
            </span>
            <button
              type="button"
              onClick={clearDraft}
              className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
              style={{ color: 'var(--blue)' }}
            >
              <RotateCcw size={12} /> Clear Draft
            </button>
          </div>
        )}

        {/* Main 2-Column Studio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 xl:col-span-8 space-y-5 p-5 sm:p-6 rounded-2xl"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            {/* Title */}
            <div>
              <label htmlFor="sub-title" className="block text-[11px] font-semibold mb-1.5 tracking-[1.2px] uppercase" style={{ color: 'var(--text2)' }}>
                Title <span style={{ color: 'var(--danger)' }}>*</span>
                <span className="ml-2 text-[10px] normal-case tracking-normal tabular-nums" style={{ color: 'var(--muted)' }}>
                  {form.title.length}/100
                </span>
              </label>
              <input
                id="sub-title"
                className={`input-dark w-full px-3.5 py-2.5 rounded-xl text-sm ${errors.title ? 'border-red-500/40' : ''}`}
                value={form.title}
                onChange={(e) => {
                  if (e.target.value.length <= 100) set('title', e.target.value);
                }}
                placeholder="e.g. VIP Backstage Dubbing Session, Exclusive Course..."
              />
              {errors.title && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.title}</p>}
            </div>

            {/* Content Type + Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="sub-type" className="block text-[11px] font-semibold mb-1.5 tracking-[1.2px] uppercase" style={{ color: 'var(--text2)' }}>
                  Content Type
                </label>
                <select
                  id="sub-type"
                  className="input-dark w-full px-3.5 py-2.5 rounded-xl text-sm cursor-pointer"
                  value={form.type}
                  onChange={(e) => set('type', e.target.value)}
                >
                  {PREMIUM_CONTENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <label className="block text-[11px] font-semibold mb-1.5 tracking-[1.2px] uppercase" style={{ color: 'var(--text2)' }}>
                  Category <span style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <button
                  type="button"
                  data-testid="private-category-toggle"
                  onClick={() => setCatOpen((o) => !o)}
                  className={`input-dark w-full px-3.5 py-2.5 rounded-xl text-sm text-left flex items-center justify-between cursor-pointer ${
                    errors.category ? 'border-red-500/40' : ''
                  }`}
                  style={{ color: form.category ? 'var(--text)' : 'var(--muted)' }}
                >
                  <span className="truncate">{form.category || 'Select category...'}</span>
                  <ChevronDown size={14} style={{ color: 'var(--muted)' }} />
                </button>
                {errors.category && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.category}</p>}
                <AnimatePresence>
                  {catOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="absolute top-full left-0 right-0 z-50 mt-1 rounded-xl overflow-hidden max-h-64 overflow-y-auto"
                      style={{
                        background: 'var(--bg-dropdown)',
                        border: '1px solid var(--border2)',
                        boxShadow: 'var(--shadow-card)',
                        backdropFilter: 'blur(20px)',
                      }}
                    >
                      {CATEGORY_GROUPS.map((group) => (
                        <div key={group.label}>
                          <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--muted)', background: 'var(--bg-ghost)' }}>
                            {group.label}
                          </div>
                          {group.items.map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => {
                                set('category', item);
                                setCatOpen(false);
                              }}
                              className="w-full text-left px-3 py-2 text-xs hover:bg-[var(--bg-ghost-hover)] cursor-pointer"
                              style={{ color: form.category === item ? 'var(--gold2)' : 'var(--text)' }}
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Quality/Version + Rating */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="sub-version" className="block text-[11px] font-semibold mb-1.5 tracking-[1.2px] uppercase" style={{ color: 'var(--text2)' }}>
                  <Hash size={10} className="inline mr-1" />Quality / Version
                </label>
                <input
                  id="sub-version"
                  className="input-dark w-full px-3.5 py-2 rounded-xl text-sm"
                  value={form.version}
                  onChange={(e) => set('version', e.target.value)}
                  placeholder="e.g. 1080p HD, 4K, or v2.1"
                />
              </div>
              <div>
                <label htmlFor="sub-rating" className="block text-[11px] font-semibold mb-1.5 tracking-[1.2px] uppercase" style={{ color: 'var(--text2)' }}>
                  <Star size={10} className="inline mr-1" />Rating (optional)
                </label>
                <input
                  id="sub-rating"
                  className="input-dark w-full px-3.5 py-2 rounded-xl text-sm"
                  value={form.rating}
                  onChange={(e) => set('rating', e.target.value)}
                  placeholder="4.9"
                />
              </div>
            </div>

            {/* Private Video Stream URL + Inline Tester */}
            <div className="p-4 rounded-xl space-y-2.5" style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label htmlFor="sub-video-url" className="text-[11px] font-semibold tracking-[1.2px] uppercase" style={{ color: 'var(--gold2)' }}>
                  <Video size={12} className="inline mr-1.5" />Private Video URL
                </label>
                {videoAnalysis?.valid && (
                  <button
                    type="button"
                    data-testid="private-test-video-btn"
                    onClick={() => setPreviewVideoOpen((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer"
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--accent-border)',
                      color: 'var(--gold2)',
                    }}
                  >
                    <Eye size={11} />
                    <span>{previewVideoOpen ? 'Hide Preview' : 'Test Video'}</span>
                  </button>
                )}
              </div>

              <input
                id="sub-video-url"
                className={`input-dark w-full px-3.5 py-2 rounded-xl text-sm ${errors.video_url ? 'border-red-500/40' : ''}`}
                value={form.video_url}
                onChange={(e) => set('video_url', e.target.value)}
                placeholder="https://... (.mp4, YouTube unlisted, Vimeo, Google Drive, Archive.org)"
              />

              {errors.video_url ? (
                <p className="text-xs" style={{ color: 'var(--danger)' }}>{errors.video_url}</p>
              ) : videoAnalysis ? (
                <p className="text-[11px]" style={{ color: videoAnalysis.valid ? 'var(--green)' : 'var(--danger)' }}>
                  {videoAnalysis.label}
                </p>
              ) : (
                <p className="text-[11px]" style={{ color: 'var(--text2)' }}>
                  Protected inside the Private Vault — hidden until payment and admin approval.
                </p>
              )}

              {previewVideoOpen && videoAnalysis?.valid && (
                <div className="pt-2">
                  <SmartMediaPlayer
                    compact
                    autoPlayMuted={false}
                    movie={{
                      title: form.title || 'Private Video Preview',
                      watch_links: [{ label: 'Preview Stream', url: form.video_url.trim() }],
                    }}
                    onClose={() => setPreviewVideoOpen(false)}
                  />
                </div>
              )}
            </div>

            {/* Cover Image */}
            <div>
              <label htmlFor="sub-cover-url" className="block text-[11px] font-semibold mb-1.5 tracking-[1.2px] uppercase" style={{ color: 'var(--text2)' }}>
                <ImageIcon size={10} className="inline mr-1" />Cover Image URL
              </label>
              <input
                id="sub-cover-url"
                className={`input-dark w-full px-3.5 py-2 rounded-xl text-sm ${errors.cover_url ? 'border-red-500/40' : ''}`}
                value={form.cover_url}
                onChange={(e) => set('cover_url', e.target.value)}
                placeholder="https://images.unsplash.com/..."
              />
              {errors.cover_url && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.cover_url}</p>}
            </div>

            {/* Description with 1-Click Template */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                <label htmlFor="sub-overview" className="text-[11px] font-semibold tracking-[1.2px] uppercase" style={{ color: 'var(--text2)' }}>
                  <FileText size={10} className="inline mr-1" />Description
                  <span className="ml-2 text-[10px] normal-case tracking-normal tabular-nums" style={{ color: 'var(--muted)' }}>
                    {form.overview.length}/500
                  </span>
                </label>
                <button
                  type="button"
                  data-testid="private-use-template-btn"
                  onClick={() => set('overview', getPrivateOverviewTemplate(form.type))}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer hover:underline"
                  style={{ color: 'var(--gold2)' }}
                >
                  <Sparkles size={11} />
                  <span>Use {form.type} Template</span>
                </button>
              </div>
              <textarea
                id="sub-overview"
                className="input-dark w-full px-3.5 py-2.5 rounded-xl text-sm resize-none"
                rows={3}
                value={form.overview}
                onChange={(e) => {
                  if (e.target.value.length <= 500) set('overview', e.target.value);
                }}
                placeholder="Describe what paid members receive in this private release..."
              />
            </div>

            {/* Access Tier & Quick Price Presets */}
            <div className="p-4 rounded-xl space-y-3" style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)' }}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {form.premium ? <Lock size={16} style={{ color: 'var(--gold2)' }} /> : <Unlock size={16} style={{ color: 'var(--green)' }} />}
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
                      {form.premium ? 'Paid Item Unlock' : 'Free Vault Release'}
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--muted)' }}>
                      {form.premium ? 'Members pay per unlock or use Pro pass' : 'Free for approved vault members'}
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.premium}
                    onChange={(e) => set('premium', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div
                    className="w-10 h-5 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"
                    style={{ background: form.premium ? 'var(--gold)' : 'var(--bg4)' }}
                  />
                </label>
              </div>

              {form.premium && (
                <div className="space-y-2.5 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PRIVATE_PRICE_PRESETS.map((preset) => {
                      const active = Number(form.price) === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          data-testid={`private-price-preset-${preset}`}
                          onClick={() => set('price', preset)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums cursor-pointer"
                          style={
                            active
                              ? { background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }
                              : { background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text2)' }
                          }
                        >
                          {preset.toLocaleString()} RWF
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign size={14} style={{ color: 'var(--gold2)' }} />
                    <label htmlFor="sub-price" className="sr-only">
                      Unlock Price (RWF)
                    </label>
                    <input
                      id="sub-price"
                      type="number"
                      min="50"
                      step="50"
                      className="input-dark w-full max-w-[180px] px-3 py-1.5 rounded-lg text-sm tabular-nums"
                      value={form.price}
                      onChange={(e) => set('price', parseInt(e.target.value, 10) || 50)}
                    />
                    <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--green)' }}>
                      You earn {projection.perUnlockRwf.toLocaleString()} RWF / unlock (70%)
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* MoMo Payout Number */}
            <div className="p-4 rounded-xl" style={{ background: 'var(--green-bg)', border: '1px solid var(--green-border)' }}>
              <label htmlFor="sub-momo" className="block text-[11px] font-semibold mb-1.5 tracking-[1.2px] uppercase" style={{ color: 'var(--green)' }}>
                <Phone size={11} className="inline mr-1" />Your MoMo Number (Creator Payouts)
              </label>
              <input
                id="sub-momo"
                className={`input-dark w-full px-3.5 py-2 rounded-xl text-sm ${errors.uploader_momo_number ? 'border-red-500/40' : ''}`}
                value={form.uploader_momo_number}
                onChange={(e) => set('uploader_momo_number', e.target.value)}
                placeholder="e.g. 0788123456"
              />
              {errors.uploader_momo_number ? (
                <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.uploader_momo_number}</p>
              ) : (
                <p className="text-[11px] mt-1.5" style={{ color: 'var(--text2)' }}>
                  Used to disburse your 70% share (withdrawals start at {UPLOADER_MONETIZATION_CONFIG.minPayoutRwf.toLocaleString()} RWF).
                </p>
              )}
            </div>

            {/* Download & Mirror Links with Reordering */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold tracking-[1.2px] uppercase" style={{ color: 'var(--text2)' }}>
                  <Globe size={11} className="inline mr-1" />Download &amp; Mirror Links ({links.length})
                </span>
                <button
                  type="button"
                  data-testid="private-add-link-btn"
                  onClick={addLink}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }}
                >
                  <Plus size={12} /> Add Mirror
                </button>
              </div>

              {links.map((link, i) => (
                <div
                  key={i}
                  className="mb-3 p-3.5 rounded-xl space-y-2.5"
                  style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)' }}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex flex-wrap gap-1.5">
                      {PLATFORMS.map((p) => (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => applyPlatform(i, p)}
                          className="text-[11px] px-2 py-0.5 rounded-md cursor-pointer"
                          style={{
                            background: link.label === p.name ? 'var(--accent-bg)' : 'var(--bg-card)',
                            border: `1px solid ${link.label === p.name ? 'var(--accent-border)' : 'var(--border)'}`,
                            color: link.label === p.name ? 'var(--gold2)' : 'var(--text2)',
                          }}
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={i === 0}
                        onClick={() => moveLink(i, i - 1)}
                        aria-label={`Move link ${i + 1} up`}
                        className="p-1 rounded-md cursor-pointer disabled:opacity-30"
                        style={{ color: 'var(--text2)' }}
                      >
                        <ChevronUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={i === links.length - 1}
                        onClick={() => moveLink(i, i + 1)}
                        aria-label={`Move link ${i + 1} down`}
                        className="p-1 rounded-md cursor-pointer disabled:opacity-30"
                        style={{ color: 'var(--text2)' }}
                      >
                        <ChevronDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeLink(i)}
                        aria-label={`Remove link ${i + 1}`}
                        className="p-1 rounded-md hover:bg-red-500/10 cursor-pointer"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <input
                    className="input-dark w-full px-2.5 py-1.5 rounded-lg text-xs"
                    value={link.info || ''}
                    onChange={(e) => setLink(i, 'info', e.target.value)}
                    placeholder="File details (e.g. 1080p MP4 · 1.2 GB · Part 1)"
                  />

                  <div className="flex gap-2 items-center flex-wrap">
                    <input
                      className="input-dark flex-1 min-w-[90px] px-2.5 py-1.5 rounded-lg text-xs"
                      value={link.label}
                      onChange={(e) => setLink(i, 'label', e.target.value)}
                      placeholder="Label"
                    />
                    <input
                      className={`input-dark flex-[2] min-w-[140px] px-2.5 py-1.5 rounded-lg text-xs ${errors[`link_${i}`] ? 'border-red-500/40' : ''}`}
                      value={link.url}
                      onChange={(e) => {
                        setLink(i, 'url', e.target.value);
                        setErrors((er) => ({ ...er, [`link_${i}`]: '', submit: '' }));
                      }}
                      placeholder="https://..."
                    />
                  </div>
                  {errors[`link_${i}`] && <p className="text-[11px]" style={{ color: 'var(--danger)' }}>{errors[`link_${i}`]}</p>}
                </div>
              ))}

              {links.length === 0 && (
                <div
                  className="text-center py-3 rounded-xl text-xs"
                  style={{ color: 'var(--muted)', border: '1px dashed var(--border2)' }}
                >
                  Optional if you attached a Private Video URL above
                </div>
              )}
            </div>

            {errors.submit && (
              <div
                className="flex items-center gap-2 p-3 rounded-xl text-xs"
                style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger)' }}
              >
                <AlertTriangle size={14} className="shrink-0" />
                <span>{errors.submit}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              data-testid="private-submit-btn"
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold cursor-pointer transition-opacity disabled:opacity-60"
              style={{
                background: 'linear-gradient(135deg, var(--gold2), var(--gold))',
                color: 'var(--accent-ink)',
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Submitting for Review...</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>Submit Private Content</span>
                </>
              )}
            </button>
          </form>

          {/* Right Sticky Studio Rail: Live Vault Preview + Readiness + Earnings Calculator */}
          <aside className="lg:col-span-5 xl:col-span-4 space-y-4 lg:sticky lg:top-24">
            {/* Live Vault Card Preview */}
            <div
              data-testid="private-live-preview-card"
              className="rounded-2xl overflow-hidden"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--accent-border)', boxShadow: 'var(--shadow-card)' }}
            >
              <div className="px-4 py-2.5 flex items-center justify-between text-[11px] font-semibold" style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--gold2)' }}>
                <span>Live Vault Card Preview</span>
                <span>{form.premium ? `${Number(form.price || 0).toLocaleString()} RWF` : 'Free'}</span>
              </div>
              <div className="p-4 flex gap-3.5 items-start">
                <div
                  className="w-20 aspect-[2/3] rounded-xl overflow-hidden shrink-0 flex items-center justify-center"
                  style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)' }}
                >
                  {form.cover_url.trim() && validateUrl(form.cover_url) && !coverFailed ? (
                    <img
                      src={form.cover_url}
                      alt="Cover preview"
                      className="w-full h-full object-cover"
                      onError={() => setCoverFailed(true)}
                    />
                  ) : (
                    <Video size={22} style={{ color: 'var(--muted)' }} />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--gold2)' }}>
                    {form.type}{form.category ? ` · ${form.category}` : ''}
                  </div>
                  <h3 className="font-cinzel text-sm font-bold leading-snug line-clamp-2" style={{ fontFamily: 'Cinzel, serif', color: 'var(--text)' }}>
                    {form.title.trim() || 'Your Private Release Title'}
                  </h3>
                  <p className="text-[11px] line-clamp-2 leading-relaxed" style={{ color: 'var(--muted)' }}>
                    {form.overview.trim() || 'Add a short description to tell paid members what they unlock.'}
                  </p>
                  <div className="pt-1 flex items-center gap-2 text-[10px] tabular-nums" style={{ color: 'var(--text2)' }}>
                    {form.version && <span>{form.version}</span>}
                    {videoAnalysis?.valid && <span style={{ color: 'var(--green)' }}>Stream ready</span>}
                    {readiness.validLinksCount > 0 && <span>{readiness.validLinksCount} mirror{readiness.validLinksCount === 1 ? '' : 's'}</span>}
                  </div>
                </div>
              </div>
            </div>

            {/* Readiness Meter */}
            <div
              data-testid="private-readiness-card"
              className="rounded-2xl p-4 space-y-3"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--text)' }}>
                  <ShieldCheck size={14} style={{ color: readiness.readyToSubmit ? 'var(--green)' : 'var(--gold2)' }} />
                  Submission Readiness
                </span>
                <span className="font-bold tabular-nums" style={{ color: readiness.readyToSubmit ? 'var(--green)' : 'var(--gold2)' }}>
                  {readiness.score}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: 'var(--bg-ghost)' }}>
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(4, readiness.score)}%`,
                    background: readiness.readyToSubmit ? 'var(--green)' : 'var(--gold2)',
                  }}
                />
              </div>
              <ul className="space-y-1.5 text-[11px]">
                {readiness.checks.map((c) => (
                  <li key={c.id} className="flex items-center gap-2" style={{ color: c.ok ? 'var(--text)' : 'var(--muted)' }}>
                    {c.ok ? (
                      <Check size={12} style={{ color: 'var(--green)' }} className="shrink-0" />
                    ) : (
                      <Circle size={10} style={{ color: 'var(--dim)' }} className="shrink-0" />
                    )}
                    <span className="flex-1 truncate">{c.label}</span>
                    {c.required && !c.ok && (
                      <span className="text-[10px] font-semibold" style={{ color: 'var(--warn)' }}>Required</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* 70% Creator Earnings Calculator */}
            <div
              data-testid="private-earnings-calculator"
              className="rounded-2xl p-4 space-y-3"
              style={{ background: 'var(--green-bg)', border: '1px solid var(--green-border)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--green)' }}>
                  <Wallet size={14} /> 70% Revenue Projection
                </span>
                <span className="text-[11px] font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                  {projection.perUnlockRwf.toLocaleString()} RWF/unlock
                </span>
              </div>

              {form.premium ? (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                    {[
                      { label: '10 unlocks', val: projection.projected10 },
                      { label: '50 unlocks', val: projection.projected50 },
                      { label: '100 unlocks', val: projection.projected100 },
                    ].map((row) => (
                      <div key={row.label} className="rounded-lg py-2 px-1.5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                        <div className="text-xs font-bold" style={{ color: 'var(--green)' }}>
                          {row.val.toLocaleString()}
                        </div>
                        <div className="text-[10px]" style={{ color: 'var(--muted)' }}>
                          {row.label}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] leading-relaxed tabular-nums" style={{ color: 'var(--text2)' }}>
                    Reach the {projection.minPayoutRwf.toLocaleString()} RWF MoMo payout threshold after just{' '}
                    <strong style={{ color: 'var(--text)' }}>{projection.unlocksForMinPayout}</strong>{' '}
                    {projection.unlocksForMinPayout === 1 ? 'unlock' : 'unlocks'}.
                  </p>
                </>
              ) : (
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text2)' }}>
                  This release is set to <strong>Free</strong>. Turn on Paid Item Unlock to earn 70% per member unlock.
                </p>
              )}

              <Link
                href="/earnings"
                className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: 'var(--green)' }}
              >
                <span>Open Creator Wallet</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
