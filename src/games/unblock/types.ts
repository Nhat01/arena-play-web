export interface UnblockConfig {
  seed: number;
  levels: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
}

export interface UnblockMeGameProps {
  config: UnblockConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export type RawBlock = [number, number, number, 'h' | 'v', number?]; // [r, c, len, dir, isTarget?]

export interface BlockItem {
  id: number;
  r: number;
  c: number;
  len: number;
  dir: 'h' | 'v';
  isTarget: boolean;
}

export interface UnblockDrag {
  idx: number;
  startClient: number;
  startPos: number;
  curPos: number;
  min: number;
  max: number;
  cellPx: number;
}
