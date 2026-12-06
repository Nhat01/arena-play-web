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
  hold: PieceType | null;
  next: PieceType[];
  gameOver: boolean;
  completed: boolean;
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
  gameOver: boolean;
  completed: boolean;
  lastDrop: number;
}

export type TetrisAction = 'left' | 'right' | 'down' | 'rotate' | 'drop' | 'hold';
