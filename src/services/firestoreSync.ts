import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { LogEntry, LogTone, RigSettings, WordlistState } from '../types/hacknet';

// Validation constants synchronized verbatim with firebase-blueprint.json
const IFACE_PATTERN = /^[a-zA-Z0-9_-]+$/;
const API_BASE_PATTERN = /^https?:\/\/.+/;
const DISPLAY_TIME_PATTERN = /^[0-9]{2}:[0-9]{2}:[0-9]{2}$/;
const ALLOWED_INDUSTRIES: ReadonlyArray<WordlistState['industry']> = [
  'Retail',
  'Tech',
  'Healthcare',
  'General',
];
const ALLOWED_COUNTS = [500, 1000, 2500] as const;
const ALLOWED_TONES: ReadonlyArray<LogTone> = [
  'muted',
  'primary',
  'success',
  'secondary',
  'error',
];

export interface SavedAuditProfile {
  id: string;
  company: string;
  industry: WordlistState['industry'];
  count: number;
}

function sanitizeIface(raw: string): string {
  const trimmed = raw.trim().slice(0, 32);
  return trimmed && IFACE_PATTERN.test(trimmed) ? trimmed : 'wlan0mon';
}

function sanitizeApiBase(raw: string): string {
  const trimmed = raw.trim().slice(0, 200);
  return trimmed.length >= 8 && API_BASE_PATTERN.test(trimmed)
    ? trimmed
    : 'http://localhost:8000';
}

function sanitizeDuration(raw: number): number {
  const num = Number.isFinite(raw) ? Math.round(raw) : 60;
  return Math.min(300, Math.max(5, num));
}

export async function loadRigSettings(uid: string): Promise<RigSettings | null> {
  const path = `users/${uid}/private/rigSettings`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'rigSettings'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      iface: typeof data.iface === 'string' ? sanitizeIface(data.iface) : 'wlan0mon',
      apiBase:
        typeof data.apiBase === 'string'
          ? sanitizeApiBase(data.apiBase)
          : 'http://localhost:8000',
      duration:
        typeof data.duration === 'number' ? sanitizeDuration(data.duration) : 60,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveRigSettings(uid: string, settings: RigSettings): Promise<void> {
  const path = `users/${uid}/private/rigSettings`;
  const payload = {
    ownerId: uid,
    iface: sanitizeIface(settings.iface),
    apiBase: sanitizeApiBase(settings.apiBase),
    duration: sanitizeDuration(settings.duration),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'private', 'rigSettings'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadRuntimeEvents(uid: string): Promise<LogEntry[]> {
  const path = `users/${uid}/runtimeEvents`;
  try {
    const q = query(
      collection(db, 'users', uid, 'runtimeEvents'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(15)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const tone: LogTone = ALLOWED_TONES.includes(data.tone as LogTone)
          ? (data.tone as LogTone)
          : 'muted';
        return {
          id: d.id,
          timestamp:
            typeof data.displayTime === 'string' ? data.displayTime : '00:00:00',
          message: typeof data.message === 'string' ? data.message : '',
          tone,
        };
      })
      .filter((entry) => entry.message.length > 0)
      .reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordRuntimeEvent(
  uid: string,
  entry: LogEntry
): Promise<void> {
  const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${uid}/runtimeEvents/${eventId}`;
  const displayTime = DISPLAY_TIME_PATTERN.test(entry.timestamp)
    ? entry.timestamp
    : '00:00:00';
  const message = entry.message.trim().slice(0, 240);
  if (!message) return;
  const tone: LogTone = ALLOWED_TONES.includes(entry.tone) ? entry.tone : 'muted';

  try {
    await setDoc(doc(db, 'users', uid, 'runtimeEvents', eventId), {
      ownerId: uid,
      displayTime,
      message,
      tone,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadAuditProfiles(uid: string): Promise<SavedAuditProfile[]> {
  const path = `users/${uid}/auditProfiles`;
  try {
    const q = query(
      collection(db, 'users', uid, 'auditProfiles'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const industry: WordlistState['industry'] = ALLOWED_INDUSTRIES.includes(
        data.industry as WordlistState['industry']
      )
        ? (data.industry as WordlistState['industry'])
        : 'General';
      const count = ALLOWED_COUNTS.includes(data.count as (typeof ALLOWED_COUNTS)[number])
        ? Number(data.count)
        : 500;
      return {
        id: d.id,
        company: typeof data.company === 'string' ? data.company : '',
        industry,
        count,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAuditProfile(
  uid: string,
  config: { company: string; industry: WordlistState['industry']; count: number }
): Promise<SavedAuditProfile | null> {
  const company = config.company.trim().slice(0, 120);
  if (!company) return null;
  const industry: WordlistState['industry'] = ALLOWED_INDUSTRIES.includes(config.industry)
    ? config.industry
    : 'General';
  const count = ALLOWED_COUNTS.includes(config.count as (typeof ALLOWED_COUNTS)[number])
    ? config.count
    : 500;
  const profileId = `prof_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/auditProfiles/${profileId}`;

  try {
    await setDoc(doc(db, 'users', uid, 'auditProfiles', profileId), {
      ownerId: uid,
      company,
      industry,
      count,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: profileId, company, industry, count };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAuditProfile(
  uid: string,
  profileId: string
): Promise<void> {
  const path = `users/${uid}/auditProfiles/${profileId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'auditProfiles', profileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
