import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AIEngineView } from './components/AIEngineView';
import { BottomNav } from './components/BottomNav';
import { CaptureDetailView } from './components/CaptureDetailView';
import { CrackResultView } from './components/CrackResultView';
import { MatrixBackground } from './components/MatrixBackground';
import { MonitorView } from './components/MonitorView';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PermissionsOnboardingModal } from './components/PermissionsOnboardingModal';
import { ScannerView } from './components/ScannerView';
import { SettingsSheet } from './components/SettingsSheet';
import { DetailTopBar, MainTopBar } from './components/TopBar';
import {
  DEFAULT_RIG_SETTINGS,
  EMPTY_WORDLIST_STATE,
  INITIAL_CRACK_JOB_STATE,
  INITIAL_HEALTH_STATE,
} from './data/defaults';
import { auth, googleProvider } from './firebase';
import { usePermissions } from './hooks/usePermissions';
import {
  deleteAuditProfile,
  loadAuditProfiles,
  loadRigSettings,
  loadRuntimeEvents,
  recordRuntimeEvent,
  SavedAuditProfile,
  saveAuditProfile,
  saveRigSettings,
} from './services/firestoreSync';
import {
  AccessPoint,
  CaptureMode,
  CrackJobState,
  HealthCheckResult,
  LogEntry,
  LogTone,
  RigSettings,
  RouteView,
  WordlistState,
} from './types/hacknet';
import { formatTimestamp, safeGet, safeSet } from './utils/storage';

function parseLiveAccessPoints(payload: unknown): AccessPoint[] {
  const list = Array.isArray(payload)
    ? payload
    : payload && typeof payload === 'object' && Array.isArray((payload as { networks?: unknown[] }).networks)
    ? (payload as { networks: unknown[] }).networks
    : [];

  return list
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item) => {
      const bssid = typeof item.bssid === 'string' ? item.bssid : '';
      const ssid = typeof item.ssid === 'string' ? item.ssid : '';
      const rawSec = typeof item.security === 'string' ? item.security.toUpperCase() : 'UNKNOWN';
      const security: AccessPoint['security'] =
        rawSec.includes('WPA3')
          ? 'WPA3'
          : rawSec.includes('WPA2')
          ? 'WPA2'
          : rawSec.includes('OPEN')
          ? 'OPEN'
          : 'UNKNOWN';
      const channel = typeof item.channel === 'number' ? item.channel : 0;
      const rssi = typeof item.rssi === 'number' ? item.rssi : 0;
      return {
        bssid,
        ssid,
        companyName: ssid || 'Unknown',
        industry: 'General' as const,
        security,
        channel,
        rssi,
        activity: (rssi > -65 ? 'high' : 'low') as AccessPoint['activity'],
        clientCount: typeof item.client_count === 'number' ? item.client_count : 0,
        packetsPerSec: typeof item.packets_per_sec === 'number' ? item.packets_per_sec : 0,
        summaryText:
          typeof item.summary === 'string'
            ? item.summary
            : `Live AP · Ch ${channel} · ${rssi} dBm`,
        pcapFile: typeof item.pcap_file === 'string' ? item.pcap_file : null,
        eapolCount: typeof item.eapol_count === 'number' ? item.eapol_count : null,
        pmkidReady: Boolean(item.pmkid_ready),
        frames: [],
        clients: [],
        recoveredKey: null,
        taskId: typeof item.task_id === 'string' ? item.task_id : null,
        winningMethod: null,
        elapsedTime: null,
        aiConfidence: null,
      };
    })
    .filter((ap) => ap.bssid.length > 0);
}

