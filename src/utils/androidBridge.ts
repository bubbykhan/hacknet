export type RuntimePlatform =
  | 'android-native'
  | 'android-pwa'
  | 'android-browser'
  | 'web-browser';

export interface NativeWifiPermissionResult {
  nearbyWifiDevices: boolean;
  accessWifiState: boolean;
  fineLocation?: boolean;
}

export interface HacknetAndroidBridge {
  checkWifiPermissions?: () => NativeWifiPermissionResult | Promise<NativeWifiPermissionResult>;
  requestWifiPermissions?: () => NativeWifiPermissionResult | Promise<NativeWifiPermissionResult>;
}

declare global {
  interface Window {
    HacknetAndroid?: HacknetAndroidBridge;
  }
}

export function getAndroidBridge(): HacknetAndroidBridge | null {
  if (typeof window === 'undefined') return null;
  return window.HacknetAndroid ?? null;
}

export function detectRuntimePlatform(): RuntimePlatform {
  if (typeof window === 'undefined') return 'web-browser';
  if (getAndroidBridge()) return 'android-native';

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isAndroid = /Android/i.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  if (isAndroid && isStandalone) return 'android-pwa';
  if (isAndroid) return 'android-browser';
  return 'web-browser';
}

export function platformLabel(platform: RuntimePlatform): string {
  switch (platform) {
    case 'android-native':
      return 'Android Native Bridge';
    case 'android-pwa':
      return 'Android PWA';
    case 'android-browser':
      return 'Android Browser';
    default:
      return 'Web Browser';
  }
}

export const ANDROID_MANIFEST_WIFI_XML = `<uses-permission android:name="android.permission.NEARBY_WIFI_DEVICES"
    android:usesPermissionFlags="neverForLocation" />
<uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
<uses-permission android:name="android.permission.CHANGE_WIFI_STATE" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />`;
