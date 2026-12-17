import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export default function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="pwa-offline-banner"
      className="fixed top-[114px] md:top-[74px] left-1/2 -translate-x-1/2 z-[85] flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-xl whitespace-nowrap"
      style={{
        background: 'rgba(245, 158, 11, 0.96)',
        color: '#0a0810',
        border: '1px solid rgba(255, 255, 255, 0.25)',
      }}
    >
      <WifiOff size={14} className="shrink-0" aria-hidden="true" />
      <span>Offline Mode — Cached content is active</span>
    </div>
  );
}
