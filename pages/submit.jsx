import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { isValidRwandaPhone, normalizeRwandaPhone } from '../lib/paypack-client';
import { UPLOADER_MONETIZATION_CONFIG } from '../lib/uploader-earnings';
import { classifyPreviewLink } from '../lib/media-preview';
import {
  UPLOAD_DESTINATIONS,
  evaluateUploadReadiness,
  getUploadGuidanceCopy,
} from '../lib/upload-guide';
import {
  UPLOAD_DRAFT_STORAGE_KEY,
  getTopOpenRequestsForUpload,
  findMatchingOpenRequest,
  serializeUploadDraft,
  parseUploadDraft,
} from '../lib/request-fulfillment';
import { slugifyInterpreterName } from '../lib/interpreters';
import SEOHead from '../components/SEOHead';
import CinematicBackground from '../components/CinematicBackground';
import SmartMediaPlayer from '../components/SmartMediaPlayer';
import UploadGuidancePanel from '../components/UploadGuidancePanel';
import {
  Film,
  Plus,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  Upload,
  Link2,
  Smartphone,
  User,
  Monitor,
  Wallet,
  AlertTriangle,
  ArrowRight,
  Subtitles,
  Play,
  BookOpen,
  Inbox,
  X,
  RotateCcw,
} from 'lucide-react';

const PLATFORMS = [
  { name: 'Telegram', color: '#229ED9' },
  { name: 'Google Drive', color: '#4285F4' },
  { name: 'Mega.nz', color: '#D9272E' },
  { name: 'MediaFire', color: '#1B82E4' },
  { name: 'Filmyzilla', color: '#e05c3a' },
  { name: 'Filmywap', color: '#c0392b' },
  { name: '1Fichier', color: '#55a05b' },
  { name: 'YouTube', color: '#FF0000' },
  { name: 'Custom', color: '#c9a84c' },
];

const EMPTY = {
  title: '',
  year: '',
  type: 'Movie',
  language: '',
  genre: '',
  rating: '',
  poster_url: '',
  overview: '',
  uploaded_by: '',
  uploader_momo_number: '',
  featured: false,
  trailer_url: '',
};

