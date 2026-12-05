import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '6mb' }));

// Prevent stale API caching under concurrent clients while letting Vite/static assets cache normally
app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// -------------------------------------------------------------
// Database Persistence (data/cricket_db.json)
// Authoritative in-memory store with coalesced async atomic disk writes
// -------------------------------------------------------------
const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'cricket_db.json');
const DB_BACKUP_FILE = path.join(DATA_DIR, 'cricket_db.backup.json');

interface UserPersonalStats {
  matchesPlayed: number;
  matchesWon?: number;
  matchesLost?: number;
  totalRuns: number;
  highestScore: number;
  ballsFaced?: number;
  inningsBatted?: number;
  dismissals?: number;
  fours?: number;
  sixes?: number;
  halfCenturies: number;
  centuries: number;
  totalWickets: number;
  oversBowledBalls?: number;
  runsConceded?: number;
  maidens?: number;
  fiveWicketsHaul?: number;
  bestBowling: { wickets: number; runs: number } | null;
  totalCatches: number;
  totalRunOuts: number;
  totalStumpings: number;
  hatTricks: number;
  manOfTheMatchCount: number;
  matchIdsCounted: string[];
}

interface UserProfile {
  id: string;
  name: string;
  createdAt: number;
  isVerified?: boolean;
  role?: 'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKET_KEEPER';
  battingStyle?: 'RIGHT_HAND' | 'LEFT_HAND';
  bowlingStyle?:
    | 'RIGHT_ARM_FAST'
    | 'RIGHT_ARM_MEDIUM'
    | 'RIGHT_ARM_SPIN'
    | 'LEFT_ARM_FAST'
    | 'LEFT_ARM_SPIN'
    | 'NONE';
  stats?: UserPersonalStats;
  pastMatchIds?: string[];
  avatar?: string;
  statsClearedAt?: number;
}

interface DatabaseSchema {
  users: UserProfile[];
  activeMatches: any[];
  completedMatches: any[];
  deletedUserIds?: string[];
  deletedMatchIds?: string[];
}

const DEFAULT_STATS: UserPersonalStats = {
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
};

const PAST_DEPRECATED_USER_IDS = [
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

const FRESH_APP_EPOCH = 1791687000000;
const MAX_GLOBAL_USERS = 40;

let cachedDb: DatabaseSchema | null = null;
let writeTimer: ReturnType<typeof setTimeout> | null = null;
let writeInFlight = false;
let writeRequestedWhileInFlight = false;
let lastBackupWriteAt = 0;
let writeSeq = 0;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

/**
 * Strip heavy undo/redo snapshot arrays before persisting or listing matches.
 * Undo/redo snapshots are kept client-side (memory + IndexedDB) so server/Firestore
 * payloads stay tiny and O(1) even in long 20+ over matches under multi-user load.
 */
function sanitizeMatchPayload(match: any): any {
  if (!match || typeof match !== 'object') return match;
  return {
    ...match,
    historySnapshots: [],
    redoSnapshots: [],
  };
}

function loadDb(): DatabaseSchema {
  if (cachedDb) {
    return cachedDb;
  }

  ensureDataDir();
  let loaded: DatabaseSchema | null = null;

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      if (raw.trim()) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          loaded = {
            users: Array.isArray(parsed.users) ? parsed.users : [],
            activeMatches: Array.isArray(parsed.activeMatches)
              ? parsed.activeMatches.map(sanitizeMatchPayload)
              : [],
            completedMatches: Array.isArray(parsed.completedMatches)
              ? parsed.completedMatches.map(sanitizeMatchPayload)
              : [],
            deletedUserIds: Array.isArray(parsed.deletedUserIds) ? parsed.deletedUserIds : [],
            deletedMatchIds: Array.isArray(parsed.deletedMatchIds) ? parsed.deletedMatchIds : [],
          };
        }
      }
    } catch (err) {
      console.error('Error reading cricket_db.json:', err);
    }
  }

  if (!loaded && fs.existsSync(DB_BACKUP_FILE)) {
    try {
      const rawBackup = fs.readFileSync(DB_BACKUP_FILE, 'utf8');
      if (rawBackup.trim()) {
        const parsedBackup = JSON.parse(rawBackup);
        if (parsedBackup && typeof parsedBackup === 'object') {
          console.log('Recovered database state from backup file.');
          loaded = {
            users: Array.isArray(parsedBackup.users) ? parsedBackup.users : [],
            activeMatches: Array.isArray(parsedBackup.activeMatches)
              ? parsedBackup.activeMatches.map(sanitizeMatchPayload)
              : [],
            completedMatches: Array.isArray(parsedBackup.completedMatches)
              ? parsedBackup.completedMatches.map(sanitizeMatchPayload)
              : [],
            deletedUserIds: Array.isArray(parsedBackup.deletedUserIds)
              ? parsedBackup.deletedUserIds
              : [],
            deletedMatchIds: Array.isArray(parsedBackup.deletedMatchIds)
              ? parsedBackup.deletedMatchIds
              : [],
          };
        }
      }
    } catch (bErr) {
      console.error('Error reading backup file:', bErr);
    }
  }

  if (!loaded) {
    loaded = {
      users: [],
      activeMatches: [],
      completedMatches: [],
      deletedUserIds: [],
      deletedMatchIds: [],
    };
  }

  for (const depId of PAST_DEPRECATED_USER_IDS) {
    if (!loaded.deletedUserIds!.includes(depId)) {
      loaded.deletedUserIds!.push(depId);
    }
  }

  loaded.users = loaded.users.filter(
    (u) =>
      u &&
      u.id &&
      !loaded!.deletedUserIds!.includes(u.id) &&
      !PAST_DEPRECATED_USER_IDS.includes(u.id) &&
      (u.createdAt || 0) >= FRESH_APP_EPOCH
  );

  // Deduplicate and bound tombstones so file never grows unbounded
  if (loaded.deletedMatchIds && loaded.deletedMatchIds.length > 500) {
    loaded.deletedMatchIds = loaded.deletedMatchIds.slice(-500);
  }
  if (loaded.deletedUserIds && loaded.deletedUserIds.length > 500) {
    loaded.deletedUserIds = loaded.deletedUserIds.slice(-500);
  }

  cachedDb = loaded;
  return loaded;
}