export default function App() {
  const [view, setView] = useState<RouteView>('monitor');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<RigSettings>(() => ({
    iface: safeGet('hacknet_iface', DEFAULT_RIG_SETTINGS.iface),
    apiBase: safeGet('hacknet_api_base', DEFAULT_RIG_SETTINGS.apiBase),
    duration: parseInt(safeGet('hacknet_duration', String(DEFAULT_RIG_SETTINGS.duration)), 10) || 60,
  }));

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState('Not synced yet');
  const [savedProfiles, setSavedProfiles] = useState<SavedAuditProfile[]>([]);

  const [health, setHealth] = useState<HealthCheckResult>(INITIAL_HEALTH_STATE);
  const [accessPoints, setAccessPoints] = useState<AccessPoint[]>([]);
  const [selectedBssid, setSelectedBssid] = useState<string | null>(null);
  const [inspectBssid, setInspectBssid] = useState<string | null>(null);

  const [captureMode, setCaptureMode] = useState<CaptureMode>('eapol');
  const [wordlist, setWordlist] = useState<WordlistState>(EMPTY_WORDLIST_STATE);
  const [checkingServer, setCheckingServer] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('No live scan data · browser runtime');

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [job, setJob] = useState<CrackJobState>(INITIAL_CRACK_JOB_STATE);

  const abortRef = useRef<AbortController | null>(null);
  const userRef = useRef<User | null>(null);
  userRef.current = user;

  const selectedAp = selectedBssid
    ? accessPoints.find((ap) => ap.bssid === selectedBssid) ?? null
    : null;
  const inspectedAp = inspectBssid
    ? accessPoints.find((ap) => ap.bssid === inspectBssid) ?? selectedAp
    : selectedAp;

  const appendLog = useCallback((message: string, tone: LogTone = 'muted', persist = false) => {
    const next: LogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: formatTimestamp(),
      message,
      tone,
    };
    setLogs((prev) => [...prev.slice(-4), next]);
    if (persist && userRef.current?.uid && userRef.current.emailVerified) {
      recordRuntimeEvent(userRef.current.uid, next).catch((err) => {
        console.warn('Runtime event sync failed:', err);
      });
    }
  }, []);

  const handlePermissionEvent = useCallback(
    (message: string, tone: LogTone) => appendLog(message, tone, true),
    [appendLog]
  );

  const {
    permissions,
    ready: permissionsReady,
    requesting: requestingPermissions,
    requestLocation,
    requestNotifications,
    requestStorage,
    requestNativeWifi,
    requestAll: requestAllPermissions,
  } = usePermissions(handlePermissionEvent);

  const [permModalOpen, setPermModalOpen] = useState(false);
  const [permModalReason, setPermModalReason] = useState<'first-open' | 'post-login'>(
    'first-open'
  );

  const hasPromptablePermissions =
    permissions.location === 'prompt' ||
    permissions.notifications === 'prompt' ||
    permissions.storage === 'prompt' ||
    permissions.nearbyWifiDevices === 'prompt' ||
    permissions.accessWifiState === 'prompt';

  // Auto-open permissions prompt on first app launch and first time a user logs in
  useEffect(() => {
    if (!authReady || !permissionsReady || !hasPromptablePermissions) return;

    if (user?.uid) {
      const userKey = `hacknet_perm_prompted_user_${user.uid}`;
      if (safeGet(userKey, '') !== '1') {
        safeSet(userKey, '1');
        safeSet('hacknet_perm_prompted_first_open', '1');
        setPermModalReason('post-login');
        setPermModalOpen(true);
        appendLog('Permissions prompt opened after sign-in', 'primary', false);
      }
      return;
    }

    if (safeGet('hacknet_perm_prompted_first_open', '') !== '1') {
      safeSet('hacknet_perm_prompted_first_open', '1');
      setPermModalReason('first-open');
      setPermModalOpen(true);
      appendLog('First-launch permissions prompt opened', 'primary', false);
    }
  }, [authReady, permissionsReady, hasPromptablePermissions, user?.uid, appendLog]);

  // Auth Readiness Gate & one-time Firestore hydration on sign-in
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser || !nextUser.emailVerified) {
        setSavedProfiles([]);
        setSyncStatus('Local only');
        return;
      }

      setSyncStatus('Syncing with Firestore...');
      try {
        const [cloudSettings, cloudEvents, cloudProfiles] = await Promise.all([
          loadRigSettings(nextUser.uid),
          loadRuntimeEvents(nextUser.uid),
          loadAuditProfiles(nextUser.uid),
        ]);

        if (cloudSettings) {
          setSettings(cloudSettings);
          safeSet('hacknet_iface', cloudSettings.iface);
          safeSet('hacknet_api_base', cloudSettings.apiBase);
          safeSet('hacknet_duration', String(cloudSettings.duration));
        }
        if (cloudEvents.length > 0) {
          setLogs(cloudEvents.slice(-5));
        }
        setSavedProfiles(cloudProfiles);
        setSyncStatus(`Synced (${formatTimestamp()})`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Sync failed';
        setSyncStatus(msg.includes('Quota exceeded') ? 'Daily quota exceeded' : 'Sync error');
      }
    });
    return unsub;
  }, []);

  const checkServerHealth = useCallback(
    async (baseUrl?: string, silent = false) => {
      const targetBase = (baseUrl ?? settings.apiBase).replace(/\/+$/, '');
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setHealth((prev) => ({
        ...prev,
        status: 'checking',
        detail: `GET ${targetBase}/health`,
      }));

      const timeout = window.setTimeout(() => controller.abort(), 3000);
      try {
        const res = await fetch(`${targetBase}/health`, {
          method: 'GET',
          signal: controller.signal,
        });
        window.clearTimeout(timeout);
        const now = formatTimestamp();
        if (res.ok) {
          setHealth({
            status: 'online',
            checkedAt: now,
            detail: `HTTP ${res.status} OK from ${targetBase}/health`,
            httpStatus: res.status,
          });
          if (!silent) appendLog(`Health check OK (HTTP ${res.status})`, 'success', true);
          return true;
        }
        setHealth({
          status: 'offline',
          checkedAt: now,
          detail: `HTTP ${res.status} from ${targetBase}/health`,
          httpStatus: res.status,
        });
        if (!silent) appendLog(`Health check failed (HTTP ${res.status})`, 'error', true);
        return false;
      } catch (err) {
        window.clearTimeout(timeout);
        const now = formatTimestamp();
        const reason =
          err instanceof DOMException && err.name === 'AbortError'
            ? 'Request timed out (3s)'
            : 'Server unreachable (network/CORS)';
        setHealth({
          status: 'offline',
          checkedAt: now,
          detail: `${reason} at ${targetBase}`,
        });
        if (!silent) appendLog(`Health check: ${reason}`, 'secondary', true);
        return false;
      }
    },
    [appendLog, settings.apiBase]
  );

  useEffect(() => {
    appendLog('Runtime initialized (live-only mode)', 'primary', false);
    void checkServerHealth(undefined, true);
    return () => {
      abortRef.current?.abort();
    };
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      appendLog('Signed in with Google', 'success', false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      appendLog(`Auth: ${msg.slice(0, 80)}`, 'secondary', false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSavedProfiles([]);
      setSyncStatus('Signed out');
      appendLog('Signed out of Firebase', 'muted', false);
    } catch (err) {
      console.warn('Sign-out error:', err);
    }
  };

  const handleSaveSettings = async (next: RigSettings) => {
    setSettings(next);
    safeSet('hacknet_iface', next.iface);
    safeSet('hacknet_api_base', next.apiBase);
    safeSet('hacknet_duration', String(next.duration));
    appendLog(`Settings saved (${next.iface})`, 'success', true);

    if (user?.uid && user.emailVerified) {
      try {
        await saveRigSettings(user.uid, next);
        setSyncStatus(`Settings synced (${formatTimestamp()})`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Save failed';
        setSyncStatus(msg.includes('Quota exceeded') ? 'Daily quota exceeded' : 'Save error');
      }
    }

    void checkServerHealth(next.apiBase);
  };

  const handleSelectTarget = (ap: AccessPoint) => {
    setSelectedBssid(ap.bssid);
    setInspectBssid(ap.bssid);
    safeSet('hacknet_selected_ssid', ap.ssid);
  };

  const handleRescan = async () => {
    setScanning(true);
    const targetBase = settings.apiBase.replace(/\/+$/, '');
    setScanStatus(`Checking ${targetBase}/api/status/scan`);
    appendLog('Requested read-only scan status', 'primary', false);

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(`${targetBase}/api/status/scan`, {
        method: 'GET',
        signal: controller.signal,
      });
      window.clearTimeout(timeout);
      const now = formatTimestamp();
      if (!res.ok) {
        setHealth({
          status: 'offline',
          checkedAt: now,
          detail: `HTTP ${res.status} from ${targetBase}/api/status/scan`,
          httpStatus: res.status,
        });
        setAccessPoints([]);
        setScanStatus(`HTTP ${res.status} · no live networks returned`);
        appendLog(`Scan status HTTP ${res.status}`, 'error', true);
        setScanning(false);
        return;
      }
      const data: unknown = await res.json();
      const parsed = parseLiveAccessPoints(data);
      setHealth({
        status: 'online',
        checkedAt: now,
        detail: `HTTP ${res.status} OK · ${parsed.length} networks`,
        httpStatus: res.status,
      });
      setAccessPoints(parsed);
      setSelectedBssid((prev) =>
        prev && parsed.some((ap) => ap.bssid === prev) ? prev : parsed[0]?.bssid ?? null
      );
      setScanStatus(
        parsed.length > 0
          ? `${parsed.length} live networks loaded`
          : 'Server online · 0 live networks reported'
      );
      appendLog(`Scan status OK (${parsed.length} live APs)`, 'success', true);
    } catch (err) {
      window.clearTimeout(timeout);
      const now = formatTimestamp();
      const reason =
        err instanceof DOMException && err.name === 'AbortError'
          ? 'Timed out'
          : 'Unreachable';
      setAccessPoints([]);
      setSelectedBssid(null);
      setHealth({
        status: 'offline',
        checkedAt: now,
        detail: `${reason} at ${targetBase}`,
      });
      setScanStatus('No live scan data · server unreachable');
      appendLog(`Scan check failed (${reason})`, 'secondary', true);
    } finally {
      setScanning(false);
    }
  };

  const handleRequestWordlist = async (config: {
    company: string;
    industry: WordlistState['industry'];
    count: number;
  }) => {
    setCheckingServer(true);
    setWordlist((prev) => ({
      ...prev,
      company: config.company,
      industry: config.industry,
      count: config.count,
      status: 'Checking server health (read-only mode)',
    }));

    if (user?.uid && user.emailVerified && config.company.trim().length > 0) {
      try {
        const saved = await saveAuditProfile(user.uid, config);
        if (saved) {
          setSavedProfiles((prev) => [saved, ...prev].slice(0, 10));
          setSyncStatus(`Profile saved (${formatTimestamp()})`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Save failed';
        setSyncStatus(msg.includes('Quota exceeded') ? 'Daily quota exceeded' : 'Save error');
      }
    }

    const online = await checkServerHealth();
    setWordlist((prev) => ({
      ...prev,
      status: online
        ? 'Server reachable · no wordlist data loaded'
        : 'Server unreachable · no data fabricated',
    }));
    appendLog(`Profile updated (${config.industry}, ${config.count})`, 'muted', true);
    setCheckingServer(false);
  };

  const handleDeleteProfile = async (profileId: string) => {
    if (!user?.uid || !user.emailVerified) return;
    try {
      await deleteAuditProfile(user.uid, profileId);
      setSavedProfiles((prev) => prev.filter((p) => p.id !== profileId));
      appendLog('Deleted saved profile', 'muted', false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Delete failed';
      setSyncStatus(msg.includes('Quota exceeded') ? 'Daily quota exceeded' : 'Delete error');
    }
  };

  const handleSelectPhase = (phase: 1 | 2) => {
    setJob((prev) => ({
      ...prev,
      phase,
      statusLabel: prev.running
        ? prev.statusLabel
        : phase === 1
        ? 'Idle'
        : 'Unavailable',
    }));
  };

  const isDetailView = view === 'capture-detail' || view === 'crack-result';

  return (
    <div className="min-h-screen w-full bg-[#070A0A]">
      <div className="min-h-screen max-w-[390px] mx-auto bg-dark-surface relative flex flex-col sm:border-x sm:border-dark-outline-variant/60">
        <MatrixBackground />
        <OfflineIndicator />

        {!isDetailView ? (
          <MainTopBar
            settings={settings}
            backendStatus={health.status}
            onOpenSettings={() => setSettingsOpen(true)}
            onLogoClick={() => setView('monitor')}
          />
        ) : view === 'capture-detail' ? (
          <DetailTopBar
            title="EAPOL Capture"
            subtitle={inspectedAp?.pcapFile ?? 'No capture file'}
            badgeText={
              inspectedAp && inspectedAp.eapolCount !== null
                ? `${inspectedAp.eapolCount}/4 Valid`
                : 'No Data'
            }
            badgeTone={
              inspectedAp && inspectedAp.eapolCount === 4 ? 'success' : 'muted'
            }
            backLabel="Back to Scanner"
            onBack={() => setView('scanner')}
          />
        ) : (
          <DetailTopBar
            title="Crack Result"
            subtitle={selectedAp?.taskId ?? 'No active task'}
            badgeText={selectedAp?.recoveredKey ? 'Recovered' : 'Empty'}
            badgeTone={selectedAp?.recoveredKey ? 'success' : 'muted'}
            backLabel="Back to Monitor"
            onBack={() => setView('monitor')}
          />
        )}

        {view === 'monitor' && (
          <MonitorView
            target={selectedAp}
            captureMode={captureMode}
            onCaptureModeChange={setCaptureMode}
            job={job}
            wordlist={wordlist}
            health={health}
            logs={logs}
            onCheckHealth={() => void checkServerHealth()}
            onGoToScanner={() => setView('scanner')}
            onViewResult={() => setView('crack-result')}
            onSelectPhase={handleSelectPhase}
            onOpenFrames={() => {
              setInspectBssid(selectedAp?.bssid ?? null);
              setView('capture-detail');
            }}
          />
        )}

        {view === 'scanner' && (
          <ScannerView
            accessPoints={accessPoints}
            selectedBssid={selectedBssid}
            scanStatus={scanStatus}
            scanning={scanning}
            health={health}
            locationPermission={permissions.location}
            requestingPermissions={requestingPermissions}
            onRequestPermissions={() => void requestAllPermissions()}
            onRescan={() => void handleRescan()}
            onSelectForMonitor={(ap) => {
              handleSelectTarget(ap);
              setView('monitor');
            }}
            onInspectFrames={(ap) => {
              handleSelectTarget(ap);
              setInspectBssid(ap.bssid);
              setView('capture-detail');
            }}
          />
        )}

        {view === 'capture-detail' && (
          <CaptureDetailView
            target={inspectedAp}
            onViewResult={() => setView('crack-result')}
            onSetAsTarget={() => {
              if (inspectedAp) handleSelectTarget(inspectedAp);
              setView('monitor');
            }}
            onBackToScanner={() => setView('scanner')}
          />
        )}

        {view === 'ai-engine' && (
          <AIEngineView
            wordlist={wordlist}
            savedProfiles={savedProfiles}
            signedIn={Boolean(user && user.emailVerified)}
            checking={checkingServer}
            onRequestWordlist={(cfg) => void handleRequestWordlist(cfg)}
            onDeleteProfile={(id) => void handleDeleteProfile(id)}
            onSelectProfile={(profile) =>
              setWordlist((prev) => ({
                ...prev,
                company: profile.company,
                industry: profile.industry,
                count: profile.count,
              }))
            }
            onQueueInMonitor={() => setView('monitor')}
            onLogEvent={(msg, tone) => appendLog(msg, tone, true)}
          />
        )}

        {view === 'crack-result' && (
          <CrackResultView
            target={selectedAp}
            wordlist={wordlist}
            speedMh={job.speedMh}
            onNextTarget={() => setView('scanner')}
          />
        )}

        <BottomNav currentView={view} onNavigate={(tab) => setView(tab)} />

        <SettingsSheet
          open={settingsOpen}
          settings={settings}
          health={health}
          user={user}
          authReady={authReady}
          syncStatus={syncStatus}
          permissions={permissions}
          requestingPermissions={requestingPermissions}
          onRequestLocation={() => void requestLocation()}
          onRequestNotifications={() => void requestNotifications()}
          onRequestStorage={() => void requestStorage()}
          onRequestNativeWifi={() => void requestNativeWifi()}
          onRequestAllPermissions={() => void requestAllPermissions()}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onCheckHealth={() => void checkServerHealth()}
          onClose={() => setSettingsOpen(false)}
          onSave={(next) => void handleSaveSettings(next)}
        />

        <PermissionsOnboardingModal
          open={permModalOpen && !settingsOpen}
          reason={permModalReason}
          userName={user?.displayName || user?.email || null}
          permissions={permissions}
          requesting={requestingPermissions}
          onRequestLocation={() => void requestLocation()}
          onRequestNotifications={() => void requestNotifications()}
          onRequestStorage={() => void requestStorage()}
          onRequestNativeWifi={() => void requestNativeWifi()}
          onAllowAll={() => void requestAllPermissions()}
          onClose={() => setPermModalOpen(false)}
        />
      </div>
    </div>
  );
}
