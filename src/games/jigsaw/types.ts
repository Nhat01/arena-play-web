export interface JigsawConfig {
  seed: number;
  rows: number;
  cols: number;
  image: string | null;
  totalPieces: number;
}

export interface JigsawGameProps {
  config: JigsawConfig;
  startAt: number;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export interface PieceDef {
  id: number;
  r: number;
  c: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
  path: string;
  isEdge: boolean;
}

export interface PlacedPiece {
  /** Tọa độ góc trên-trái ô vuông core trong hệ đơn vị board (0..cols*CELL). */
  x: number;
  y: number;
  groupId: number;
}

export interface DragState {
  source: 'tray' | 'board';
  pieceIds: number[];
  anchorId: number;
  clientX: number;
  clientY: number;
  startX: number;
  startY: number;
  /** px từ tâm mảnh neo đến con trỏ. */
  grabOffsetX: number;
  grabOffsetY: number;
  cellPx: number;
  moved: boolean;
  pointerType?: string;
  fromVerticalDrawer?: boolean;
}
