import {
  CrackJobState,
  HealthCheckResult,
  RigSettings,
  WordlistState,
} from '../types/hacknet';

export const DEFAULT_RIG_SETTINGS: RigSettings = {
  iface: 'wlan0mon',
  apiBase: 'http://localhost:8000',
  duration: 60,
};

export const INITIAL_HEALTH_STATE: HealthCheckResult = {
  status: 'offline',
  checkedAt: null,
  detail: 'Not checked yet',
};

export const EMPTY_WORDLIST_STATE: WordlistState = {
  company: '',
  industry: 'General',
  count: 500,
  filename: null,
  status: 'No wordlist loaded from server',
  samples: [],
  maskPattern: null,
  predictedLength: null,
  estimatedKeyspace: null,
  aiConfidence: null,
};

export const INITIAL_CRACK_JOB_STATE: CrackJobState = {
  running: false,
  phase: 1,
  tested: null,
  total: null,
  speedMh: null,
  statusLabel: 'Idle',
};
