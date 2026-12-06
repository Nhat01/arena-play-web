export interface ConnectDotsConfig {
  seed: number;
  levels: number;
  gridSize: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
}

export interface ConnectDotsGameProps {
  config: ConnectDotsConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export type Cell = [number, number];

export interface PuzzleLevel {
  size: number;
  pairs: Array<{ color: number; a: Cell; b: Cell }>;
}
