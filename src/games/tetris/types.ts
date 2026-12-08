import type { SeededRng } from '../../shared/rng';

export interface TetrisConfig {
  seed: number;
  cols: number;
  rows: number;
  targetLines?: number | null;
}

export interface TetrisGameProps {
  config: TetrisConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number, extra?: { lines?: number }) => void;
  onFinish: (payload: { score: number; lines: number }) => void;
}

export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export interface TetrisHud {
  score: number;
  lines: number;
  level: number;
  combo: number;
  hold: PieceType | null;
  next: PieceType[];
  gameOver: boolean;
  completed: boolean;
}

export interface TetrisParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface TetrisLineFlash {
  row: number;
  life: number;
  maxLife: number;
}

export interface TetrisDropTrail {
  x: number;
  fromY: number;
  toY: number;
  shape: number[][];
  color: string;
  life: number;
  maxLife: number;
}

export interface TetrisCallout {
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

export interface TetrisVfxState {
  particles: TetrisParticle[];
  particleCursor: number;
  lineFlashes: TetrisLineFlash[];
  dropTrails: TetrisDropTrail[];
  callout: TetrisCallout | null;
  shakeTrauma: number;
  lockFlashLife: number;
}

export interface TetrisGameState {
  board: (PieceType | null)[][];
  queue: PieceType[];
  rng: SeededRng;
  cur: { type: PieceType; shape: number[][]; x: number; y: number };
  hold: PieceType | null;
  canHold: boolean;
  score: number;
  lines: number;
  combo: number;
  gameOver: boolean;
  completed: boolean;
  lastDrop: number;
  vfx: TetrisVfxState;
}

export type TetrisAction = 'left' | 'right' | 'down' | 'rotate' | 'drop' | 'hold';
