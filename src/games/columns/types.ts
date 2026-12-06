export interface ColumnsConfig {
  seed: number;
  cols: number;
  rows: number;
  kinds: number;
  speedLevel: number;
  targetScore?: number | null;
}

export interface ColumnsGameProps {
  config: ColumnsConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export type ColumnsAction = 'left' | 'right' | 'down' | 'cycle' | 'drop';

export interface ActiveColumn {
  col: number;
  /** Hàng của viên đáy (bottom). */
  row: number;
  /** Thứ tự [trên, giữa, đáy]. */
  gems: [number, number, number];
}
