import { useState } from 'react';
import { Sparkles, BookOpen, Globe, Loader2, AlertCircle } from 'lucide-react';

export default function SongMeaningPanel({ song, cues = [], onAiRefreshed }) {
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiModelNote, setAiModelNote] = useState('');

  const meaning = song?.meaning || {};
  const themes = Array.isArray(meaning.themes) ? meaning.themes : [];
  const keyPhrases = Array.isArray(meaning.keyPhrases) ? meaning.keyPhrases : [];

  const handleRefreshAi = async () => {
    if (!song) return;
    setLoadingAi(true);
    setAiError('');
    setAiModelNote('');
    try {
      const res = await fetch('/api/music/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: song.title,
          artist: song.artist,
          sourceLanguage: song.sourceLanguage,
          targetLanguage: 'Kinyarwanda',
          cues,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data?.error || 'Could not refresh translation and meaning.');
      } else {
        onAiRefreshed?.({ cues: data.cues, meaning: data.meaning });
        setAiModelNote(
          data.model === 'open-translate-rw'
            ? 'Updated using Free Open Kinyarwanda Translator'
            : `Updated with Gemini AI (${data.model || 'gemini-4-hydrogen'})`
        );
      }
    } catch {
      setAiError('Network error calling Music Translator.');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <section
      aria-label="Song meaning and cultural explanation"
      className="rounded-2xl p-5 space-y-4"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--gold2)' }}>
            <BookOpen size={14} />
            <span>Song Meaning &amp; Lyrical Context</span>
          </div>
          {themes.length > 0 && (
            <p className="text-xs mt-1 font-medium" style={{ color: 'var(--muted)' }}>
              Themes: {themes.join(' · ')}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleRefreshAi}
          disabled={loadingAi}
          data-testid="music-generate-ai-btn"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
          style={{
            background: 'var(--accent-bg)',
            border: '1px solid var(--accent-border)',
            color: 'var(--gold2)',
          }}
        >
          {loadingAi ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
          <span>{loadingAi ? 'Analyzing with Gemini AI...' : 'Generate / Refresh AI Meaning'}</span>
        </button>
      </div>

      {aiError && (
        <div
          role="alert"
          className="p-3 rounded-xl text-xs flex items-start gap-2"
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#fca5a5',
          }}
        >
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span>{aiError}</span>
        </div>
      )}

      {aiModelNote && (
        <div className="text-xs font-semibold" style={{ color: 'var(--green)' }}>
          {aiModelNote}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          className="p-4 rounded-xl space-y-1.5"
          style={{
            background: 'var(--bg-card-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--gold2)' }}>
            Ubusobanuro mu Kinyarwanda
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
            {meaning.summaryRw || 'Ubusobanuro bw’iyi ndirimbo buri gutunganywa.'}
          </p>
          {meaning.culturalNoteRw && (
            <p className="text-xs pt-2 leading-relaxed" style={{ color: 'var(--text2)' }}>
              <strong style={{ color: 'var(--text)' }}>Umwihariko:</strong> {meaning.culturalNoteRw}
            </p>
          )}
        </div>

        <div
          className="p-4 rounded-xl space-y-1.5"
          style={{
            background: 'var(--bg-card-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--blue)' }}>
            <Globe size={12} />
            <span>English Lyrical Meaning</span>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
            {meaning.summaryEn || 'English explanation for this song.'}
          </p>
          {meaning.culturalNoteEn && (
            <p className="text-xs pt-2 leading-relaxed" style={{ color: 'var(--text2)' }}>
              <strong style={{ color: 'var(--text)' }}>Cultural Note:</strong> {meaning.culturalNoteEn}
            </p>
          )}
        </div>
      </div>

      {keyPhrases.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text2)' }}>
            Key Lyrics &amp; Idioms Explained
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {keyPhrases.map((item, idx) => (
              <div
                key={`${item.phrase}-${idx}`}
                className="p-3 rounded-xl text-xs space-y-1"
                style={{
                  background: 'var(--bg-card-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="font-bold" style={{ color: 'var(--gold2)' }}>
                  “{item.phrase}”
                </div>
                <div style={{ color: 'var(--text)' }}>{item.meaningRw}</div>
                <div style={{ color: 'var(--muted)' }}>{item.meaningEn}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