async function flushDbAsync(): Promise<void> {
  if (!cachedDb) return;
  if (writeInFlight) {
    writeRequestedWhileInFlight = true;
    return;
  }

  writeInFlight = true;
  writeRequestedWhileInFlight = false;

  try {
    ensureDataDir();
    const snapshot = JSON.stringify(cachedDb);
    const seq = ++writeSeq;
    const tempFile = `${DB_FILE}.${process.pid}.${seq}.tmp`;
    await fs.promises.writeFile(tempFile, snapshot, 'utf8');
    await fs.promises.rename(tempFile, DB_FILE);

    const now = Date.now();
    if (now - lastBackupWriteAt >= 5000) {
      lastBackupWriteAt = now;
      const tempBackup = `${DB_BACKUP_FILE}.${process.pid}.${seq}.tmp`;
      await fs.promises.writeFile(tempBackup, snapshot, 'utf8');
      await fs.promises.rename(tempBackup, DB_BACKUP_FILE);
    }
  } catch (err) {
    console.error('Async DB persistence warning:', err);
  } finally {
    writeInFlight = false;
    if (writeRequestedWhileInFlight) {
      writeRequestedWhileInFlight = false;
      void flushDbAsync();
    }
  }
}

function flushDbSync(): void {
  if (!cachedDb) return;
  try {
    ensureDataDir();
    const serialized = JSON.stringify(cachedDb);
    const tempFile = `${DB_FILE}.${process.pid}.sync.tmp`;
    fs.writeFileSync(tempFile, serialized, 'utf8');
    fs.renameSync(tempFile, DB_FILE);
    fs.writeFileSync(DB_BACKUP_FILE, serialized, 'utf8');
  } catch (err) {
    console.error('Sync DB shutdown flush warning:', err);
  }
}

/**
 * Coalesces bursts of writes from concurrent matches into sequential async disk flushes
 * without blocking the Node.js event loop on every ball.
 */
