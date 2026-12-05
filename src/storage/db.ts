import { Match, UserProfile, UserPersonalStats, DetailedUserCareerStats } from '../types/cricket';
import { api } from '../services/api';
import {
  saveFirestoreUser,
  getAllFirestoreUsers,
  deleteFirestoreUser,
  signOutFirebaseUser,
  saveFirestoreMatch,
  getFirestoreMatch,
  getAllFirestoreActiveMatches,
  getAllFirestoreCompletedMatches,
  deleteFirestoreMatch,
} from '../services/firebase';

const DB_NAME = 'CricketScorerDB_v2';
const DB_VERSION = 2;
const STORE_ACTIVE_MATCHES = 'activeMatches';
const STORE_COMPLETED_MATCHES = 'completedMatches';
const STORE_SETTINGS = 'settings';
const STORE_USERS = 'users';

const LOCAL_STORAGE_ACTIVE_MATCHES_KEY = 'cricket_scorer_active_matches_v2';
const LOCAL_STORAGE_CURRENT_MATCH_ID_KEY = 'cricket_scorer_current_match_id_v2';
const LOCAL_STORAGE_USER_HISTORY_PREFIX = 'cricket_scorer_history_usr_';
const LOCAL_STORAGE_ALL_COMPLETED_MATCHES_KEY = 'cricket_scorer_all_completed_v2';
const LOCAL_STORAGE_SETTINGS_KEY = 'cricket_scorer_settings_v2';
const LOCAL_STORAGE_CURRENT_USER_ID_KEY = 'cricket_scorer_active_user_id_v2';
const LOCAL_STORAGE_ALL_USERS_KEY = 'cricket_scorer_all_users_v2';
const LOCAL_STORAGE_DELETED_USER_IDS_KEY = 'cricket_scorer_deleted_user_ids_v2';
const LOCAL_STORAGE_DELETED_MATCH_IDS_KEY = 'cricket_scorer_deleted_match_ids_v2';
const FRESH_CLEAN_INIT_KEY = 'cricket_scorer_fresh_app_v15';

export const PAST_DEPRECATED_USER_IDS = [
  'usr_1789223871976_7zt48',
  'usr_1790519199881_292zs',
  'usr_1791009706460_5tm90',
  'usr_1791009948205_7jygy',
  'usr_1791009969458_t54da',
  'usr_1791009976804_w5gqx',
  'usr_1791009983190_6tv87',
  'usr_1791009989111_dc5jk',
  'usr_1791009995435_rpit1',
  'usr_1791010000751_sq52a',
  'usr_1791010013793_7t0ft',
  'usr_1791010026341_zcpky',
  'usr_1791010037276_51nm4',
  'usr_1791010045642_og6d2',
  'usr_1791010052963_vnqpo',
  'usr_1791010063197_41gl3',
];

export const FRESH_APP_EPOCH = 1791687000000;

export const MAX_PROFILES = 40;
export const MAX_COMPLETED_MATCHES_PER_USER = 50;
export const MAX_STATS_MATCHES = 300;

export interface AppSettings {
  theme: 'light' | 'dark';
  enableSound?: boolean;
  vibrateOnBoundary?: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  enableSound: false,
  vibrateOnBoundary: false,
};

export interface LocalBootSnapshot {
  settings: AppSettings;
  allUsers: UserProfile[];
  currentUser: UserProfile | null;
  activeMatches: Match[];
  activeMatch: Match | null;
  completedMatches: Match[];
  needsCleanInit: boolean;
}

function stripSnapshotsForRemote(match: Match): Match {
  return {
    ...match,
    historySnapshots: [],
    redoSnapshots: [],
  };
}

export function getLocalDeletedMatchIds(): Set<string> {
  if (typeof localStorage === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_DELETED_MATCH_IDS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr);
    }
  } catch (_) {}
  return new Set();
}

export function recordLocalDeletedMatchId(id: string): void {
  if (typeof localStorage === 'undefined' || !id) return;
  try {
    const set = getLocalDeletedMatchIds();
    set.add(id);
    const trimmed = Array.from(set).slice(-300);
    localStorage.setItem(LOCAL_STORAGE_DELETED_MATCH_IDS_KEY, JSON.stringify(trimmed));
  } catch (_) {}
}

export function unmarkLocalDeletedMatchId(id: string): void {
  if (typeof localStorage === 'undefined' || !id) return;
  try {
    const set = getLocalDeletedMatchIds();
    if (set.has(id)) {
      set.delete(id);
      localStorage.setItem(LOCAL_STORAGE_DELETED_MATCH_IDS_KEY, JSON.stringify(Array.from(set)));
    }
  } catch (_) {}
}

function getLocalDeletedUserIds(): Set<string> {
  const set = new Set<string>(PAST_DEPRECATED_USER_IDS);
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_DELETED_USER_IDS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        arr.forEach((id) => set.add(id));
      }
    }
  } catch (_) {}
  return set;
}

function recordLocalDeletedUserId(id: string): void {
  try {
    const set = getLocalDeletedUserIds();
    set.add(id);
    localStorage.setItem(LOCAL_STORAGE_DELETED_USER_IDS_KEY, JSON.stringify(Array.from(set)));
  } catch (_) {}
}

function unmarkLocalDeletedUserId(id: string): void {
  try {
    const set = getLocalDeletedUserIds();
    if (set.has(id)) {
      set.delete(id);
      localStorage.setItem(LOCAL_STORAGE_DELETED_USER_IDS_KEY, JSON.stringify(Array.from(set)));
    }
  } catch (_) {}
}

function mergeDeletedUserIds(ids: string[]): void {
  if (!Array.isArray(ids) || ids.length === 0) return;
  try {
    const set = getLocalDeletedUserIds();
    ids.forEach((id) => set.add(id));
    localStorage.setItem(LOCAL_STORAGE_DELETED_USER_IDS_KEY, JSON.stringify(Array.from(set)));
  } catch (_) {}
}

function isValidVerifiedUser(u: UserProfile | null | undefined, deletedSet: Set<string>): u is UserProfile {
  return Boolean(
    u &&
      u.id &&
      !deletedSet.has(u.id) &&
      !PAST_DEPRECATED_USER_IDS.includes(u.id) &&
      (u.createdAt || 0) >= FRESH_APP_EPOCH &&
      u.id !== 'usr_default_scorer' &&
      u.name?.trim().toLowerCase() !== 'scorer'
  );
}

/**
 * Synchronous zero-latency local boot snapshot for instant UI rendering (<5ms).
 * Network/Firestore/IndexedDB reconciliation runs non-blocking right after first paint.
 */
export function getLocalBootSnapshot(): LocalBootSnapshot {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return {
      settings: DEFAULT_SETTINGS,
      allUsers: [],
      currentUser: null,
      activeMatches: [],
      activeMatch: null,
      completedMatches: [],
      needsCleanInit: false,
    };
  }

  let settings: AppSettings = DEFAULT_SETTINGS;
  try {
    const rawSettings = localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
    if (rawSettings) {
      settings = { ...DEFAULT_SETTINGS, ...JSON.parse(rawSettings) };
    }
  } catch (_) {}

  const needsCleanInit = !localStorage.getItem(FRESH_CLEAN_INIT_KEY);
  if (needsCleanInit) {
    return {
      settings,
      allUsers: [],
      currentUser: null,
      activeMatches: [],
      activeMatch: null,
      completedMatches: [],
      needsCleanInit: true,
    };
  }

  const deletedUsers = getLocalDeletedUserIds();
  const deletedMatches = getLocalDeletedMatchIds();

  let allUsers: UserProfile[] = [];
  try {
    const rawUsers = localStorage.getItem(LOCAL_STORAGE_ALL_USERS_KEY);
    if (rawUsers) {
      const parsed = JSON.parse(rawUsers);
      if (Array.isArray(parsed)) {
        allUsers = parsed.filter((u) => isValidVerifiedUser(u, deletedUsers));
      }
    }
  } catch (_) {}

  let currentUser: UserProfile | null = null;
  try {
    const activeId = localStorage.getItem(LOCAL_STORAGE_CURRENT_USER_ID_KEY);
    if (activeId && activeId !== 'usr_default_scorer' && !deletedUsers.has(activeId)) {
      currentUser = allUsers.find((u) => u.id === activeId) || null;
    }
  } catch (_) {}

  let activeMatches: Match[] = [];
  try {
    const rawActive = localStorage.getItem(LOCAL_STORAGE_ACTIVE_MATCHES_KEY);
    if (rawActive) {
      const parsed = JSON.parse(rawActive);
      if (Array.isArray(parsed)) {
        activeMatches = parsed
          .filter((m) => m && m.id && m.status !== 'COMPLETED' && !deletedMatches.has(m.id))
          .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
      }
    }
  } catch (_) {}

  let activeMatch: Match | null = null;
  try {
    const currentMatchId = localStorage.getItem(LOCAL_STORAGE_CURRENT_MATCH_ID_KEY);
    if (currentMatchId && !deletedMatches.has(currentMatchId)) {
      activeMatch = activeMatches.find((m) => m.id === currentMatchId) || null;
    }
    if (!activeMatch && activeMatches.length > 0) {
      activeMatch = activeMatches[0];
    }
  } catch (_) {}

  let completedMatches: Match[] = [];
  try {
    const rawCompleted = localStorage.getItem(LOCAL_STORAGE_ALL_COMPLETED_MATCHES_KEY);
    if (rawCompleted) {
      const parsed = JSON.parse(rawCompleted);
      if (Array.isArray(parsed)) {
        completedMatches = parsed
          .filter((m) => m && m.id && m.status === 'COMPLETED' && !deletedMatches.has(m.id))
          .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
      }
    }
  } catch (_) {}

  return {
    settings,
    allUsers,
    currentUser,
    activeMatches,
    activeMatch,
    completedMatches,
    needsCleanInit: false,
  };
}

