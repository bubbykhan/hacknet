import { useCallback, useEffect, useRef, useState } from 'react';
import {
  detectRuntimePlatform,
  getAndroidBridge,
  RuntimePlatform,
} from '../utils/androidBridge';

export type PermState =
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'unsupported'
  | 'native-required';

export interface PermissionsSnapshot {
  runtime: RuntimePlatform;
  location: PermState;
  notifications: PermState;
  storage: PermState;
  nearbyWifiDevices: PermState;
  accessWifiState: PermState;
  locationCoords: { lat: number; lng: number } | null;
  lastError: string | null;
}

export function usePermissions(
  onEvent?: (
    message: string,
    tone: 'primary' | 'success' | 'secondary' | 'error' | 'muted'
  ) => void
) {
  const [snapshot, setSnapshot] = useState<PermissionsSnapshot>(() => {
    const runtime = detectRuntimePlatform();
    const hasBridge = runtime === 'android-native';
    return {
      runtime,
      location: 'prompt',
      notifications: 'prompt',
      storage: 'prompt',
      nearbyWifiDevices: hasBridge ? 'prompt' : 'native-required',
      accessWifiState: hasBridge ? 'prompt' : 'native-required',
      locationCoords: null,
      lastError: null,
    };
  });
  const [ready, setReady] = useState(false);
  const [requesting, setRequesting] = useState(false);

  const snapshotRef = useRef<PermissionsSnapshot>(snapshot);
  snapshotRef.current = snapshot;

  const refresh = useCallback(async () => {
    const runtime = detectRuntimePlatform();
    const bridge = getAndroidBridge();

    let location: PermState =
      typeof navigator !== 'undefined' && 'geolocation' in navigator
        ? 'prompt'
        : 'unsupported';

    if (location !== 'unsupported' && navigator.permissions?.query) {
      try {
        const res = await navigator.permissions.query({ name: 'geolocation' });
        location = res.state as PermState;
        res.onchange = () => {
          setSnapshot((prev) => ({ ...prev, location: res.state as PermState }));
        };
      } catch {
        // Browser may not support Permissions API query for geolocation
      }
    }

    let notifications: PermState = 'unsupported';
    if (typeof window !== 'undefined' && 'Notification' in window) {
      notifications =
        Notification.permission === 'default' ? 'prompt' : Notification.permission;
    }

    let storage: PermState = 'unsupported';
    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      try {
        const persisted = await navigator.storage.persisted();
        storage = persisted ? 'granted' : 'prompt';
      } catch {
        storage = 'unsupported';
      }
    }

    let nearbyWifiDevices: PermState = 'native-required';
    let accessWifiState: PermState = 'native-required';

    if (bridge) {
      if (bridge.checkWifiPermissions) {
        try {
          const result = await bridge.checkWifiPermissions();
          nearbyWifiDevices = result.nearbyWifiDevices ? 'granted' : 'prompt';
          accessWifiState = result.accessWifiState ? 'granted' : 'prompt';
        } catch {
          nearbyWifiDevices = 'prompt';
          accessWifiState = 'prompt';
        }
      } else {
        nearbyWifiDevices = 'prompt';
        accessWifiState = 'prompt';
      }
    }

    setSnapshot((prev) => ({
      ...prev,
      runtime,
      location,
      notifications,
      storage,
      nearbyWifiDevices,
      accessWifiState,
    }));
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const requestLocation = useCallback(async (): Promise<PermState> => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setSnapshot((prev) => ({ ...prev, location: 'unsupported' }));
      onEvent?.('Location API unsupported in this browser', 'secondary');
      return 'unsupported';
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            lat: Number(pos.coords.latitude.toFixed(4)),
            lng: Number(pos.coords.longitude.toFixed(4)),
          };
          setSnapshot((prev) => ({
            ...prev,
            location: 'granted',
            locationCoords: coords,
            lastError: null,
          }));
          onEvent?.(`Location granted (${coords.lat}, ${coords.lng})`, 'success');
          resolve('granted');
        },
        (err) => {
          const nextState: PermState =
            err.code === err.PERMISSION_DENIED ? 'denied' : 'prompt';
          setSnapshot((prev) => ({
            ...prev,
            location: nextState,
            lastError: err.message || 'Location request failed',
          }));
          onEvent?.(`Location: ${err.message || nextState}`, 'error');
          resolve(nextState);
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
      );
    });
  }, [onEvent]);

  const requestNotifications = useCallback(async (): Promise<PermState> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setSnapshot((prev) => ({ ...prev, notifications: 'unsupported' }));
      onEvent?.('Notifications API unsupported', 'secondary');
      return 'unsupported';
    }

    try {
      const result = await Notification.requestPermission();
      const mapped: PermState = result === 'default' ? 'prompt' : result;
      setSnapshot((prev) => ({ ...prev, notifications: mapped }));
      onEvent?.(
        `Notifications permission: ${mapped}`,
        mapped === 'granted' ? 'success' : 'secondary'
      );
      return mapped;
    } catch {
      onEvent?.('Notifications permission request failed', 'error');
      return 'denied';
    }
  }, [onEvent]);

  const requestStorage = useCallback(async (): Promise<PermState> => {
    if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
      setSnapshot((prev) => ({ ...prev, storage: 'unsupported' }));
      onEvent?.('Persistent storage API unsupported', 'secondary');
      return 'unsupported';
    }

    try {
      const granted = await navigator.storage.persist();
      const mapped: PermState = granted ? 'granted' : 'denied';
      setSnapshot((prev) => ({ ...prev, storage: mapped }));
      onEvent?.(
        `Persistent storage: ${mapped}`,
        granted ? 'success' : 'muted'
      );
      return mapped;
    } catch {
      onEvent?.('Persistent storage request failed', 'error');
      return 'denied';
    }
  }, [onEvent]);

  const requestNativeWifi = useCallback(async (): Promise<void> => {
    const bridge = getAndroidBridge();
    if (!bridge || !bridge.requestWifiPermissions) {
      setSnapshot((prev) => ({
        ...prev,
        nearbyWifiDevices: 'native-required',
        accessWifiState: 'native-required',
      }));
      onEvent?.(
        'NEARBY_WIFI_DEVICES / ACCESS_WIFI_STATE require a native Android wrapper (blocked by browser/PWA)',
        'secondary'
      );
      return;
    }

    try {
      const result = await bridge.requestWifiPermissions();
      const nearbyState: PermState = result.nearbyWifiDevices ? 'granted' : 'denied';
      const wifiState: PermState = result.accessWifiState ? 'granted' : 'denied';
      setSnapshot((prev) => ({
        ...prev,
        nearbyWifiDevices: nearbyState,
        accessWifiState: wifiState,
        ...(typeof result.fineLocation === 'boolean'
          ? { location: result.fineLocation ? 'granted' : prev.location }
          : {}),
      }));
      onEvent?.(
        `Android Wi-Fi permissions: NEARBY=${nearbyState}, STATE=${wifiState}`,
        result.nearbyWifiDevices && result.accessWifiState ? 'success' : 'secondary'
      );
    } catch {
      setSnapshot((prev) => ({
        ...prev,
        nearbyWifiDevices: 'denied',
        accessWifiState: 'denied',
      }));
      onEvent?.('Native Android Wi-Fi permission request failed', 'error');
    }
  }, [onEvent]);

  const requestAll = useCallback(async () => {
    setRequesting(true);
    try {
      const current = snapshotRef.current;
      if (current.location === 'prompt') {
        await requestLocation();
      }
      if (current.notifications === 'prompt') {
        await requestNotifications();
      }
      if (current.storage === 'prompt') {
        await requestStorage();
      }
      if (
        getAndroidBridge()?.requestWifiPermissions &&
        (current.nearbyWifiDevices === 'prompt' || current.accessWifiState === 'prompt')
      ) {
        await requestNativeWifi();
      }
    } finally {
      setRequesting(false);
    }
  }, [requestLocation, requestNotifications, requestStorage, requestNativeWifi]);

  return {
    permissions: snapshot,
    ready,
    requesting,
    refresh,
    requestLocation,
    requestNotifications,
    requestStorage,
    requestNativeWifi,
    requestAll,
  };
}