function saveDb(db: DatabaseSchema, immediate = false): void {
  cachedDb = db;
  if (immediate) {
    if (writeTimer) {
      clearTimeout(writeTimer);
      writeTimer = null;
    }
    void flushDbAsync();
    return;
  }

  if (writeTimer) return;
  writeTimer = setTimeout(() => {
    writeTimer = null;
    void flushDbAsync();
  }, 350);
}

// Helper: Calculate deterministic career statistics for a verified user from completed matches
function calculateStatsForUser(user: UserProfile, completedMatches: any[]): UserPersonalStats {
  const stats: UserPersonalStats = {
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
  };

  if (!user) return stats;
  const cleanUserName = (user.name || '').trim().toLowerCase();
  const userId = user.id;
  const clearedAt = user.statsClearedAt || 0;

  for (const match of completedMatches) {
    if (!match || !match.id) continue;

    const matchTime = match.updatedAt || match.createdAt || 0;
    if (clearedAt > 0 && matchTime <= clearedAt) {
      continue;
    }

    if (stats.matchIdsCounted.includes(match.id)) {
      continue;
    }

    const playerInA = match.teams?.teamA?.players?.find(
      (p: any) =>
        p.linkedUserId === userId ||
        (cleanUserName && p.name && String(p.name).trim().toLowerCase() === cleanUserName)
    );
    const playerInB = match.teams?.teamB?.players?.find(
      (p: any) =>
        p.linkedUserId === userId ||
        (cleanUserName && p.name && String(p.name).trim().toLowerCase() === cleanUserName)
    );

    const player = playerInA || playerInB;
    if (!player) continue;

    if (!player.linkedUserId) {
      player.linkedUserId = userId;
    }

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

    const allInnings = [
      ...(Array.isArray(match.innings) ? match.innings : []),
      ...(Array.isArray(match.superOverInnings) ? match.superOverInnings : []),
    ].filter(Boolean);

    for (const inn of allInnings) {
      if (!inn) continue;

      if (inn.batsmenStats) {
        let bStats = inn.batsmenStats[player.id];
        if (!bStats) {
          bStats = Object.values(inn.batsmenStats).find(
            (b: any) =>
              b?.playerId === player.id ||
              (cleanUserName && b?.name && String(b.name).trim().toLowerCase() === cleanUserName)
          );
        }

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
      }

      if (inn.bowlerStats) {
        let bowStats = inn.bowlerStats[player.id];
        if (!bowStats) {
          bowStats = Object.values(inn.bowlerStats).find(
            (bw: any) =>
              bw?.playerId === player.id ||
              (cleanUserName && bw?.name && String(bw.name).trim().toLowerCase() === cleanUserName)
          );
        }

        if (bowStats) {
          stats.totalWickets += bowStats.wickets || 0;
          stats.oversBowledBalls = (stats.oversBowledBalls || 0) + (bowStats.legalBalls || 0);
          stats.runsConceded = (stats.runsConceded || 0) + (bowStats.runsConceded || 0);
          stats.maidens = (stats.maidens || 0) + (bowStats.maidens || 0);

          if ((bowStats.wickets || 0) >= 5) {
            stats.fiveWicketsHaul = (stats.fiveWicketsHaul || 0) + 1;
          }

          if ((bowStats.wickets || 0) > 0) {
            if (
              !stats.bestBowling ||
              bowStats.wickets > stats.bestBowling.wickets ||
              (bowStats.wickets === stats.bestBowling.wickets &&
                (bowStats.runsConceded || 0) < stats.bestBowling.runs)
            ) {
              stats.bestBowling = {
                wickets: bowStats.wickets,
                runs: bowStats.runsConceded || 0,
              };
            }
          }

          const bowlerDeliveries = (inn.deliveries || []).filter(
            (d: any) =>
              (d.bowlerId === player.id ||
                (cleanUserName &&
                  d.bowlerName &&
                  String(d.bowlerName).trim().toLowerCase() === cleanUserName)) &&
              d.isLegal
          );
          let consec = 0;
          for (const del of bowlerDeliveries) {
            if (
              del.wicket &&
              del.wicket.type !== 'RUN_OUT' &&
              del.wicket.type !== 'RETIRED_HURT'
            ) {
              consec += 1;
              if (consec === 3) {
                stats.hatTricks += 1;
                break;
              }
            } else {
              consec = 0;
            }
          }
        }
      }

      if (Array.isArray(inn.deliveries)) {
        for (const d of inn.deliveries) {
          if (d.wicket) {
            const isFielder =
              (d.wicket.fielderId && d.wicket.fielderId === player.id) ||
              (cleanUserName &&
                d.wicket.fielderName &&
                String(d.wicket.fielderName).trim().toLowerCase() === cleanUserName);

            if (isFielder) {
              if (d.wicket.type === 'CAUGHT') stats.totalCatches += 1;
              else if (d.wicket.type === 'RUN_OUT') stats.totalRunOuts += 1;
              else if (d.wicket.type === 'STUMPED') stats.totalStumpings += 1;
            }
          }
        }
      }
    }

    const mom = match.manOfTheMatch || match.manOfMatch;
    if (
      mom &&
      (mom.playerId === player.id ||
        (cleanUserName &&
          mom.playerName &&
          String(mom.playerName).trim().toLowerCase() === cleanUserName))
    ) {
      stats.manOfTheMatchCount += 1;
    }
  }

  return stats;
}

