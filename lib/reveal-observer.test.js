import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOVIE_CARD_SELECTOR,
  REVEAL_PENDING_CLASS,
  REVEAL_VISIBLE_CLASS,
  getRevealStaggerDelay,
  isElementInOrAboveViewport,
  shouldObserveMovieCard,
  prefersReducedMotionEnabled,
} from './reveal-observer.js';

test('reveal observer constants target movie cards and ignore opt-outs', () => {
  assert.ok(MOVIE_CARD_SELECTOR.includes('.movie-card'));
  assert.ok(MOVIE_CARD_SELECTOR.includes('[data-reveal-ignore="true"]'));
  assert.ok(MOVIE_CARD_SELECTOR.includes('[data-movie-reveal-card="true"]'));
  assert.equal(REVEAL_PENDING_CLASS, 'reveal-pending');
  assert.equal(REVEAL_VISIBLE_CLASS, 'is-revealed');
});

test('getRevealStaggerDelay computes bounded modulo-6 stagger delays', () => {
  assert.equal(getRevealStaggerDelay(0), 0);
  assert.equal(getRevealStaggerDelay(1), 45);
  assert.equal(getRevealStaggerDelay(2), 90);
  assert.equal(getRevealStaggerDelay(5), 225);
  assert.equal(getRevealStaggerDelay(6), 0);
  assert.equal(getRevealStaggerDelay(-3), 0);
  assert.equal(getRevealStaggerDelay(NaN), 0);
});

test('isElementInOrAboveViewport detects visible, above-fold, and below-fold cards accurately', () => {
  // Above viewport (scrolled past)
  assert.equal(isElementInOrAboveViewport({ top: -400, bottom: -50, left: 20 }, 900, 1440), true);
  // Inside viewport
  assert.equal(isElementInOrAboveViewport({ top: 320, bottom: 680, left: 100 }, 900, 1440), true);
  // Just below viewport (below the fold -> should animate on scroll)
  assert.equal(isElementInOrAboveViewport({ top: 960, bottom: 1320, left: 100 }, 900, 1440), false);
  // Vertically aligned but off-screen horizontally in a carousel
  assert.equal(isElementInOrAboveViewport({ top: 320, bottom: 680, left: 1620 }, 900, 1440), false);
});

test('shouldObserveMovieCard skips skeletons, opt-outs, and already revealed cards', () => {
  const validEl = {
    dataset: {},
    classList: { contains: () => false },
    closest: () => null,
  };
  assert.equal(shouldObserveMovieCard(validEl), true);

  assert.equal(
    shouldObserveMovieCard({ ...validEl, dataset: { revealIgnore: 'true' } }),
    false
  );
  assert.equal(
    shouldObserveMovieCard({ ...validEl, dataset: { revealState: 'revealed' } }),
    false
  );
  assert.equal(
    shouldObserveMovieCard({ ...validEl, classList: { contains: (c) => c === REVEAL_VISIBLE_CLASS } }),
    false
  );
  assert.equal(
    shouldObserveMovieCard({ ...validEl, closest: (sel) => (sel.includes('skeleton') ? {} : null) }),
    false
  );
  assert.equal(shouldObserveMovieCard(null), false);
});

test('prefersReducedMotionEnabled handles missing or throwing matchMedia safely', () => {
  assert.equal(prefersReducedMotionEnabled(undefined), false);
  assert.equal(prefersReducedMotionEnabled(() => ({ matches: true })), true);
  assert.equal(prefersReducedMotionEnabled(() => ({ matches: false })), false);
  assert.equal(
    prefersReducedMotionEnabled(() => {
      throw new Error('unsupported');
    }),
    false
  );
});
