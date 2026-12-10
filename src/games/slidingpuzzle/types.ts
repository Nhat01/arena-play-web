export interface SlidingPuzzleConfig {
  seed: number;
  levels: number;
  gridSize: number;
}

export interface SlidingPuzzleProps {
  config: SlidingPuzzleConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}
