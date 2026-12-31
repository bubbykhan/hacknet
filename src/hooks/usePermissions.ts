import { useCallback, useEffect, useState } from 'react';

export type PermState = 'granted' | 'prompt' | 'denied' | 'unsupported';

export interface PermissionsSnapshot {
  location: PermState;
  notifications: PermState;
  storage: PermState;
  locationCoords: { lat: number; lng: number } | null;
  lastError: string | null;
}

export function usePermissions(
  onEvent?: (message: string, tone: 'primary' | 'success' | 'secondary' | 'error' | 'muted') => void
) {
  const [snapshot, setSnapshot] = useState<PermissionsSnapshot>({
    location: 'prompt',
    notifications: 'prompt',
    storage: 'prompt',
    locationCoords: null,
    lastError: null,
  });
  const [requesting, setRequesting] = useState(false);

  const refresh = useCallback(async () => {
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

    setSnapshot((prev) => ({
      ...prev,
      location,
      notifications,
      storage,
    }));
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
          const nextState: PermState = err.code === err.PERMISSION_DENIED ? 'denied' : 'prompt';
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

  const requestAll = useCallback(async () => {
    setRequesting(true);
    try {
      if (snapshot.location !== 'granted' && snapshot.location !== 'unsupported') {
        await requestLocation();
      }
      if (
        snapshot.notifications !== 'granted' &&
        snapshot.notifications !== 'unsupported'
      ) {
        await requestNotifications();
      }
      if (snapshot.storage !== 'granted' && snapshot.storage !== 'unsupported') {
        await requestStorage();
      }
    } finally {
      setRequesting(false);
    }
  }, [
    requestLocation,
    requestNotifications,
    requestStorage,
    snapshot.location,
    snapshot.notifications,
    snapshot.storage,
  ]);

  return {
    permissions: snapshot,
    requesting,
    refresh,
    requestLocation,
    requestNotifications,
    requestStorage,
    requestAll,
  };
}
