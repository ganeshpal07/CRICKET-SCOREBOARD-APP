export type UserRole = 'HOST' | 'SCORER' | 'VIEWER';

export interface UserPersonalStats {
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
  halfCenturies: number; // 50s
  centuries: number; // 100s
  totalWickets: number;
  oversBowledBalls?: number; // total legal balls bowled
  runsConceded?: number;
  maidens?: number;
  fiveWicketsHaul?: number;
  bestBowling: { wickets: number; runs: number } | null; // e.g. 4/18
  totalCatches: number;
  totalRunOuts: number;
  totalStumpings: number;
  hatTricks: number;
  manOfTheMatchCount: number;
  matchIdsCounted: string[]; // up to 300 matches
}

export interface DetailedUserCareerStats {
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  totalRuns: number;
  highestScore: number;
  battingAverage: string;
  totalWickets: number;
  bestBowlingFigures: string;
  economyRate: string;
  manOfTheMatchCount: number;
  inningsBatted: number;
  strikeRate: string;
  fifties: number;
  hundreds: number;
  fours: number;
  sixes: number;
  ballsFaced: number;
  oversBowled: string;
  maidens: number;
  fiveWicketsHaul: number;
  catches: number;
  runOuts: number;
  stumpings: number;
}

export interface UserProfile {
  id: string;
  name: string;
  createdAt: number;
  isVerified?: boolean;
  role?: 'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKET_KEEPER';
  stats?: UserPersonalStats;
  pastMatchIds?: string[];
  avatar?: string;
  battingStyle?: 'RIGHT_HAND' | 'LEFT_HAND';
  bowlingStyle?: 'RIGHT_ARM_FAST' | 'RIGHT_ARM_MEDIUM' | 'RIGHT_ARM_SPIN' | 'LEFT_ARM_FAST' | 'LEFT_ARM_SPIN' | 'NONE';
  statsClearedAt?: number;
}

export interface Player {
  id: string;
  name: string;
  linkedUserId?: string; // Optional linked verified user profile
}

export interface Team {
  id: string;
  name: string;
  players: Player[];
  captainPlayerId?: string;
}

export type MatchFormat = 5 | 10 | 20 | number;

export interface MatchConfig {
  overs: number;
  playersPerTeam: number;
  matchDate?: string;
  tournamentName?: string;
  maxOversPerBowler?: number; // default Math.ceil(overs / 5)
}

export interface TossResult {
  wonByTeamId: string;
  wonByTeamName: string;
  decision: 'BAT' | 'BOWL';
  battingFirstTeamId: string;
  bowlingFirstTeamId: string;
}

export type DismissalType =
  | 'BOWLED'
  | 'CAUGHT'
  | 'LBW'
  | 'RUN_OUT'
  | 'STUMPED'
  | 'HIT_WICKET'
  | 'RETIRED_OUT'
  | 'RETIRED_HURT'
  | 'OTHER';

export interface DismissalInfo {
  type: DismissalType;
  dismissedPlayerId: string;
  dismissedPlayerName: string;
  bowlerId?: string;
  bowlerName?: string;
  fielderId?: string;
  fielderName?: string;
  runsCompletedBeforeOut?: number;
  text: string;
}

export type ExtraType = 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE' | null;

export interface DeliveryInput {
  runsScored: number; // off the bat
  extraType: ExtraType;
  extraRuns: number; // e.g. 1 for wide, or 1 for no-ball + extra runs
  wicket?: DismissalInfo | null;
  newBatsmanId?: string;
  strikerOutId?: string; // in run-out, which batsman was out
  customCommentary?: string;
}

export interface Delivery {
  id: string;
  deliveryIndex: number;
  inningsNumber: 1 | 2;
  overIndex: number; // 0-indexed over
  ballInOver: number; // legal ball number 1-6
  displayOver: string; // e.g. "3.4"
  bowlerId: string;
  bowlerName: string;
  strikerId: string;
  strikerName: string;
  nonStrikerId: string;
  nonStrikerName: string;
  runsScored: number;
  extraType: ExtraType;
  extraRuns: number;
  totalRuns: number;
  isLegal: boolean;
  isBoundaryFour: boolean;
  isBoundarySix: boolean;
  wicket?: DismissalInfo | null;
  commentary: string;
  timestamp: number;
}

