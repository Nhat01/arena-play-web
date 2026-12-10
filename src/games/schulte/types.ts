export interface SchulteConfig {
  seed: number;
  levels: number;
  gridSize: number;
}

export interface SchulteGameProps {
  config: SchulteConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (final: { score: number }) => void;
}