export async function ensureFreshCleanStateIfNeeded(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const isClean = localStorage.getItem(FRESH_CLEAN_INIT_KEY);
    if (!isClean) {
      await clearAllUserData(true);
      localStorage.setItem(FRESH_CLEAN_INIT_KEY, 'true');
      return true;
    }
  } catch (e) {
    console.warn('ensureFreshCleanStateIfNeeded error:', e);
  }
  return false;
}

export async function clearAllUserData(wipeUsers = false): Promise<void> {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (wipeUsers) {
        if (key.startsWith('cricket_scorer_')) {
          keysToRemove.push(key);
        }
      } else {
        if (key.startsWith('cricket_scorer_active_') || key.startsWith('cricket_scorer_history_')) {
          keysToRemove.push(key);
        }
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));

    try {
      const db = await getIDB();
      const storesToClear = wipeUsers
        ? [STORE_ACTIVE_MATCHES, STORE_COMPLETED_MATCHES, STORE_USERS]
        : [STORE_ACTIVE_MATCHES, STORE_COMPLETED_MATCHES];
      const tx = db.transaction(storesToClear, 'readwrite');
      storesToClear.forEach((s) => tx.objectStore(s).clear());
    } catch (_) {}

    if (wipeUsers) {
      try {
        await api.resetAllData(true);
      } catch (_) {}
    }
  } catch (e) {
    console.warn('clearAllUserData error:', e);
  }
}

export const createInitialStats = (): UserPersonalStats => ({
  matchesPlayed: 0,
  matchesWon: 0,
  matchesLost: 0,
  totalRuns: 0,
  highestScore: 0,
  ballsFaced: 0,
  inningsBatted: 0,
  dismissals: 0,
  fours: 0,
  sixes: 0,
  halfCenturies: 0,
  centuries: 0,
  totalWickets: 0,
  oversBowledBalls: 0,
  runsConceded: 0,
  maidens: 0,
  fiveWicketsHaul: 0,
  bestBowling: null,
  totalCatches: 0,
  totalRunOuts: 0,
  totalStumpings: 0,
  hatTricks: 0,
  manOfTheMatchCount: 0,
  matchIdsCounted: [],
});

let dbPromise: Promise<IDBDatabase> | null = null;

function getIDB(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.reject(new Error('IndexedDB not supported'));
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_ACTIVE_MATCHES)) {
          db.createObjectStore(STORE_ACTIVE_MATCHES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_COMPLETED_MATCHES)) {
          db.createObjectStore(STORE_COMPLETED_MATCHES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_USERS)) {
          db.createObjectStore(STORE_USERS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
          db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => console.warn('IndexedDB upgrade blocked');
    } catch (e) {
      reject(e);
    }
  });

  return dbPromise;
}

// ----------------- User Profiles Management -----------------

export async function getLocalCachedUsers(): Promise<UserProfile[]> {
  const userMap = new Map<string, UserProfile>();
  const deletedSet = getLocalDeletedUserIds();

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_ALL_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserProfile[];
      if (Array.isArray(parsed)) {
        for (const u of parsed) {
          if (isValidVerifiedUser(u, deletedSet)) {
            userMap.set(u.id, u);
          }
        }
      }
    }
  } catch (_) {}

  try {
    const db = await getIDB();
    const tx = db.transaction(STORE_USERS, 'readonly');
    const store = tx.objectStore(STORE_USERS);
    const idbUsers: UserProfile[] = await new Promise((resolve) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
    for (const u of idbUsers) {
      if (isValidVerifiedUser(u, deletedSet) && !userMap.has(u.id)) {
        userMap.set(u.id, u);
      }
    }
  } catch (_) {}

  return Array.from(userMap.values());
}

let inFlightGetAllUsers: Promise<UserProfile[]> | null = null;

export async function getAllUsers(): Promise<UserProfile[]> {
  if (inFlightGetAllUsers) {
    return inFlightGetAllUsers;
  }

  inFlightGetAllUsers = (async () => {
    const localUsers = await getLocalCachedUsers();
    const deletedSet = getLocalDeletedUserIds();
    const mergedMap = new Map<string, UserProfile>();

    for (const u of localUsers) {
      if (isValidVerifiedUser(u, deletedSet)) {
        mergedMap.set(u.id, u);
      }
    }

    // Fetch Firestore and Server users in parallel
    const [fsResult, serverResult] = await Promise.allSettled([
      getAllFirestoreUsers(),
      api.getAllUsers(),
    ]);

    if (fsResult.status === 'fulfilled' && Array.isArray(fsResult.value)) {
      for (const u of fsResult.value) {
        if (isValidVerifiedUser(u, deletedSet)) {
          const existing = mergedMap.get(u.id);
          if (!existing) {
            mergedMap.set(u.id, u);
          } else {
            const useFirestoreStats =
              u.stats && (u.stats.matchesPlayed || 0) >= (existing.stats?.matchesPlayed || 0);
            mergedMap.set(u.id, {
              ...existing,
              ...u,
              stats: useFirestoreStats ? u.stats : existing.stats,
              pastMatchIds: Array.from(
                new Set([...(existing.pastMatchIds || []), ...(u.pastMatchIds || [])])
              ),
            });
          }
        }
      }
    }

    const serverUserIds = new Set<string>();
    if (serverResult.status === 'fulfilled' && serverResult.value?.success) {
      const res = serverResult.value;
      if (Array.isArray(res.deletedUserIds)) {
        mergeDeletedUserIds(res.deletedUserIds);
        res.deletedUserIds.forEach((id) => deletedSet.add(id));
      }
      if (Array.isArray(res.users)) {
        for (const u of res.users) {
          if (isValidVerifiedUser(u, deletedSet)) {
            serverUserIds.add(u.id);
            const existing = mergedMap.get(u.id);
            if (!existing) {
              mergedMap.set(u.id, u);
            } else {
              const useServerStats =
                u.stats && (u.stats.matchesPlayed || 0) > (existing.stats?.matchesPlayed || 0);
              if (useServerStats) {
                mergedMap.set(u.id, { ...existing, ...u });
              }
            }
          }
        }
      }
    }

    for (const id of deletedSet) mergedMap.delete(id);
    for (const id of PAST_DEPRECATED_USER_IDS) mergedMap.delete(id);

    const finalUsers = Array.from(mergedMap.values());

    // Push any users missing from central server only if there is an actual diff
    const hasMissingOnServer =
      serverResult.status === 'fulfilled' &&
      finalUsers.some((u) => !serverUserIds.has(u.id));
    if (hasMissingOnServer) {
      api.syncUsers(finalUsers).catch(() => {});
    }

    try {
      localStorage.setItem(LOCAL_STORAGE_ALL_USERS_KEY, JSON.stringify(finalUsers));
    } catch (_) {}

    try {
      const db = await getIDB();
      const tx = db.transaction(STORE_USERS, 'readwrite');
      const store = tx.objectStore(STORE_USERS);
      for (const u of finalUsers) {
        store.put(u);
      }
    } catch (_) {}

    return finalUsers;
  })();

  try {
    return await inFlightGetAllUsers;
  } finally {
    inFlightGetAllUsers = null;
  }
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  const all = await getAllUsers();
  if (all.length === 0) return null;

  try {
    const activeId = localStorage.getItem(LOCAL_STORAGE_CURRENT_USER_ID_KEY);
    if (activeId && activeId !== 'usr_default_scorer') {
      const found = all.find((u) => u.id === activeId);
      if (found) return found;
    }
  } catch (_) {}

  return null;
}

