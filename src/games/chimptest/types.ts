export interface ChimpTestConfig {
  seed: number;
  levels: number;
  startCount: number;
}

export interface ChimpCell {
  idx: number;
  number: number | null; // null = ô trống không có số
}

export interface ChimpTestGameProps {
  config: ChimpTestConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (final: { score: number }) => void;
}
