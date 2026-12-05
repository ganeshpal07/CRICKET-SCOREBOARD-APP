import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  Auth,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  getDocs,
  collection,
  query,
  where,
  limit,
  Firestore,
} from 'firebase/firestore';
import { UserProfile, Match } from '../types/cricket';
import firebaseConfigData from '../../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentAuth = auth;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentAuth?.currentUser?.uid,
      email: currentAuth?.currentUser?.email,
      emailVerified: currentAuth?.currentUser?.emailVerified,
      isAnonymous: currentAuth?.currentUser?.isAnonymous,
      tenantId: currentAuth?.currentUser?.tenantId,
      providerInfo:
        currentAuth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let app: FirebaseApp;
if (!getApps().length) {
  app = initializeApp({
    apiKey: firebaseConfigData.apiKey,
    authDomain: firebaseConfigData.authDomain,
    projectId: firebaseConfigData.projectId,
    storageBucket: firebaseConfigData.storageBucket,
    messagingSenderId: firebaseConfigData.messagingSenderId,
    appId: firebaseConfigData.appId,
  });
} else {
  app = getApp();
}

export const auth: Auth = getAuth(app);

let firestoreInstance: Firestore;
try {
  firestoreInstance =
    firebaseConfigData.firestoreDatabaseId &&
    firebaseConfigData.firestoreDatabaseId !== '(default)'
      ? initializeFirestore(
          app,
          { ignoreUndefinedProperties: true },
          firebaseConfigData.firestoreDatabaseId
        )
      : initializeFirestore(app, { ignoreUndefinedProperties: true });
} catch (_) {
  firestoreInstance =
    firebaseConfigData.firestoreDatabaseId &&
    firebaseConfigData.firestoreDatabaseId !== '(default)'
      ? getFirestore(app, firebaseConfigData.firestoreDatabaseId)
      : getFirestore(app);
}
export const db: Firestore = firestoreInstance;

// Lightweight non-blocking connection check deferred until idle
if (typeof window !== 'undefined') {
  const runCheck = () => {
    getDocFromServer(doc(db, 'test', 'connection')).catch((error) => {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.warn('Firebase client is offline or network is unreachable.');
      }
    });
  };
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(runCheck, { timeout: 2000 });
  } else {
    setTimeout(runCheck, 500);
  }
}

// ---------------------------------------------------------------------------
// Short-TTL Read Cache & In-Flight Request Deduplication
// Prevents Firestore quota spikes when multiple components/refreshers overlap
// ---------------------------------------------------------------------------
let usersCache: { data: UserProfile[]; ts: number } | null = null;
let usersInFlight: Promise<UserProfile[]> | null = null;

let activeMatchesCache: { data: Match[]; ts: number } | null = null;
let activeMatchesInFlight: Promise<Match[]> | null = null;

let completedMatchesCache: { data: Match[]; ts: number } | null = null;
let completedMatchesInFlight: Promise<Match[]> | null = null;

const USERS_TTL_MS = 4000;
const ACTIVE_TTL_MS = 2500;
const COMPLETED_TTL_MS = 5000;

export function invalidateFirestoreMatchCache(): void {
  activeMatchesCache = null;
  completedMatchesCache = null;
}

export function invalidateFirestoreUsersCache(): void {
  usersCache = null;
}

/**
 * Ensures a valid Firebase Authentication session is active.
 */
export async function ensureFirebaseAuth(): Promise<FirebaseUser | null> {
  if (auth.currentUser) {
    return auth.currentUser;
  }

  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        unsubscribe();
        if (user) {
          resolve(user);
        } else {
          try {
            const credential = await signInAnonymously(auth);
            resolve(credential.user);
          } catch (_) {
            resolve(null);
          }
        }
      },
      () => {
        unsubscribe();
        resolve(null);
      }
    );
  });
}

/**
 * Fetch bounded list of verified user profiles from Firestore collection 'users'
 */
export async function getAllFirestoreUsers(): Promise<UserProfile[]> {
  if (usersCache && Date.now() - usersCache.ts < USERS_TTL_MS) {
    return usersCache.data;
  }
  if (usersInFlight) {
    return usersInFlight;
  }

  usersInFlight = (async () => {
    const usersQuery = query(collection(db, 'users'), limit(50));
    try {
      const snapshot = await getDocs(usersQuery);
      const users: UserProfile[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as UserProfile;
        if (data && data.name) {
          users.push({
            ...data,
            id: docSnap.id,
            isVerified: true,
          });
        }
      });
      usersCache = { data: users, ts: Date.now() };
      return users;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    } finally {
      usersInFlight = null;
    }
  })();

  return usersInFlight;
}

/**
 * Get a single user profile from Firestore by permanent UID
 */
