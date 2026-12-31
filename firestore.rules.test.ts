/**
 * Security Rules Contract Verification for HACKNET (Phase 0 TDD)
 *
 * Documents the 12 Dirty Dozen adversarial cases against firestore.rules.
 * Run against the Firebase Local Emulator Suite when available using
 * @firebase/rules-unit-testing.
 */

export interface RuleTestCase {
  id: string;
  description: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; emailVerified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: RuleTestCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated read of rigSettings',
    operation: 'get',
    path: 'users/alice/private/rigSettings',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Cross-user read of rigSettings',
    operation: 'get',
    path: 'users/alice/private/rigSettings',
    auth: { uid: 'bob', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Cross-user list of auditProfiles',
    operation: 'list',
    path: 'users/alice/auditProfiles',
    auth: { uid: 'bob', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Unverified email write to rigSettings',
    operation: 'create',
    path: 'users/alice/private/rigSettings',
    auth: { uid: 'alice', emailVerified: false },
    payload: {
      ownerId: 'alice',
      iface: 'wlan0mon',
      apiBase: 'http://localhost:8000',
      duration: 60,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Identity spoofing via mismatched ownerId on create',
    operation: 'create',
    path: 'users/bob/auditProfiles/p1',
    auth: { uid: 'bob', emailVerified: true },
    payload: {
      ownerId: 'alice',
      company: 'Acme',
      industry: 'General',
      count: 500,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Shadow field injection (isAdmin: true)',
    operation: 'create',
    path: 'users/alice/private/rigSettings',
    auth: { uid: 'alice', emailVerified: true },
    payload: {
      ownerId: 'alice',
      iface: 'wlan0mon',
      apiBase: 'http://localhost:8000',
      duration: 60,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Duration out of allowed range (5..300)',
    operation: 'create',
    path: 'users/alice/private/rigSettings',
    auth: { uid: 'alice', emailVerified: true },
    payload: {
      ownerId: 'alice',
      iface: 'wlan0mon',
      apiBase: 'http://localhost:8000',
      duration: 9999,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Invalid URI scheme in apiBase',
    operation: 'create',
    path: 'users/alice/private/rigSettings',
    auth: { uid: 'alice', emailVerified: true },
    payload: {
      ownerId: 'alice',
      iface: 'wlan0mon',
      apiBase: 'javascript:alert(1)',
      duration: 60,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Client-spoofed timestamp instead of request.time',
    operation: 'create',
    path: 'users/alice/auditProfiles/p2',
    auth: { uid: 'alice', emailVerified: true },
    payload: {
      ownerId: 'alice',
      company: 'Acme',
      industry: 'Tech',
      count: 1000,
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Immutable ownerId overwrite on update',
    operation: 'update',
    path: 'users/alice/auditProfiles/p1',
    auth: { uid: 'alice', emailVerified: true },
    payload: {
      ownerId: 'bob',
      company: 'Acme',
      industry: 'Tech',
      count: 500,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Tampering with append-only runtimeEvent',
    operation: 'update',
    path: 'users/alice/runtimeEvents/e1',
    auth: { uid: 'alice', emailVerified: true },
    payload: {
      ownerId: 'alice',
      displayTime: '00:00:00',
      message: 'tampered',
      tone: 'error',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Path variable ID poisoning (>128 chars or invalid chars)',
    operation: 'create',
    path: 'users/alice/auditProfiles/../bad_id',
    auth: { uid: 'alice', emailVerified: true },
    payload: {
      ownerId: 'alice',
      company: 'Acme',
      industry: 'General',
      count: 500,
    },
    expected: 'PERMISSION_DENIED',
  },
];