export interface BatsmanStats {
  playerId: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissal?: DismissalInfo;
  battingOrder: number;
}

export interface BowlerStats {
  playerId: string;
  name: string;
  legalBalls: number;
  oversFormatted: string; // e.g. "3.4"
  maidens: number;
  runsConceded: number; // byes & leg byes not included
  wickets: number; // run outs not included
  economy: number;
  wides: number;
  noBalls: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  batsmanId: string;
  batsmanName: string;
  over: string;
}

export interface Partnership {
  partnershipNumber: number;
  batsman1Id: string;
  batsman1Name: string;
  batsman2Id: string;
  batsman2Name: string;
  runs: number;
  balls: number;
}

export interface OverSummary {
  overNumber: number; // 1-indexed
  bowlerId: string;
  bowlerName: string;
  deliveries: Delivery[];
  runs: number;
  wickets: number;
  extras: number;
  isMaiden: boolean;
}

export interface InningsExtras {
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  total: number;
}

export interface InningsState {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  battingTeamName: string;
  bowlingTeamId: string;
  bowlingTeamName: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  target?: number; // 2nd innings only
  currentStrikerId: string | null;
  currentNonStrikerId: string | null;
  currentBowlerId: string | null;
  previousBowlerId: string | null;
  batsmenStats: Record<string, BatsmanStats>;
  bowlerStats: Record<string, BowlerStats>;
  deliveries: Delivery[];
  recentDeliveries?: Delivery[];
  overs: OverSummary[];
  fallOfWickets: FallOfWicket[];
  partnerships: Partnership[];
  currentPartnership: Partnership;
  extras: InningsExtras;
  isCompleted: boolean;
  completionReason?: string;
  isSuperOver?: boolean;
}

export type Innings = InningsState;

export interface MatchResult {
  winnerTeamId: string | null; // null if tie
  winnerTeamName: string | null;
  marginText: string; // e.g. "Won by 24 runs", "Won by 6 wickets", "Match Tied"
  summary: string; // e.g. "Delhi Warriors won by 24 runs"
  isTie: boolean;
}

export type MatchStatus =
  | 'SETUP'
  | 'TOSS'
  | 'INNINGS_1_SETUP'
  | 'INNINGS_1'
  | 'INNINGS_BREAK'
  | 'INNINGS_2_SETUP'
  | 'INNINGS_2'
  | 'COMPLETED'
  | 'PAUSED';

export interface ManOfMatchInfo {
  playerId: string;
  playerName: string;
  teamName: string;
  reason: string;
  confirmedByHost: boolean;
  points?: number;
}

export interface Match {
  id: string;
  shareCode: string; // 6-character match code e.g. "CRK-7A4"
  hostUserId: string;
  hostUserName: string;
  activeScorerUserId?: string; // If assigned, this verified user has active scoring rights
  activeScorerUserName?: string;
  scorerUserIds: string[];
  teams: {
    teamA: Team;
    teamB: Team;
  };
  config: MatchConfig;
  toss?: TossResult;
  status: MatchStatus;
  currentInningsIndex: 0 | 1;
  innings: [InningsState, InningsState?];
  result?: MatchResult;
  historySnapshots: MatchSnapshot[]; // for undo
  redoSnapshots?: MatchSnapshot[]; // for redo
  isFreeHitNext?: boolean;
  manOfMatch?: ManOfMatchInfo;
  manOfTheMatch?: ManOfMatchInfo;
  isSuperOver?: boolean;
  superOverInnings?: [InningsState, InningsState?];
  superOverResult?: MatchResult;
  createdAt: number;
  updatedAt: number;
}

export interface MatchSnapshot {
  status: MatchStatus;
  currentInningsIndex: 0 | 1;
  innings: [InningsState, InningsState?];
  result?: MatchResult;
  isFreeHitNext?: boolean;
  manOfMatch?: ManOfMatchInfo;
}

export type AppView =
  | 'home'
  | 'create'
  | 'toss'
  | 'innings_setup'
  | 'scoring'
  | 'scorecard'
  | 'history'
  | 'profile'
  | 'live_matches'
  | 'settings';