export async function getFirestoreUser(uid: string): Promise<UserProfile | null> {
  if (!uid) return null;
  const userDocRef = doc(db, 'users', uid);
  try {
    const docSnap = await getDoc(userDocRef);
    if (!docSnap.exists()) return null;
    return {
      ...(docSnap.data() as UserProfile),
      id: docSnap.id,
      isVerified: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

/**
 * Save or update user profile in Firestore at 'users/{uid}'
 */
export async function saveFirestoreUser(user: UserProfile): Promise<void> {
  if (!user || !user.id) {
    throw new Error('Invalid user profile: missing permanent UID');
  }
  invalidateFirestoreUsersCache();
  const userDocRef = doc(db, 'users', user.id);
  try {
    await setDoc(
      userDocRef,
      {
        ...user,
        id: user.id,
        isVerified: true,
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.id}`);
  }
}

/**
 * Delete a user profile from Firestore.
 * ONLY invoked upon explicit user deletion request through the UI confirmation modal.
 */
export async function deleteFirestoreUser(uid: string): Promise<void> {
  if (!uid) return;
  invalidateFirestoreUsersCache();
  const userDocRef = doc(db, 'users', uid);
  try {
    await deleteDoc(userDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

/**
 * Sign out of Firebase Authentication.
 * ONLY signs the user out of the active session.
 */
export async function signOutFirebaseUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err) {
    console.warn('Firebase signOut warning:', err);
  }
}

/**
 * Recursively removes undefined fields and prepares object for safe Firestore storage.
 */
export function cleanForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as any;
  }
  if (Array.isArray(data)) {
    return data
      .map((item) => cleanForFirestore(item))
      .filter((item) => item !== undefined) as any;
  }
  if (
    typeof data === 'object' &&
    data !== null &&
    (data.constructor === Object || !data.constructor)
  ) {
    const cleaned: Record<string, any> = {};
    for (const key of Object.keys(data)) {
      const val = (data as any)[key];
      if (val !== undefined) {
        const cleanedVal = cleanForFirestore(val);
        if (cleanedVal !== undefined) {
          cleaned[key] = cleanedVal;
        }
      }
    }
    return cleaned as any;
  }
  return data;
}

/**
 * Save or update match in Firestore at 'matches/{matchId}'.
 * Strips heavy undo/redo snapshot arrays so documents stay tiny and never hit Firestore's 1MB limit.
 */
export async function saveFirestoreMatch(match: Match): Promise<void> {
  if (!match || !match.id) {
    throw new Error('Invalid match data: missing match ID');
  }

  invalidateFirestoreMatchCache();
  const updatedAt = match.updatedAt || Date.now();

  const matchToSave: Match = {
    ...match,
    historySnapshots: [],
    redoSnapshots: [],
    updatedAt,
  };

  const cleaned = cleanForFirestore(matchToSave);
  const matchDocRef = doc(db, 'matches', match.id);

  try {
    await setDoc(matchDocRef, cleaned, { merge: true });
  } catch (error) {
    console.warn('Firestore saveFirestoreMatch warning:', error);
  }
}

/**
 * Get a single match from Firestore by matchId.
 */
export async function getFirestoreMatch(matchId: string): Promise<Match | null> {
  if (!matchId) return null;
  const matchDocRef = doc(db, 'matches', matchId);
  try {
    const docSnap = await getDoc(matchDocRef);
    if (!docSnap.exists()) return null;
    return docSnap.data() as Match;
  } catch (error) {
    console.warn('Firestore getFirestoreMatch note:', error);
    return null;
  }
}

/**
 * Fetch bounded active (in-progress) matches from Firestore.
 */
export async function getAllFirestoreActiveMatches(): Promise<Match[]> {
  if (activeMatchesCache && Date.now() - activeMatchesCache.ts < ACTIVE_TTL_MS) {
    return activeMatchesCache.data;
  }
  if (activeMatchesInFlight) {
    return activeMatchesInFlight;
  }

  activeMatchesInFlight = (async () => {
    const activeQuery = query(
      collection(db, 'matches'),
      where('status', '!=', 'COMPLETED'),
      limit(30)
    );
    try {
      const snapshot = await getDocs(activeQuery);
      const active: Match[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Match;
        if (data && data.id && data.status !== 'COMPLETED') {
          active.push(data);
        }
      });
      const sorted = active.sort(
        (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
      );
      activeMatchesCache = { data: sorted, ts: Date.now() };
      return sorted;
    } catch (error) {
      console.warn('Firestore getAllFirestoreActiveMatches warning:', error);
      return [];
    } finally {
      activeMatchesInFlight = null;
    }
  })();

  return activeMatchesInFlight;
}

/**
 * Fetch bounded completed matches from Firestore.
 */
export async function getAllFirestoreCompletedMatches(): Promise<Match[]> {
  if (completedMatchesCache && Date.now() - completedMatchesCache.ts < COMPLETED_TTL_MS) {
    return completedMatchesCache.data;
  }
  if (completedMatchesInFlight) {
    return completedMatchesInFlight;
  }

  completedMatchesInFlight = (async () => {
    const completedQuery = query(
      collection(db, 'matches'),
      where('status', '==', 'COMPLETED'),
      limit(50)
    );
    try {
      const snapshot = await getDocs(completedQuery);
      const completed: Match[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Match;
        if (data && data.id && data.status === 'COMPLETED') {
          completed.push(data);
        }
      });
      const sorted = completed.sort(
        (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
      );
      completedMatchesCache = { data: sorted, ts: Date.now() };
      return sorted;
    } catch (error) {
      console.warn('Firestore getAllFirestoreCompletedMatches warning:', error);
      return [];
    } finally {
      completedMatchesInFlight = null;
    }
  })();

  return completedMatchesInFlight;
}

/**
 * Delete match from Firestore collection 'matches'.
 * ONLY called on explicit user deletion request.
 */
export async function deleteFirestoreMatch(matchId: string): Promise<void> {
  if (!matchId) return;
  invalidateFirestoreMatchCache();
  const matchDocRef = doc(db, 'matches', matchId);
  try {
    await deleteDoc(matchDocRef);
  } catch (error) {
    console.warn('Firestore deleteFirestoreMatch warning:', error);
  }
}
