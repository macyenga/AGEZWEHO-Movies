export const PWA_ICON_PATHS = {
  icon192: '/pwa-192x192.png',
  icon512: '/pwa-512x512.png',
  maskable512: '/pwa-maskable-512x512.png',
  appleTouch: '/apple-touch-icon.png',
  faviconSvg: '/favicon.svg',
};

export function isIOSUserAgent(userAgent = '', maxTouchPoints = 0) {
  const ua = String(userAgent || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return true;
  if (/macintosh/.test(ua) && Number(maxTouchPoints) > 1) return true;
  return false;
}

export function isStandaloneDisplay(matchMediaFn, navigatorObj) {
  try {
    if (typeof matchMediaFn === 'function') {
      if (matchMediaFn('(display-mode: standalone)')?.matches) return true;
    }
    if (navigatorObj && navigatorObj.standalone === true) return true;
  } catch {
    return false;
  }
  return false;
}

export function shouldShowInstallControl({
  isInstalled = false,
  isInstallable = false,
  isIOS = false,
  allowGuideFallback = false,
} = {}) {
  if (isInstalled) return false;
  return Boolean(isInstallable || isIOS || allowGuideFallback);
}

export function getInstallPlatformInfo(userAgent = '', maxTouchPoints = 0) {
  const ios = isIOSUserAgent(userAgent, maxTouchPoints);
  if (ios) {
    return {
      platform: 'ios',
      title: 'Install Agasobanuye on iPhone / iPad',
      steps: [
        'Tap the Share button in Safari at the bottom or top bar.',
        'Scroll down and tap "Add to Home Screen".',
        'Tap "Add" to launch Agasobanuye full-screen.',
      ],
    };
  }
  const ua = String(userAgent || '').toLowerCase();
  const isAndroid = /android/.test(ua);
  return {
    platform: isAndroid ? 'android' : 'desktop',
    title: isAndroid ? 'Install Agasobanuye App on Android' : 'Install Agasobanuye App',
    steps: isAndroid
      ? [
          'Tap the browser menu (three dots) in Chrome or Edge.',
          'Select "Install app" or "Add to Home screen".',
          'Open Agasobanuye directly from your home screen.',
        ]
      : [
          'Click the Install App icon in your browser address bar (or open the browser menu).',
          'Choose "Install Agasobanuye.rw" to open it as a standalone app.',
        ],
  };
}

export function validateManifestContract(manifest) {
  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, errors: ['Manifest must be a JSON object'] };
  }
  const errors = [];
  if (!manifest.id) errors.push('Missing id');
  if (!manifest.name) errors.push('Missing name');
  if (!manifest.short_name) errors.push('Missing short_name');
  if (String(manifest.short_name || '').length > 12) {
    errors.push('short_name must be <= 12 characters');
  }
  if (manifest.start_url !== '/') errors.push('start_url must be /');
  if (manifest.scope !== '/') errors.push('scope must be /');
  if (manifest.display !== 'standalone') errors.push('display must be standalone');

  const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
  const has192 = icons.some((i) => i.sizes === '192x192' && i.purpose === 'any');
  const has512 = icons.some((i) => i.sizes === '512x512' && i.purpose === 'any');
  const hasMaskable = icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable');
  const hasCombinedAnyMaskable = icons.some((i) => String(i.purpose || '').includes('any maskable'));

  if (!has192) errors.push('Missing 192x192 icon with purpose "any"');
  if (!has512) errors.push('Missing 512x512 icon with purpose "any"');
  if (!hasMaskable) errors.push('Missing 512x512 icon with purpose "maskable"');
  if (hasCombinedAnyMaskable) errors.push('Icons must keep "any" and "maskable" purposes separate');

  return { valid: errors.length === 0, errors };
}

export function classifySwRequest({
  url = '',
  method = 'GET',
  origin = '',
  mode = '',
} = {}) {
  if (String(method || 'GET').toUpperCase() !== 'GET') {
    return { cacheable: false, strategy: 'network-only' };
  }
  let parsed;
  try {
    parsed = new URL(url, origin || 'https://agasobanuye.rw');
  } catch {
    return { cacheable: false, strategy: 'network-only' };
  }

  if (origin && parsed.origin !== origin) {
    return { cacheable: false, strategy: 'network-only' };
  }

  const pathname = parsed.pathname.toLowerCase();
  if (
    pathname.startsWith('/api/') ||
    pathname === '/sw.js' ||
    pathname.includes('webpack-hmr') ||
    /\.(m3u8|ts|mp4|mkv|webm|mp3)$/i.test(pathname)
  ) {
    return { cacheable: false, strategy: 'network-only' };
  }

  if (mode === 'navigate') {
    return { cacheable: true, strategy: 'network-first' };
  }

  if (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/images/') ||
    /\.(png|jpg|jpeg|webp|svg|ico|woff2?|css|js|webmanifest)$/i.test(pathname)
  ) {
    return { cacheable: true, strategy: 'stale-while-revalidate' };
  }

  return { cacheable: false, strategy: 'network-only' };
}
