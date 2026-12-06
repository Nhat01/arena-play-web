export interface PipeConnectConfig {
  seed: number;
  levels: number;
  gridSize: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
}

export interface PipeConnectGameProps {
  config: PipeConnectConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export interface PipeTile {
  baseMask: number;
  /** Tăng dần để hiệu ứng CSS rotate(+90deg) không bị quay ngược. */
  rotSteps: number;
  locked?: boolean;
}

export interface PipeLevel {
  size: number;
  sourceRow: number;
  sinkRow: number;
  tiles: PipeTile[][];
}
