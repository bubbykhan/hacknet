export type RouteView =
  | 'monitor'
  | 'scanner'
  | 'capture-detail'
  | 'ai-engine'
  | 'crack-result';

export type SecurityProtocol = 'WPA2' | 'WPA3' | 'OPEN' | 'UNKNOWN';
export type ActivityLevel = 'high' | 'low';
export type CaptureMode = 'eapol' | 'pmkid';
export type BackendStatus = 'checking' | 'online' | 'offline';

export interface HealthCheckResult {
  status: BackendStatus;
  checkedAt: string | null;
  detail: string;
  httpStatus?: number;
}

export interface EapolFrame {
  id: string;
  label: string;
  direction: string;
  timestamp: string;
  captured: boolean;
}

export interface ClientStation {
  mac: string;
  packets: number;
  priority: 'High' | 'Idle';
}

export interface AccessPoint {
  bssid: string;
  ssid: string;
  companyName: string;
  industry: 'Retail' | 'Tech' | 'Healthcare' | 'General';
  security: SecurityProtocol;
  channel: number;
  rssi: number;
  activity: ActivityLevel;
  clientCount: number;
  packetsPerSec: number;
  summaryText: string;
  pcapFile: string | null;
  eapolCount: number | null;
  pmkidReady: boolean;
  frames: EapolFrame[];
  clients: ClientStation[];
  recoveredKey: string | null;
  taskId: string | null;
  winningMethod: string | null;
  elapsedTime: string | null;
  aiConfidence: number | null;
}

export interface RigSettings {
  iface: string;
  apiBase: string;
  duration: number;
}

export interface WordlistState {
  company: string;
  industry: 'Retail' | 'Tech' | 'Healthcare' | 'General';
  count: number;
  filename: string | null;
  status: string;
  samples: string[];
  maskPattern: string | null;
  predictedLength: number | null;
  estimatedKeyspace: string | null;
  aiConfidence: number | null;
}

export type LogTone = 'muted' | 'primary' | 'success' | 'secondary' | 'error';

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  tone: LogTone;
}

export interface CrackJobState {
  running: boolean;
  phase: 1 | 2;
  tested: number | null;
  total: number | null;
  speedMh: number | null;
  statusLabel: string;
}
