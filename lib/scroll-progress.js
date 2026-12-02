export function calculateScrollProgress({ scrollTop = 0, scrollHeight = 0, clientHeight = 0 } = {}) {
  const top = Number(scrollTop);
  const totalHeight = Number(scrollHeight);
  const viewportHeight = Number(clientHeight);

  if (!Number.isFinite(top) || !Number.isFinite(totalHeight) || !Number.isFinite(viewportHeight)) {
    return 0;
  }

  const scrollableDistance = totalHeight - viewportHeight;
  if (scrollableDistance <= 0) {
    return 0;
  }

  const rawPercent = (top / scrollableDistance) * 100;
  return Math.min(100, Math.max(0, Number(rawPercent.toFixed(2))));
}

export function isScrollableContent({ scrollHeight = 0, clientHeight = 0, minOverflowPx = 24 } = {}) {
  const totalHeight = Number(scrollHeight);
  const viewportHeight = Number(clientHeight);
  const threshold = Number(minOverflowPx);

  if (!Number.isFinite(totalHeight) || !Number.isFinite(viewportHeight) || !Number.isFinite(threshold)) {
    return false;
  }

  return totalHeight - viewportHeight > Math.max(0, threshold);
}

export function clampScrollRatio(progress = 0) {
  const numeric = Number(progress);
  if (!Number.isFinite(numeric)) return 0;
  return Math.min(1, Math.max(0, numeric / 100));
}

export function getScrollProgressTheme({ isLight = false, accent = 'gold' } = {}) {
  if (accent === 'sky') {
    return {
      trackBackground: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.06)',
      fillGradient: isLight
        ? 'linear-gradient(90deg, #0369a1 0%, #0284c7 55%, #38bdf8 100%)'
        : 'linear-gradient(90deg, #0284c7 0%, #38bdf8 55%, #bae6fd 100%)',
      glowShadow: isLight ? '0 0 8px rgba(2, 132, 199, 0.35)' : '0 0 10px rgba(56, 189, 248, 0.45)',
    };
  }

  return {
    trackBackground: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.06)',
    fillGradient: isLight
      ? 'linear-gradient(90deg, #8a6416 0%, #b5882a 55%, #d4a843 100%)'
      : 'linear-gradient(90deg, #9a7628 0%, #c9a84c 55%, #f5e4a8 100%)',
    glowShadow: isLight ? '0 0 8px rgba(181, 136, 42, 0.32)' : '0 0 10px rgba(232, 200, 122, 0.45)',
  };
}