function getAffectedUserIdsForMatch(db: DatabaseSchema, match: any): string[] | undefined {
  if (!match) return undefined;
  const players = [
    ...(match.teams?.teamA?.players || []),
    ...(match.teams?.teamB?.players || []),
  ];
  const linkedIds = new Set<string>();
  const playerNames = new Set<string>();

  for (const p of players) {
    if (p?.linkedUserId) linkedIds.add(p.linkedUserId);
    if (p?.name) playerNames.add(String(p.name).trim().toLowerCase());
  }

  const affected: string[] = [];
  for (const u of db.users) {
    if (
      linkedIds.has(u.id) ||
      playerNames.has((u.name || '').trim().toLowerCase()) ||
      u.stats?.matchIdsCounted?.includes(match.id) ||
      u.pastMatchIds?.includes(match.id)
    ) {
      affected.push(u.id);
    }
  }
  return affected;
}

function recalculateUsersStats(db: DatabaseSchema, targetUserIds?: string[]): void {
  const targetSet = targetUserIds ? new Set(targetUserIds) : null;
  for (const user of db.users) {
    if (targetSet && !targetSet.has(user.id)) continue;
    user.stats = calculateStatsForUser(user, db.completedMatches);
    user.pastMatchIds = user.stats.matchIdsCounted;
  }
}

// -------------------------------------------------------------
// API Routes
// -------------------------------------------------------------

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', time: Date.now() });
});

app.get('/api/users/stats', (_req: Request, res: Response) => {
  const db = loadDb();
  res.json({
    totalUsers: db.users.length,
    maxCapacity: MAX_GLOBAL_USERS,
    slotsRemaining: Math.max(0, MAX_GLOBAL_USERS - db.users.length),
  });
});

app.get('/api/players', (_req: Request, res: Response) => {
  const db = loadDb();
  const publicPlayers = db.users.map((u) => ({
    id: u.id,
    name: u.name,
    role: u.role || 'ALL_ROUNDER',
    battingStyle: u.battingStyle || 'RIGHT_HAND',
    bowlingStyle: u.bowlingStyle || 'RIGHT_ARM_MEDIUM',
    isVerified: Boolean(u.isVerified),
    matchesPlayed: u.stats?.matchesPlayed || 0,
    totalRuns: u.stats?.totalRuns || 0,
    totalWickets: u.stats?.totalWickets || 0,
  }));

  res.json({
    success: true,
    players: publicPlayers,
    totalCount: db.users.length,
    maxCapacity: MAX_GLOBAL_USERS,
  });
});

app.get('/api/users', (_req: Request, res: Response) => {
  const db = loadDb();
  res.json({
    success: true,
    users: db.users,
    deletedUserIds: db.deletedUserIds || [],
    totalUsers: db.users.length,
    maxCapacity: MAX_GLOBAL_USERS,
    slotsRemaining: Math.max(0, MAX_GLOBAL_USERS - db.users.length),
  });
});

