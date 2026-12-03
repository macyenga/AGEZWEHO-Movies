import { useId } from 'react';
import {
  RotateCcw,
  X,
  Check,
  Type as TypeIcon,
  Palette,
  SlidersHorizontal,
  Languages,
} from 'lucide-react';
import {
  SUBTITLE_DISPLAY_MODES,
  SUBTITLE_FONT_SIZE_OPTIONS,
  SUBTITLE_TEXT_COLOR_OPTIONS,
  SUBTITLE_BG_COLOR_OPTIONS,
  SUBTITLE_BG_OPACITY_PRESETS,
  computeSubtitleOverlayStyles,
  getSubtitleAccessibilitySummary,
} from '../lib/subtitle-appearance';

export default function SubtitleSettingsPanel({
  settings,
  onUpdateSettings,
  onResetDefaults,
  onClose = null,
  sampleRwText = 'Murakaza neza — Reba amagambo asobanuwe mu Kinyarwanda.',
  sampleOriginalText = 'Welcome — Enjoy international dialogue with crisp subtitles.',
  showModeSelector = true,
  testIdPrefix = 'subtitle-settings',
}) {
  const opacitySliderId = useId();
  const computed = computeSubtitleOverlayStyles(settings);
  const contrastInfo = getSubtitleAccessibilitySummary(settings);
  const safeSettings = computed.settings;

  const showRw = safeSettings.mode === 'rw' || safeSettings.mode === 'bilingual';
  const showOrig = safeSettings.mode === 'original' || safeSettings.mode === 'bilingual';

  return (
    <section
      role="region"
      aria-label="Subtitle Appearance & Accessibility Settings"
      data-testid={`${testIdPrefix}-panel`}
      className="rounded-xl p-4 space-y-4"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--accent-border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Header Row */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 pb-2.5"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal size={14} style={{ color: 'var(--gold2)' }} aria-hidden="true" />
            <h3 className="text-xs sm:text-sm font-bold" style={{ color: 'var(--text)' }}>
              Subtitle Appearance &amp; Accessibility
            </h3>
          </div>
          <p className="text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--muted)' }}>
            <span
              style={{
                color:
                  contrastInfo.level === 'WARN' ? 'var(--gold2)' : 'var(--green)',
                fontWeight: 600,
              }}
            >
              {contrastInfo.label}
            </span>
            <span aria-hidden="true"> · </span>
            <span>{computed.sizeLabel}</span>
            <span aria-hidden="true"> · </span>
            <span>{computed.bgOpacity ?? safeSettings.bgOpacity}% Scrim</span>
            <span aria-hidden="true"> · </span>
            <span>{computed.colorLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onResetDefaults}
            data-testid={`${testIdPrefix}-reset`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
            style={{
              background: 'var(--bg-ghost)',
              border: '1px solid var(--border)',
              color: 'var(--text2)',
            }}
          >
            <RotateCcw size={11} aria-hidden="true" />
            <span>Reset</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close subtitle settings panel"
              data-testid={`${testIdPrefix}-close`}
              className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--bg-ghost-hover)]"
              style={{ color: 'var(--text2)', border: '1px solid var(--border)' }}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Live Preview Stage */}
      <div
        className="relative rounded-xl px-4 py-5 flex items-center justify-center overflow-hidden"
        style={{
          background:
            'linear-gradient(135deg, #0b1120 0%, #172033 52%, #090d16 100%)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <div
          data-testid={`${testIdPrefix}-preview-box`}
          className="max-w-full px-3.5 py-2 rounded-xl text-center transition-all duration-150"
          style={{
            backgroundColor: computed.backgroundColor,
            border: computed.border,
            backdropFilter: computed.backdropFilter,
          }}
        >
          {!safeSettings.captionsEnabled ? (
            <span className="text-xs font-medium text-slate-300">
              Subtitles currently turned off
            </span>
          ) : (
            <>
              {showRw && (
                <p
                  className="font-bold leading-snug"
                  style={{
                    fontSize: computed.rwFontSize,
                    color: computed.primaryColor,
                    textShadow: computed.textShadow,
                  }}
                >
                  {sampleRwText}
                </p>
              )}
              {showOrig && (
                <p
                  className="font-medium leading-snug mt-0.5"
                  style={{
                    fontSize: computed.origFontSize,
                    color: showRw ? computed.secondaryColor : computed.primaryColor,
                    textShadow: computed.textShadow,
                    opacity: showRw ? 0.92 : 1,
                  }}
                >
                  {sampleOriginalText}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Language Track Mode Selector */}
      {showModeSelector && (
        <div className="space-y-1.5">
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
            style={{ color: 'var(--text2)' }}
          >
            <Languages size={12} style={{ color: 'var(--gold2)' }} aria-hidden="true" />
            <span>Subtitle Language</span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Subtitle translation language">
            {SUBTITLE_DISPLAY_MODES.map((m) => {
              const active = safeSettings.captionsEnabled && safeSettings.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateSettings?.({ mode: m.id, captionsEnabled: true })}
                  aria-pressed={active}
                  data-testid={`${testIdPrefix}-mode-${m.id}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  style={
                    active
                      ? {
                          background: 'var(--accent-bg)',
                          border: '1px solid var(--accent-border)',
                          color: 'var(--gold2)',
                        }
                      : {
                          background: 'var(--bg-card-subtle)',
                          border: '1px solid var(--border)',
                          color: 'var(--text2)',
                        }
                  }
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Controls Grid: Font Size + Background Opacity + Text Color + Background Tint */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Font Size */}
        <div className="space-y-1.5">
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
            style={{ color: 'var(--text2)' }}
          >
            <TypeIcon size={12} style={{ color: 'var(--gold2)' }} aria-hidden="true" />
            <span>Font Size ({computed.sizeLabel})</span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Subtitle font size setting">
            {SUBTITLE_FONT_SIZE_OPTIONS.map((sz) => {
              const active = safeSettings.fontSize === sz.id;
              return (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => onUpdateSettings?.({ fontSize: sz.id })}
                  aria-pressed={active}
                  aria-label={`Font size ${sz.name}`}
                  data-testid={`${testIdPrefix}-size-${sz.id}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
                  style={
                    active
                      ? {
                          background: 'var(--accent-bg)',
                          border: '1px solid var(--accent-border)',
                          color: 'var(--gold2)',
                        }
                      : {
                          background: 'var(--bg-card-subtle)',
                          border: '1px solid var(--border)',
                          color: 'var(--text2)',
                        }
                  }
                >
                  {sz.label} · {sz.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Background Opacity Slider + Presets */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={opacitySliderId}
              className="text-[11px] font-semibold"
              style={{ color: 'var(--text2)' }}
            >
              Background Opacity
            </label>
            <span
              data-testid={`${testIdPrefix}-opacity-value`}
              className="text-xs font-mono tabular-nums font-bold"
              style={{ color: 'var(--gold2)' }}
            >
              {safeSettings.bgOpacity}%
            </span>
          </div>
          <input
            id={opacitySliderId}
            type="range"
            min={0}
            max={100}
            step={5}
            value={safeSettings.bgOpacity}
            onChange={(e) =>
              onUpdateSettings?.({ bgOpacity: Number(e.target.value) })
            }
            data-testid={`${testIdPrefix}-opacity-slider`}
            className="w-full accent-amber-400 cursor-pointer"
          />
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1" role="group" aria-label="Background opacity presets">
              {SUBTITLE_BG_OPACITY_PRESETS.map((pct) => {
                const active = safeSettings.bgOpacity === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => onUpdateSettings?.({ bgOpacity: pct })}
                    aria-pressed={active}
                    data-testid={`${testIdPrefix}-opacity-${pct}`}
                    className="px-2 py-1 rounded-md text-[11px] font-mono tabular-nums font-semibold cursor-pointer transition-colors"
                    style={
                      active
                        ? {
                            background: 'var(--accent-bg)',
                            border: '1px solid var(--accent-border)',
                            color: 'var(--gold2)',
                          }
                        : {
                            background: 'var(--bg-card-subtle)',
                            border: '1px solid var(--border)',
                            color: 'var(--text2)',
                          }
                    }
                  >
                    {pct}%
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings?.({ textOutline: !safeSettings.textOutline })
              }
              aria-pressed={safeSettings.textOutline}
              data-testid={`${testIdPrefix}-outline-toggle`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
              style={
                safeSettings.textOutline
                  ? {
                      background: 'var(--green-bg)',
                      border: '1px solid var(--green-border)',
                      color: 'var(--green)',
                    }
                  : {
                      background: 'var(--bg-card-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--text2)',
                    }
              }
            >
              {safeSettings.textOutline && <Check size={10} aria-hidden="true" />}
              <span>Text Edge Outline</span>
            </button>
          </div>
        </div>
      </div>

      {/* Text Color + Background Tint Row */}
      <div
        className="pt-3 flex flex-wrap items-center justify-between gap-4"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <div className="space-y-1.5">
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
            style={{ color: 'var(--text2)' }}
          >
            <Palette size={12} style={{ color: 'var(--gold2)' }} aria-hidden="true" />
            <span>Text Color: {computed.colorLabel}</span>
          </span>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Subtitle text color selection">
            {SUBTITLE_TEXT_COLOR_OPTIONS.map((c) => {
              const active = safeSettings.textColorId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onUpdateSettings?.({ textColorId: c.id })}
                  aria-pressed={active}
                  aria-label={`Text color ${c.label}`}
                  data-testid={`${testIdPrefix}-color-${c.id}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  style={
                    active
                      ? {
                          background: 'var(--accent-bg)',
                          border: '1px solid var(--accent-border)',
                          color: 'var(--gold2)',
                        }
                      : {
                          background: 'var(--bg-card-subtle)',
                          border: '1px solid var(--border)',
                          color: 'var(--text2)',
                        }
                  }
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: c.hex,
                      border: '1px solid rgba(15,23,42,0.55)',
                    }}
                    aria-hidden="true"
                  />
                  <span>{c.label.split(' ').pop()}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-[11px] font-semibold" style={{ color: 'var(--text2)' }}>
            Background Tint
          </span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Subtitle background tint">
            {SUBTITLE_BG_COLOR_OPTIONS.map((bg) => {
              const active = safeSettings.bgColorId === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => onUpdateSettings?.({ bgColorId: bg.id })}
                  aria-pressed={active}
                  data-testid={`${testIdPrefix}-bg-${bg.id}`}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  style={
                    active
                      ? {
                          background: 'var(--accent-bg)',
                          border: '1px solid var(--accent-border)',
                          color: 'var(--gold2)',
                        }
                      : {
                          background: 'var(--bg-card-subtle)',
                          border: '1px solid var(--border)',
                          color: 'var(--text2)',
                        }
                  }
                >
                  {bg.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