export async function setCurrentUserId(userId: string | null): Promise<void> {
  try {
    if (!userId) {
      localStorage.removeItem(LOCAL_STORAGE_CURRENT_USER_ID_KEY);
    } else {
      localStorage.setItem(LOCAL_STORAGE_CURRENT_USER_ID_KEY, userId);
    }
  } catch (e) {
    console.warn('Set active user id failed:', e);
  }
}

export async function createProfile(
  name: string,
  options?: Partial<UserProfile>
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  const cleanName = name.trim();
  if (!cleanName) {
    return { success: false, error: 'Username cannot be empty.' };
  }
  if (cleanName.length < 2) {
    return { success: false, error: 'Username must be at least 2 characters.' };
  }

  const existingUsers = await getAllUsers();
  if (existingUsers.some((u) => u.name.trim().toLowerCase() === cleanName.toLowerCase())) {
    return { success: false, error: 'Username already exists. Please write a different username.' };
  }
  if (existingUsers.length >= MAX_PROFILES) {
    return { success: false, error: `Maximum limit of ${MAX_PROFILES} verified accounts reached.` };
  }

  try {
    const permanentUid = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    const res = await api.registerUser({
      id: permanentUid,
      name: cleanName,
      role: options?.role,
      battingStyle: options?.battingStyle,
      bowlingStyle: options?.bowlingStyle,
    });

    if (res?.success && res.user) {
      const newUser: UserProfile = {
        ...res.user,
        id: res.user.id || permanentUid,
        isVerified: true,
      };

      unmarkLocalDeletedUserId(newUser.id);
      await setCurrentUserId(newUser.id);

      const updated = [...existingUsers.filter((u) => u.id !== newUser.id), newUser];
      try {
        localStorage.setItem(LOCAL_STORAGE_ALL_USERS_KEY, JSON.stringify(updated));
      } catch (_) {}

      try {
        const db = await getIDB();
        const tx = db.transaction(STORE_USERS, 'readwrite');
        tx.objectStore(STORE_USERS).put(newUser);
      } catch (_) {}

      saveFirestoreUser(newUser).catch((fsErr) =>
        console.warn('saveFirestoreUser warning:', fsErr)
      );

      return { success: true, user: newUser };
    }
    return { success: false, error: (res as any)?.error || 'Failed to create user profile' };
  } catch (err: any) {
    return { success: false, error: err.message || 'Registration failed' };
  }
}

export async function loginProfileByUsername(
  name: string
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  const cleanName = name.trim();
  if (!cleanName) {
    return { success: false, error: 'Please enter your username.' };
  }

  const localUsers = await getLocalCachedUsers();
  const matchedLocal = localUsers.find(
    (u) => u.name.trim().toLowerCase() === cleanName.toLowerCase()
  );

  try {
    const res = await api.loginUser(cleanName);
    if (res?.success && res.user) {
      await setCurrentUserId(res.user.id);
      return { success: true, user: res.user };
    }
    if (matchedLocal) {
      await setCurrentUserId(matchedLocal.id);
      return { success: true, user: matchedLocal };
    }
    return { success: false, error: (res as any)?.error || 'Login failed' };
  } catch (err: any) {
    if (matchedLocal) {
      await setCurrentUserId(matchedLocal.id);
      return { success: true, user: matchedLocal };
    }
    return { success: false, error: err.message || 'No verified account found with this username.' };
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await signOutFirebaseUser();
  } catch (_) {}
  await setCurrentUserId(null);
}

export async function clearUserStats(userId: string): Promise<UserProfile | null> {
  const all = await getAllUsers();
  const user = all.find((u) => u.id === userId);
  if (!user) return null;

  const now = Date.now();
  const updatedUser: UserProfile = {
    ...user,
    stats: createInitialStats(),
    pastMatchIds: [],
    statsClearedAt: now,
  };

  try {
    localStorage.removeItem(`${LOCAL_STORAGE_USER_HISTORY_PREFIX}${userId}`);
  } catch (_) {}

  const updatedAll = all.map((u) => (u.id === userId ? updatedUser : u));
  try {
    localStorage.setItem(LOCAL_STORAGE_ALL_USERS_KEY, JSON.stringify(updatedAll));
  } catch (_) {}

  try {
    const db = await getIDB();
    const tx = db.transaction(STORE_USERS, 'readwrite');
    tx.objectStore(STORE_USERS).put(updatedUser);
  } catch (_) {}

  await Promise.allSettled([
    saveFirestoreUser(updatedUser),
    api.clearUserStats(userId),
  ]);

  return updatedUser;
}

export async function updateUserProfile(user: UserProfile): Promise<void> {
  const all = await getLocalCachedUsers();
  const index = all.findIndex((u) => u.id === user.id);
  if (index !== -1) {
    all[index] = user;
  } else {
    all.push(user);
  }

  try {
    localStorage.setItem(LOCAL_STORAGE_ALL_USERS_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Failed to update user profile in localStorage:', e);
  }

  try {
    const db = await getIDB();
    const tx = db.transaction(STORE_USERS, 'readwrite');
    tx.objectStore(STORE_USERS).put(user);
  } catch (_) {}

  await Promise.allSettled([
    saveFirestoreUser(user),
    api.updateUser(user.id, user),
  ]);
}

export async function deleteProfile(
  userId: string
): Promise<{ success: boolean; nextUser?: UserProfile | null }> {
  recordLocalDeletedUserId(userId);

  const all = await getLocalCachedUsers();
  const remaining = all.filter((u) => u.id !== userId);

  try {
    localStorage.setItem(LOCAL_STORAGE_ALL_USERS_KEY, JSON.stringify(remaining));
    localStorage.removeItem(`${LOCAL_STORAGE_USER_HISTORY_PREFIX}${userId}`);
  } catch (e) {
    console.warn('Delete profile localStorage error:', e);
  }

  try {
    const db = await getIDB();
    const tx = db.transaction(STORE_USERS, 'readwrite');
    tx.objectStore(STORE_USERS).delete(userId);
  } catch (_) {}

  await Promise.allSettled([
    deleteFirestoreUser(userId),
    api.deleteUser(userId),
  ]);

  let currentActiveId: string | null = null;
  try {
    currentActiveId = localStorage.getItem(LOCAL_STORAGE_CURRENT_USER_ID_KEY);
  } catch (_) {}

  const nextUser = remaining.length > 0 ? remaining[0] : null;
  if (currentActiveId === userId) {
    if (nextUser) {
      await setCurrentUserId(nextUser.id);
    } else {
      try {
        localStorage.removeItem(LOCAL_STORAGE_CURRENT_USER_ID_KEY);
      } catch (_) {}
    }
  }

  return { success: true, nextUser };
}

// ----------------- Active Match Persistence & Write Coalescing -----------------

const pendingMatchSync = new Map<string, Match>();
const remoteSyncTimers = new Map<string, ReturnType<typeof setTimeout>>();
const remoteSyncInFlight = new Map<string, boolean>();
const remoteSyncQueuedAgain = new Map<string, Match>();

async function executeRemoteMatchSync(matchId: string, match: Match): Promise<void> {
  if (remoteSyncInFlight.get(matchId)) {
    remoteSyncQueuedAgain.set(matchId, match);
    return;
  }

  remoteSyncInFlight.set(matchId, true);
  const slimMatch = stripSnapshotsForRemote(match);

  try {
    await Promise.allSettled([
      saveFirestoreMatch(slimMatch),
      api.updateMatch(matchId, slimMatch).catch(() => api.createMatch(slimMatch)),
    ]);
    pendingMatchSync.delete(matchId);
  } catch (_) {
    pendingMatchSync.set(matchId, slimMatch);
  } finally {
    remoteSyncInFlight.set(matchId, false);
    const nextMatch = remoteSyncQueuedAgain.get(matchId);
    if (nextMatch) {
      remoteSyncQueuedAgain.delete(matchId);
      void executeRemoteMatchSync(matchId, nextMatch);
    }
  }
}

function scheduleRemoteMatchSync(match: Match, immediate = false): void {
  const id = match.id;
  const slimMatch = stripSnapshotsForRemote(match);
  pendingMatchSync.set(id, slimMatch);

  const existingTimer = remoteSyncTimers.get(id);
  if (existingTimer) {
    clearTimeout(existingTimer);
    remoteSyncTimers.delete(id);
  }

  if (immediate) {
    void executeRemoteMatchSync(id, slimMatch);
    return;
  }

  const timer = setTimeout(() => {
    remoteSyncTimers.delete(id);
    const latest = pendingMatchSync.get(id) || slimMatch;
    void executeRemoteMatchSync(id, latest);
  }, 450);

  remoteSyncTimers.set(id, timer);
}

export function flushAllPendingRemoteMatchSyncs(): void {
  for (const [id, timer] of remoteSyncTimers.entries()) {
    clearTimeout(timer);
    remoteSyncTimers.delete(id);
    const latest = pendingMatchSync.get(id);
    if (latest) {
      void executeRemoteMatchSync(id, latest);
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    for (const [id, m] of pendingMatchSync.entries()) {
      void executeRemoteMatchSync(id, m);
    }
  });
  window.addEventListener('pagehide', flushAllPendingRemoteMatchSyncs);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushAllPendingRemoteMatchSyncs();
    }
  });
}

