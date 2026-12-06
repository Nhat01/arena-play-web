export interface SokobanConfig {
  seed: number;
  levels: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
}

export interface SokobanGameProps {
  config: SokobanConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export interface LevelState {
  rows: number;
  cols: number;
  walls: boolean[][];
  goals: Set<string>;
  player: { r: number; c: number };
  boxes: Set<string>;
}
