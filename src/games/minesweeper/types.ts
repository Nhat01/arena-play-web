export interface MinesweeperConfig {
  seed: number;
  rows: number;
  cols: number;
  mines: number;
  safeCells: number;
}

export interface MinesweeperGameProps {
  config: MinesweeperConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}
