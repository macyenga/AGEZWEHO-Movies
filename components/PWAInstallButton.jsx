import { useEffect, useState } from 'react';
import { Download, Smartphone, X, Share2, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getInstallPlatformInfo, shouldShowInstallControl } from '../lib/pwa';

export default function PWAInstallButton({
  variant = 'navbar',
  allowGuideFallback = false,
  onActionTaken = null,
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [platformInfo, setPlatformInfo] = useState(() => getInstallPlatformInfo('', 0));

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setPlatformInfo(
        getInstallPlatformInfo(window.navigator.userAgent, window.navigator.maxTouchPoints)
      );
    }
  }, []);

  const visible = shouldShowInstallControl({
    isInstalled,
    isInstallable,
    isIOS,
    allowGuideFallback,
  });

  if (!visible) return null;

  const handleTrigger = async () => {
    if (isInstallable) {
      const outcome = await install();
      onActionTaken?.(outcome);
      if (outcome !== 'unavailable') return;
    }
    setShowGuideModal(true);
  };

  const renderButton = () => {
    if (variant === 'drawer') {
      return (
        <button
          type="button"
          onClick={handleTrigger}
          data-testid="pwa-install-drawer-btn"
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm w-full text-left cursor-pointer font-semibold"
          style={{
            background: 'var(--accent-bg)',
            border: '1px solid var(--accent-border)',
            color: 'var(--gold2)',
          }}
        >
          <span className="flex items-center gap-3">
            <Smartphone size={16} />
            <span>Install App</span>
          </span>
          <Download size={14} />
        </button>
      );
    }

    if (variant === 'footer') {
      return (
        <button
          type="button"
          onClick={handleTrigger}
          data-testid="pwa-install-footer-btn"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--accent-border)',
            color: 'var(--gold2)',
          }}
        >
          <Download size={13} />
          <span>Install App</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={handleTrigger}
        data-testid="pwa-install-navbar-btn"
        aria-label="Install Agasobanuye app"
        title="Install Agasobanuye as an app"
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        style={{
          background: 'var(--accent-bg)',
          border: '1px solid var(--accent-border)',
          color: 'var(--gold2)',
        }}
      >
        <Download size={13} />
        <span>Install</span>
      </button>
    );
  };

  return (
    <>
      {renderButton()}

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-5 space-y-4 shadow-2xl"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border2)',
              color: 'var(--text)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: 'var(--accent-bg)',
                    border: '1px solid var(--accent-border)',
                  }}
                >
                  <Smartphone size={17} style={{ color: 'var(--gold2)' }} />
                </div>
                <div>
                  <h3 id="pwa-install-guide-title" className="text-sm font-bold" style={{ color: 'var(--gold2)' }}>
                    {platformInfo.title}
                  </h3>
                  <p className="text-[11px]" style={{ color: 'var(--muted)' }}>
                    Fast launch · Offline access · Full-screen mode
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install instructions"
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                style={{ background: 'var(--bg-ghost)', color: 'var(--text2)' }}
              >
                <X size={14} />
              </button>
            </div>

            <ol className="space-y-2.5 text-xs" style={{ color: 'var(--text2)' }}>
              {platformInfo.steps.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl"
                  style={{
                    background: 'var(--bg-card-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span
                    className="w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 tabular-nums"
                    style={{
                      background: 'var(--accent-bg)',
                      color: 'var(--gold2)',
                    }}
                  >
                    {index + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>

            {platformInfo.platform === 'ios' && (
              <div
                className="flex items-center gap-2 text-[11px] px-3 py-2 rounded-xl"
                style={{ background: 'var(--bg-ghost)', color: 'var(--text2)' }}
              >
                <Share2 size={13} style={{ color: 'var(--gold)' }} />
                <span>Share</span>
                <span>→</span>
                <PlusSquare size={13} style={{ color: 'var(--gold)' }} />
                <span>Add to Home Screen</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                background: 'var(--accent-bg)',
                border: '1px solid var(--accent-border)',
                color: 'var(--gold2)',
              }}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
