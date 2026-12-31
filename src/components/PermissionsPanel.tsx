import { Bell, HardDrive, MapPin, ShieldAlert, Wifi } from 'lucide-react';
import { PermState, PermissionsSnapshot } from '../hooks/usePermissions';

interface PermissionsPanelProps {
  permissions: PermissionsSnapshot;
  requesting: boolean;
  onRequestLocation: () => void;
  onRequestNotifications: () => void;
  onRequestStorage: () => void;
  onRequestAll: () => void;
}

function stateBadge(state: PermState) {
  switch (state) {
    case 'granted':
      return { text: 'Granted', className: 'text-success' };
    case 'denied':
      return { text: 'Denied', className: 'text-dark-error' };
    case 'unsupported':
      return { text: 'Unsupported', className: 'text-dark-outline' };
    default:
      return { text: 'Required', className: 'text-dark-secondary' };
  }
}

export function PermissionsPanel({
  permissions,
  requesting,
  onRequestLocation,
  onRequestNotifications,
  onRequestStorage,
  onRequestAll,
}: PermissionsPanelProps) {
  const rows: Array<{
    id: string;
    label: string;
    hint: string;
    Icon: typeof MapPin;
    state: PermState;
    onRequest: () => void;
  }> = [
    {
      id: 'location',
      label: 'Location',
      hint: permissions.locationCoords
        ? `${permissions.locationCoords.lat}, ${permissions.locationCoords.lng}`
        : 'Browser geolocation permission',
      Icon: MapPin,
      state: permissions.location,
      onRequest: onRequestLocation,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      hint: 'Alerts for server & sync status',
      Icon: Bell,
      state: permissions.notifications,
      onRequest: onRequestNotifications,
    },
    {
      id: 'storage',
      label: 'Offline Storage',
      hint: 'Keep cached app data persistent',
      Icon: HardDrive,
      state: permissions.storage,
      onRequest: onRequestStorage,
    },
  ];

  const hasPending = rows.some((r) => r.state === 'prompt');

  return (
    <section
      className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-sm flex flex-col gap-gutter-sm"
      aria-label="Device permissions"
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-sm text-dark-on-surface">
          Device Permissions
        </span>
        {hasPending && (
          <button
            type="button"
            disabled={requesting}
            onClick={onRequestAll}
            className="font-label text-label-sm text-dark-primary hover:underline cursor-pointer disabled:opacity-60"
          >
            {requesting ? 'Requesting...' : 'Grant all'}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-gutter-xs">
        {rows.map(({ id, label, hint, Icon, state, onRequest }) => {
          const badge = stateBadge(state);
          return (
            <div
              key={id}
              className="flex items-center justify-between gap-gutter-sm py-1 border-b border-dark-outline-variant/60 last:border-b-0"
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <Icon className="w-4 h-4 text-dark-on-surface-variant shrink-0" aria-hidden="true" />
                <div className="flex flex-col min-w-0">
                  <span className="font-body text-body-sm text-dark-on-surface truncate">
                    {label}
                  </span>
                  <span className="font-mono text-mono-sm text-dark-outline truncate tabular-nums">
                    {hint}
                  </span>
                </div>
              </div>

              {state === 'prompt' ? (
                <button
                  type="button"
                  onClick={onRequest}
                  className="px-gutter-sm py-1 rounded border border-dark-primary bg-dark-surface-container-lowest text-dark-primary font-label text-label-sm hover:bg-dark-surface-container cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Allow
                </button>
              ) : (
                <span className={`font-mono text-mono-sm shrink-0 ${badge.className}`}>
                  {badge.text}
                </span>
              )}
            </div>
          );
        })}

        {/* Honest native Wi-Fi permission row */}
        <div className="flex items-center justify-between gap-gutter-sm pt-1">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <Wifi className="w-4 h-4 text-dark-outline shrink-0" aria-hidden="true" />
            <div className="flex flex-col min-w-0">
              <span className="font-body text-body-sm text-dark-on-surface truncate">
                Nearby Wi-Fi Scan
              </span>
              <span className="font-body text-body-sm text-dark-outline leading-tight">
                Android native only (blocked in web/PWA)
              </span>
            </div>
          </div>
          <span className="font-mono text-mono-sm text-dark-outline shrink-0">
            Native
          </span>
        </div>
      </div>

      {permissions.location === 'denied' && (
        <div className="flex items-start gap-gutter-xs pt-1 text-dark-secondary">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="font-body text-body-sm leading-snug">
            Location is blocked. Enable it in your browser or Android site settings, then reload.
          </p>
        </div>
      )}
    </section>
  );
}