app.post('/api/users/sync', (req: Request, res: Response) => {
  const incomingUsers = req.body?.users;
  const db = loadDb();
  if (!db.deletedUserIds) db.deletedUserIds = [];

  const changedIds: string[] = [];
  if (Array.isArray(incomingUsers)) {
    for (const incoming of incomingUsers) {
      if (!incoming || !incoming.id || !incoming.name) continue;
      if (db.deletedUserIds.includes(incoming.id)) continue;

      const existingIndex = db.users.findIndex((u) => u.id === incoming.id);
      if (existingIndex !== -1) {
        const existing = db.users[existingIndex];
        const newRole = incoming.role || existing.role;
        const newBatting = incoming.battingStyle || existing.battingStyle;
        const newBowling = incoming.bowlingStyle || existing.bowlingStyle;
        const newAvatar = incoming.avatar || existing.avatar;
        const newClearedAt =
          Math.max(existing.statsClearedAt || 0, incoming.statsClearedAt || 0) || undefined;

        if (
          existing.role !== newRole ||
          existing.battingStyle !== newBatting ||
          existing.bowlingStyle !== newBowling ||
          existing.avatar !== newAvatar ||
          existing.statsClearedAt !== newClearedAt
        ) {
          db.users[existingIndex] = {
            ...existing,
            role: newRole,
            battingStyle: newBatting,
            bowlingStyle: newBowling,
            avatar: newAvatar,
            statsClearedAt: newClearedAt,
          };
          changedIds.push(existing.id);
        }
      } else {
        const cleanName = incoming.name.trim().toLowerCase();
        const duplicate = db.users.some((u) => u.name.trim().toLowerCase() === cleanName);
        if (!duplicate && db.users.length < MAX_GLOBAL_USERS) {
          db.users.push({
            id: incoming.id,
            name: incoming.name.trim(),
            createdAt: incoming.createdAt || Date.now(),
            isVerified: true,
            role: incoming.role || 'ALL_ROUNDER',
            battingStyle: incoming.battingStyle || 'RIGHT_HAND',
            bowlingStyle: incoming.bowlingStyle || 'RIGHT_ARM_MEDIUM',
            stats: incoming.stats || { ...DEFAULT_STATS },
            pastMatchIds: incoming.pastMatchIds || [],
            avatar: incoming.avatar,
            statsClearedAt: incoming.statsClearedAt,
          });
          changedIds.push(incoming.id);
        }
      }
    }
  }

  if (changedIds.length > 0) {
    recalculateUsersStats(db, changedIds);
    saveDb(db);
  }

  res.json({
    success: true,
    users: db.users,
    deletedUserIds: db.deletedUserIds,
    totalUsers: db.users.length,
    maxCapacity: MAX_GLOBAL_USERS,
    slotsRemaining: Math.max(0, MAX_GLOBAL_USERS - db.users.length),
  });
});

