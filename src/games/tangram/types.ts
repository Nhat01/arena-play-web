export type TangramShapeKind = 'tri_lg' | 'tri_md' | 'square' | 'para' | 'tri_sm';

export type TangramPieceId =
  | 'tri_lg_1'
  | 'tri_lg_2'
  | 'tri_md'
  | 'square'
  | 'para'
  | 'tri_sm_1'
  | 'tri_sm_2';

export interface Point2D {
  x: number;
  y: number;
}

export interface TangramSlot {
  id: TangramPieceId;
  kind: TangramShapeKind;
  cx: number;
  cy: number;
  angle: number; // bội số của 45 độ [0..315]
  flipped?: boolean;
}

export interface TangramPuzzle {
  id: string;
  name: string;
  slots: TangramSlot[];
}

export interface TangramPieceState {
  id: TangramPieceId;
  kind: TangramShapeKind;
  label: string;
  fill: string;
  stroke: string;
  placed: boolean;
  cx: number;
  cy: number;
  angle: number;
  flipped: boolean;
}

export interface TangramConfig {
  seed: number;
  levels: number;
}

export interface TangramGameProps {
  config: TangramConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (final: { score: number }) => void;
}