let inFlightActiveMatches: Promise<Match[]> | null = null;

export async function getAllActiveMatches(): Promise<Match[]> {
  if (inFlightActiveMatches) {
    return inFlightActiveMatches;
  }

  inFlightActiveMatches = (async () => {
    const deletedMatches = getLocalDeletedMatchIds();
    const matchMap = new Map<string, Match>();

    // Seed local caches first so local IDB/snapshots win if newer
    try {
      const db = await getIDB();
      const tx = db.transaction(STORE_ACTIVE_MATCHES, 'readonly');
      const req = tx.objectStore(STORE_ACTIVE_MATCHES).getAll();
      const idbMatches = await new Promise<Match[]>((resolve) => {
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
      for (const m of idbMatches) {
        if (m && m.id && m.status !== 'COMPLETED' && !deletedMatches.has(m.id)) {
          matchMap.set(m.id, m);
        }
      }
    } catch (_) {}

    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_ACTIVE_MATCHES_KEY);
      if (raw) {
        const list = JSON.parse(raw) as Match[];
        if (Array.isArray(list)) {
          for (const m of list) {
            if (m && m.id && m.status !== 'COMPLETED' && !deletedMatches.has(m.id)) {
              const existing = matchMap.get(m.id);
              if (!existing || (m.updatedAt || 0) > (existing.updatedAt || 0)) {
                matchMap.set(m.id, m);
              }
            }
          }
        }
      }
    } catch (_) {}

    // Fetch Firestore + Server active matches in parallel
    const [fsRes, apiRes] = await Promise.allSettled([
      getAllFirestoreActiveMatches(),
      api.getActiveMatches(),
    ]);

    const mergeList = (list: Match[] | undefined) => {
      if (!Array.isArray(list)) return;
      for (const m of list) {
        if (m && m.id && m.status !== 'COMPLETED' && !deletedMatches.has(m.id)) {
          const existing = matchMap.get(m.id);
          if (!existing || (m.updatedAt || 0) > (existing.updatedAt || 0)) {
            matchMap.set(m.id, m);
          }
        }
      }
    };

    if (fsRes.status === 'fulfilled') mergeList(fsRes.value);
    if (apiRes.status === 'fulfilled' && apiRes.value?.success) mergeList(apiRes.value.matches);

    const merged = Array.from(matchMap.values()).sort(
      (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
    );

    try {
      localStorage.setItem(
        LOCAL_STORAGE_ACTIVE_MATCHES_KEY,
        JSON.stringify(merged.slice(0, 10).map(stripSnapshotsForRemote))
      );
    } catch (_) {}

    return merged;
  })();

  try {
    return await inFlightActiveMatches;
  } finally {
    inFlightActiveMatches = null;
  }
}

export async function getActiveMatchFromIDB(matchId?: string): Promise<Match | null> {
  const deletedMatches = getLocalDeletedMatchIds();
  let targetId = matchId;
  if (!targetId && typeof localStorage !== 'undefined') {
    try {
      targetId = localStorage.getItem(LOCAL_STORAGE_CURRENT_MATCH_ID_KEY) || undefined;
    } catch (_) {}
  }
  if (!targetId || deletedMatches.has(targetId)) return null;

  try {
    const db = await getIDB();
    const tx = db.transaction(STORE_ACTIVE_MATCHES, 'readonly');
    const req = tx.objectStore(STORE_ACTIVE_MATCHES).get(targetId);
    const idbMatch = await new Promise<Match | null>((resolve) => {
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
    if (idbMatch && idbMatch.status !== 'COMPLETED' && !deletedMatches.has(idbMatch.id)) {
      return idbMatch;
    }
  } catch (_) {}

  return null;
}

export async function getActiveMatch(matchId?: string): Promise<Match | null> {
  const deletedMatches = getLocalDeletedMatchIds();
  let targetId = matchId;
  if (!targetId && typeof localStorage !== 'undefined') {
    try {
      targetId = localStorage.getItem(LOCAL_STORAGE_CURRENT_MATCH_ID_KEY) || undefined;
    } catch (_) {}
  }

  if (targetId && deletedMatches.has(targetId)) {
    targetId = undefined;
  }

  if (targetId) {
    const [fsRes, idbMatch] = await Promise.all([
      getFirestoreMatch(targetId).catch(() => null),
      getActiveMatchFromIDB(targetId),
    ]);

    const candidates = [fsRes, idbMatch].filter(
      (m): m is Match => Boolean(m && m.status !== 'COMPLETED' && !deletedMatches.has(m.id))
    );
    if (candidates.length > 0) {
      candidates.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return candidates[0];
    }
  }

  const allActive = await getAllActiveMatches();
  if (allActive.length === 0) return null;

  if (targetId) {
    const found = allActive.find(
      (m) =>
        (m.id === targetId || m.shareCode?.toUpperCase() === targetId!.toUpperCase()) &&
        !deletedMatches.has(m.id)
    );
    if (found && found.status !== 'COMPLETED') return found;
  }

  return allActive[0] || null;
}

export async function saveActiveMatch(match: Match): Promise<void> {
  if (!match || !match.id) return;

  unmarkLocalDeletedMatchId(match.id);

  // 1. IMMEDIATE INDEXEDDB AUTOSAVE (keeps local undo snapshots up to 12)
  const idbMatch: Match = {
    ...match,
    historySnapshots: (match.historySnapshots || []).slice(-12),
    redoSnapshots: (match.redoSnapshots || []).slice(-12),
  };

  try {
    const db = await getIDB();
    const tx = db.transaction(STORE_ACTIVE_MATCHES, 'readwrite');
    const store = tx.objectStore(STORE_ACTIVE_MATCHES);
    if (match.status === 'COMPLETED') {
      store.delete(match.id);
    } else {
      store.put(idbMatch);
    }
  } catch (idbErr) {
    console.warn('IDB saveActiveMatch error:', idbErr);
  }

  // 2. FAST LOCALSTORAGE CACHE (stripped snapshots -> instant <1ms stringify, zero quota blowup)
  const slimMatch = stripSnapshotsForRemote(match);
  try {
    if (match.status !== 'COMPLETED') {
      localStorage.setItem(LOCAL_STORAGE_CURRENT_MATCH_ID_KEY, match.id);
    }
    const rawList = localStorage.getItem(LOCAL_STORAGE_ACTIVE_MATCHES_KEY);
    const existingList: Match[] = rawList ? JSON.parse(rawList) : [];
    const filtered = existingList.filter((m) => m && m.id !== match.id);
    if (match.status !== 'COMPLETED') {
      filtered.unshift(slimMatch);
    }
    localStorage.setItem(LOCAL_STORAGE_ACTIVE_MATCHES_KEY, JSON.stringify(filtered.slice(0, 10)));
  } catch (lsErr) {
    console.warn('LocalStorage saveActiveMatch note:', lsErr);
  }

  // 3. CROSS-TAB INSTANT BROADCAST
  try {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel('cricket_live_sync_v2');
      channel.postMessage({ type: 'MATCH_UPDATE', match: slimMatch });
      channel.close();
    }
  } catch (_) {}

  // 4. COALESCED NON-BLOCKING REMOTE SYNC (Firestore + Express)
  // Immediate flush for lifecycle transitions; short 450ms coalesce window during rapid ball scoring
  const isLifecycleTransition =
    match.status === 'TOSS' ||
    match.status === 'INNINGS_1_SETUP' ||
    match.status === 'INNINGS_2_SETUP' ||
    match.status === 'INNINGS_BREAK' ||
    match.status === 'PAUSED' ||
    match.status === 'COMPLETED';

  scheduleRemoteMatchSync(match, isLifecycleTransition);
}

export async function removeActiveMatch(matchId: string): Promise<void> {
  if (!matchId) return;

  recordLocalDeletedMatchId(matchId);
  pendingMatchSync.delete(matchId);
  remoteSyncQueuedAgain.delete(matchId);
  const timer = remoteSyncTimers.get(matchId);
  if (timer) {
    clearTimeout(timer);
    remoteSyncTimers.delete(matchId);
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_ACTIVE_MATCHES_KEY);
    if (raw) {
      const existing: Match[] = JSON.parse(raw);
      const filtered = existing.filter((m) => m && m.id !== matchId);
      localStorage.setItem(LOCAL_STORAGE_ACTIVE_MATCHES_KEY, JSON.stringify(filtered));
    }
    const currentId = localStorage.getItem(LOCAL_STORAGE_CURRENT_MATCH_ID_KEY);
    if (currentId === matchId) {
      localStorage.removeItem(LOCAL_STORAGE_CURRENT_MATCH_ID_KEY);
    }
  } catch (_) {}

  try {
    const db = await getIDB();
    const tx = db.transaction(STORE_ACTIVE_MATCHES, 'readwrite');
    tx.objectStore(STORE_ACTIVE_MATCHES).delete(matchId);
  } catch (_) {}

  await Promise.allSettled([
    deleteFirestoreMatch(matchId),
    api.deleteActiveMatch(matchId),
  ]);
}

// ----------------- Completed Matches (Rolling 50 Matches Per User) -----------------

let inFlightCompletedMatches: Promise<Match[]> | null = null;

export async function getAllCompletedMatches(): Promise<Match[]> {
  if (inFlightCompletedMatches) {
    return inFlightCompletedMatches;
  }

  inFlightCompletedMatches = (async () => {
    const deletedMatches = getLocalDeletedMatchIds();
    const matchMap = new Map<string, Match>();

    const [fsRes, apiRes, idbMatches] = await Promise.all([
      getAllFirestoreCompletedMatches().catch(() => [] as Match[]),
      api.getCompletedMatches().catch(() => null),
      (async () => {
        try {
          const db = await getIDB();
          const tx = db.transaction(STORE_COMPLETED_MATCHES, 'readonly');
          const req = tx.objectStore(STORE_COMPLETED_MATCHES).getAll();
          return await new Promise<Match[]>((resolve) => {
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => resolve([]);
          });
        } catch (_) {
          return [] as Match[];
        }
      })(),
    ]);

    const addMatches = (list: Match[] | undefined) => {
      if (!Array.isArray(list)) return;
      for (const m of list) {
        if (m && m.id && m.status === 'COMPLETED' && !deletedMatches.has(m.id)) {
          const existing = matchMap.get(m.id);
          if (!existing || (m.updatedAt || 0) > (existing.updatedAt || 0)) {
            matchMap.set(m.id, m);
          }
        }
      }
    };

    addMatches(fsRes);
    addMatches(idbMatches);
    if (apiRes?.success) addMatches(apiRes.matches);

    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_ALL_COMPLETED_MATCHES_KEY);
      if (raw) {
        addMatches(JSON.parse(raw) as Match[]);
      }
    } catch (_) {}

    const sorted = Array.from(matchMap.values()).sort(
      (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
    );

    if (sorted.length > 0) {
      try {
        localStorage.setItem(
          LOCAL_STORAGE_ALL_COMPLETED_MATCHES_KEY,
          JSON.stringify(sorted.slice(0, 50).map(stripSnapshotsForRemote))
        );
      } catch (_) {}
    }

    return sorted;
  })();

  try {
    return await inFlightCompletedMatches;
  } finally {
    inFlightCompletedMatches = null;
  }
}

