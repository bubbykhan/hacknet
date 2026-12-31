import { Activity, LogIn, LogOut, X } from 'lucide-react';
import { User } from 'firebase/auth';
import { FormEvent, useEffect, useState } from 'react';
import { PermissionsSnapshot } from '../hooks/usePermissions';
import { HealthCheckResult, RigSettings } from '../types/hacknet';
import { PermissionsPanel } from './PermissionsPanel';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsSheetProps {
  open: boolean;
  settings: RigSettings;
  health: HealthCheckResult;
  user: User | null;
  authReady: boolean;
  syncStatus: string;
  permissions: PermissionsSnapshot;
  requestingPermissions: boolean;
  onRequestLocation: () => void;
  onRequestNotifications: () => void;
  onRequestStorage: () => void;
  onRequestNativeWifi: () => void;
  onRequestAllPermissions: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onCheckHealth: () => void;
  onClose: () => void;
  onSave: (next: RigSettings) => void;
}

export function SettingsSheet({
  open,
  settings,
  health,
  user,
  authReady,
  syncStatus,
  permissions,
  requestingPermissions,
  onRequestLocation,
  onRequestNotifications,
  onRequestStorage,
  onRequestNativeWifi,
  onRequestAllPermissions,
  onSignIn,
  onSignOut,
  onCheckHealth,
  onClose,
  onSave,
}: SettingsSheetProps) {
  const [iface, setIface] = useState(settings.iface);
  const [apiBase, setApiBase] = useState(settings.apiBase);
  const [duration, setDuration] = useState(String(settings.duration));

  useEffect(() => {
    if (open) {
      setIface(settings.iface);
      setApiBase(settings.apiBase);
      setDuration(String(settings.duration));
    }
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedDur = Math.min(300, Math.max(5, parseInt(duration, 10) || 60));
    onSave({
      iface: iface.trim() || 'wlan0mon',
      apiBase: apiBase.trim() || 'http://localhost:8000',
      duration: parsedDur,
    });
    onClose();
  };

  const statusTone =
    health.status === 'online'
      ? 'text-success'
      : health.status === 'checking'
      ? 'text-dark-secondary'
      : 'text-dark-on-surface-variant';

  return (
    <div
      className="fixed inset-0 z-30 max-w-[390px] mx-auto bg-black/55 backdrop-blur-[2px] flex items-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-h-[90vh] overflow-y-auto bg-dark-surface-container-lowest border-t border-dark-outline-variant rounded-t-[14px] px-gutter-lg pt-gutter-lg pb-[max(16px,env(safe-area-inset-bottom))] flex flex-col gap-gutter-md shadow-2xl">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 id="settings-sheet-title" className="font-headline text-headline-md text-dark-on-surface">
            Edge Rig Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rig settings"
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-low cursor-pointer transition-colors duration-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Firebase Cloud Sync */}
        <section className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-dark-on-surface">
              Firebase Cloud Sync
            </span>
            <span
              className={`font-mono text-mono-sm ${
                user ? 'text-success' : 'text-dark-on-surface-variant'
              }`}
            >
              {!authReady ? 'Loading...' : user ? 'Signed in' : 'Local only'}
            </span>
          </div>

          {user ? (
            <div className="flex items-center justify-between gap-gutter-sm pt-0.5">
              <div className="flex flex-col min-w-0">
                <span className="font-mono text-mono-sm text-dark-on-surface truncate">
                  {user.displayName || user.email || 'Operator'}
                </span>
                <span className="font-body text-body-sm text-dark-on-surface-variant truncate">
                  {syncStatus}
                </span>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded border border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface font-label text-label-sm hover:border-dark-error hover:text-dark-error cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-xs pt-0.5">
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Sign in with Google to sync rig settings, saved profiles, and runtime events across devices.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                disabled={!authReady}
                className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-1.5 rounded border border-dark-primary bg-dark-surface-container-lowest text-dark-primary font-label text-label-sm hover:bg-dark-surface-container cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sign in with Google</span>
              </button>
            </div>
          )}
        </section>

        {/* Read-only server health check */}
        <section className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-dark-on-surface">
              Server Health Check
            </span>
            <span className={`font-mono text-mono-sm uppercase ${statusTone}`}>
              {health.status}
            </span>
          </div>
          <p className="font-mono text-mono-sm text-dark-on-surface-variant break-words">
            {health.detail}
          </p>
          <div className="flex items-center justify-between gap-gutter-sm pt-0.5">
            <span className="font-mono text-mono-sm text-dark-outline tabular-nums">
              {health.checkedAt ? `Last: ${health.checkedAt}` : 'Not checked'}
            </span>
            <button
              type="button"
              onClick={onCheckHealth}
              disabled={health.status === 'checking'}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded border border-dark-outline-variant bg-dark-surface-container-lowest text-dark-primary font-label text-label-sm hover:bg-dark-surface-container cursor-pointer disabled:opacity-60"
            >
              <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{health.status === 'checking' ? 'Checking...' : 'Check'}</span>
            </button>
          </div>
        </section>

        <PermissionsPanel
          permissions={permissions}
          requesting={requestingPermissions}
          onRequestLocation={onRequestLocation}
          onRequestNotifications={onRequestNotifications}
          onRequestStorage={onRequestStorage}
          onRequestNativeWifi={onRequestNativeWifi}
          onRequestAll={onRequestAllPermissions}
        />

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="setting-iface" className="font-label text-label-sm text-dark-on-surface-variant">
              Monitor interface
            </label>
            <input
              id="setting-iface"
              type="text"
              maxLength={32}
              value={iface}
              onChange={(e) => setIface(e.target.value)}
              className="w-full px-gutter-sm py-gutter-xs bg-dark-surface-container-low border border-dark-outline-variant rounded font-mono text-mono-sm text-dark-on-surface focus:border-dark-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="setting-api" className="font-label text-label-sm text-dark-on-surface-variant">
              FastAPI endpoint
            </label>
            <input
              id="setting-api"
              type="url"
              maxLength={200}
              value={apiBase}
              onChange={(e) => setApiBase(e.target.value)}
              className="w-full px-gutter-sm py-gutter-xs bg-dark-surface-container-low border border-dark-outline-variant rounded font-mono text-mono-sm text-dark-on-surface focus:border-dark-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="setting-duration" className="font-label text-label-sm text-dark-on-surface-variant">
              Capture duration (s)
            </label>
            <input
              id="setting-duration"
              type="number"
              min={5}
              max={300}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full px-gutter-sm py-gutter-xs bg-dark-surface-container-low border border-dark-outline-variant rounded font-mono text-mono-sm text-dark-on-surface tabular-nums focus:border-dark-primary focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full mt-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container cursor-pointer transition-colors duration-100 ease-out"
          >
            Save Rig Settings
          </button>
        </form>

        <PWAInstallButton />
      </div>
    </div>
  );
}
