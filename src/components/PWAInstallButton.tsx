import { Download, Smartphone, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <div className="pt-gutter-sm border-t border-dark-outline-variant flex flex-col gap-gutter-xs">
      {isInstallable ? (
        <button
          type="button"
          onClick={() => void install()}
          className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-low border border-dark-primary text-dark-primary rounded font-label text-label-lg hover:bg-dark-surface-container transition-colors duration-100 ease-out cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Install Android App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowGuide((prev) => !prev)}
          className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface rounded font-label text-label-sm hover:bg-dark-surface-container transition-colors duration-100 ease-out cursor-pointer"
        >
          <Smartphone className="w-4 h-4 shrink-0 text-dark-primary" aria-hidden="true" />
          <span>{isIOS ? 'Install on iPhone / iPad' : 'Add to Android Home Screen'}</span>
        </button>
      )}

      {showGuide && (
        <p className="font-body text-body-sm text-dark-on-surface-variant bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-sm leading-relaxed">
          {isIOS
            ? 'Open in Safari, tap Share, then select Add to Home Screen for fullscreen standalone mode.'
            : 'Open in Chrome on Android, tap the menu icon (three dots), then select Install app or Add to Home screen.'}
        </p>
      )}
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-[68px] left-1/2 -translate-x-1/2 z-40 max-w-[366px] w-[calc(100%-24px)] flex items-center justify-center gap-gutter-xs rounded bg-dark-secondary-container border border-warning px-gutter-sm py-1.5 text-dark-on-secondary-container shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span className="font-mono text-mono-sm">Offline mode — cached data active</span>
    </div>
  );
}
