import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isIOSUserAgent,
  isStandaloneDisplay,
  shouldShowInstallControl,
  getInstallPlatformInfo,
  validateManifestContract,
  classifySwRequest,
} from './pwa.js';

test('isIOSUserAgent and isStandaloneDisplay detect iOS Safari and standalone mode accurately', () => {
  assert.equal(
    isIOSUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15'),
    true
  );
  assert.equal(isIOSUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), true);
  assert.equal(isIOSUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 0), false);

  assert.equal(isStandaloneDisplay(() => ({ matches: true }), {}), true);
  assert.equal(isStandaloneDisplay(() => ({ matches: false }), { standalone: true }), true);
  assert.equal(isStandaloneDisplay(() => ({ matches: false }), { standalone: false }), false);
});

test('shouldShowInstallControl and getInstallPlatformInfo handle installed, installable, and fallback states', () => {
  assert.equal(
    shouldShowInstallControl({ isInstalled: true, isInstallable: true, isIOS: true, allowGuideFallback: true }),
    false
  );
  assert.equal(shouldShowInstallControl({ isInstalled: false, isInstallable: true }), true);
  assert.equal(shouldShowInstallControl({ isInstalled: false, isIOS: true }), true);
  assert.equal(shouldShowInstallControl({ isInstalled: false, allowGuideFallback: true }), true);
  assert.equal(shouldShowInstallControl({ isInstalled: false }), false);

  assert.equal(getInstallPlatformInfo('iPhone').platform, 'ios');
  assert.equal(getInstallPlatformInfo('Linux; Android 14').platform, 'android');
  assert.equal(getInstallPlatformInfo('Windows NT 10.0').platform, 'desktop');
});

test('site.webmanifest satisfies strict PWA installability contract', () => {
  const raw = fs.readFileSync(path.join(process.cwd(), 'public/site.webmanifest'), 'utf8');
  const manifest = JSON.parse(raw);
  const check = validateManifestContract(manifest);
  assert.equal(check.valid, true, check.errors.join('; '));
  assert.ok(manifest.short_name.length <= 12);
});

test('classifySwRequest enforces network-only for APIs/streams and caching for pages/static assets', () => {
  const origin = 'https://agasobanuye.rw';
  assert.deepEqual(
    classifySwRequest({ url: `${origin}/api/movies`, method: 'GET', origin }),
    { cacheable: false, strategy: 'network-only' }
  );
  assert.deepEqual(
    classifySwRequest({ url: `${origin}/stream/live.m3u8`, method: 'GET', origin }),
    { cacheable: false, strategy: 'network-only' }
  );
  assert.deepEqual(
    classifySwRequest({ url: `${origin}/sw.js`, method: 'GET', origin }),
    { cacheable: false, strategy: 'network-only' }
  );
  assert.deepEqual(
    classifySwRequest({ url: `${origin}/subtitles`, method: 'GET', origin, mode: 'navigate' }),
    { cacheable: true, strategy: 'network-first' }
  );
  assert.deepEqual(
    classifySwRequest({ url: `${origin}/pwa-192x192.png`, method: 'GET', origin }),
    { cacheable: true, strategy: 'stale-while-revalidate' }
  );
});
