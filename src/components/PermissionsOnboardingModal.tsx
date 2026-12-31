import { ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { PermissionsSnapshot } from '../hooks/usePermissions';
import { PermissionsPanel } from './PermissionsPanel';

interface PermissionsOnboardingModalProps {
  open: boolean;
  reason: 'first-open' | 'post-login';
  userName?: string | null;
  permissions: PermissionsSnapshot;
  requesting: boolean;
  onRequestLocation: () => void;
  onRequestNotifications: () => void;
  onRequestStorage: () => void;
  onRequestNativeWifi: () => void;
  onAllowAll: () => void;
  onClose: () => void;
}

export function PermissionsOnboardingModal({
  open,
  reason,
  userName,
  permissions,
  requesting,
  onRequestLocation,
  onRequestNotifications,
  onRequestStorage,
  onRequestNativeWifi,
  onAllowAll,
  onClose,
}: PermissionsOnboardingModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const hasPromptable =
    permissions.location === 'prompt' ||
    permissions.notifications === 'prompt' ||
    permissions.storage === 'prompt' ||
    permissions.nearbyWifiDevices === 'prompt' ||
    permissions.accessWifiState === 'prompt';

  const heading =
    reason === 'post-login'
      ? `Permissions for ${userName || 'Your Account'}`
      : 'Enable App Permissions';

  const description =
    reason === 'post-login'
      ? 'You are signed in. Grant the available device permissions now so location, alerts, offline storage, and native Wi-Fi bridge controls work right away.'
      : 'Grant the available device permissions to enable location checks, sync alerts, and persistent offline storage. Native Android Wi-Fi permissions are also shown below.';

  return (
    <div
      className="fixed inset-0 z-40 max-w-[390px] mx-auto bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center p-0 sm:p-gutter-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="permissions-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-h-[90vh] overflow-y-auto bg-dark-surface-container-lowest border border-dark-outline-variant rounded-t-[14px] sm:rounded-[14px] px-gutter-lg pt-gutter-lg pb-[max(18px,env(safe-area-inset-bottom))] flex flex-col gap-gutter-md shadow-2xl">
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-9 h-9 rounded-lg bg-dark-surface-container-low border border-dark-primary/40 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-dark-primary" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <h2
                id="permissions-modal-title"
                className="font-headline text-headline-md text-dark-on-surface leading-tight"
              >
                {heading}
              </h2>
              <span className="font-mono text-mono-sm text-dark-outline">
                {reason === 'post-login' ? 'First login check' : 'First launch setup'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss permissions setup"
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-low cursor-pointer shrink-0 transition-colors duration-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="font-body text-body-sm text-dark-on-surface-variant leading-relaxed">
          {description}
        </p>

        <PermissionsPanel
          permissions={permissions}
          requesting={requesting}
          onRequestLocation={onRequestLocation}
          onRequestNotifications={onRequestNotifications}
          onRequestStorage={onRequestStorage}
          onRequestNativeWifi={onRequestNativeWifi}
          onRequestAll={onAllowAll}
          showGrantAll={false}
        />

        <div className="flex flex-col gap-gutter-xs pt-0.5">
          {hasPromptable ? (
            <button
              type="button"
              disabled={requesting}
              onClick={onAllowAll}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container cursor-pointer transition-colors duration-100 ease-out disabled:opacity-60"
            >
              {requesting ? 'Requesting Permissions...' : 'Allow All Available'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container cursor-pointer transition-colors duration-100 ease-out"
            >
              Continue to App
            </button>
          )}

          {hasPromptable && (
            <button
              type="button"
              onClick={onClose}
              className="w-full inline-flex items-center justify-center px-gutter-md py-gutter-xs rounded border border-dark-outline-variant text-dark-on-surface-variant font-label text-label-sm hover:bg-dark-surface-container-low hover:text-dark-on-surface cursor-pointer transition-colors duration-100"
            >
              Not now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
