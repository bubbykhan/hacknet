import {
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  HardDrive,
  MapPin,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import { useState } from 'react';
import { PermState, PermissionsSnapshot } from '../hooks/usePermissions';
import { ANDROID_MANIFEST_WIFI_XML, platformLabel } from '../utils/androidBridge';
import { copyToClipboard } from '../utils/storage';

interface PermissionsPanelProps {
  permissions: PermissionsSnapshot;
  requesting: boolean;
  onRequestLocation: () => void;
  onRequestNotifications: () => void;
  onRequestStorage: () => void;
  onRequestNativeWifi: () => void;
  onRequestAll: () => void;
  showGrantAll?: boolean;
}

function stateBadge(state: PermState) {
  switch (state) {
    case 'granted':
      return { text: 'Granted', className: 'text-success' };
    case 'denied':
      return { text: 'Denied', className: 'text-dark-error' };
    case 'native-required':
      return { text: 'Native only', className: 'text-dark-secondary' };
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
  onRequestNativeWifi,
  onRequestAll,
  showGrantAll = true,
}: PermissionsPanelProps) {
  const [showAndroidInfo, setShowAndroidInfo] = useState(false);
  const [copiedXml, setCopiedXml] = useState(false);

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
        : 'Browser geolocation / ACCESS_FINE_LOCATION',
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
    {
      id: 'nearby_wifi',
      label: 'NEARBY_WIFI_DEVICES',
      hint:
        permissions.runtime === 'android-native'
          ? 'Android 13+ nearby Wi-Fi discovery'
          : 'Blocked by browser/PWA sandbox',
      Icon: Wifi,
      state: permissions.nearbyWifiDevices,
      onRequest: onRequestNativeWifi,
    },
    {
      id: 'access_wifi_state',
      label: 'ACCESS_WIFI_STATE',
      hint:
        permissions.runtime === 'android-native'
          ? 'Read Wi-Fi radio state & scan results'
          : 'Blocked by browser/PWA sandbox',
      Icon: Wifi,
      state: permissions.accessWifiState,
      onRequest: onRequestNativeWifi,
    },
  ];

  const hasPending = rows.some((r) => r.state === 'prompt');
  const needsNativeBridge =
    permissions.nearbyWifiDevices === 'native-required' ||
    permissions.accessWifiState === 'native-required';

  const handleCopyXml = async () => {
    const ok = await copyToClipboard(ANDROID_MANIFEST_WIFI_XML);
    if (ok) {
      setCopiedXml(true);
      window.setTimeout(() => setCopiedXml(false), 2000);
    }
  };

  return (
    <section
      className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-sm flex flex-col gap-gutter-sm"
      aria-label="Device permissions"
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-col min-w-0">
          <span className="font-label text-label-sm text-dark-on-surface">
            Device Permissions
          </span>
          <span className="font-mono text-mono-sm text-dark-outline truncate">
            Runtime: {platformLabel(permissions.runtime)}
          </span>
        </div>
        {showGrantAll && hasPending && (
          <button
            type="button"
            disabled={requesting}
            onClick={onRequestAll}
            className="font-label text-label-sm text-dark-primary hover:underline cursor-pointer disabled:opacity-60 shrink-0"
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
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    state === 'native-required'
                      ? 'text-dark-outline'
                      : 'text-dark-on-surface-variant'
                  }`}
                  aria-hidden="true"
                />
                <div className="flex flex-col min-w-0">
                  <span className="font-mono text-mono-sm text-dark-on-surface truncate">
                    {label}
                  </span>
                  <span className="font-body text-body-sm text-dark-outline leading-tight truncate">
                    {hint}
                  </span>
                </div>
              </div>

              {state === 'prompt' ? (
                <button
                  type="button"
                  disabled={requesting}
                  onClick={onRequest}
                  className="px-gutter-sm py-1 rounded border border-dark-primary bg-dark-surface-container-lowest text-dark-primary font-label text-label-sm hover:bg-dark-surface-container cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-60"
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
      </div>

      {needsNativeBridge && (
        <div className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded p-gutter-xs flex flex-col gap-gutter-xs">
          <button
            type="button"
            onClick={() => setShowAndroidInfo((prev) => !prev)}
            className="w-full flex items-center justify-between gap-gutter-xs text-left font-label text-label-sm text-dark-on-surface-variant hover:text-dark-on-surface cursor-pointer"
          >
            <span>Why Wi-Fi permissions require native Android</span>
            {showAndroidInfo ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
          </button>

          {showAndroidInfo && (
            <div className="flex flex-col gap-gutter-xs pt-1 border-t border-dark-outline-variant/60">
              <p className="font-body text-body-sm text-dark-on-surface-variant leading-snug">
                Web browsers and PWAs cannot request Android OS Wi-Fi permissions or scan nearby APs directly. To enable them, wrap this app in Android (WebView/Capacitor) with a <span className="font-mono text-dark-on-surface">window.HacknetAndroid</span> bridge and the manifest permissions below, or connect a local read-only scan server.
              </p>
              <pre className="w-full overflow-x-auto bg-dark-surface-container-low border border-dark-outline-variant rounded p-2 font-mono text-[10px] leading-relaxed text-dark-on-surface">
                {ANDROID_MANIFEST_WIFI_XML}
              </pre>
              <button
                type="button"
                onClick={() => void handleCopyXml()}
                className="self-end inline-flex items-center gap-1 px-gutter-sm py-1 rounded border border-dark-outline-variant bg-dark-surface-container-low text-dark-primary font-label text-label-sm hover:bg-dark-surface-container cursor-pointer"
              >
                {copiedXml ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Copied XML</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Copy Manifest XML</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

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