export async function getUserCompletedMatches(userId: string): Promise<Match[]> {
  const [allMatches, allUsers] = await Promise.all([
    getAllCompletedMatches(),
    getAllUsers(),
  ]);
  const currentUserProfile = allUsers.find((u) => u.id === userId);
  const cleanUserName = currentUserProfile?.name?.trim().toLowerCase();

  const userMatches = allMatches.filter(
    (m) =>
      m.hostUserId === userId ||
      m.activeScorerUserId === userId ||
      m.teams?.teamA?.players?.some(
        (p) =>
          p.linkedUserId === userId ||
          (cleanUserName && p.name && p.name.trim().toLowerCase() === cleanUserName)
      ) ||
      m.teams?.teamB?.players?.some(
        (p) =>
          p.linkedUserId === userId ||
          (cleanUserName && p.name && p.name.trim().toLowerCase() === cleanUserName)
      )
  );

  const sorted = userMatches.sort(
    (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
  );

  try {
    localStorage.setItem(
      `${LOCAL_STORAGE_USER_HISTORY_PREFIX}${userId}`,
      JSON.stringify(sorted.slice(0, MAX_COMPLETED_MATCHES_PER_USER).map(stripSnapshotsForRemote))
    );
  } catch (_) {}

  return sorted;
}

export async function saveCompletedMatchForUser(userId: string, match: Match): Promise<void> {
  unmarkLocalDeletedMatchId(match.id);
  const slimMatch = stripSnapshotsForRemote(match);

  try {
    const db = await getIDB();
    const tx = db.transaction(STORE_COMPLETED_MATCHES, 'readwrite');
    tx.objectStore(STORE_COMPLETED_MATCHES).put(slimMatch);
  } catch (_) {}

  try {
    const rawAll = localStorage.getItem(LOCAL_STORAGE_ALL_COMPLETED_MATCHES_KEY);
    const currentAll: Match[] = rawAll ? JSON.parse(rawAll) : [];
    const filteredAll = currentAll.filter((m) => m && m.id !== slimMatch.id);
    filteredAll.unshift(slimMatch);
    localStorage.setItem(
      LOCAL_STORAGE_ALL_COMPLETED_MATCHES_KEY,
      JSON.stringify(filteredAll.slice(0, 50))
    );
  } catch (e) {
    console.warn('Failed updating all completed matches cache:', e);
  }

  if (userId) {
    try {
      const rawUser = localStorage.getItem(`${LOCAL_STORAGE_USER_HISTORY_PREFIX}${userId}`);
      const existing: Match[] = rawUser ? JSON.parse(rawUser) : [];
      const filtered = existing.filter((m) => m && m.id !== slimMatch.id);
      filtered.unshift(slimMatch);
      localStorage.setItem(
        `${LOCAL_STORAGE_USER_HISTORY_PREFIX}${userId}`,
        JSON.stringify(filtered.slice(0, MAX_COMPLETED_MATCHES_PER_USER))
      );
    } catch (_) {}
  }

  await Promise.allSettled([
    saveFirestoreMatch(slimMatch),
    api.updateMatch(slimMatch.id, slimMatch),
  ]);
}

export function computeCareerStatsForUser(
  user: UserProfile,
  completedMatches: Match[]
): UserPersonalStats {
  const stats: UserPersonalStats = createInitialStats();
  if (!user) return stats;

  const cleanUserName = (user.name || '').trim().toLowerCase();
  const userId = user.id;
  const clearedAt = user.statsClearedAt || 0;

  for (const match of completedMatches) {
    if (!match || !match.id) continue;
    const matchTime = match.updatedAt || match.createdAt || 0;
    if (clearedAt > 0 && matchTime <= clearedAt) continue;
    if (stats.matchIdsCounted.includes(match.id)) continue;

    const playerInA = match.teams?.teamA?.players?.find(
      (p) =>
        p.linkedUserId === userId ||
        (cleanUserName && p.name && p.name.trim().toLowerCase() === cleanUserName)
    );
    const playerInB = match.teams?.teamB?.players?.find(
      (p) =>
        p.linkedUserId === userId ||
        (cleanUserName && p.name && p.name.trim().toLowerCase() === cleanUserName)
    );
    const player = playerInA || playerInB;
    if (!player) continue;

    stats.matchIdsCounted.push(match.id);
    stats.matchesPlayed += 1;

    const userTeamId = playerInA ? match.teams?.teamA?.id : match.teams?.teamB?.id;
    if (match.result && match.result.winnerTeamId && userTeamId) {
      if (match.result.winnerTeamId === userTeamId) {
        stats.matchesWon = (stats.matchesWon || 0) + 1;
      } else if (match.result.winnerTeamId !== 'TIED') {
        stats.matchesLost = (stats.matchesLost || 0) + 1;
      }
    }

    const allInnings = [...(match.innings || []), ...(match.superOverInnings || [])].filter(
      Boolean
    );
    for (const inn of allInnings) {
      if (!inn) continue;

      const bStats =
        inn.batsmenStats?.[player.id] ||
        (inn.batsmenStats
          ? Object.values(inn.batsmenStats).find(
              (b) =>
                b.playerId === player.id ||
                (cleanUserName && b.name && b.name.trim().toLowerCase() === cleanUserName)
            )
          : undefined);

      if (bStats) {
        stats.totalRuns += bStats.runs || 0;
        stats.ballsFaced += bStats.balls || 0;
        stats.fours += bStats.fours || 0;
        stats.sixes += bStats.sixes || 0;
        if ((bStats.balls || 0) > 0 || bStats.isOut) {
          stats.inningsBatted += 1;
        }
        if (bStats.isOut) {
          stats.dismissals += 1;
        }
        if ((bStats.runs || 0) > stats.highestScore) {
          stats.highestScore = bStats.runs || 0;
        }
        if ((bStats.runs || 0) >= 100) {
          stats.centuries += 1;
        } else if ((bStats.runs || 0) >= 50) {
          stats.halfCenturies += 1;
        }
      }

      const bwStats =
        inn.bowlerStats?.[player.id] ||
        (inn.bowlerStats
          ? Object.values(inn.bowlerStats).find(
              (bw) =>
                bw.playerId === player.id ||
                (cleanUserName && bw.name && bw.name.trim().toLowerCase() === cleanUserName)
            )
          : undefined);

      if (bwStats) {
        const balls = bwStats.legalBalls || 0;
        stats.oversBowledBalls += balls;
        stats.runsConceded += bwStats.runsConceded || 0;
        stats.maidens += bwStats.maidens || 0;
        const wkts = bwStats.wickets || 0;
        stats.totalWickets += wkts;
        if (wkts >= 5) {
          stats.fiveWicketsHaul += 1;
        }
        if (wkts > 0) {
          const runs = bwStats.runsConceded || 0;
          if (
            !stats.bestBowling ||
            wkts > stats.bestBowling.wickets ||
            (wkts === stats.bestBowling.wickets && runs < stats.bestBowling.runs)
          ) {
            stats.bestBowling = { wickets: wkts, runs };
          }
        }
      }

      for (const del of inn.deliveries || []) {
        if (del.wicket) {
          const w = del.wicket;
          const fielderMatch =
            w.fielderId === player.id ||
            (cleanUserName &&
              w.fielderName &&
              w.fielderName.trim().toLowerCase() === cleanUserName);
          if (fielderMatch) {
            if (w.type === 'CAUGHT') stats.totalCatches += 1;
            else if (w.type === 'RUN_OUT') stats.totalRunOuts += 1;
            else if (w.type === 'STUMPED') stats.totalStumpings += 1;
          }
        }
      }
    }

    const motm = match.manOfTheMatch || match.manOfMatch;
    if (motm) {
      const isMotm =
        motm.playerId === player.id ||
        (cleanUserName &&
          motm.playerName &&
          motm.playerName.trim().toLowerCase() === cleanUserName);
      if (isMotm) {
        stats.manOfTheMatchCount += 1;
      }
    }
  }

  return stats;
}

export async function recalculateStatsAfterMatchDeletion(matchId: string): Promise<void> {
  const [allUsers, allMatches] = await Promise.all([getAllUsers(), getAllCompletedMatches()]);
  const remainingMatches = allMatches.filter((m) => m.id !== matchId);

  const affectedUsers = allUsers.filter(
    (user) => user.stats?.matchIdsCounted?.includes(matchId) || user.pastMatchIds?.includes(matchId)
  );

  await Promise.all(
    affectedUsers.map((user) => {
      const newStats = computeCareerStatsForUser(user, remainingMatches);
      const updatedUser: UserProfile = {
        ...user,
        stats: newStats,
        pastMatchIds: (user.pastMatchIds || []).filter((id) => id !== matchId),
      };
      return updateUserProfile(updatedUser);
    })
  );
}

export async function deleteCompletedMatchForUser(
  userId: string,
  matchId: string
): Promise<void> {
  if (!matchId) return;

  recordLocalDeletedMatchId(matchId);
  pendingMatchSync.delete(matchId);
  remoteSyncQueuedAgain.delete(matchId);
  const timer = remoteSyncTimers.get(matchId);
  if (timer) {
    clearTimeout(timer);
    remoteSyncTimers.delete(matchId);
  }

  if (userId) {
    try {
      const rawUser = localStorage.getItem(`${LOCAL_STORAGE_USER_HISTORY_PREFIX}${userId}`);
      if (rawUser) {
        const list = JSON.parse(rawUser) as Match[];
        localStorage.setItem(
          `${LOCAL_STORAGE_USER_HISTORY_PREFIX}${userId}`,
          JSON.stringify(list.filter((m) => m && m.id !== matchId))
        );
      }
    } catch (_) {}
  }

  try {
    const rawAll = localStorage.getItem(LOCAL_STORAGE_ALL_COMPLETED_MATCHES_KEY);
    if (rawAll) {
      const list = JSON.parse(rawAll) as Match[];
      const filtered = list.filter((m) => m && m.id !== matchId);
      localStorage.setItem(LOCAL_STORAGE_ALL_COMPLETED_MATCHES_KEY, JSON.stringify(filtered));
    }
  } catch (_) {}

  try {
    const db = await getIDB();
    const tx = db.transaction(STORE_COMPLETED_MATCHES, 'readwrite');
    tx.objectStore(STORE_COMPLETED_MATCHES).delete(matchId);
  } catch (_) {}

  await Promise.allSettled([
    deleteFirestoreMatch(matchId),
    api.deleteHistoryMatch(matchId),
  ]);

  try {
    await recalculateStatsAfterMatchDeletion(matchId);
  } catch (err) {
    console.warn('Recalculate stats after deletion note:', err);
  }
}

// ----------------- Personal Stats Update (Up to 300 Matches) -----------------

export async function updateStatsForCompletedMatch(match: Match): Promise<void> {
  const allUsers = await getAllUsers();
  if (allUsers.length === 0) return;

  const allPlayers = [
    ...(match.teams?.teamA?.players || []),
    ...(match.teams?.teamB?.players || []),
  ];

  const usersToUpdate: UserProfile[] = [];

  for (const user of allUsers) {
    const cleanUserName = (user.name || '').trim().toLowerCase();
    const linkedPlayer = allPlayers.find(
      (p) =>
        p.linkedUserId === user.id ||
        (cleanUserName && p.name && p.name.trim().toLowerCase() === cleanUserName)
    );
    if (!linkedPlayer) continue;

    const matchTime = match.updatedAt || match.createdAt || 0;
    if (user.statsClearedAt && user.statsClearedAt >= matchTime) {
      continue;
    }

    if (!linkedPlayer.linkedUserId) {
      linkedPlayer.linkedUserId = user.id;
    }

    // Update user-specific localStorage history cache synchronously
    try {
      const key = `${LOCAL_STORAGE_USER_HISTORY_PREFIX}${user.id}`;
      const rawUser = localStorage.getItem(key);
      const existing: Match[] = rawUser ? JSON.parse(rawUser) : [];
      const filtered = existing.filter((m) => m && m.id !== match.id);
      filtered.unshift(stripSnapshotsForRemote(match));
      localStorage.setItem(key, JSON.stringify(filtered.slice(0, MAX_COMPLETED_MATCHES_PER_USER)));
    } catch (_) {}

    const stats: UserPersonalStats = user.stats ? { ...user.stats } : createInitialStats();
    if (stats.matchIdsCounted.includes(match.id)) {
      continue;
    }

    if (stats.matchIdsCounted.length >= MAX_STATS_MATCHES) {
      stats.matchIdsCounted.shift();
    }
    stats.matchIdsCounted.push(match.id);
    stats.matchesPlayed += 1;

    if (!user.pastMatchIds) user.pastMatchIds = [];
    if (!user.pastMatchIds.includes(match.id)) {
      user.pastMatchIds.push(match.id);
    }

    if (match.result && match.result.winnerTeamId && match.result.winnerTeamId !== 'TIED') {
      const isTeamA = match.teams?.teamA?.players?.some(
        (p) =>
          p.id === linkedPlayer.id ||
          p.linkedUserId === user.id ||
          (cleanUserName && p.name && p.name.trim().toLowerCase() === cleanUserName)
      );
      const userTeamId = isTeamA ? match.teams?.teamA?.id : match.teams?.teamB?.id;
      if (match.result.winnerTeamId === userTeamId) {
        stats.matchesWon = (stats.matchesWon || 0) + 1;
      } else {
        stats.matchesLost = (stats.matchesLost || 0) + 1;
      }
    }

    const allInnings = [...(match.innings || []), ...(match.superOverInnings || [])].filter(
      Boolean
    );
    for (const inn of allInnings) {
      if (!inn) continue;

      const bStats =
        inn.batsmenStats?.[linkedPlayer.id] ||
        (inn.batsmenStats
          ? Object.values(inn.batsmenStats).find(
              (b) =>
                b.playerId === linkedPlayer.id ||
                (cleanUserName && b.name && b.name.trim().toLowerCase() === cleanUserName)
            )
          : undefined);

      if (bStats) {
        stats.totalRuns += bStats.runs || 0;
        stats.ballsFaced = (stats.ballsFaced || 0) + (bStats.balls || 0);
        stats.fours = (stats.fours || 0) + (bStats.fours || 0);
        stats.sixes = (stats.sixes || 0) + (bStats.sixes || 0);

        if ((bStats.balls || 0) > 0 || bStats.isOut) {
          stats.inningsBatted = (stats.inningsBatted || 0) + 1;
        }
        if (bStats.isOut) {
          stats.dismissals = (stats.dismissals || 0) + 1;
        }
        if ((bStats.runs || 0) > stats.highestScore) {
          stats.highestScore = bStats.runs || 0;
        }
        if ((bStats.runs || 0) >= 100) {
          stats.centuries += 1;
        } else if ((bStats.runs || 0) >= 50) {
          stats.halfCenturies += 1;
        }
      }

      const bowStats =
        inn.bowlerStats?.[linkedPlayer.id] ||
        (inn.bowlerStats
          ? Object.values(inn.bowlerStats).find(
              (bw) =>
                bw.playerId === linkedPlayer.id ||
                (cleanUserName && bw.name && bw.name.trim().toLowerCase() === cleanUserName)
            )
          : undefined);

      if (bowStats) {
        stats.totalWickets += bowStats.wickets || 0;
        stats.oversBowledBalls = (stats.oversBowledBalls || 0) + (bowStats.legalBalls || 0);
        stats.runsConceded = (stats.runsConceded || 0) + (bowStats.runsConceded || 0);
        stats.maidens = (stats.maidens || 0) + (bowStats.maidens || 0);

        if ((bowStats.wickets || 0) >= 5) {
          stats.fiveWicketsHaul = (stats.fiveWicketsHaul || 0) + 1;
        }

        if (
          !stats.bestBowling ||
          (bowStats.wickets || 0) > stats.bestBowling.wickets ||
          ((bowStats.wickets || 0) === stats.bestBowling.wickets &&
            (bowStats.runsConceded || 0) < stats.bestBowling.runs)
        ) {
          stats.bestBowling = {
            wickets: bowStats.wickets || 0,
            runs: bowStats.runsConceded || 0,
          };
        }

        const bowlerDeliveries = (inn.deliveries || []).filter(
          (d) =>
            (d.bowlerId === linkedPlayer.id ||
              (cleanUserName &&
                d.bowlerName &&
                d.bowlerName.trim().toLowerCase() === cleanUserName)) &&
            d.isLegal
        );
        let consecutiveWickets = 0;
        for (const del of bowlerDeliveries) {
          if (
            del.wicket &&
            del.wicket.type !== 'RUN_OUT' &&
            del.wicket.type !== 'RETIRED_HURT'
          ) {
            consecutiveWickets += 1;
            if (consecutiveWickets === 3) {
              stats.hatTricks += 1;
              break;
            }
          } else {
            consecutiveWickets = 0;
          }
        }
      }

      if (inn.deliveries) {
        for (const del of inn.deliveries) {
          if (
            del.wicket &&
            (del.wicket.fielderId === linkedPlayer.id ||
              (cleanUserName &&
                del.wicket.fielderName &&
                del.wicket.fielderName.trim().toLowerCase() === cleanUserName))
          ) {
            if (del.wicket.type === 'CAUGHT') stats.totalCatches += 1;
            else if (del.wicket.type === 'RUN_OUT') stats.totalRunOuts += 1;
            else if (del.wicket.type === 'STUMPED') stats.totalStumpings += 1;
          }
        }
      }
    }

    const mom = match.manOfMatch || match.manOfTheMatch;
    if (
      mom &&
      (mom.playerId === linkedPlayer.id ||
        (cleanUserName &&
          mom.playerName &&
          mom.playerName.trim().toLowerCase() === cleanUserName))
    ) {
      stats.manOfTheMatchCount += 1;
    }

    user.stats = stats;
    usersToUpdate.push(user);
  }

  if (usersToUpdate.length > 0) {
    await Promise.allSettled(usersToUpdate.map((u) => updateUserProfile(u)));
  }
}

// ----------------- Settings Persistence -----------------

export async function getSettings(): Promise<AppSettings> {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch (_) {}
  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    localStorage.setItem(LOCAL_STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.warn('LocalStorage save settings error:', e);
  }
}

// ----------------- Share Code Helper -----------------

export async function findMatchByShareCode(code: string): Promise<Match | null> {
  const cleanCode = code.trim().toUpperCase();
  try {
    const res = await api.getMatchByIdOrCode(cleanCode);
    if (res?.success && res.match) {
      return res.match;
    }
  } catch (e) {
    console.warn('api.getMatchByIdOrCode error:', e);
  }

  const allActive = await getAllActiveMatches();
  const active = allActive.find(
    (m) => m.shareCode?.toUpperCase() === cleanCode || m.id?.toUpperCase() === cleanCode
  );
  if (active) return active;

  return null;
}

// ----------------- Career Stats Aggregator -----------------

export function createInitialDetailedStats(): DetailedUserCareerStats {
  return {
    matchesPlayed: 0,
    matchesWon: 0,
    matchesLost: 0,
    totalRuns: 0,
    highestScore: 0,
    battingAverage: '0.00',
    totalWickets: 0,
    bestBowlingFigures: '-',
    economyRate: '0.00',
    manOfTheMatchCount: 0,
    inningsBatted: 0,
    strikeRate: '0.00',
    fifties: 0,
    hundreds: 0,
    fours: 0,
    sixes: 0,
    ballsFaced: 0,
    oversBowled: '0.0',
    maidens: 0,
    fiveWicketsHaul: 0,
    catches: 0,
    runOuts: 0,
    stumpings: 0,
  };
}

export function computeDetailedCareerStats(
  userId: string,
  userName: string,
  matches: Match[],
  userProfile?: UserProfile | null
): DetailedUserCareerStats {
  const stats = createInitialDetailedStats();
  if (!userId && !userName) return stats;

  const targetName = (userName || '').trim().toLowerCase();
  const clearedAt = userProfile?.statsClearedAt || 0;

  const eligibleMatches = (matches || []).filter((m) => {
    if (!m) return false;
    const matchTime = m.updatedAt || m.createdAt || 0;
    if (clearedAt > 0 && matchTime <= clearedAt) return false;
    return true;
  });

  if (clearedAt > 0 && eligibleMatches.length === 0) {
    return stats;
  }

  const countedMatchIds = new Set<string>();

  let totalDismissals = 0;
  let bestWickets = 0;
  let bestRunsConceded = 999;
  let totalBowlerBalls = 0;
  let totalRunsConceded = 0;

  for (const match of eligibleMatches) {
    if (!match || countedMatchIds.has(match.id)) continue;
    countedMatchIds.add(match.id);

    const playerInA = match.teams?.teamA?.players?.find(
      (p) =>
        p.linkedUserId === userId || (targetName && p.name.trim().toLowerCase() === targetName)
    );
    const playerInB = match.teams?.teamB?.players?.find(
      (p) =>
        p.linkedUserId === userId || (targetName && p.name.trim().toLowerCase() === targetName)
    );

    const player = playerInA || playerInB;
    if (!player) continue;

    stats.matchesPlayed += 1;

    const userTeamId = playerInA ? match.teams?.teamA?.id : match.teams?.teamB?.id;
    if (match.result && match.result.winnerTeamId) {
      if (match.result.winnerTeamId === userTeamId) {
        stats.matchesWon += 1;
      } else if (match.result.winnerTeamId !== 'TIED') {
        stats.matchesLost += 1;
      }
    }

    const allInnings = [...(match.innings || []), ...(match.superOverInnings || [])].filter(
      Boolean
    );
    for (const inn of allInnings) {
      if (!inn) continue;

      const bStats =
        inn.batsmenStats?.[player.id] ||
        (inn.batsmenStats
          ? Object.values(inn.batsmenStats).find(
              (b) =>
                b.playerId === player.id ||
                (targetName && b.name && b.name.trim().toLowerCase() === targetName)
            )
          : undefined);

      if (bStats) {
        stats.totalRuns += bStats.runs || 0;
        stats.ballsFaced += bStats.balls || 0;
        stats.fours += bStats.fours || 0;
        stats.sixes += bStats.sixes || 0;

        if ((bStats.balls || 0) > 0 || bStats.isOut) {
          stats.inningsBatted += 1;
        }
        if (bStats.isOut) {
          totalDismissals += 1;
        }
        if ((bStats.runs || 0) > stats.highestScore) {
          stats.highestScore = bStats.runs;
        }
        if ((bStats.runs || 0) >= 100) {
          stats.hundreds += 1;
        } else if ((bStats.runs || 0) >= 50) {
          stats.fifties += 1;
        }
      }

      const bowStats =
        inn.bowlerStats?.[player.id] ||
        (inn.bowlerStats
          ? Object.values(inn.bowlerStats).find(
              (bw) =>
                bw.playerId === player.id ||
                (targetName && bw.name && bw.name.trim().toLowerCase() === targetName)
            )
          : undefined);

      if (bowStats) {
        stats.totalWickets += bowStats.wickets || 0;
        totalRunsConceded += bowStats.runsConceded || 0;
        totalBowlerBalls += bowStats.legalBalls || 0;
        stats.maidens += bowStats.maidens || 0;

        if ((bowStats.wickets || 0) >= 5) {
          stats.fiveWicketsHaul += 1;
        }

        if (
          (bowStats.wickets || 0) > bestWickets ||
          ((bowStats.wickets || 0) === bestWickets &&
            (bowStats.runsConceded || 0) < bestRunsConceded &&
            bestWickets > 0)
        ) {
          bestWickets = bowStats.wickets;
          bestRunsConceded = bowStats.runsConceded;
          stats.bestBowlingFigures = `${bestWickets}/${bestRunsConceded}`;
        }
      }

      if (inn.deliveries) {
        for (const del of inn.deliveries) {
          if (
            del.wicket &&
            (del.wicket.fielderId === player.id ||
              (targetName &&
                del.wicket.fielderName &&
                del.wicket.fielderName.trim().toLowerCase() === targetName))
          ) {
            if (del.wicket.type === 'CAUGHT') stats.catches += 1;
            else if (del.wicket.type === 'RUN_OUT') stats.runOuts += 1;
            else if (del.wicket.type === 'STUMPED') stats.stumpings += 1;
          }
        }
      }
    }

    const mom = match.manOfMatch || match.manOfTheMatch;
    if (
      mom &&
      (mom.playerId === player.id ||
        (targetName && mom.playerName && mom.playerName.trim().toLowerCase() === targetName))
    ) {
      stats.manOfTheMatchCount += 1;
    }
  }

  if (
    userProfile?.stats &&
    userProfile.stats.matchesPlayed > 0 &&
    (clearedAt === 0 ||
      (userProfile.statsClearedAt === clearedAt && eligibleMatches.length > 0))
  ) {
    if (userProfile.stats.matchesPlayed > stats.matchesPlayed) {
      stats.matchesPlayed = userProfile.stats.matchesPlayed;
    }
    if (userProfile.stats.totalRuns > stats.totalRuns) {
      stats.totalRuns = userProfile.stats.totalRuns;
    }
    if (userProfile.stats.highestScore > stats.highestScore) {
      stats.highestScore = userProfile.stats.highestScore;
    }
    if (userProfile.stats.totalWickets > stats.totalWickets) {
      stats.totalWickets = userProfile.stats.totalWickets;
    }
    if ((userProfile.stats.ballsFaced || 0) > stats.ballsFaced) {
      stats.ballsFaced = userProfile.stats.ballsFaced || 0;
    }
    if ((userProfile.stats.fours || 0) > stats.fours) {
      stats.fours = userProfile.stats.fours || 0;
    }
    if ((userProfile.stats.sixes || 0) > stats.sixes) {
      stats.sixes = userProfile.stats.sixes || 0;
    }
    if ((userProfile.stats.inningsBatted || 0) > stats.inningsBatted) {
      stats.inningsBatted = userProfile.stats.inningsBatted || 0;
    }
    if ((userProfile.stats.halfCenturies || 0) > stats.fifties) {
      stats.fifties = userProfile.stats.halfCenturies || 0;
    }
    if ((userProfile.stats.centuries || 0) > stats.hundreds) {
      stats.hundreds = userProfile.stats.centuries || 0;
    }
    if ((userProfile.stats.maidens || 0) > stats.maidens) {
      stats.maidens = userProfile.stats.maidens || 0;
    }
    if ((userProfile.stats.fiveWicketsHaul || 0) > stats.fiveWicketsHaul) {
      stats.fiveWicketsHaul = userProfile.stats.fiveWicketsHaul || 0;
    }
    if ((userProfile.stats.matchesWon || 0) > stats.matchesWon) {
      stats.matchesWon = userProfile.stats.matchesWon || 0;
    }
    if ((userProfile.stats.matchesLost || 0) > stats.matchesLost) {
      stats.matchesLost = userProfile.stats.matchesLost || 0;
    }
    if ((userProfile.stats.oversBowledBalls || 0) > totalBowlerBalls) {
      totalBowlerBalls = userProfile.stats.oversBowledBalls || 0;
    }
    if ((userProfile.stats.runsConceded || 0) > totalRunsConceded) {
      totalRunsConceded = userProfile.stats.runsConceded || 0;
    }
    if (userProfile.stats.totalCatches > stats.catches) {
      stats.catches = userProfile.stats.totalCatches;
    }
    if (userProfile.stats.totalRunOuts > stats.runOuts) {
      stats.runOuts = userProfile.stats.totalRunOuts;
    }
    if (userProfile.stats.totalStumpings > stats.stumpings) {
      stats.stumpings = userProfile.stats.totalStumpings;
    }
    if (userProfile.stats.manOfTheMatchCount > stats.manOfTheMatchCount) {
      stats.manOfTheMatchCount = userProfile.stats.manOfTheMatchCount;
    }
    if (
      userProfile.stats.bestBowling &&
      (stats.bestBowlingFigures === '-' || !stats.bestBowlingFigures)
    ) {
      stats.bestBowlingFigures = `${userProfile.stats.bestBowling.wickets}/${userProfile.stats.bestBowling.runs}`;
    }
  }

  const effectiveDismissals =
    totalDismissals > 0 ? totalDismissals : userProfile?.stats?.dismissals || 0;
  stats.battingAverage =
    effectiveDismissals > 0
      ? (stats.totalRuns / effectiveDismissals).toFixed(2)
      : stats.inningsBatted > 0
      ? stats.totalRuns.toFixed(2)
      : stats.totalRuns > 0
      ? stats.totalRuns.toFixed(2)
      : '0.00';

  stats.strikeRate =
    stats.ballsFaced > 0
      ? ((stats.totalRuns / stats.ballsFaced) * 100).toFixed(2)
      : '0.00';

  stats.oversBowled = `${Math.floor(totalBowlerBalls / 6)}.${totalBowlerBalls % 6}`;

  stats.economyRate =
    totalBowlerBalls > 0
      ? ((totalRunsConceded / totalBowlerBalls) * 6).toFixed(2)
      : '0.00';

  return stats;
}
