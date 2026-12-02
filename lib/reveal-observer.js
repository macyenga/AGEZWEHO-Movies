export const MOVIE_CARD_SELECTOR =
  '.movie-card:not([data-reveal-ignore="true"]), [data-movie-reveal-card="true"]';

export const REVEAL_PENDING_CLASS = 'reveal-pending';
export const REVEAL_VISIBLE_CLASS = 'is-revealed';

export function getRevealStaggerDelay(index, { stepMs = 45, maxMs = 225 } = {}) {
  const num = Number(index);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const safeStep = Math.max(0, Number(stepMs) || 0);
  const safeMax = Math.max(0, Number(maxMs) || 0);
  const slot = Math.floor(num) % 6;
  if (slot === 0) return 0;
  return Math.min(safeMax, slot * safeStep);
}

export function isElementInOrAboveViewport(
  rect,
  viewportHeight = 900,
  viewportWidth = 1440,
  marginPx = 24
) {
  if (!rect || typeof rect.top !== 'number') return true;
  const safeHeight = Math.max(0, Number(viewportHeight) || 0);
  const safeWidth = Math.max(0, Number(viewportWidth) || 0);
  const safeMargin = Number.isFinite(Number(marginPx)) ? Number(marginPx) : 24;

  // Already scrolled past above the viewport
  if (typeof rect.bottom === 'number' && rect.bottom <= 0) {
    return true;
  }

  const verticallyVisible = rect.top <= safeHeight + safeMargin;
  const horizontallyVisible =
    typeof rect.left !== 'number' || safeWidth === 0 || rect.left <= safeWidth + safeMargin;

  return verticallyVisible && horizontallyVisible;
}

export function shouldObserveMovieCard(element) {
  if (!element) return false;
  if (element.dataset?.revealIgnore === 'true') return false;
  if (element.dataset?.revealState === 'revealed') return false;
  if (element.classList?.contains(REVEAL_VISIBLE_CLASS)) return false;
  if (typeof element.closest === 'function' && element.closest('[data-testid="movie-skeleton-card"]')) {
    return false;
  }
  return true;
}

export function prefersReducedMotionEnabled(matchMediaFn) {
  if (typeof matchMediaFn !== 'function') return false;
  try {
    return Boolean(matchMediaFn('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}