app.get('/api/users/:id', (req: Request, res: Response) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }
  res.json({ success: true, user });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const { name, role, battingStyle, bowlingStyle } = req.body;
  const cleanName = (name || '').trim();

  if (!cleanName) {
    return res.status(400).json({ success: false, error: 'Username cannot be empty.' });
  }

  if (cleanName.length < 2) {
    return res
      .status(400)
      .json({ success: false, error: 'Username must be at least 2 characters.' });
  }

  const db = loadDb();
  if (!db.deletedUserIds) db.deletedUserIds = [];

  if (db.users.length >= MAX_GLOBAL_USERS) {
    return res.status(400).json({
      success: false,
      error: `Registration closed: The maximum global limit of ${MAX_GLOBAL_USERS} registered users has been reached across the system.`,
      capacityReached: true,
    });
  }

  const isDuplicate = db.users.some(
    (u) => u.name.trim().toLowerCase() === cleanName.toLowerCase()
  );

  if (isDuplicate) {
    return res.status(400).json({
      success: false,
      error: 'Username already exists. Please write a different username.',
    });
  }

  const newId =
    req.body.id && typeof req.body.id === 'string' && req.body.id.trim()
      ? req.body.id.trim()
      : `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  db.deletedUserIds = db.deletedUserIds.filter((id) => id !== newId);

  const newUser: UserProfile = {
    id: newId,
    name: cleanName,
    createdAt: Date.now(),
    isVerified: true,
    role: role || 'ALL_ROUNDER',
    battingStyle: battingStyle || 'RIGHT_HAND',
    bowlingStyle: bowlingStyle || 'RIGHT_ARM_MEDIUM',
    stats: { ...DEFAULT_STATS },
    pastMatchIds: [],
  };

  db.users.push(newUser);
  saveDb(db, true);

  res.status(201).json({
    success: true,
    user: newUser,
    deletedUserIds: db.deletedUserIds,
    totalUsers: db.users.length,
    slotsRemaining: Math.max(0, MAX_GLOBAL_USERS - db.users.length),
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { name } = req.body;
  const cleanName = (name || '').trim();

  if (!cleanName) {
    return res.status(400).json({ success: false, error: 'Please enter your username.' });
  }

  const db = loadDb();
  const user = db.users.find(
    (u) => u.name.trim().toLowerCase() === cleanName.toLowerCase()
  );

  if (!user) {
    return res.status(404).json({
      success: false,
      error:
        'No verified account found with this username. Please write a registered username or create a new account.',
    });
  }

  res.json({ success: true, user });
});

app.delete('/api/users/:id', (req: Request, res: Response) => {
  const db = loadDb();
  const index = db.users.findIndex((u) => u.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'User profile not found' });
  }

  const targetId = req.params.id;
  if (!db.deletedUserIds) db.deletedUserIds = [];
  if (!db.deletedUserIds.includes(targetId)) {
    db.deletedUserIds.push(targetId);
  }

  db.users.splice(index, 1);
  saveDb(db, true);

  res.json({
    success: true,
    message: 'Profile deleted successfully',
    deletedUserIds: db.deletedUserIds,
    totalUsers: db.users.length,
    slotsRemaining: Math.max(0, MAX_GLOBAL_USERS - db.users.length),
  });
});

app.post('/api/users/:id/clear-stats', (req: Request, res: Response) => {
  const db = loadDb();
  const index = db.users.findIndex((u) => u.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'User profile not found' });
  }

  const user = db.users[index];
  user.stats = { ...DEFAULT_STATS };
  user.pastMatchIds = [];
  user.statsClearedAt = Date.now();

  db.users[index] = user;
  saveDb(db, true);

  res.json({
    success: true,
    user,
    message: 'Career stats have been cleared successfully.',
  });
});

app.put('/api/users/:id', (req: Request, res: Response) => {
  const db = loadDb();
  const index = db.users.findIndex((u) => u.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'User profile not found' });
  }

  const existing = db.users[index];
  const updates = req.body || {};

  if (
    updates.name &&
    updates.name.trim().toLowerCase() !== existing.name.trim().toLowerCase()
  ) {
    const duplicate = db.users.some(
      (u) =>
        u.id !== existing.id && u.name.trim().toLowerCase() === updates.name.trim().toLowerCase()
    );
    if (duplicate) {
      return res.status(400).json({ success: false, error: 'Username already in use.' });
    }
    existing.name = updates.name.trim();
  }

  if (updates.role) existing.role = updates.role;
  if (updates.battingStyle) existing.battingStyle = updates.battingStyle;
  if (updates.bowlingStyle) existing.bowlingStyle = updates.bowlingStyle;
  if (updates.avatar !== undefined) existing.avatar = updates.avatar;
  if ((updates as any).avatarUrl !== undefined) existing.avatar = (updates as any).avatarUrl;
  if (updates.statsClearedAt !== undefined) existing.statsClearedAt = updates.statsClearedAt;
  if (updates.stats) existing.stats = { ...existing.stats, ...updates.stats };
  if (Array.isArray(updates.pastMatchIds)) existing.pastMatchIds = updates.pastMatchIds;

  db.users[index] = existing;
  saveDb(db);

  res.json({ success: true, user: existing });
});

// -------------------------------------------------------------
// Matches API (Centralized Synchronization)
// -------------------------------------------------------------

app.get('/api/matches/active', (_req: Request, res: Response) => {
  const db = loadDb();
  const deletedSet = new Set(db.deletedMatchIds || []);
  const active = db.activeMatches
    .filter((m) => m && !deletedSet.has(m.id))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 30);
  res.json({
    success: true,
    matches: active,
  });
});

app.get('/api/matches/history/all', (req: Request, res: Response) => {
  const userId = req.query.userId as string | undefined;
  const db = loadDb();
  const deletedSet = new Set(db.deletedMatchIds || []);

  let matches = db.completedMatches.filter((m) => m && !deletedSet.has(m.id));
  if (userId) {
    const user = db.users.find((u) => u.id === userId);
    const cleanUserName = user?.name?.trim().toLowerCase();
    matches = matches.filter(
      (m) =>
        m.hostUserId === userId ||
        m.activeScorerUserId === userId ||
        m.teams?.teamA?.players?.some(
          (p: any) =>
            p.linkedUserId === userId ||
            (cleanUserName && String(p.name).trim().toLowerCase() === cleanUserName)
        ) ||
        m.teams?.teamB?.players?.some(
          (p: any) =>
            p.linkedUserId === userId ||
            (cleanUserName && String(p.name).trim().toLowerCase() === cleanUserName)
        )
    );
  }

  res.json({
    success: true,
    matches: matches.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 100),
  });
});

app.get('/api/matches/:idOrCode', (req: Request, res: Response) => {
  const query = (req.params.idOrCode || '').trim();
  const db = loadDb();
  const deletedSet = new Set(db.deletedMatchIds || []);

  let match = db.activeMatches.find(
    (m) =>
      (m.id === query || m.shareCode?.toUpperCase() === query.toUpperCase()) &&
      !deletedSet.has(m.id)
  );

  if (!match) {
    match = db.completedMatches.find(
      (m) =>
        (m.id === query || m.shareCode?.toUpperCase() === query.toUpperCase()) &&
        !deletedSet.has(m.id)
    );
  }

  if (!match) {
    return res.status(404).json({ success: false, error: 'Match not found' });
  }

  res.json({ success: true, match });
});

app.post('/api/matches', (req: Request, res: Response) => {
  const rawMatch = req.body;
  if (!rawMatch || !rawMatch.id) {
    return res.status(400).json({ success: false, error: 'Invalid match data' });
  }

  const match = sanitizeMatchPayload(rawMatch);
  if (!match.shareCode) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'CRK-';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    match.shareCode = code;
  }

  match.createdAt = match.createdAt || Date.now();
  match.updatedAt = match.updatedAt || Date.now();

  const db = loadDb();
  db.deletedMatchIds = (db.deletedMatchIds || []).filter((id) => id !== match.id);
  db.activeMatches = db.activeMatches.filter((m) => m.id !== match.id);
  db.activeMatches.push(match);
  saveDb(db);

  res.status(201).json({ success: true, match });
});

app.put('/api/matches/:id', (req: Request, res: Response) => {
  const rawUpdatedMatch = req.body;
  const matchId = req.params.id;

  if (!rawUpdatedMatch || !matchId) {
    return res.status(400).json({ success: false, error: 'Invalid match update payload' });
  }

  const db = loadDb();
  // Reject stale out-of-order updates if a newer version already exists on the server
  const activeIndex = db.activeMatches.findIndex((m) => m.id === matchId);
  const compIndex = db.completedMatches.findIndex((m) => m.id === matchId);
  const existing = activeIndex !== -1 ? db.activeMatches[activeIndex] : compIndex !== -1 ? db.completedMatches[compIndex] : null;

  const incomingUpdatedAt = typeof rawUpdatedMatch.updatedAt === 'number' ? rawUpdatedMatch.updatedAt : Date.now();
  if (existing && (existing.updatedAt || 0) > incomingUpdatedAt) {
    return res.json({ success: true, match: existing });
  }

  const updatedMatch = sanitizeMatchPayload(rawUpdatedMatch);
  updatedMatch.updatedAt = Math.max(incomingUpdatedAt, Date.now());

  db.deletedMatchIds = (db.deletedMatchIds || []).filter((id) => id !== matchId);

  if (updatedMatch.status === 'COMPLETED') {
    if (activeIndex !== -1) {
      db.activeMatches.splice(activeIndex, 1);
    }
    if (compIndex !== -1) {
      db.completedMatches[compIndex] = updatedMatch;
    } else {
      db.completedMatches.unshift(updatedMatch);
    }
    // Keep up to 200 completed matches server-side
    if (db.completedMatches.length > 200) {
      db.completedMatches = db.completedMatches.slice(0, 200);
    }
    const affected = getAffectedUserIdsForMatch(db, updatedMatch);
    recalculateUsersStats(db, affected);
    saveDb(db, true);
  } else {
    if (activeIndex !== -1) {
      db.activeMatches[activeIndex] = updatedMatch;
    } else {
      db.activeMatches.push(updatedMatch);
    }
    saveDb(db);
  }

  res.json({ success: true, match: updatedMatch });
});

app.delete('/api/matches/active/:id', (req: Request, res: Response) => {
  const matchId = req.params.id;
  const db = loadDb();

  db.activeMatches = db.activeMatches.filter((m) => m.id !== matchId);
  if (!db.deletedMatchIds) db.deletedMatchIds = [];
  if (!db.deletedMatchIds.includes(matchId)) db.deletedMatchIds.push(matchId);
  saveDb(db, true);
  res.json({ success: true, message: 'Active match removed' });
});

app.delete('/api/matches/history/:id', (req: Request, res: Response) => {
  const matchId = req.params.id;
  const db = loadDb();

  const removedMatch = db.completedMatches.find((m) => m.id === matchId);
  db.completedMatches = db.completedMatches.filter((m) => m.id !== matchId);
  if (!db.deletedMatchIds) db.deletedMatchIds = [];
  if (!db.deletedMatchIds.includes(matchId)) db.deletedMatchIds.push(matchId);
  const affected = removedMatch ? getAffectedUserIdsForMatch(db, removedMatch) : undefined;
  recalculateUsersStats(db, affected);
  saveDb(db, true);
  res.json({ success: true, message: 'History match deleted' });
});

app.delete('/api/matches/:id', (req: Request, res: Response) => {
  const matchId = req.params.id;
  const scope = req.query.scope as string | undefined;
  const db = loadDb();

  if (!db.deletedMatchIds) db.deletedMatchIds = [];
  if (!db.deletedMatchIds.includes(matchId)) db.deletedMatchIds.push(matchId);

  let affectedHistory = false;
  let removedMatch: any = null;
  if (scope === 'history') {
    removedMatch = db.completedMatches.find((m) => m.id === matchId);
    db.completedMatches = db.completedMatches.filter((m) => m.id !== matchId);
    affectedHistory = true;
  } else if (scope === 'active') {
    db.activeMatches = db.activeMatches.filter((m) => m.id !== matchId);
  } else {
    const inActive = db.activeMatches.some((m) => m.id === matchId);
    if (inActive) {
      db.activeMatches = db.activeMatches.filter((m) => m.id !== matchId);
    } else {
      removedMatch = db.completedMatches.find((m) => m.id === matchId);
      db.completedMatches = db.completedMatches.filter((m) => m.id !== matchId);
      affectedHistory = true;
    }
  }

  if (affectedHistory) {
    const affected = removedMatch ? getAffectedUserIdsForMatch(db, removedMatch) : undefined;
    recalculateUsersStats(db, affected);
  }
  saveDb(db, true);
  res.json({ success: true, message: 'Match deleted' });
});

app.post('/api/admin/reset', (req: Request, res: Response) => {
  const wipeUsers =
    req.query.wipeUsers === 'true' || (req.body && req.body.wipeUsers === true);
  const db = loadDb();
  db.activeMatches = [];
  db.completedMatches = [];
  if (wipeUsers) {
    db.users = [];
    db.deletedUserIds = [];
  }
  saveDb(db, true);
  res.json({
    success: true,
    message: wipeUsers
      ? 'All central database data and users have been reset.'
      : 'Active and completed matches cleared. Verified user accounts preserved.',
  });
});

// Express JSON error guard so malformed payloads never crash the server
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled server error:', err?.message || err);
  res.status(err?.status || 500).json({
    success: false,
    error: 'Internal server error',
  });
});

// -------------------------------------------------------------
// Vite Middleware / Static Serving
// -------------------------------------------------------------
async function startServer() {
  // Warm up in-memory database cache before accepting traffic
  loadDb();

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath, { maxAge: '1d' }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cricket Scorer Server running on http://0.0.0.0:${PORT}`);
  });

  const handleShutdown = () => {
    flushDbSync();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', handleShutdown);
  process.on('SIGTERM', handleShutdown);
}

startServer();
