export type Direction2048 = 'up' | 'down' | 'left' | 'right';

export interface Game2048Config {
  seed: number;
  gridSize: number;
  targetTile: number | null;
}

export interface Game2048Props {
  config: Game2048Config;
  disabled: boolean;
  onScoreChange: (score: number, progress: number, extra?: { lines?: number }) => void;
  onFinish: (payload: { score: number; lines?: number }) => void;
}
