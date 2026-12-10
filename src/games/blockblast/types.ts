export type BlockColorId = 'cyan' | 'amber' | 'coral' | 'emerald' | 'violet' | 'sky';

export interface BlockShape {
  id: string;
  /** Relative [row, col] offsets anchored at top-left (0, 0) */
  cells: ReadonlyArray<readonly [number, number]>;
  rows: number;
  cols: number;
}

export interface TrayPiece {
  uid: number;
  shape: BlockShape;
  color: BlockColorId;
}

export type BoardGrid = (BlockColorId | null)[][];

export interface BlockBlastConfig {
  seed: number;
  gridSize: number;
  targetScore: number | null;
}

export interface BlockBlastGameProps {
  config: BlockBlastConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}
