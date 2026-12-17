import { useEffect, useState, useCallback } from 'react';
import { isIOSUserAgent, isStandaloneDisplay } from '../lib/pwa';

let sharedDeferredPrompt = null;
const promptListeners = new Set();

function notifyPromptListeners() {
  promptListeners.forEach((cb) => {
    try {
      cb(sharedDeferredPrompt);
    } catch {
      // ignore listener errors
    }
  });
}

let listenersBound = false;

function ensureGlobalPwaListeners() {
  if (typeof window === 'undefined' || listenersBound) return;
  listenersBound = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    sharedDeferredPrompt = event;
    notifyPromptListeners();
  });

  window.addEventListener('appinstalled', () => {
    sharedDeferredPrompt = null;
    notifyPromptListeners();
  });
}

export async function registerPwaServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return registration;
  } catch {
    return null;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(sharedDeferredPrompt);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    ensureGlobalPwaListeners();

    const syncStandalone = () => {
      setIsInstalled(isStandaloneDisplay(window.matchMedia?.bind(window), window.navigator));
    };

    syncStandalone();
    setIsIOS(isIOSUserAgent(window.navigator.userAgent, window.navigator.maxTouchPoints));
    setDeferredPrompt(sharedDeferredPrompt);

    const handlePromptUpdate = (nextPrompt) => {
      setDeferredPrompt(nextPrompt);
      syncStandalone();
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    promptListeners.add(handlePromptUpdate);
    window.addEventListener('appinstalled', handleInstalled);

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayChange = (e) => {
      if (e.matches) setIsInstalled(true);
    };
    mediaQuery?.addEventListener?.('change', handleDisplayChange);

    return () => {
      promptListeners.delete(handlePromptUpdate);
      window.removeEventListener('appinstalled', handleInstalled);
      mediaQuery?.removeEventListener?.('change', handleDisplayChange);
    };
  }, []);

  const install = useCallback(async () => {
    const activePrompt = sharedDeferredPrompt || deferredPrompt;
    if (!activePrompt || typeof activePrompt.prompt !== 'function') {
      return 'unavailable';
    }
    try {
      await activePrompt.prompt();
      const choice = await activePrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        sharedDeferredPrompt = null;
        setDeferredPrompt(null);
        setIsInstalled(true);
        notifyPromptListeners();
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return undefined;

    setIsOnline(navigator.onLine !== false);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
