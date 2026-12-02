import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateScrollProgress,
  isScrollableContent,
  clampScrollRatio,
  getScrollProgressTheme,
} from './scroll-progress.js';

test('calculateScrollProgress tracks 0%, midpoint, and 100% scroll positions accurately', () => {
  assert.equal(calculateScrollProgress({ scrollTop: 0, scrollHeight: 3000, clientHeight: 1000 }), 0);
  assert.equal(calculateScrollProgress({ scrollTop: 1000, scrollHeight: 3000, clientHeight: 1000 }), 50);
  assert.equal(calculateScrollProgress({ scrollTop: 2000, scrollHeight: 3000, clientHeight: 1000 }), 100);
});

test('calculateScrollProgress clamps overscroll and handles non-scrollable or invalid inputs safely', () => {
  assert.equal(calculateScrollProgress({ scrollTop: -120, scrollHeight: 3000, clientHeight: 1000 }), 0);
  assert.equal(calculateScrollProgress({ scrollTop: 2500, scrollHeight: 3000, clientHeight: 1000 }), 100);
  assert.equal(calculateScrollProgress({ scrollTop: 0, scrollHeight: 900, clientHeight: 900 }), 0);
  assert.equal(calculateScrollProgress({ scrollTop: 100, scrollHeight: 800, clientHeight: 900 }), 0);
  assert.equal(calculateScrollProgress({ scrollTop: NaN, scrollHeight: 3000, clientHeight: 1000 }), 0);
  assert.equal(calculateScrollProgress(), 0);
});

test('isScrollableContent detects overflowing documents beyond minimum threshold', () => {
  assert.equal(isScrollableContent({ scrollHeight: 1200, clientHeight: 900 }), true);
  assert.equal(isScrollableContent({ scrollHeight: 924, clientHeight: 900 }), false);
  assert.equal(isScrollableContent({ scrollHeight: 900, clientHeight: 900 }), false);
  assert.equal(isScrollableContent({ scrollHeight: NaN, clientHeight: 900 }), false);
});

test('clampScrollRatio converts 0-100 progress safely to a 0-1 CSS scale ratio', () => {
  assert.equal(clampScrollRatio(0), 0);
  assert.equal(clampScrollRatio(50), 0.5);
  assert.equal(clampScrollRatio(100), 1);
  assert.equal(clampScrollRatio(-20), 0);
  assert.equal(clampScrollRatio(150), 1);
  assert.equal(clampScrollRatio(NaN), 0);
});

test('getScrollProgressTheme provides distinct accessible tokens for dark/light and gold/sky variants', () => {
  const darkGold = getScrollProgressTheme({ isLight: false, accent: 'gold' });
  const lightGold = getScrollProgressTheme({ isLight: true, accent: 'gold' });
  const darkSky = getScrollProgressTheme({ isLight: false, accent: 'sky' });

  assert.notEqual(darkGold.trackBackground, lightGold.trackBackground);
  assert.ok(darkGold.fillGradient.includes('#c9a84c'));
  assert.ok(lightGold.fillGradient.includes('#b5882a'));
  assert.ok(darkSky.fillGradient.includes('#38bdf8'));
});
