export type Phase = 'lobby' | 'countdown' | 'playing' | 'result' | 'final';
export type PassMode = 'rank' | 'completion';
export type PointsMode = 'rank' | 'raw';
export type PlayerRoundStatus =
  | 'playing'
  | 'finished'
  | 'qualified'
  | 'disconnected'
  | 'passed'
  | 'eliminated'
  | 'eliminated_earlier'
  | 'spectating'
  | 'waiting';

export interface AuthConfig {
  google: { clientId: string } | null;
  quick: boolean;
}

export interface RoomCheckResult {
  ok: boolean;
  error?: string;
  code?: string;
  name?: string;
  phase?: Phase;
  players?: number;
  locked?: boolean;
}

export interface RoundPlanItem {
  game: string;
  label: string;
  durationSec: number;
  keep: number | null;
  keepPercent: number | null;
  passMode: PassMode;
  description?: string;
}

export interface PublicRound {
  index: number;
  game: string;
  label: string;
  durationSec: number;
  quota: number | null;
  passMode: PassMode;
  startAt: number;
  endAt: number;
  participants: number;
  config: Record<string, unknown>;
}

export interface RoundStats {
  participants: number;
  playing: number;
  finished: number;
  qualified: number;
  disconnected: number;
  passed: number;
  eliminated: number;
  spectating: number;
  completed: number;
  quota: number | null;
  passMode: PassMode;
  slotsLeft: number | null;
  outsideQuota: number | null;
  activeTotal: number;
  eliminatedTotal: number;
}

export interface LeaderboardEntry {
  id?: string;
  rank: number;
  name: string;
  score: number;
  progress?: number;
  finished: boolean;
  timeMs?: number | null;
  status: PlayerRoundStatus;
}

export interface SpectatorFrame {
  playerId: string;
  name: string;
  image: string | ArrayBuffer;
  mime?: string;
  ts: number;
}

export interface RoundLeaderboard {
  kind: 'round';
  serverNow: number;
  count: number;
  finishedCount: number;
  stats: RoundStats;
  top: LeaderboardEntry[];
}

export interface MeRealtime {
  rank: number;
  score: number;
  progress?: number;
  finished: boolean;
  total: number;
  totalTimeMs?: number;
  timeMs?: number | null;
  count: number;
  status: PlayerRoundStatus;
  quota: number | null;
  inQuota: boolean | null;
  canWatchLive?: boolean;
  canStreamLive?: boolean;
  liveEnabled?: boolean;
}

export interface MeView {
  playerId: string;
  name: string;
  status: 'active' | 'eliminated';
  total: number;
  totalTimeMs?: number;
  roundScore: number;
  progress?: number;
  finished: boolean;
  participating: boolean;
  roundStatus: PlayerRoundStatus;
  rank: number | null;
  avatarUrl?: string | null;
  connected?: boolean;
  canWatchLive?: boolean;
  canStreamLive?: boolean;
  liveEnabled?: boolean;
}

export interface LobbyPlayer {
  id: string;
  name: string;
  avatarUrl?: string | null;
  connected?: boolean;
  isHost?: boolean;
}

export interface TotalTopEntry {
  rank: number;
  name: string;
  total: number;
  totalTimeMs?: number;
  status: 'active' | 'eliminated';
  avatarUrl?: string | null;
}

export interface RoundResult {
  phase: 'result';
  roundIndex: number;
  totalRounds: number;
  game: string;
  label: string;
  reason: string;
  participants: number;
  quota: number | null;
  passMode: PassMode;
  eliminated: number;
  stats: RoundStats;
  top: Array<{
    rank: number;
    name: string;
    score: number;
    points: number;
    timeMs?: number;
    totalTimeMs?: number;
    completed?: boolean;
    progress?: number;
    avatarUrl?: string | null;
  }>;
  totalTop: TotalTopEntry[];
  serverNow: number;
  me: {
    round?: number;
    game?: string;
    rank?: number;
    score?: number;
    points?: number;
    timeMs?: number;
    passed?: boolean;
    eliminated?: boolean;
    participated: boolean;
    total: number;
    totalTimeMs?: number;
    totalRank: number;
    status: 'active' | 'eliminated';
  };
}

export interface FinalResult {
  phase: 'final';
  count: number;
  stats: {
    totalPlayers: number;
    survivors: number;
    eliminated: number;
  };
  top: TotalTopEntry[];
  serverNow: number;
  me: {
    total: number;
    totalTimeMs?: number;
    totalRank: number;
    status: 'active' | 'eliminated';
  };
}

export interface PlayerRoomState {
  serverNow: number;
  phase: Phase;
  roundIndex: number;
  totalRounds: number;
  round: PublicRound | null;
  plan: RoundPlanItem[];
  room: {
    code: string;
    name: string;
    maxPlayers?: number;
    rankingRule?: string;
  };
  me: MeView;
  playersCount: number;
  players?: LobbyPlayer[];
  locked: boolean;
  leaderboard?: RoundLeaderboard;
  result?: RoundResult;
  final?: FinalResult;
}

// Admin types
export interface GameCatalogItem {
  id: string;
  label: string;
  defaults: Record<string, unknown>;
}

export interface RoomSummary {
  code: string;
  name: string;
  phase: Phase;
  roundIndex: number;
  totalRounds: number;
  players: number;
  connected: number;
  maxPlayers: number;
  locked: boolean;
  createdAt: number;
}

export interface AdminRoundConfig {
  game: string;
  label?: string;
  durationSec: number;
  keep: number | null;
  keepPercent: number | null;
  passMode: PassMode;
  endWhenFull: boolean;
  pointsMode: PointsMode;
  options: Record<string, unknown>;
}

export interface AdminPlayerRow {
  id: string;
  name: string;
  avatarUrl?: string | null;
  connected: boolean;
  status: 'active' | 'eliminated';
  total: number;
  totalTimeMs?: number;
  roundScore: number;
  progress: number;
  finished: boolean;
  flags: number;
  flagsTotal?: number;
  lastFlag?: string | null;
  cheatBlocked?: boolean;
  isHost: boolean;
  completed: boolean;
  qualified: boolean;
  roundStatus: PlayerRoundStatus;
}

export interface AdminSnapshot {
  serverNow: number;
  code: string;
  name: string;
  phase: Phase;
  roundIndex: number;
  locked: boolean;
  rounds: AdminRoundConfig[];
  current: PublicRound | null;
  stats: RoundStats | null;
  counts: {
    total: number;
    connected: number;
    active: number;
    eliminated: number;
    finished: number;
    suspicious?: number;
    blocked?: number;
  };
  players: AdminPlayerRow[];
  logs: Array<{ t: number; msg: string }>;
}
