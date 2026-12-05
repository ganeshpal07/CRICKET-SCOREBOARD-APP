import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react';
import {
  Match,
  MatchConfig,
  MatchSnapshot,
  MatchStatus,
  Team,
  TossResult,
  DeliveryInput,
  InningsState,
  UserProfile,
  UserRole,
  AppView,
  ManOfMatchInfo,
  DetailedUserCareerStats,
} from '../types/cricket';
import {
  AppSettings,
  getLocalBootSnapshot,
  getActiveMatch,
  getActiveMatchFromIDB,
  getAllActiveMatches,
  saveActiveMatch,
  removeActiveMatch,
  getAllCompletedMatches,
  saveCompletedMatchForUser,
  deleteCompletedMatchForUser,
  saveSettings,
  getAllUsers,
  getCurrentUser,
  createProfile,
  loginProfileByUsername,
  logoutUser,
  updateUserProfile,
  deleteProfile,
  setCurrentUserId,
  updateStatsForCompletedMatch,
  clearUserStats,
  findMatchByShareCode,
  computeDetailedCareerStats,
  createInitialDetailedStats,
  ensureFreshCleanStateIfNeeded,
  clearAllUserData,
  getLocalDeletedMatchIds,
  recordLocalDeletedMatchId,
} from '../storage/db';
import {
  createInitialInningsState,
  processDelivery,
  determineMatchResult,
  swapStrike,
  generateId,
  calculateManOfTheMatch,
} from '../engine/scoringEngine';

export interface MatchContextType {
  activeMatch: Match | null;
  activeMatches: Match[];
  completedMatches: Match[];
  settings: AppSettings;
  currentView: AppView;
  selectedScorecardMatch: Match | null;
  isLoading: boolean;
  error: string | null;
  currentUser: UserProfile | null;
  isVerifiedUser: boolean;
  currentUserStats: DetailedUserCareerStats;
  allUsers: UserProfile[];
  userRole: UserRole;
  canScore: boolean;
  canManage: boolean;
  activeScorerName: string;
  isProfileModalOpen: boolean;
  setIsProfileModalOpen: (open: boolean) => void;
  setView: (view: AppView) => void;
  setSelectedScorecardMatch: (match: Match | null) => void;
  createProfileHandler: (name: string) => Promise<{ success: boolean; error?: string }>;
  switchUser: (userOrId: string | UserProfile, optionalName?: string) => Promise<void>;
  loginUser: (username: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateCurrentUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
  updateCurrentUserName: (name: string) => Promise<void>;
  createNewUser: (
    name: string,
    options?: Partial<UserProfile>
  ) => Promise<{ success: boolean; user?: UserProfile; error?: string }>;
  deleteCurrentProfile: () => Promise<void>;
  deleteUserProfileById: (userId: string) => Promise<void>;
  clearCurrentUserStats: () => Promise<{ success: boolean; error?: string }>;
  eraseAllAppData: () => Promise<void>;
  addScorer: (scorerUserId: string) => Promise<void>;
  removeScorer: (scorerUserId: string) => Promise<void>;
  transferScorerPermission: (targetUserId: string, targetUserName: string) => Promise<void>;
  reclaimScorerPermission: () => Promise<void>;
  openLiveMatch: (match: Match) => void;
  joinMatchByCode: (shareCode: string) => Promise<{ success: boolean; message?: string }>;
  createNewMatch: (teamA: Team, teamB: Team, config: MatchConfig) => Promise<void>;
  recordToss: (toss: TossResult) => Promise<void>;
  startInningsWithPlayers: (
    strikerId: string,
    nonStrikerId: string,
    bowlerId: string
  ) => Promise<void>;
  recordDelivery: (input: DeliveryInput) => Promise<void>;
  swapStrikeManually: () => Promise<void>;
  setNewBowler: (bowlerId: string) => Promise<void>;
  startSecondInnings: () => Promise<void>;
  undoDelivery: () => Promise<boolean>;
  redoDelivery: () => Promise<boolean>;
  editLastDelivery: (correctedInput: DeliveryInput) => Promise<void>;
  startSuperOver: () => Promise<void>;
  confirmManOfMatch: (playerId: string, reason?: string) => Promise<void>;
  setCustomManOfTheMatch: (playerId: string) => Promise<void>;
  pauseCurrentMatch: () => Promise<void>;
  resumeCurrentMatch: () => void;
  abandonCurrentMatch: () => Promise<void>;
  deleteHistoryMatch: (id: string) => Promise<void>;
  deleteMatch: (id: string) => Promise<void>;
  updateTheme: (theme: 'light' | 'dark') => Promise<void>;
  clearError: () => void;
}

const MatchContext = createContext<MatchContextType | null>(null);

function cloneInnings(innings: [InningsState, InningsState?]): [InningsState, InningsState?] {
  if (typeof structuredClone === 'function') {
    return structuredClone(innings);
  }
  return JSON.parse(JSON.stringify(innings));
}

function resolveInitialView(match: Match | null): AppView {
  if (!match) return 'home';
  if (match.status === 'TOSS') return 'toss';
  if (match.status === 'INNINGS_1_SETUP' || match.status === 'INNINGS_2_SETUP') {
    return 'innings_setup';
  }
  if (
    match.status === 'INNINGS_1' ||
    match.status === 'INNINGS_2' ||
    match.status === 'INNINGS_BREAK' ||
    match.status === 'PAUSED'
  ) {
    return 'scoring';
  }
  return 'home';
}

function applyDocumentTheme(theme: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
    document.body.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
    document.body.classList.remove('dark');
  }
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', theme === 'dark' ? '#071117' : '#059669');
  }
}

