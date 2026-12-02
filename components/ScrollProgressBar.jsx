import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../contexts/ThemeContext';
import {
  calculateScrollProgress,
  clampScrollRatio,
  getScrollProgressTheme,
  isScrollableContent,
} from '../lib/scroll-progress';

export default function ScrollProgressBar({
  label = 'Page reading progress',
  accent = 'gold',
  testId = 'scroll-progress-bar',
  fillTestId = 'scroll-progress-fill',
}) {
  const { isLight } = useTheme();
  const [progress, setProgress] = useState(0);
  const [scrollable, setScrollable] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setMounted(true);

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mediaQuery) {
      setReducedMotion(Boolean(mediaQuery.matches));
    }

    const handleMotionChange = (event) => {
      setReducedMotion(Boolean(event.matches));
    };

    mediaQuery?.addEventListener?.('change', handleMotionChange);

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const body = document.body;
      const scrollTop = window.scrollY || doc.scrollTop || body?.scrollTop || 0;
      const scrollHeight = Math.max(doc.scrollHeight || 0, body?.scrollHeight || 0);
      const clientHeight = window.innerHeight || doc.clientHeight || 0;

      setScrollable(isScrollableContent({ scrollHeight, clientHeight }));
      setProgress(calculateScrollProgress({ scrollTop, scrollHeight, clientHeight }));
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      resizeObserver = new ResizeObserver(scheduleUpdate);
      resizeObserver.observe(document.body);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      resizeObserver?.disconnect();
      mediaQuery?.removeEventListener?.('change', handleMotionChange);
    };
  }, []);

  if (!mounted || typeof document === 'undefined') return null;

  const rounded = Math.round(progress);
  const ratio = clampScrollRatio(progress);
  const palette = getScrollProgressTheme({ isLight, accent });

  return createPortal(
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={rounded}
      aria-hidden={!scrollable}
      data-testid={testId}
      data-progress={rounded}
      data-scrollable={scrollable ? 'true' : 'false'}
      className="fixed top-0 left-0 right-0 z-[70] h-[3px] pointer-events-none overflow-hidden"
      style={{
        background: palette.trackBackground,
        opacity: scrollable ? 1 : 0,
        transition: reducedMotion ? 'none' : 'opacity 180ms ease-out',
      }}
    >
      <div
        data-testid={fillTestId}
        className="h-full w-full will-change-transform"
        style={{
          transform: `scaleX(${ratio})`,
          transformOrigin: 'left center',
          transition: reducedMotion ? 'none' : 'transform 80ms linear',
          background: palette.fillGradient,
          boxShadow: progress > 0 ? palette.glowShadow : 'none',
        }}
      />
    </div>,
    document.body
  );
}
