import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Mic2,
  Users,
  Eye,
  Film,
  Star,
  Trophy,
  Search,
  ArrowUpDown,
  ExternalLink,
  Upload,
  Edit3,
  Check,
  X,
  Loader2,
  Clock,
  GitMerge,
} from 'lucide-react';
import {
  buildInterpreterDirectory,
  sortInterpreters,
  filterInterpreters,
  computeInterpreterDirectoryStats,
  collectPendingCountsByInterpreter,
  getInterpreterInitials,
} from '../../lib/interpreters';
import { calculateMovieViewBonus } from '../../lib/uploader-earnings';

function formatCompactViews(value) {
  const num = Number(value) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(num >= 10_000 ? 0 : 1)}K`;
  return num.toLocaleString();
}

const SORT_OPTIONS = [
  { value: 'fame', label: 'Most Famous' },
  { value: 'views', label: 'Most Views' },
  { value: 'titles', label: 'Most Movies' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'newest', label: 'Newest Activity' },
];

const TIER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'community', label: 'Community' },
  { id: 'featured', label: 'Featured' },
  { id: 'legends', label: 'Legends' },
  { id: 'rising', label: 'Rising & New' },
];

export default function AdminInterpretersPanel({
  allMovies = [],
  pendingMovies = [],
  movieDonations = {},
  onInspectMovies,
  onOpenPending,
  onRenameInterpreter,
}) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('fame');
  const [tier, setTier] = useState('all');
  const [renamingSlug, setRenamingSlug] = useState(null);
  const [targetName, setTargetName] = useState('');
  const [mergeExtra, setMergeExtra] = useState('');
  const [savingRename, setSavingRename] = useState(false);

  const directory = useMemo(
    () => buildInterpreterDirectory(allMovies, { includeCollectionHubs: false }),
    [allMovies]
  );

  const stats = useMemo(() => computeInterpreterDirectoryStats(directory), [directory]);

  const pendingBySlug = useMemo(
    () => collectPendingCountsByInterpreter(pendingMovies),
    [pendingMovies]
  );

  const maxFameScore = useMemo(
    () => Math.max(1, ...directory.map((p) => Number(p.fameScore) || 0)),
    [directory]
  );

  const filtered = useMemo(() => {
    const items = filterInterpreters(directory, { query, tier });
    return sortInterpreters(items, sortBy);
  }, [directory, query, tier, sortBy]);

  const pendingTotalCreators = useMemo(
    () => Object.keys(pendingBySlug).length,
    [pendingBySlug]
  );

  const startRename = (profile) => {
    setRenamingSlug(profile.slug);
    setTargetName(profile.name);
    setMergeExtra('');
  };

  const cancelRename = () => {
    setRenamingSlug(null);
    setTargetName('');
    setMergeExtra('');
  };

  const submitRename = async (profile) => {
    const cleanTarget = targetName.trim();
    if (!cleanTarget || !onRenameInterpreter) return;
    const extras = mergeExtra
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const fromNames = [...new Set([profile.name, ...(profile.aka || []), ...extras])];
    setSavingRename(true);
    try {
      await onRenameInterpreter({ fromNames, toName: cleanTarget });
      cancelRename();
    } finally {
      setSavingRename(false);
    }
  };

  return (
    <div className="space-y-5" data-testid="admin-interpreters-panel">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2" style={{ color: 'var(--text)' }}>
            <Mic2 size={16} style={{ color: 'var(--gold)' }} />
            <span>Interpreters &amp; Creator Fame ({directory.length})</span>
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Every uploader automatically gets a public profile page. Sort by fame or views, inspect pending uploads, and merge duplicate names.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/interpreters"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap"
          >
            <ExternalLink size={12} />
            <span>Public Leaderboard</span>
          </Link>
          <Link
            href="/submit"
            className="btn-primary inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
          >
            <Upload size={12} />
            <span>Add Upload</span>
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Interpreters', value: stats.totalInterpreters.toLocaleString(), icon: Mic2, color: 'var(--gold2)' },
          { label: 'Community Creators', value: stats.communityCount.toLocaleString(), icon: Users, color: 'var(--blue)' },
          { label: 'Total Catalog Views', value: formatCompactViews(stats.totalViews), icon: Eye, color: 'var(--green)' },
          { label: 'Creators w/ Pending', value: pendingTotalCreators.toLocaleString(), icon: Clock, color: pendingTotalCreators > 0 ? 'var(--warn)' : 'var(--muted)' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl px-4 py-3.5 flex items-center gap-3"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: 'var(--bg-ghost)', border: '1px solid var(--border)' }}
              >
                <Icon size={15} style={{ color: kpi.color }} />
              </div>
              <div className="min-w-0">
                <div className="text-lg font-bold tabular-nums leading-tight" style={{ color: 'var(--text)' }}>
                  {kpi.value}
                </div>
                <div className="text-[11px] truncate" style={{ color: 'var(--muted)' }}>
                  {kpi.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter & Sort Toolbar */}
      <div
        className="rounded-xl p-3.5 space-y-3"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--muted)' }}
            />
            <input
              type="text"
              data-testid="admin-interpreters-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search interpreter, alias, or genre..."
              className="input-dark w-full pl-8 pr-3 py-2 rounded-lg text-xs"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ArrowUpDown size={12} style={{ color: 'var(--gold)' }} />
            <select
              aria-label="Sort interpreters"
              data-testid="admin-interpreters-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-dark px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter interpreter tier">
            {TIER_TABS.map((tab) => {
              const active = tier === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTier(tab.id)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                  style={
                    active
                      ? { background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }
                      : { background: 'var(--bg-ghost)', border: '1px solid var(--border)', color: 'var(--text2)' }
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] tabular-nums" style={{ color: 'var(--muted)' }}>
            Showing {filtered.length} of {directory.length}
          </span>
        </div>
      </div>

      {/* Leaderboard List */}
      {filtered.length === 0 ? (
        <div
          className="rounded-xl p-8 text-center text-xs"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--muted)' }}
        >
          No interpreters match your current search or tier filter.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((profile, idx) => {
            const displayRank = sortBy === 'fame' && profile.rank > 0 ? profile.rank : idx + 1;
            const pendingCount = pendingBySlug[profile.slug] || 0;
            const famePct = Math.min(100, Math.round(((Number(profile.fameScore) || 0) / maxFameScore) * 100));
            const estEarnings = (profile.movies || []).reduce((sum, m) => {
              const bonus = m.status === 'approved' ? calculateMovieViewBonus(m.views) : 0;
              const tips = Number(movieDonations[m.id] || 0) * 0.5;
              const recorded = Number(m.uploader_earnings || 0);
              return sum + bonus + Math.max(recorded, tips);
            }, 0);
            const isRenaming = renamingSlug === profile.slug;

            return (
              <div
                key={profile.slug}
                data-testid={`admin-interpreter-row-${profile.slug}`}
                className="rounded-xl p-4 space-y-3"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Rank + Avatar + Info */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div
                      className="w-8 text-center font-bold text-xs tabular-nums pt-2 shrink-0"
                      style={{ color: displayRank <= 3 ? 'var(--gold2)' : 'var(--muted)' }}
                    >
                      #{displayRank}
                    </div>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-cinzel text-xs font-bold shrink-0"
                      style={{
                        fontFamily: 'Cinzel, serif',
                        background: 'var(--bg-ghost)',
                        border: `1px solid ${profile.accentColor}`,
                        color: profile.accentColor,
                      }}
                    >
                      {getInterpreterInitials(profile.name)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>
                          {profile.name}
                        </span>
                        <span
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                          style={{
                            background: 'var(--bg-ghost)',
                            border: '1px solid var(--border)',
                            color: profile.accentColor,
                          }}
                        >
                          {profile.fameTier}
                        </span>
                        <span
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                          style={{
                            background: profile.isCommunity ? 'var(--blue-bg)' : 'var(--accent-bg)',
                            border: profile.isCommunity ? '1px solid var(--blue-border)' : '1px solid var(--accent-border)',
                            color: profile.isCommunity ? 'var(--blue)' : 'var(--gold2)',
                          }}
                        >
                          {profile.isCommunity ? 'Community' : 'Featured Hub'}
                        </span>
                        {pendingCount > 0 && (
                          <button
                            type="button"
                            onClick={onOpenPending}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full cursor-pointer"
                            style={{ background: 'var(--warn-bg)', border: '1px solid var(--warn-border)', color: 'var(--warn)' }}
                          >
                            <Clock size={10} />
                            <span>{pendingCount} pending</span>
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] mt-1 tabular-nums" style={{ color: 'var(--muted)' }}>
                        <span className="inline-flex items-center gap-1">
                          <Eye size={11} style={{ color: 'var(--gold2)' }} /> {formatCompactViews(profile.totalViews)} views
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Film size={11} style={{ color: profile.accentColor }} /> {profile.movieCount} titles
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Star size={11} style={{ color: 'var(--gold)' }} /> {profile.avgRating > 0 ? profile.avgRating.toFixed(1) : '—'}
                        </span>
                        <span className="inline-flex items-center gap-1" style={{ color: 'var(--gold2)' }}>
                          <Trophy size={11} /> {profile.fameScore.toLocaleString()} fame
                        </span>
                        {estEarnings > 0 && (
                          <span style={{ color: 'var(--green)' }}>
                            Est. {Math.round(estEarnings).toLocaleString()} RWF
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center gap-2 max-w-md">
                        <div className="h-1.5 flex-1 rounded-full overflow-hidden" style={{ background: 'var(--bg-ghost)' }}>
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.max(4, famePct)}%`, background: profile.accentColor }}
                          />
                        </div>
                        <span className="text-[10px] font-mono truncate" style={{ color: 'var(--dim)' }}>
                          /interpreters/{profile.slug}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={`/interpreters/${profile.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap"
                    >
                      <ExternalLink size={12} />
                      <span>Profile</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => onInspectMovies && onInspectMovies(profile.name)}
                      className="btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      <Film size={12} />
                      <span>Movies</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => (isRenaming ? cancelRename() : startRename(profile))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                      style={{
                        background: 'var(--blue-bg)',
                        border: '1px solid var(--blue-border)',
                        color: 'var(--blue)',
                      }}
                    >
                      {isRenaming ? <X size={12} /> : <Edit3 size={12} />}
                      <span>{isRenaming ? 'Close' : 'Rename / Merge'}</span>
                    </button>
                    <Link
                      href={`/submit?uploader=${encodeURIComponent(profile.name)}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap"
                      style={{
                        background: 'var(--accent-bg)',
                        border: '1px solid var(--accent-border)',
                        color: 'var(--gold2)',
                      }}
                    >
                      <Upload size={12} />
                      <span>Upload</span>
                    </Link>
                  </div>
                </div>

                {/* Inline Rename / Merge Editor */}
                {isRenaming && (
                  <div
                    className="pt-3 mt-1 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
                    style={{ borderTop: '1px solid var(--border-subtle)' }}
                  >
                    <div className="md:col-span-4">
                      <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--muted)' }}>
                        Standardized Name
                      </label>
                      <input
                        type="text"
                        value={targetName}
                        onChange={(e) => setTargetName(e.target.value)}
                        placeholder="e.g. Rocky Kimomo"
                        className="input-dark w-full px-3 py-2 rounded-lg text-xs"
                      />
                    </div>
                    <div className="md:col-span-5">
                      <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--muted)' }}>
                        <GitMerge size={10} className="inline mr-1" />
                        Also Merge These Spelling Variants (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={mergeExtra}
                        onChange={(e) => setMergeExtra(e.target.value)}
                        placeholder="e.g. Rocky K, RockyHD"
                        className="input-dark w-full px-3 py-2 rounded-lg text-xs"
                      />
                    </div>
                    <div className="md:col-span-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => submitRename(profile)}
                        disabled={savingRename || !targetName.trim()}
                        className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {savingRename ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                        <span>Apply</span>
                      </button>
                      <button
                        type="button"
                        onClick={cancelRename}
                        className="btn-ghost px-3 py-2 rounded-lg text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