export default function Submit() {
  const router = useRouter();
  const { user } = useAuth();
  const { language } = useLanguage();
  const isRw = language === 'rw';
  const copy = getUploadGuidanceCopy(language);

  const [form, setForm] = useState(EMPTY);
  const [links, setLinks] = useState([]);
  const [watchLinks, setWatchLinks] = useState([]);
  const [subtitles, setSubtitles] = useState([]);
  const [previewTestUrl, setPreviewTestUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submittedBy, setSubmittedBy] = useState('');
  const [submittedRequestTitle, setSubmittedRequestTitle] = useState('');

  // Closed-loop Requests <-> Upload state
  const [openRequests, setOpenRequests] = useState([]);
  const [linkedRequest, setLinkedRequest] = useState(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const queryAppliedRef = useRef(false);

  const applyRequestToForm = (req) => {
    if (!req) return;
    setLinkedRequest({
      id: req.id || '',
      title: req.title || '',
      votes: Number(req.votes) || 0,
      donation_total: Number(req.donation_total) || 0,
      note: req.note || '',
    });
    setForm((prev) => ({
      ...prev,
      title: req.title || prev.title,
      year: req.year ? String(req.year).slice(0, 4) : prev.year,
      type: req.type || prev.type,
      language: req.language || prev.language,
      poster_url: req.poster_url || prev.poster_url,
    }));
    setSearchQuery('');
    setErrors((e) => ({ ...e, title: '', year: '' }));
  };

  // Load real open requests for "Most Wanted" strip & auto-match detection
  useEffect(() => {
    let active = true;
    fetch('/api/requests')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.requests)) return;
        setOpenRequests(data.requests);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Hydrate query prefill (?request_id=...) or saved localStorage draft
  useEffect(() => {
    if (!router.isReady || queryAppliedRef.current) return;
    queryAppliedRef.current = true;

    const qReqId = typeof router.query.request_id === 'string' ? router.query.request_id.trim() : '';
    const qTitle = typeof router.query.title === 'string' ? router.query.title.trim() : '';
    const qUploader = typeof router.query.uploader === 'string' ? router.query.uploader.trim() : '';
    if (qUploader) {
      setForm((prev) => ({ ...prev, uploaded_by: qUploader }));
    }
    if (qReqId || qTitle) {
      const qYear = typeof router.query.year === 'string' ? router.query.year.trim().slice(0, 4) : '';
      const qType = typeof router.query.type === 'string' ? router.query.type.trim() : 'Movie';
      const qLang = typeof router.query.language === 'string' ? router.query.language.trim() : '';
      const qPoster = typeof router.query.poster === 'string' ? router.query.poster.trim() : '';
      const qNote = typeof router.query.note === 'string' ? router.query.note.trim() : '';
      applyRequestToForm({
        id: qReqId,
        title: qTitle,
        year: qYear,
        type: qType,
        language: qLang,
        poster_url: qPoster,
        note: qNote,
      });
      setDraftHydrated(true);
      return;
    }

    if (typeof window !== 'undefined') {
      try {
        const restored = parseUploadDraft(window.localStorage.getItem(UPLOAD_DRAFT_STORAGE_KEY));
        if (restored) {
          setForm((prev) => ({
            ...prev,
            ...restored.form,
            ...(qUploader ? { uploaded_by: qUploader } : {}),
          }));
          setLinks(restored.links);
          setWatchLinks(restored.watchLinks);
          setSubtitles(restored.subtitles);
          if (restored.requestId) {
            setLinkedRequest({ id: restored.requestId, title: restored.form.title || '' });
          }
          setDraftRestored(true);
        }
      } catch {
        // Ignore storage errors
      }
    }
    setDraftHydrated(true);
  }, [router.isReady, router.query]);

  // Enrich linkedRequest with live votes/boost once requests load
  useEffect(() => {
    if (!linkedRequest?.id || openRequests.length === 0) return;
    const match = openRequests.find((r) => String(r.id) === String(linkedRequest.id));
    if (match) {
      setLinkedRequest((prev) => ({
        ...prev,
        title: match.title,
        votes: Number(match.votes) || 0,
        donation_total: Number(match.donation_total) || 0,
        note: prev?.note || match.note || '',
      }));
    }
  }, [linkedRequest?.id, openRequests]);

  // Auto-save draft to localStorage so creators never lose progress
  useEffect(() => {
    if (!draftHydrated || success || typeof window === 'undefined') return;
    try {
      const serialized = serializeUploadDraft({
        form,
        links,
        watchLinks,
        subtitles,
        requestId: linkedRequest?.id || '',
      });
      if (serialized) {
        window.localStorage.setItem(UPLOAD_DRAFT_STORAGE_KEY, serialized);
      } else {
        window.localStorage.removeItem(UPLOAD_DRAFT_STORAGE_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }, [form, links, watchLinks, subtitles, linkedRequest?.id, draftHydrated, success]);

  const clearDraft = () => {
    setForm(EMPTY);
    setLinks([]);
    setWatchLinks([]);
    setSubtitles([]);
    setLinkedRequest(null);
    setSearchQuery('');
    setDraftRestored(false);
    setPreviewTestUrl('');
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(UPLOAD_DRAFT_STORAGE_KEY);
      } catch {}
    }
  };

  const topWantedRequests = useMemo(
    () => getTopOpenRequestsForUpload(openRequests, 4),
    [openRequests]
  );

  const matchedOpenRequest = useMemo(() => {
    if (linkedRequest?.id) return null;
    return findMatchingOpenRequest(openRequests, form.title, form.type);
  }, [openRequests, form.title, form.type, linkedRequest?.id]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  const momoValid = useMemo(() => {
    const raw = form.uploader_momo_number.trim();
    if (!raw) return false;
    return isValidRwandaPhone(normalizeRwandaPhone(raw));
  }, [form.uploader_momo_number]);

  const readiness = useMemo(
    () =>
      evaluateUploadReadiness({
        title: form.title,
        year: form.year,
        uploadedBy: form.uploaded_by,
        posterUrl: form.poster_url,
        watchLinks,
        links,
        subtitles,
        momoNumber: form.uploader_momo_number,
        momoValid,
      }),
    [form, watchLinks, links, subtitles, momoValid]
  );

  const searchTMDB = async (query) => {
    if (!query.trim() || query.length < 2) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }
    setSearching(true);
    setSearchError('');
    setShowResults(false);
    try {
      const res = await fetch(`/api/omdb/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) {
        setSearchError(data.error || 'Search failed');
        setSearchResults([]);
      } else if (data.Search) {
        setSearchResults(data.Search.slice(0, 6));
        setShowResults(true);
      } else {
        setSearchResults([]);
      }
    } catch {
      setSearchError('Search unavailable — you can still enter title and year manually below.');
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const fillFromTMDB = async (item) => {
    setShowResults(false);
    setSearchQuery('');
    try {
      const res = await fetch(`/api/omdb/search?id=${item.imdbID}`);
      const d = await res.json();
      setForm((f) => ({
        ...f,
        title: d.Title || item.Title || '',
        year: d.Year?.slice(0, 4) || '',
        poster_url: d.Poster && d.Poster !== 'N/A' ? d.Poster : '',
        rating: d.imdbRating && d.imdbRating !== 'N/A' ? d.imdbRating : '',
        overview: d.Plot && d.Plot !== 'N/A' ? d.Plot : '',
        genre: d.Genre && d.Genre !== 'N/A' ? d.Genre.split(',')[0].trim() : '',
        language: d.Language && d.Language !== 'N/A' ? d.Language.split(',')[0].trim() : '',
        type: d.Type === 'series' ? 'Series' : 'Movie',
      }));
      setErrors((e) => ({ ...e, title: '', year: '' }));
    } catch {}
  };

  const addLink = () => setLinks((l) => [...l, { label: '', info: '', url: '', color: '#c9a84c' }]);
  const setLink = (i, k, v) => setLinks((l) => l.map((x, idx) => (idx === i ? { ...x, [k]: v } : x)));
  const removeLink = (i) => setLinks((l) => l.filter((_, idx) => idx !== i));
  const applyPlatform = (i, p) =>
    setLinks((l) => l.map((x, idx) => (idx === i ? { ...x, label: p.name, color: p.color } : x)));

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = isRw ? 'Andika izina rya filime' : 'Title is required';
    if (!form.year?.trim() || !/^\d{4}$/.test(form.year.trim())) {
      errs.year = isRw ? 'Andika umwaka (urugero: 2025)' : 'Enter a 4-digit release year (e.g. 2025)';
    }
    if (form.uploader_momo_number.trim()) {
      const normalized = normalizeRwandaPhone(form.uploader_momo_number);
      if (!isValidRwandaPhone(normalized)) {
        errs.uploader_momo_number = 'Invalid Rwandan MoMo number (e.g. 0788123456)';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      const res = await fetch('/api/movies/submit', {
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
          links: links.filter((l) => l.url),
          watch_links: watchLinks.filter((l) => l.url),
          subtitles: subtitles.filter((s) => s.url),
          request_id: linkedRequest?.id || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      setSubmittedBy(form.uploaded_by.trim() || user?.email?.split('@')[0] || '');
      setSubmittedRequestTitle(data.linkedRequest?.title || linkedRequest?.title || '');
      setSuccess(true);
      clearDraft();
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-deep flex items-center justify-center px-4 py-24">
        <CinematicBackground />
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 max-w-lg w-full p-7 rounded-2xl text-center space-y-5"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--green-border)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <CheckCircle2 size={54} className="mx-auto" style={{ color: 'var(--green)' }} />
          <div className="space-y-1.5">
            <h2 className="font-cinzel text-2xl font-bold" style={{ fontFamily: 'Cinzel,serif', color: 'var(--green)' }}>
              {isRw ? 'Filime Yajyanywe neza!' : 'Movie Submitted!'}
            </h2>
            <p className="text-sm" style={{ color: 'var(--text2)' }}>
              {submittedBy
                ? isRw
                  ? `Urakoze ${submittedBy}! Upload yawe itegereje kwemezwa na admin.`
                  : `Thank you ${submittedBy}! Your upload is now in the review queue.`
                : isRw
                ? 'Urakoze! Upload yawe itegereje kwemezwa na admin.'
                : 'Thank you! Your upload is now in the review queue.'}
            </p>
            {submittedRequestTitle && (
              <p className="text-xs font-semibold" style={{ color: 'var(--gold2)' }}>
                {isRw
                  ? `Yahujwe n’icyifuzo cy’abareba: "${submittedRequestTitle}"`
                  : `Linked to viewer request: "${submittedRequestTitle}" — auto-fulfills upon admin approval.`}
              </p>
            )}
          </div>

          <div
            className="text-left p-4 rounded-xl space-y-2.5"
            style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)' }}
          >
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--gold2)' }}>
              {copy.nextStepsTitle}
            </div>
            <ol className="space-y-2">
              {copy.nextSteps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed" style={{ color: 'var(--text2)' }}>
                  <span className="font-mono font-bold shrink-0" style={{ color: 'var(--gold2)' }}>
                    0{idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-wrap gap-2.5 justify-center">
            {submittedBy && slugifyInterpreterName(submittedBy) && (
              <Link
                href={`/interpreters/${slugifyInterpreterName(submittedBy)}`}
                data-testid="submit-success-profile-link"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold"
                style={{ background: 'linear-gradient(135deg, var(--gold2), var(--gold))', color: 'var(--accent-ink)' }}
              >
                <User size={14} /> {isRw ? 'Reba Umwirondoro Wawe' : 'View Your Interpreter Profile'}
              </Link>
            )}
            <Link
              href="/earnings"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold"
              style={{
                background: submittedBy && slugifyInterpreterName(submittedBy) ? 'var(--bg-ghost)' : 'var(--gold)',
                border: submittedBy && slugifyInterpreterName(submittedBy) ? '1px solid var(--border)' : 'none',
                color: submittedBy && slugifyInterpreterName(submittedBy) ? 'var(--text)' : 'var(--accent-ink)',
              }}
            >
              <Wallet size={14} /> {isRw ? 'Reba Creator Wallet' : 'Track in Creator Wallet'}
            </Link>
            <button
              type="button"
              onClick={() => setSuccess(false)}
              className="btn-ghost inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Plus size={14} /> {isRw ? 'Ongeraho Indi' : 'Upload Another'}
            </button>
            <Link
              href="/"
              className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold"
            >
              <Film size={14} /> {isRw ? 'Subira ku Rutonde' : 'Browse Catalog'}
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead
        title="Add Agasobanuye — Guided Upload & Creator Earnings"
        description="Step-by-step guided upload for Agasobanuye movies, series, and anime. Learn how to share working Telegram, Google Drive, YouTube, Mega links and earn on MoMo."
        canonical="https://agasobanuye.rw/submit"
      />
      <CinematicBackground />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-24 pb-24">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mb-5">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <Link href="/" aria-label="Back to home">
                <div className="p-2 rounded-lg transition-opacity hover:opacity-80" style={{ color: 'var(--muted)' }}>
                  <ArrowLeft size={16} />
                </div>
              </Link>
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
              >
                <Upload size={20} style={{ color: 'var(--gold2)' }} />
              </div>
              <div>
                <h1 className="font-cinzel font-bold text-xl sm:text-2xl" style={{ fontFamily: 'Cinzel,serif', color: 'var(--gold2)' }}>
                  {copy.pageTitle}
                </h1>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--muted)' }}>
                  {copy.pageSubtitle}
                </p>
              </div>
            </div>

            <a
              href="#upload-guide"
              className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--accent-border)',
                color: 'var(--gold2)',
              }}
            >
              <BookOpen size={13} />
              <span>{copy.ctaSecondary}</span>
              <span className="tabular-nums font-mono">({readiness.score}%)</span>
            </a>
          </div>

          {/* Upload Hub Destination Switcher */}
          <nav
            aria-label="Choose what to upload"
            data-testid="upload-type-switcher"
            className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
          >
            {UPLOAD_DESTINATIONS.map((dest) => {
              const active = dest.id === 'movie';
              return (
                <Link
                  key={dest.id}
                  href={dest.href}
                  className="p-3 rounded-xl transition-colors"
                  style={
                    active
                      ? {
                          background: 'var(--accent-bg)',
                          border: '1px solid var(--accent-border)',
                        }
                      : {
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border)',
                        }
                  }
                >
                  <div
                    className="text-xs font-bold truncate"
                    style={{ color: active ? 'var(--gold2)' : 'var(--text)' }}
                  >
                    {isRw ? dest.labelRw : dest.labelEn}
                  </div>
                  <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--muted)' }}>
                    {isRw ? dest.descRw : dest.descEn}
                  </div>
                </Link>
              );
            })}
          </nav>
        </motion.div>

        {/* 2-Column Guided Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Main Upload Form */}
          <div className="lg:col-span-7 space-y-4">
            {/* Restored Draft Notice */}
            {draftRestored && (
              <div
                data-testid="upload-draft-banner"
                className="px-4 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text2)' }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <RotateCcw size={13} style={{ color: 'var(--gold2)' }} />
                  {isRw ? 'Draft yawe yagaruwe mu buryo bwikora.' : 'Unfinished draft restored automatically.'}
                </span>
                <button
                  type="button"
                  onClick={clearDraft}
                  className="font-semibold hover:underline cursor-pointer bg-transparent border-0 p-0"
                  style={{ color: 'var(--muted)' }}
                >
                  {isRw ? 'Siba draft' : 'Clear'}
                </button>
              </div>
            )}

            {/* Fulfilling Linked Viewer Request Banner */}
            {linkedRequest && (
              <div
                data-testid="upload-linked-request-banner"
                className="p-3.5 rounded-xl flex items-start justify-between gap-3"
                style={{ background: 'var(--accent-bg)', border: '1px solid var(--gold)' }}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Inbox size={15} className="shrink-0 mt-0.5" style={{ color: 'var(--gold2)' }} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold" style={{ color: 'var(--gold2)' }}>
                      {isRw ? 'Urasubiza icyifuzo cy’abareba' : 'Fulfilling Viewer Request'}: {linkedRequest.title}
                    </div>
                    <div className="text-[11px] mt-0.5 flex flex-wrap items-center gap-x-2" style={{ color: 'var(--text2)' }}>
                      {linkedRequest.votes > 0 && (
                        <span className="tabular-nums">{linkedRequest.votes} votes</span>
                      )}
                      {linkedRequest.donation_total > 0 && (
                        <span className="tabular-nums" style={{ color: 'var(--green)' }}>
                          {linkedRequest.donation_total.toLocaleString()} RWF boosted
                        </span>
                      )}
                      {linkedRequest.note && <span>· {linkedRequest.note}</span>}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLinkedRequest(null)}
                  aria-label="Unlink viewer request"
                  className="p-1 rounded-md cursor-pointer bg-transparent border-0 shrink-0"
                  style={{ color: 'var(--muted)' }}
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Auto-Match Open Request Detector */}
            {matchedOpenRequest && (
              <div
                data-testid="upload-match-request-banner"
                className="p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2.5"
                style={{ background: 'var(--blue-bg)', border: '1px solid var(--blue-border)' }}
              >
                <div className="text-xs" style={{ color: 'var(--text)' }}>
                  <strong style={{ color: 'var(--blue)' }}>
                    {isRw ? 'Iyi filime yasabwe!' : 'Viewers requested this!'}
                  </strong>{' '}
                  {matchedOpenRequest.title} ({matchedOpenRequest.votes || 0} votes)
                </div>
                <button
                  type="button"
                  onClick={() => applyRequestToForm(matchedOpenRequest)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  style={{ background: 'var(--gold)', color: 'var(--accent-ink)' }}
                >
                  {isRw ? 'Huza n’icyifuzo' : 'Link to Request'}
                </button>
              </div>
            )}

            {/* Live "Most Wanted" Open Requests Strip (One-Click Fill) */}
            {topWantedRequests.length > 0 && !linkedRequest && (
              <section
                aria-label="Most requested titles to upload"
                data-testid="upload-most-wanted-strip"
                className="p-4 rounded-xl space-y-3"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--text)' }}>
                    <Inbox size={14} style={{ color: 'var(--gold2)' }} />
                    <span>{isRw ? 'Ibyifuzwa Cyane — Ohereza Ube uwa Mbere' : 'Most Requested — Upload & Earn First'}</span>
                  </div>
                  <Link href="/requests" className="text-[11px] font-semibold hover:underline" style={{ color: 'var(--gold2)' }}>
                    {isRw ? 'Reba byose →' : 'All requests →'}
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {topWantedRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-2.5 rounded-lg flex items-center justify-between gap-2"
                      style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border-subtle)' }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>
                          {req.title}
                        </div>
                        <div className="text-[10px] tabular-nums" style={{ color: 'var(--muted)' }}>
                          {req.type || 'Movie'}{req.year ? ` · ${req.year}` : ''} · {req.votes || 0} votes
                          {Number(req.donation_total) > 0 ? ` · ${Number(req.donation_total).toLocaleString()} RWF` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid={`fill-request-${req.id}`}
                        onClick={() => applyRequestToForm(req)}
                        className="px-2.5 py-1 rounded-md text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
                        style={{
                          background: 'var(--accent-bg)',
                          border: '1px solid var(--accent-border)',
                          color: 'var(--gold2)',
                        }}
                      >
                        {isRw ? 'Uzuza' : 'Fill'}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Uploader Monetization Callout */}
            <div
              className="p-4 rounded-xl"
              style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'var(--bg-card)', border: '1px solid var(--accent-border)' }}
                  >
                    <Wallet size={16} style={{ color: 'var(--gold2)' }} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
                      {isRw ? 'Injiza kuri Buri Upload Yemejwe' : 'Earn on Every Approved Upload'}
                    </p>
                    <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: 'var(--text2)' }}>
                      <strong style={{ color: 'var(--gold2)' }}>50%</strong>{' '}
                      {isRw ? 'z’inkunga za Gurira MB +' : 'of viewer Gurira MB tips plus'}{' '}
                      <strong className="tabular-nums" style={{ color: 'var(--green)' }}>
                        {UPLOADER_MONETIZATION_CONFIG.movieViewBonusPer1k} RWF / 1,000 views
                      </strong>.
                      {!user && (
                        <>
                          {' '}
                          <Link href="/auth/login?redirect=/submit" className="underline font-medium" style={{ color: 'var(--gold2)' }}>
                            {isRw ? 'Injira (Sign in)' : 'Sign in'}
                          </Link>{' '}
                          {isRw ? 'kugira ngo upload ihuzwe na Creator Wallet yawe.' : 'to link this upload to your Creator Wallet.'}
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <Link
                  href="/earnings"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap flex-shrink-0 px-3 py-2 rounded-lg"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }}
                >
                  {isRw ? 'Creator Wallet' : 'Wallet & Rules'} <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            {/* Quality Rule Notice */}
            <div
              className="p-3.5 rounded-xl flex gap-3 items-start"
              style={{ background: 'var(--warn-bg)', border: '1px solid var(--warn-border)' }}
            >
              <AlertTriangle size={15} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--warn)' }} />
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text2)' }}>
                {isRw ? (
                  <>
                    Ohereza <strong style={{ color: 'var(--warn)' }}>link zikora neza gusa</strong>. Link zitafunguka cyangwa
                    ziri kuri Google Drive &ldquo;Restricted&rdquo; zirahagarikwa. Reba amabwiriza kuri{' '}
                    <a href="#upload-guide" className="underline font-semibold" style={{ color: 'var(--gold2)' }}>
                      Upload Guide
                    </a>
                    .
                  </>
                ) : (
                  <>
                    Upload <strong style={{ color: 'var(--warn)' }}>working links only</strong>. Broken links or Google Drive files
                    left on &ldquo;Restricted&rdquo; are rejected. Follow the{' '}
                    <a href="#upload-guide" className="underline font-semibold" style={{ color: 'var(--gold2)' }}>
                      step-by-step guide
                    </a>{' '}
                    for fast approval.
                  </>
                )}
              </p>
            </div>

            {/* Form Card */}
            <div
              className="space-y-5 p-5 sm:p-6 rounded-2xl"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-card)',
                backdropFilter: 'blur(20px)',
              }}
            >
              {/* Uploader name */}
              <div className="p-4 rounded-xl" style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}>
                <label
                  htmlFor="submit-uploader-name"
                  className="block text-[11px] font-medium mb-1.5 tracking-[1.5px] uppercase"
                  style={{ color: 'var(--gold2)' }}
                >
                  <User size={10} className="inline mr-1" />
                  {isRw ? 'Izina Ryawe (Uwashyizeho)' : 'Your Name — so we can credit you'}
                </label>
                <input
                  id="submit-uploader-name"
                  className="input-dark w-full px-3 py-2 rounded-lg text-sm"
                  value={form.uploaded_by}
                  onChange={(e) => set('uploaded_by', e.target.value)}
                  placeholder="e.g. Rocky, Sankara, Junior Giti, or your name..."
                />
                <p className="text-[11px] mt-1.5 leading-relaxed" style={{ color: 'var(--muted)' }}>
                  {isRw ? 'Bigaragara nka ' : 'Shows as '}
                  &ldquo;Uploaded by {form.uploaded_by || 'you'}&rdquo;{' '}
                  {isRw ? 'kuri paji ya filime kandi bikagira paji yawe y’umwirondoro.' : 'and automatically builds your public interpreter profile:'}{' '}
                  <span className="font-mono font-semibold" style={{ color: 'var(--gold2)' }}>
                    /interpreters/{slugifyInterpreterName(form.uploaded_by) || 'your-name'}
                  </span>
                </p>
              </div>

              {/* Title with OMDB Search */}
              <div className="relative">
                <label
                  htmlFor="submit-movie-title"
                  className="block text-[11px] font-medium mb-1.5 tracking-[1.5px] uppercase"
                  style={{ color: 'var(--text2)' }}
                >
                  {isRw ? 'Shakisha Filime / Series' : 'Search Movie / Series'}{' '}
                  <span style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <div className="relative">
                  <input
                    id="submit-movie-title"
                    className={`input-dark w-full px-3 py-2.5 rounded-lg text-sm pr-10 ${errors.title ? 'border-red-500/40' : ''}`}
                    value={searchQuery || form.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchQuery(val);
                      set('title', val);
                      setSearchError('');
                      searchTMDB(val);
                    }}
                    placeholder={
                      isRw
                        ? 'Andika izina ry’ifilime kugira ngo byiyuzuze...'
                        : 'Type movie/series title to auto-fill details...'
                    }
                    onBlur={() => setTimeout(() => setShowResults(false), 200)}
                    onFocus={() => searchResults.length > 0 && setShowResults(true)}
                  />
                  {searching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div
                        className="w-3.5 h-3.5 border-2 rounded-full animate-spin"
                        style={{ borderColor: 'var(--gold)', borderTopColor: 'transparent' }}
                      />
                    </div>
                  )}
                </div>
                {errors.title && (
                  <p className="text-[11px] mt-1" style={{ color: 'var(--danger)' }}>
                    {errors.title}
                  </p>
                )}
                {searchError && !showResults && (
                  <p className="text-[11px] mt-1" style={{ color: 'var(--warn)' }}>
                    {searchError}
                  </p>
                )}

                <AnimatePresence>
                  {showResults && searchResults.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="absolute top-full left-0 right-0 z-50 mt-1 rounded-xl overflow-hidden"
                      style={{
                        background: 'var(--bg-dropdown)',
                        border: '1px solid var(--border2)',
                        backdropFilter: 'blur(20px)',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      {searchResults.map((item, i) => {
                        const title = item.Title;
                        const year = item.Year;
                        const poster = item.Poster !== 'N/A' ? item.Poster : null;
                        return (
                          <div
                            key={item.imdbID}
                            onMouseDown={() => fillFromTMDB(item)}
                            className="flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors hover:opacity-90"
                            style={{
                              borderBottom: i < searchResults.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                            }}
                          >
                            {poster ? (
                              <img src={poster} alt={title} className="w-8 h-12 object-cover rounded-md flex-shrink-0" />
                            ) : (
                              <div className="w-8 h-12 rounded-md flex-shrink-0" style={{ background: 'var(--bg3)' }} />
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-medium truncate" style={{ color: 'var(--text)' }}>
                                {title}
                              </div>
                              <div className="text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>
                                {year && <span>{year}</span>}
                                <span
                                  className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-medium"
                                  style={{
                                    background: item.Type === 'series' ? 'var(--blue-bg)' : 'var(--accent-bg)',
                                    color: item.Type === 'series' ? 'var(--blue)' : 'var(--gold2)',
                                  }}
                                >
                                  {item.Type === 'series' ? 'Series' : 'Movie'}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div className="px-3 py-1 text-[9px] text-right" style={{ color: 'var(--muted)', background: 'var(--bg-card-subtle)' }}>
                        Powered by OMDB
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Manual Metadata Fields (Year, Type, Genre, Poster) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="submit-movie-year"
                    className="block text-[11px] font-medium mb-1.5 uppercase tracking-wider"
                    style={{ color: 'var(--text2)' }}
                  >
                    {isRw ? 'Umwaka' : 'Release Year'} <span style={{ color: 'var(--danger)' }}>*</span>
                  </label>
                  <input
                    id="submit-movie-year"
                    data-testid="submit-year-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    className="input-dark w-full px-3 py-2 rounded-lg text-sm tabular-nums"
                    value={form.year}
                    onChange={(e) => set('year', e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="2025"
                  />
                  {errors.year && (
                    <p className="text-[11px] mt-1" style={{ color: 'var(--danger)' }}>
                      {errors.year}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="submit-movie-type"
                    className="block text-[11px] font-medium mb-1.5 uppercase tracking-wider"
                    style={{ color: 'var(--text2)' }}
                  >
                    {isRw ? 'Ubwoko' : 'Type'}
                  </label>
                  <select
                    id="submit-movie-type"
                    className="input-dark w-full px-3 py-2 rounded-lg text-sm cursor-pointer"
                    value={form.type}
                    onChange={(e) => set('type', e.target.value)}
                  >
                    <option value="Movie">Movie</option>
                    <option value="Series">Series</option>
                    <option value="Anime">Anime</option>
                    <option value="Documentary">Documentary</option>
                  </select>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label
                    htmlFor="submit-movie-genre"
                    className="block text-[11px] font-medium mb-1.5 uppercase tracking-wider"
                    style={{ color: 'var(--text2)' }}
                  >
                    {isRw ? 'Icyiciro' : 'Genre'}
                  </label>
                  <input
                    id="submit-movie-genre"
                    className="input-dark w-full px-3 py-2 rounded-lg text-sm"
                    value={form.genre}
                    onChange={(e) => set('genre', e.target.value)}
                    placeholder="Action, Drama..."
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="submit-poster-url"
                  className="block text-[11px] font-medium mb-1.5 uppercase tracking-wider"
                  style={{ color: 'var(--text2)' }}
                >
                  {isRw ? 'Link y’Ifoto (Poster URL)' : 'Poster Artwork URL'}{' '}
                  <span className="font-normal normal-case" style={{ color: 'var(--muted)' }}>
                    ({isRw ? 'byiyuzuza mu bushakashatsi' : 'auto-filled or paste https:// link'})
                  </span>
                </label>
                <input
                  id="submit-poster-url"
                  className="input-dark w-full px-3 py-2 rounded-lg text-xs"
                  value={form.poster_url}
                  onChange={(e) => set('poster_url', e.target.value)}
                  placeholder="https://..."
                />
              </div>

              {/* Watch Online Links */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="text-[11px] font-medium tracking-[1.5px] uppercase" style={{ color: 'var(--text2)' }}>
                      <Monitor size={10} className="inline mr-1" />
                      {isRw ? 'Kureba Kuri Internet' : 'Watch Online'}
                    </span>
                    <span className="text-[10px] ml-1.5" style={{ color: 'var(--muted)' }}>
                      YouTube / Google Drive / MP4
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWatchLinks((l) => [...l, { label: '', url: '' }])}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                    style={{ background: 'var(--blue-bg)', border: '1px solid var(--blue-border)', color: 'var(--blue)' }}
                  >
                    <Plus size={10} /> {isRw ? 'Ongeraho Link' : 'Add Link'}
                  </button>
                </div>
                <AnimatePresence>
                  {watchLinks.map((link, i) => {
                    const canPreview = classifyPreviewLink(link.url).playable;
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-2.5 p-3 rounded-xl"
                        style={{ background: 'var(--blue-bg)', border: '1px solid var(--blue-border)' }}
                      >
                        <div className="flex gap-2 items-center flex-wrap">
                          <input
                            className="input-dark flex-1 min-w-[100px] px-2.5 py-1.5 rounded-lg text-xs"
                            aria-label={`Watch link ${i + 1} label`}
                            value={link.label}
                            onChange={(e) =>
                              setWatchLinks((l) => l.map((x, idx) => (idx === i ? { ...x, label: e.target.value } : x)))
                            }
                            placeholder="Label (e.g. Watch HD)"
                          />
                          <input
                            className="input-dark flex-[2] min-w-[130px] px-2.5 py-1.5 rounded-lg text-xs"
                            aria-label={`Watch link ${i + 1} URL`}
                            value={link.url}
                            onChange={(e) =>
                              setWatchLinks((l) => l.map((x, idx) => (idx === i ? { ...x, url: e.target.value } : x)))
                            }
                            placeholder="Stream URL (YouTube, Drive, Vimeo, .MP4)"
                          />
                          {canPreview && (
                            <button
                              type="button"
                              onClick={() => setPreviewTestUrl(previewTestUrl === link.url ? '' : link.url)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                              style={{ background: 'var(--green-bg)', border: '1px solid var(--green-border)', color: 'var(--green)' }}
                            >
                              <Play size={10} fill="currentColor" /> {previewTestUrl === link.url ? 'Hide' : 'Test Play'}
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Remove watch link ${i + 1}`}
                            onClick={() => setWatchLinks((l) => l.filter((_, idx) => idx !== i))}
                            className="transition-opacity hover:opacity-100 opacity-70 cursor-pointer"
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                {watchLinks.length === 0 && (
                  <div className="text-center py-3 rounded-xl text-[11px]" style={{ color: 'var(--muted)', border: '1px dashed var(--border)' }}>
                    {isRw ? 'Nta link zo kureba zirahari' : 'No watch links yet — click "Add Link" above'}
                  </div>
                )}
                {previewTestUrl && (
                  <div className="mt-3">
                    <SmartMediaPlayer
                      movie={{
                        title: form.title || 'Link Preview',
                        watch_links: [{ label: 'Preview Link', url: previewTestUrl }],
                        subtitles,
                      }}
                      compact
                      onClose={() => setPreviewTestUrl('')}
                    />
                  </div>
                )}
              </div>

              {/* Download Links */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="text-[11px] font-medium tracking-[1.5px] uppercase" style={{ color: 'var(--text2)' }}>
                      <Link2 size={10} className="inline mr-1" />
                      {isRw ? 'Link zo Gukurura' : 'Download Links'}
                    </span>
                    <span className="text-[10px] ml-1.5" style={{ color: 'var(--muted)' }}>
                      Telegram / Drive / Mega / MediaFire
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={addLink}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                    style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }}
                  >
                    <Plus size={10} /> {isRw ? 'Ongeraho Link' : 'Add Link'}
                  </button>
                </div>

                <AnimatePresence>
                  {links.map((link, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mb-2.5 p-3 rounded-xl space-y-2"
                      style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)' }}
                    >
                      <div className="flex flex-wrap gap-1.5">
                        {PLATFORMS.map((p) => (
                          <button
                            type="button"
                            key={p.name}
                            onClick={() => applyPlatform(i, p)}
                            className="text-[10px] px-2 py-0.5 rounded-md transition-all cursor-pointer"
                            style={{
                              background: link.label === p.name ? p.color + '22' : 'var(--bg-ghost)',
                              border: `1px solid ${link.label === p.name ? p.color + '55' : 'var(--border)'}`,
                              color: link.label === p.name ? p.color : 'var(--text2)',
                            }}
                          >
                            {p.name}
                          </button>
                        ))}
                      </div>
                      <div>
                        <label
                          htmlFor={`dl-info-${i}`}
                          className="block text-[9px] tracking-widest uppercase mb-1"
                          style={{ color: 'var(--muted)' }}
                        >
                          Link Info — quality / size / episodes
                        </label>
                        <input
                          id={`dl-info-${i}`}
                          className="input-dark w-full px-2.5 py-1.5 rounded-lg text-xs"
                          value={link.info || ''}
                          onChange={(e) => setLink(i, 'info', e.target.value)}
                          placeholder="e.g. 1080p HD · 680 MB / Season 1 Ep 1-12"
                        />
                      </div>
                      <div className="flex gap-2 items-center flex-wrap">
                        <input
                          className="input-dark flex-1 min-w-[80px] px-2.5 py-1.5 rounded-lg text-xs"
                          aria-label={`Download link ${i + 1} platform`}
                          value={link.label}
                          onChange={(e) => setLink(i, 'label', e.target.value)}
                          placeholder="Platform"
                        />
                        <input
                          className="input-dark flex-[2] min-w-[120px] px-2.5 py-1.5 rounded-lg text-xs"
                          aria-label={`Download link ${i + 1} URL`}
                          value={link.url}
                          onChange={(e) => setLink(i, 'url', e.target.value)}
                          placeholder="https://..."
                        />
                        <input
                          type="color"
                          aria-label={`Download link ${i + 1} color`}
                          value={link.color || '#c9a84c'}
                          onChange={(e) => setLink(i, 'color', e.target.value)}
                          className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0"
                        />
                        <button
                          type="button"
                          aria-label={`Remove download link ${i + 1}`}
                          onClick={() => removeLink(i)}
                          className="opacity-70 hover:opacity-100 cursor-pointer"
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {links.length === 0 && (
                  <div className="text-center py-3 rounded-xl text-[11px]" style={{ color: 'var(--muted)', border: '1px dashed var(--border)' }}>
                    {isRw ? 'Nta link zo gukurura zirahari' : 'No download links yet — Telegram & Drive recommended'}
                  </div>
                )}
              </div>

              {/* Subtitles (.SRT / .VTT) */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="text-[11px] font-medium tracking-[1.5px] uppercase" style={{ color: 'var(--text2)' }}>
                      <Subtitles size={10} className="inline mr-1" />
                      Subtitles (.SRT / .VTT)
                    </span>
                    <span className="text-[10px] ml-1.5" style={{ color: 'var(--muted)' }}>optional</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubtitles((s) => [...s, { language: 'Kinyarwanda', label: 'Kinyarwanda (VTT)', url: '' }])}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                    style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }}
                  >
                    <Plus size={10} /> {isRw ? 'Ongeraho Subtitle' : 'Add Subtitle'}
                  </button>
                </div>
                <AnimatePresence>
                  {subtitles.map((sub, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mb-2.5 p-3 rounded-xl"
                      style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}
                    >
                      <div className="flex gap-2 items-center flex-wrap">
                        <select
                          aria-label={`Subtitle ${i + 1} language`}
                          value={sub.language}
                          onChange={(e) =>
                            setSubtitles((s) =>
                              s.map((x, idx) =>
                                idx === i ? { ...x, language: e.target.value, label: `${e.target.value} Subtitle` } : x
                              )
                            )
                          }
                          className="input-dark px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                        >
                          <option value="Kinyarwanda">Kinyarwanda</option>
                          <option value="English">English</option>
                          <option value="French">French</option>
                          <option value="Swahili">Swahili</option>
                        </select>
                        <input
                          aria-label={`Subtitle ${i + 1} URL`}
                          className="input-dark flex-[2] min-w-[160px] px-2.5 py-1.5 rounded-lg text-xs"
                          value={sub.url}
                          onChange={(e) =>
                            setSubtitles((s) => s.map((x, idx) => (idx === i ? { ...x, url: e.target.value } : x)))
                          }
                          placeholder="Subtitle .vtt or .srt URL (https://...)"
                        />
                        <button
                          type="button"
                          aria-label={`Remove subtitle ${i + 1}`}
                          onClick={() => setSubtitles((s) => s.filter((_, idx) => idx !== i))}
                          className="transition-opacity hover:opacity-100 opacity-70 cursor-pointer"
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {subtitles.length === 0 && (
                  <div className="text-center py-3 rounded-xl text-[11px]" style={{ color: 'var(--muted)', border: '1px dashed var(--border)' }}>
                    {isRw ? 'Nta subtitles zirahari — ' : 'No subtitles attached — '}
                    <Link
                      href={form.title.trim() ? `/subtitles?q=${encodeURIComponent(form.title.trim())}` : '/subtitles'}
                      className="underline"
                      style={{ color: 'var(--gold2)' }}
                    >
                      {isRw ? 'Koresha Subtitles Studio' : 'open Subtitles Studio'}
                    </Link>
                  </div>
                )}
              </div>

              {/* MoMo Number */}
              <div className="p-4 rounded-xl" style={{ background: 'var(--green-bg)', border: '1px solid var(--green-border)' }}>
                <label
                  htmlFor="submit-momo-number"
                  className="block text-[11px] font-medium mb-1.5 tracking-[1.5px] uppercase"
                  style={{ color: 'var(--green)' }}
                >
                  <Smartphone size={10} className="inline mr-1" />
                  {isRw ? 'Nimero ya MoMo / Airtel (Kwishyurwa)' : 'MoMo Number — for creator payouts'}
                </label>
                <input
                  id="submit-momo-number"
                  className={`input-dark w-full px-3 py-2 rounded-lg text-sm tabular-nums ${errors.uploader_momo_number ? 'border-red-500/40' : ''}`}
                  value={form.uploader_momo_number}
                  onChange={(e) => set('uploader_momo_number', e.target.value)}
                  placeholder="e.g. 0788123456"
                />
                {errors.uploader_momo_number ? (
                  <p className="text-[11px] mt-1" style={{ color: 'var(--danger)' }}>
                    {errors.uploader_momo_number}
                  </p>
                ) : (
                  <p className="text-[11px] mt-1" style={{ color: 'var(--muted)' }}>
                    {isRw
                      ? `Bikurwa guhera kuri ${UPLOADER_MONETIZATION_CONFIG.minPayoutRwf.toLocaleString()} RWF kuri MTN MoMo cyangwa Airtel Money.`
                      : `Optional — MTN MoMo or Airtel Money number for tip & view payouts (min ${UPLOADER_MONETIZATION_CONFIG.minPayoutRwf.toLocaleString()} RWF).`}
                  </p>
                )}
              </div>

              {errors.submit && (
                <p className="text-xs" role="alert" style={{ color: 'var(--danger)' }}>
                  {errors.submit}
                </p>
              )}

              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                data-testid="submit-movie-btn"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60 transition-transform hover:-translate-y-0.5"
                style={{
                  background: 'linear-gradient(135deg, var(--gold2), var(--gold))',
                  color: 'var(--accent-ink)',
                  boxShadow: '0 8px 24px rgba(201,168,76,0.2)',
                }}
              >
                {loading ? (
                  <div
                    className="w-4 h-4 border-2 rounded-full animate-spin"
                    style={{ borderColor: 'var(--accent-ink)', borderTopColor: 'transparent' }}
                  />
                ) : (
                  <Upload size={15} />
                )}
                <span>
                  {loading
                    ? isRw
                      ? 'Kohereza...'
                      : 'Submitting...'
                    : isRw
                    ? 'Ohereza kuri Agasobanuye.rw'
                    : 'Add to Agasobanuye.rw'}
                </span>
              </button>
            </div>
          </div>

          {/* Right Column: Sticky Live Readiness, Preview & Full Platform Guidance */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <UploadGuidancePanel readiness={readiness} preview={form} id="upload-guide" />
          </div>
        </div>
      </div>
    </div>
  );
}