export function isUserAuthorizedToManageMatch(
  match: Match | null | undefined,
  user: UserProfile | null | undefined
): boolean {
  if (!match) return false;
  if (!user) {
    return !match.hostUserId || match.hostUserId === 'anonymous' || match.hostUserId === 'guest';
  }
  if (match.hostUserId && match.hostUserId === user.id) return true;
  if (match.activeScorerUserId && match.activeScorerUserId === user.id) return true;
  if (Array.isArray(match.scorerUserIds) && match.scorerUserIds.includes(user.id)) return true;
  const matchHostName = (match.hostUserName || '').trim().toLowerCase();
  const userName = (user.name || '').trim().toLowerCase();
  if (matchHostName && userName && matchHostName === userName) return true;
  const scorerName = (match.activeScorerUserName || '').trim().toLowerCase();
  if (scorerName && userName && scorerName === userName) return true;
  if (!match.hostUserId || match.hostUserId === 'anonymous' || match.hostUserId === 'guest') {
    return true;
  }
  return false;
}

export const MatchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const boot = useMemo(() => getLocalBootSnapshot(), []);

  const [activeMatch, setActiveMatch] = useState<Match | null>(boot.activeMatch);
  const [activeMatches, setActiveMatches] = useState<Match[]>(boot.activeMatches);
  const [completedMatches, setCompletedMatches] = useState<Match[]>(boot.completedMatches);
  const [settings, setSettingsState] = useState<AppSettings>(boot.settings);
  const [currentView, setCurrentView] = useState<AppView>(() =>
    resolveInitialView(boot.activeMatch)
  );
  const [selectedScorecardMatch, setSelectedScorecardMatch] = useState<Match | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(boot.needsCleanInit);
  const [error, setError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(boot.currentUser);
  const [allUsers, setAllUsers] = useState<UserProfile[]>(boot.allUsers);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const isVerifiedUser = Boolean(currentUser && currentUser.isVerified);

  const { userRole, canScore, canManage, activeScorerName } = useMemo(() => {
    if (!activeMatch || !currentUser) {
      return {
        userRole: (currentUser ? 'HOST' : 'VIEWER') as UserRole,
        canScore: Boolean(currentUser?.isVerified),
        canManage: Boolean(currentUser?.isVerified),
        activeScorerName: currentUser?.name || '',
      };
    }

    const isHost = isUserAuthorizedToManageMatch(activeMatch, currentUser);
    const scorerName = activeMatch.hostUserName || activeMatch.activeScorerUserName || 'Match Host';
    const role: UserRole = isHost ? 'HOST' : 'VIEWER';
    const scorePerm = isHost && Boolean(currentUser?.isVerified);
    const managePerm = isHost && Boolean(currentUser?.isVerified);

    return {
      userRole: role,
      canScore: scorePerm,
      canManage: managePerm,
      activeScorerName: scorerName,
    };
  }, [activeMatch, currentUser]);

  const currentUserStats = useMemo(() => {
    if (!currentUser) {
      return createInitialDetailedStats();
    }
    return computeDetailedCareerStats(
      currentUser.id,
      currentUser.name,
      completedMatches,
      currentUser
    );
  }, [currentUser, completedMatches]);

  const refreshMatchData = useCallback(async (_user: UserProfile | null) => {
    try {
      const [activeList, allCompleted] = await Promise.all([
        getAllActiveMatches(),
        getAllCompletedMatches(),
      ]);
      setActiveMatches(activeList);
      setCompletedMatches(allCompleted);
    } catch (e) {
      console.warn('Failed to refresh match data:', e);
    }
  }, []);

  const activeMatchRef = useRef<Match | null>(activeMatch);
  useEffect(() => {
    activeMatchRef.current = activeMatch;
  }, [activeMatch]);

  const currentUserRef = useRef<UserProfile | null>(currentUser);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const currentViewRef = useRef<AppView>(currentView);
  useEffect(() => {
    currentViewRef.current = currentView;
  }, [currentView]);

  // Apply theme immediately on mount & settings changes
  useEffect(() => {
    applyDocumentTheme(settings.theme || 'light');
  }, [settings.theme]);

  // Cross-tab instant synchronization
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('cricket_live_sync_v2');
      channel.onmessage = (event) => {
        const data = event.data;
        if (data?.type === 'MATCH_UPDATE' && data.match) {
          setActiveMatch((prev) => {
            if (!prev || prev.id === data.match.id) {
              return (data.match.updatedAt || 0) >= (prev?.updatedAt || 0) ? data.match : prev;
            }
            return prev;
          });
          setActiveMatches((prev) => {
            const next = prev.filter((m) => m && m.id !== data.match.id);
            return data.match.status === 'COMPLETED' ? next : [data.match, ...next];
          });
        }
      };
    }

    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === 'cricket_scorer_active_matches_v2' ||
        e.key?.startsWith('cricket_scorer_history_usr_')
      ) {
        if (currentUserRef.current) void refreshMatchData(currentUserRef.current);
      }
    };

    window.addEventListener('storage', handleStorage);

    return () => {
      if (channel) channel.close();
      window.removeEventListener('storage', handleStorage);
    };
  }, [refreshMatchData]);

  // Non-blocking background cloud/IndexedDB sync after instant local boot
  useEffect(() => {
    let cancelled = false;

    async function syncInBackground() {
      try {
        if (boot.needsCleanInit) {
          await ensureFreshCleanStateIfNeeded();
          if (!cancelled) setIsLoading(false);
        }

        // Hydrate full IndexedDB active match (with undo snapshots) before remote calls
        const idbMatch = await getActiveMatchFromIDB(boot.activeMatch?.id);
        if (!cancelled && idbMatch) {
          setActiveMatch((prev) => {
            if (!prev) return idbMatch;
            if (prev.id === idbMatch.id && (idbMatch.updatedAt || 0) >= (prev.updatedAt || 0)) {
              return idbMatch;
            }
            return prev;
          });
          if (!boot.activeMatch) {
            setCurrentView(resolveInitialView(idbMatch));
          }
        }

        // Fetch authoritative cloud + server state in parallel without blocking UI
        const [users, activeList, completedList] = await Promise.all([
          getAllUsers(),
          getAllActiveMatches(),
          getAllCompletedMatches(),
        ]);

        if (cancelled) return;

        setAllUsers(users);
        setActiveMatches(activeList);
        setCompletedMatches(completedList);

        const activeUserId = (() => {
          try {
            return localStorage.getItem('cricket_scorer_active_user_id_v2');
          } catch (_) {
            return null;
          }
        })();

        if (activeUserId) {
          const matchedUser = users.find((u) => u.id === activeUserId) || null;
          if (matchedUser) {
            setCurrentUser(matchedUser);
          }
        }

        const currentLocal = activeMatchRef.current;
        if (!currentLocal && activeList.length > 0) {
          const newest = activeList[0];
          setActiveMatch(newest);
          setCurrentView(resolveInitialView(newest));
        } else if (currentLocal) {
          const deleted = getLocalDeletedMatchIds();
          if (deleted.has(currentLocal.id)) {
            setActiveMatch(null);
            setCurrentView('home');
          } else {
            const remote = activeList.find((m) => m.id === currentLocal.id);
            const isScoringLocally =
              currentViewRef.current === 'scoring' ||
              currentViewRef.current === 'toss' ||
              currentViewRef.current === 'innings_setup';
            if (
              remote &&
              !isScoringLocally &&
              (remote.updatedAt || 0) > (currentLocal.updatedAt || 0)
            ) {
              setActiveMatch(remote);
            }
          }
        }
      } catch (err) {
        console.warn('Background sync note:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void syncInBackground();
    return () => {
      cancelled = true;
    };
  }, [boot.activeMatch, boot.needsCleanInit]);

  // Gentle visibility-aware background polling
  const pollCountRef = useRef<number>(0);
  const isPollingRef = useRef<boolean>(false);

  useEffect(() => {
    const pollInterval = setInterval(async () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (isPollingRef.current) return;
      isPollingRef.current = true;

      try {
        const current = activeMatchRef.current;
        const view = currentViewRef.current;

        const isActivelyScoringOnThisDevice =
          current &&
          current.status !== 'COMPLETED' &&
          (view === 'scoring' || view === 'toss' || view === 'innings_setup');

        if (isActivelyScoringOnThisDevice) {
          const deleted = getLocalDeletedMatchIds();
          if (deleted.has(current.id)) {
            setActiveMatch(null);
            setCurrentView('home');
          }
          return;
        }

        if (current && !isActivelyScoringOnThisDevice && view === 'scorecard') {
          const singleMatch = await getActiveMatch(current.id);
          if (singleMatch && singleMatch.id === current.id) {
            const currentCount =
              (current.innings?.[0]?.deliveries?.length || 0) +
              (current.innings?.[1]?.deliveries?.length || 0);
            const incomingCount =
              (singleMatch.innings?.[0]?.deliveries?.length || 0) +
              (singleMatch.innings?.[1]?.deliveries?.length || 0);
            if (
              incomingCount !== currentCount ||
              (singleMatch.updatedAt || 0) > (current.updatedAt || 0)
            ) {
              setActiveMatch(singleMatch);
            }
          }
          return;
        }

        pollCountRef.current = (pollCountRef.current || 0) + 1;
        if (view === 'home' && pollCountRef.current % 2 === 0) {
          const freshActive = await getAllActiveMatches();
          setActiveMatches(freshActive);
        }
      } catch (_) {
      } finally {
        isPollingRef.current = false;
      }
    }, 6000);

    return () => clearInterval(pollInterval);
  }, []);

  const updateTheme = async (theme: 'light' | 'dark') => {
    const next: AppSettings = { ...settings, theme };
    setSettingsState(next);
    applyDocumentTheme(theme);
    await saveSettings(next);
  };

  const persistAndSetMatch = useCallback(async (updatedMatch: Match) => {
    setActiveMatch(updatedMatch);
    setActiveMatches((prev) => {
      const filtered = prev.filter((m) => m && m.id !== updatedMatch.id);
      return updatedMatch.status === 'COMPLETED' ? filtered : [updatedMatch, ...filtered];
    });
    await saveActiveMatch(updatedMatch);
  }, []);

  // ----------------- Profile Actions -----------------

  const createProfileHandler = async (
    name: string
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await createProfile(name);
    if (!res.success || !res.user) {
      return { success: false, error: res.error || 'Failed to create profile.' };
    }

    setAllUsers((prev) => [...prev.filter((u) => u.id !== res.user!.id), res.user!]);
    setCurrentUser(res.user);
    setIsProfileModalOpen(false);
    void getAllUsers().then(setAllUsers);
    void refreshMatchData(res.user);
    return { success: true };
  };

  const switchUser = async (userOrId: string | UserProfile, optionalName?: string) => {
    let targetUser: UserProfile | undefined;
    if (typeof userOrId === 'string') {
      targetUser = allUsers.find((u) => u.id === userOrId);
      if (!targetUser) {
        const all = await getAllUsers();
        targetUser = all.find((u) => u.id === userOrId);
      }
      if (!targetUser) {
        targetUser = {
          id: userOrId,
          name: optionalName || 'User',
          createdAt: Date.now(),
        };
      }
    } else {
      targetUser = userOrId;
    }

    if (targetUser) {
      await setCurrentUserId(targetUser.id);
      setCurrentUser(targetUser);
      void refreshMatchData(targetUser);
    }
  };

  const updateCurrentUserProfile = async (updates: Partial<UserProfile>) => {
    if (!currentUser) return;
    const updatedUser: UserProfile = {
      ...currentUser,
      ...updates,
    };
    setCurrentUser(updatedUser);
    setAllUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    await updateUserProfile(updatedUser);
  };

  const updateCurrentUserName = async (name: string) => {
    await updateCurrentUserProfile({ name: name.trim() });
  };

  const createNewUser = async (
    name: string,
    options?: Partial<UserProfile>
  ): Promise<{ success: boolean; user?: UserProfile; error?: string }> => {
    const res = await createProfile(name, options);
    if (!res.success || !res.user) {
      return res;
    }
    const newUser = res.user;
    setAllUsers((prev) => [...prev.filter((u) => u.id !== newUser.id), newUser]);
    setCurrentUser(newUser);
    setIsProfileModalOpen(false);
    void getAllUsers().then(setAllUsers);
    void refreshMatchData(newUser);
    return { success: true, user: newUser };
  };

  const loginUser = async (
    username: string
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await loginProfileByUsername(username);
    if (!res.success || !res.user) {
      return res;
    }
    setCurrentUser(res.user);
    void getAllUsers().then(setAllUsers);
    void refreshMatchData(res.user);
    return { success: true };
  };

  const logout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setCurrentView('home');
  };

  const addScorer = async (scorerUserId: string) => {
    if (!activeMatch || !canManage) return;
    const currentScorers = activeMatch.scorerUserIds || [activeMatch.hostUserId];
    if (!currentScorers.includes(scorerUserId)) {
      const updatedMatch: Match = {
        ...activeMatch,
        scorerUserIds: [...currentScorers, scorerUserId],
        updatedAt: Date.now(),
      };
      await persistAndSetMatch(updatedMatch);
    }
  };

  const removeScorer = async (scorerUserId: string) => {
    if (!activeMatch || !canManage) return;
    const currentScorers = activeMatch.scorerUserIds || [activeMatch.hostUserId];
    const updatedMatch: Match = {
      ...activeMatch,
      scorerUserIds: currentScorers.filter((id) => id !== scorerUserId),
      updatedAt: Date.now(),
    };
    await persistAndSetMatch(updatedMatch);
  };

  const deleteCurrentProfile = async () => {
    if (!currentUser) return;
    const targetId = currentUser.id;
    const res = await deleteProfile(targetId);
    const remaining = allUsers.filter((u) => u.id !== targetId);
    setAllUsers(remaining);

    if (res.nextUser) {
      setCurrentUser(res.nextUser);
      void refreshMatchData(res.nextUser);
    } else {
      setCurrentUser(null);
      setCompletedMatches([]);
    }
    setCurrentView('home');
    void getAllUsers().then(setAllUsers);
  };

  const deleteUserProfileById = async (userId: string) => {
    const res = await deleteProfile(userId);
    const remaining = allUsers.filter((u) => u.id !== userId);
    setAllUsers(remaining);

    if (currentUser?.id === userId) {
      if (res.nextUser) {
        setCurrentUser(res.nextUser);
        void refreshMatchData(res.nextUser);
      } else {
        setCurrentUser(null);
        setCompletedMatches([]);
      }
      setCurrentView('home');
    }
    void getAllUsers().then(setAllUsers);
  };

  const clearCurrentUserStats = async (): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) {
      return { success: false, error: 'No user profile is currently active.' };
    }
    try {
      const updatedUser = await clearUserStats(currentUser.id);
      if (updatedUser) {
        setCurrentUser(updatedUser);
        setAllUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
      }
      return { success: true };
    } catch (err: any) {
      console.error('Failed to clear user career statistics:', err);
      return { success: false, error: err.message || 'Failed to clear stats.' };
    }
  };

  const eraseAllAppData = async () => {
    await clearAllUserData(true);
    setAllUsers([]);
    setCurrentUser(null);
    setActiveMatch(null);
    setActiveMatches([]);
    setCompletedMatches([]);
    setSelectedScorecardMatch(null);
    setCurrentView('home');
  };

  // ----------------- Permissions & Scorer Transfer -----------------

  const transferScorerPermission = async (targetUserId: string, targetUserName: string) => {
    if (!activeMatch) return;
    if (currentUser?.id !== activeMatch.hostUserId) {
      setError('Only the match Host can transfer scoring permission.');
      return;
    }

    const updatedMatch: Match = {
      ...activeMatch,
      activeScorerUserId: targetUserId,
      activeScorerUserName: targetUserName,
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(updatedMatch);
  };

  const reclaimScorerPermission = async () => {
    if (!activeMatch || !currentUser) return;
    if (currentUser.id !== activeMatch.hostUserId) {
      setError('Only the match Host can reclaim scoring permission.');
      return;
    }

    const updatedMatch: Match = {
      ...activeMatch,
      activeScorerUserId: activeMatch.hostUserId,
      activeScorerUserName: activeMatch.hostUserName,
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(updatedMatch);
  };

  // ----------------- Live Match Navigation -----------------

  const openLiveMatch = (match: Match) => {
    setActiveMatch(match);
    void saveActiveMatch(match);
    if (match.status === 'TOSS') setCurrentView('toss');
    else if (match.status === 'INNINGS_1_SETUP' || match.status === 'INNINGS_2_SETUP') {
      setCurrentView('innings_setup');
    } else {
      setCurrentView('scoring');
    }
  };

  const joinMatchByCode = async (
    code: string
  ): Promise<{ success: boolean; message?: string }> => {
    const cleanCode = code.trim().toUpperCase();
    const match = await findMatchByShareCode(cleanCode);
    if (!match) {
      return {
        success: false,
        message: `No match found with code "${cleanCode}". Verify the code with the host.`,
      };
    }

    openLiveMatch(match);
    return { success: true };
  };

  // ----------------- Match Lifecycle -----------------

  const createNewMatch = async (teamA: Team, teamB: Team, config: MatchConfig) => {
    if (!currentUser || !currentUser.isVerified) {
      setError('Only verified users can create matches. Please make an account or log in.');
      return;
    }

    const matchId = generateId();
    const shareCode = 'CRK-' + Math.random().toString(36).substring(2, 6).toUpperCase();

    const newMatch: Match = {
      id: matchId,
      shareCode,
      hostUserId: currentUser.id,
      hostUserName: currentUser.name,
      activeScorerUserId: currentUser.id,
      activeScorerUserName: currentUser.name,
      scorerUserIds: [currentUser.id],
      teams: { teamA, teamB },
      config,
      status: 'TOSS',
      currentInningsIndex: 0,
      innings: [createInitialInningsState(1, teamA, teamB)],
      historySnapshots: [],
      redoSnapshots: [],
      isFreeHitNext: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(newMatch);
    setCurrentView('toss');
  };

  const recordToss = async (toss: TossResult) => {
    if (!activeMatch) return;
    if (!canScore) {
      setError('Permission Denied: Only the active scorer can record the toss.');
      return;
    }

    const battingFirstTeam =
      toss.battingFirstTeamId === activeMatch.teams.teamA.id
        ? activeMatch.teams.teamA
        : activeMatch.teams.teamB;

    const bowlingFirstTeam =
      toss.bowlingFirstTeamId === activeMatch.teams.teamA.id
        ? activeMatch.teams.teamA
        : activeMatch.teams.teamB;

    const innings1 = createInitialInningsState(1, battingFirstTeam, bowlingFirstTeam);

    const updatedMatch: Match = {
      ...activeMatch,
      toss,
      status: 'INNINGS_1_SETUP',
      innings: [innings1],
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(updatedMatch);
    setCurrentView('innings_setup');
  };

  const startInningsWithPlayers = async (
    strikerId: string,
    nonStrikerId: string,
    bowlerId: string
  ) => {
    if (!activeMatch) return;
    if (!canScore) {
      setError('Permission Denied: Only the active scorer can select opening players.');
      return;
    }

    const inningsIndex = activeMatch.currentInningsIndex;
    const currentInnings = activeMatch.innings[inningsIndex];
    if (!currentInnings) return;

    if (strikerId === nonStrikerId) {
      setError('Striker and Non-striker cannot be the same player.');
      return;
    }

    const nextInnings: InningsState = {
      ...currentInnings,
      currentStrikerId: strikerId,
      currentNonStrikerId: nonStrikerId,
      currentBowlerId: bowlerId,
      currentPartnership: {
        partnershipNumber: currentInnings.partnerships.length + 1,
        batsman1Id: strikerId,
        batsman1Name: currentInnings.batsmenStats[strikerId]?.name || '',
        batsman2Id: nonStrikerId,
        batsman2Name: currentInnings.batsmenStats[nonStrikerId]?.name || '',
        runs: 0,
        balls: 0,
      },
    };

    const nextInningsArray: [InningsState, InningsState?] =
      inningsIndex === 0
        ? [nextInnings, activeMatch.innings[1]]
        : [activeMatch.innings[0], nextInnings];

    const updatedMatch: Match = {
      ...activeMatch,
      status: inningsIndex === 0 ? 'INNINGS_1' : 'INNINGS_2',
      innings: nextInningsArray,
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(updatedMatch);
    setCurrentView('scoring');
  };

  const recordDelivery = async (input: DeliveryInput) => {
    if (!activeMatch) return;
    if (!canScore) {
      setError('Permission Denied: Only the active scorer can score deliveries.');
      return;
    }

    const inningsIndex = activeMatch.currentInningsIndex;
    const currentInnings = activeMatch.innings[inningsIndex];
    if (!currentInnings || currentInnings.isCompleted) return;

    const snapshot: MatchSnapshot = {
      status: activeMatch.status,
      currentInningsIndex: activeMatch.currentInningsIndex,
      innings: cloneInnings(activeMatch.innings),
      result: activeMatch.result ? { ...activeMatch.result } : undefined,
      isFreeHitNext: activeMatch.isFreeHitNext,
      manOfMatch: activeMatch.manOfMatch,
    };

    try {
      const { nextState, inningsCompleted } = processDelivery(
        currentInnings,
        input,
        activeMatch.config
      );

      const nextInningsArray: [InningsState, InningsState?] =
        inningsIndex === 0
          ? [nextState, activeMatch.innings[1]]
          : [activeMatch.innings[0], nextState];

      let nextStatus: MatchStatus = activeMatch.status;
      let matchResult = activeMatch.result;
      let suggestedMOM: ManOfMatchInfo | undefined = activeMatch.manOfMatch;

      if (inningsCompleted) {
        if (inningsIndex === 0) {
          nextStatus = 'INNINGS_BREAK';
        } else {
          nextStatus = 'COMPLETED';
          const firstInnings = nextInningsArray[0];
          matchResult = determineMatchResult(firstInnings, nextState, activeMatch.config);
          const candidateMatch: Match = {
            ...activeMatch,
            status: 'COMPLETED',
            innings: nextInningsArray,
            result: matchResult,
          };
          suggestedMOM = calculateManOfTheMatch(candidateMatch);
        }
      }

      const wasFreeHit = activeMatch.isFreeHitNext || false;
      const isNoBall = input.extraType === 'NO_BALL';
      let nextFreeHit = isNoBall;
      if (!isNoBall && wasFreeHit) {
        nextFreeHit = input.extraType === 'WIDE';
      }

      const updatedMatch: Match = {
        ...activeMatch,
        status: nextStatus,
        innings: nextInningsArray,
        result: matchResult,
        manOfMatch: suggestedMOM,
        historySnapshots: [...activeMatch.historySnapshots, snapshot].slice(-12),
        redoSnapshots: [],
        isFreeHitNext: nextFreeHit,
        updatedAt: Date.now(),
      };

      await persistAndSetMatch(updatedMatch);

      if (nextStatus === 'COMPLETED') {
        await saveCompletedMatchForUser(updatedMatch.hostUserId, updatedMatch);
        await updateStatsForCompletedMatch(updatedMatch);
        await removeActiveMatch(updatedMatch.id);

        const [freshUsers, freshActive, freshCompleted] = await Promise.all([
          getAllUsers(),
          getAllActiveMatches(),
          getAllCompletedMatches(),
        ]);
        setAllUsers(freshUsers);
        setActiveMatches(freshActive);
        setCompletedMatches(freshCompleted);

        if (currentUser) {
          const freshCurrent =
            freshUsers.find((u) => u.id === currentUser.id) || (await getCurrentUser());
          if (freshCurrent) {
            setCurrentUser(freshCurrent);
          }
        }
      }
    } catch (err: any) {
      console.error('Error processing delivery:', err);
      setError(err.message || 'Failed to score ball');
    }
  };

  const swapStrikeManually = async () => {
    if (!activeMatch) return;
    if (!canScore) {
      setError('Permission Denied: Only the active scorer can rotate strike.');
      return;
    }

    const inningsIndex = activeMatch.currentInningsIndex;
    const currentInnings = activeMatch.innings[inningsIndex];
    if (!currentInnings) return;

    const snapshot: MatchSnapshot = {
      status: activeMatch.status,
      currentInningsIndex: activeMatch.currentInningsIndex,
      innings: cloneInnings(activeMatch.innings),
      result: activeMatch.result ? { ...activeMatch.result } : undefined,
      isFreeHitNext: activeMatch.isFreeHitNext,
      manOfMatch: activeMatch.manOfMatch,
    };

    const swapped = swapStrike(currentInnings);
    const nextInningsArray: [InningsState, InningsState?] =
      inningsIndex === 0
        ? [swapped, activeMatch.innings[1]]
        : [activeMatch.innings[0], swapped];

    const updatedMatch: Match = {
      ...activeMatch,
      innings: nextInningsArray,
      historySnapshots: [...activeMatch.historySnapshots, snapshot].slice(-12),
      redoSnapshots: [],
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(updatedMatch);
  };

  const setNewBowler = async (bowlerId: string) => {
    if (!activeMatch) return;
    if (!canScore) {
      setError('Permission Denied: Only the active scorer can change the bowler.');
      return;
    }

    const inningsIndex = activeMatch.currentInningsIndex;
    const currentInnings = activeMatch.innings[inningsIndex];
    if (!currentInnings) return;

    const nextInnings: InningsState = {
      ...currentInnings,
      currentBowlerId: bowlerId,
    };

    const nextInningsArray: [InningsState, InningsState?] =
      inningsIndex === 0
        ? [nextInnings, activeMatch.innings[1]]
        : [activeMatch.innings[0], nextInnings];

    const updatedMatch: Match = {
      ...activeMatch,
      innings: nextInningsArray,
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(updatedMatch);
  };

  const startSecondInnings = async () => {
    if (!activeMatch) return;
    if (!canScore) {
      setError('Permission Denied: Only the active scorer can start the 2nd innings.');
      return;
    }

    const firstInnings = activeMatch.innings[0];
    if (!firstInnings) return;

    const teamA = activeMatch.teams.teamA;
    const teamB = activeMatch.teams.teamB;
    const secondBattingTeam = firstInnings.battingTeamId === teamA.id ? teamB : teamA;
    const secondBowlingTeam = firstInnings.battingTeamId === teamA.id ? teamA : teamB;

    const target = firstInnings.totalRuns + 1;
    const secondInnings = createInitialInningsState(
      2,
      secondBattingTeam,
      secondBowlingTeam,
      target
    );

    const updatedMatch: Match = {
      ...activeMatch,
      status: 'INNINGS_2_SETUP',
      currentInningsIndex: 1,
      innings: [firstInnings, secondInnings],
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(updatedMatch);
    setCurrentView('innings_setup');
  };

  const undoDelivery = async (): Promise<boolean> => {
    if (!activeMatch || activeMatch.historySnapshots.length === 0) return false;
    if (!canScore) {
      setError('Permission Denied: Only the active scorer can undo deliveries.');
      return false;
    }

    const snapshots = [...activeMatch.historySnapshots];
    const previousSnapshot = snapshots.pop();
    if (!previousSnapshot) return false;

    const currentSnapshot: MatchSnapshot = {
      status: activeMatch.status,
      currentInningsIndex: activeMatch.currentInningsIndex,
      innings: cloneInnings(activeMatch.innings),
      result: activeMatch.result ? { ...activeMatch.result } : undefined,
      isFreeHitNext: activeMatch.isFreeHitNext,
      manOfMatch: activeMatch.manOfMatch,
    };

    const restoredMatch: Match = {
      ...activeMatch,
      status: previousSnapshot.status,
      currentInningsIndex: previousSnapshot.currentInningsIndex,
      innings: previousSnapshot.innings,
      result: previousSnapshot.result,
      isFreeHitNext: previousSnapshot.isFreeHitNext,
      manOfMatch: previousSnapshot.manOfMatch,
      historySnapshots: snapshots,
      redoSnapshots: [...(activeMatch.redoSnapshots || []), currentSnapshot].slice(-12),
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(restoredMatch);
    return true;
  };

  const redoDelivery = async (): Promise<boolean> => {
    if (!activeMatch || !activeMatch.redoSnapshots || activeMatch.redoSnapshots.length === 0) {
      return false;
    }
    if (!canScore) {
      setError('Permission Denied: Only the active scorer can redo deliveries.');
      return false;
    }

    const redos = [...activeMatch.redoSnapshots];
    const nextSnapshot = redos.pop();
    if (!nextSnapshot) return false;

    const currentSnapshot: MatchSnapshot = {
      status: activeMatch.status,
      currentInningsIndex: activeMatch.currentInningsIndex,
      innings: cloneInnings(activeMatch.innings),
      result: activeMatch.result ? { ...activeMatch.result } : undefined,
      isFreeHitNext: activeMatch.isFreeHitNext,
      manOfMatch: activeMatch.manOfMatch,
    };

    const restoredMatch: Match = {
      ...activeMatch,
      status: nextSnapshot.status,
      currentInningsIndex: nextSnapshot.currentInningsIndex,
      innings: nextSnapshot.innings,
      result: nextSnapshot.result,
      isFreeHitNext: nextSnapshot.isFreeHitNext,
      manOfMatch: nextSnapshot.manOfMatch,
      historySnapshots: [...activeMatch.historySnapshots, currentSnapshot].slice(-12),
      redoSnapshots: redos,
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(restoredMatch);
    return true;
  };

  const editLastDelivery = async (correctedInput: DeliveryInput) => {
    const undone = await undoDelivery();
    if (undone) {
      await recordDelivery(correctedInput);
    }
  };

  const startSuperOver = async () => {
    if (!activeMatch) return;
    if (!canScore) {
      setError('Permission Denied: Only the active scorer can start a Super Over.');
      return;
    }

    const teamA = activeMatch.teams.teamA;
    const teamB = activeMatch.teams.teamB;
    const superOverInnings1 = createInitialInningsState(1, teamA, teamB);

    const updatedMatch: Match = {
      ...activeMatch,
      status: 'INNINGS_1_SETUP',
      currentInningsIndex: 0,
      isSuperOver: true,
      config: { ...activeMatch.config, overs: 1 },
      innings: [superOverInnings1],
      historySnapshots: [],
      redoSnapshots: [],
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(updatedMatch);
    setCurrentView('innings_setup');
  };

  const confirmManOfMatch = async (playerId: string, reason?: string) => {
    if (!activeMatch) return;
    if (!canManage) {
      setError('Only the match Host can confirm Man of the Match.');
      return;
    }

    const allPlayers = [
      ...activeMatch.teams.teamA.players.map((p) => ({
        ...p,
        teamName: activeMatch.teams.teamA.name,
      })),
      ...activeMatch.teams.teamB.players.map((p) => ({
        ...p,
        teamName: activeMatch.teams.teamB.name,
      })),
    ];
    const targetPlayer = allPlayers.find((p) => p.id === playerId);
    if (!targetPlayer) return;

    const mom: ManOfMatchInfo = {
      playerId,
      playerName: targetPlayer.name,
      teamName: targetPlayer.teamName,
      reason: reason || activeMatch.manOfMatch?.reason || 'Outstanding match contribution',
      confirmedByHost: true,
    };

    const updatedMatch: Match = {
      ...activeMatch,
      manOfMatch: mom,
      updatedAt: Date.now(),
    };

    await persistAndSetMatch(updatedMatch);
    await saveCompletedMatchForUser(updatedMatch.hostUserId, updatedMatch);
    await updateStatsForCompletedMatch(updatedMatch);
    if (currentUser) {
      void refreshMatchData(currentUser);
    }
  };

  const setCustomManOfTheMatch = async (playerId: string) => {
    await confirmManOfMatch(playerId, 'Selected by Scorer / Host');
  };

  const pauseCurrentMatch = async () => {
    if (!activeMatch) return;
    const pausedMatch: Match = {
      ...activeMatch,
      status: 'PAUSED',
      updatedAt: Date.now(),
    };
    await persistAndSetMatch(pausedMatch);
    setCurrentView('home');
  };

  const resumeCurrentMatch = () => {
    if (!activeMatch) return;
    if (activeMatch.status === 'TOSS') setCurrentView('toss');
    else if (
      activeMatch.status === 'INNINGS_1_SETUP' ||
      activeMatch.status === 'INNINGS_2_SETUP'
    ) {
      setCurrentView('innings_setup');
    } else {
      setCurrentView('scoring');
    }
  };

  const deleteMatch = async (id: string) => {
    if (!id) return;
    const activeTarget =
      activeMatches.find((m) => m.id === id) ||
      (activeMatch?.id === id ? activeMatch : null);
    const historyTarget = completedMatches.find((m) => m.id === id);
    const target = activeTarget || historyTarget;

    const isMatchOnThisDevice = activeMatch?.id === id || Boolean(activeTarget);
    if (target && !isMatchOnThisDevice && !isUserAuthorizedToManageMatch(target, currentUser)) {
      setError('Permission Denied: You can only delete matches you created or host.');
      return;
    }

    recordLocalDeletedMatchId(id);

    setActiveMatches((prev) => prev.filter((m) => m && m.id !== id));
    setCompletedMatches((prev) => prev.filter((m) => m && m.id !== id));
    if (activeMatch?.id === id) {
      setActiveMatch(null);
    }
    if (selectedScorecardMatch?.id === id) {
      setSelectedScorecardMatch(null);
    }

    if (activeTarget || (!historyTarget && activeMatch?.id === id)) {
      if (currentView === 'scoring' || currentView === 'toss' || currentView === 'innings_setup') {
        setCurrentView('home');
      }
      await removeActiveMatch(id);
      if (currentUser) {
        void refreshMatchData(currentUser);
      }
    } else {
      const userId = currentUser?.id || historyTarget?.hostUserId || 'guest';
      await deleteCompletedMatchForUser(userId, id);
      const [updated, freshUsers] = await Promise.all([
        getAllCompletedMatches(),
        getAllUsers(),
      ]);
      setCompletedMatches(updated);
      setAllUsers(freshUsers);
      if (currentUser) {
        const freshCurrent = freshUsers.find((u) => u.id === currentUser.id);
        if (freshCurrent) setCurrentUser(freshCurrent);
      }
    }
  };

  const abandonCurrentMatch = async () => {
    if (!activeMatch) return;
    await deleteMatch(activeMatch.id);
  };

  const deleteHistoryMatch = async (id: string) => {
    await deleteMatch(id);
  };

  return (
    <MatchContext.Provider
      value={{
        activeMatch,
        activeMatches,
        completedMatches,
        settings,
        currentView,
        selectedScorecardMatch,
        isLoading,
        error,
        currentUser,
        isVerifiedUser,
        currentUserStats,
        allUsers,
        userRole,
        canScore,
        canManage,
        activeScorerName,
        isProfileModalOpen,
        setIsProfileModalOpen,
        setView: setCurrentView,
        setSelectedScorecardMatch,
        createProfileHandler,
        switchUser,
        loginUser,
        logout,
        updateCurrentUserProfile,
        updateCurrentUserName,
        createNewUser,
        deleteCurrentProfile,
        deleteUserProfileById,
        clearCurrentUserStats,
        eraseAllAppData,
        addScorer,
        removeScorer,
        transferScorerPermission,
        reclaimScorerPermission,
        openLiveMatch,
        joinMatchByCode,
        createNewMatch,
        recordToss,
        startInningsWithPlayers,
        recordDelivery,
        swapStrikeManually,
        setNewBowler,
        startSecondInnings,
        undoDelivery,
        redoDelivery,
        editLastDelivery,
        startSuperOver,
        confirmManOfMatch,
        setCustomManOfTheMatch,
        pauseCurrentMatch,
        resumeCurrentMatch,
        abandonCurrentMatch,
        deleteHistoryMatch,
        deleteMatch,
        updateTheme,
        clearError: () => setError(null),
      }}
    >
      {children}
    </MatchContext.Provider>
  );
};

export const useMatch = () => {
  const context = useContext(MatchContext);
  if (!context) {
    throw new Error('useMatch must be used within a MatchProvider');
  }
  return context;
};
