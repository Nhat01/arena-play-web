import type { SeededRng } from '../../shared/rng';
import type { BlockColorId, BlockShape, BoardGrid, TrayPiece } from './types';

export const BLOCK_COLORS: readonly BlockColorId[] = [
  'cyan',
  'amber',
  'coral',
  'emerald',
  'violet',
  'sky',
];

export const COLOR_STYLES: Record<
  BlockColorId,
  { fill: string; ghost: string; ring: string }
> = {
  cyan: {
    fill: 'bg-gradient-to-b from-cyan-300 to-cyan-500 border-t-cyan-100/80 border-b-cyan-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]',
    ghost: 'bg-cyan-400/30 border-cyan-300',
    ring: 'ring-cyan-400',
  },
  amber: {
    fill: 'bg-gradient-to-b from-amber-300 to-amber-500 border-t-amber-100/80 border-b-amber-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]',
    ghost: 'bg-amber-400/30 border-amber-300',
    ring: 'ring-amber-400',
  },
  coral: {
    fill: 'bg-gradient-to-b from-orange-400 to-rose-500 border-t-orange-200/80 border-b-rose-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]',
    ghost: 'bg-orange-400/30 border-orange-300',
    ring: 'ring-orange-400',
  },
  emerald: {
    fill: 'bg-gradient-to-b from-emerald-300 to-emerald-500 border-t-emerald-100/80 border-b-emerald-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]',
    ghost: 'bg-emerald-400/30 border-emerald-300',
    ring: 'ring-emerald-400',
  },
  violet: {
    fill: 'bg-gradient-to-b from-violet-400 to-purple-600 border-t-violet-200/80 border-b-purple-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]',
    ghost: 'bg-violet-400/30 border-violet-300',
    ring: 'ring-violet-400',
  },
  sky: {
    fill: 'bg-gradient-to-b from-sky-300 to-blue-600 border-t-sky-100/80 border-b-blue-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]',
    ghost: 'bg-sky-400/30 border-sky-300',
    ring: 'ring-sky-400',
  },
};

function shape(id: string, cells: ReadonlyArray<readonly [number, number]>): BlockShape {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  return { id, cells, rows: maxR + 1, cols: maxC + 1 };
}

export const BLOCK_SHAPES: readonly BlockShape[] = [
  shape('dot', [[0, 0]]),
  shape('h2', [[0, 0], [0, 1]]),
  shape('v2', [[0, 0], [1, 0]]),
  shape('h3', [[0, 0], [0, 1], [0, 2]]),
  shape('v3', [[0, 0], [1, 0], [2, 0]]),
  shape('h4', [[0, 0], [0, 1], [0, 2], [0, 3]]),
  shape('v4', [[0, 0], [1, 0], [2, 0], [3, 0]]),
  shape('sq2', [[0, 0], [0, 1], [1, 0], [1, 1]]),
  shape('sq3', [
    [0, 0], [0, 1], [0, 2],
    [1, 0], [1, 1], [1, 2],
    [2, 0], [2, 1], [2, 2],
  ]),
  shape('l3_a', [[0, 0], [1, 0], [1, 1]]),
  shape('l3_b', [[0, 1], [1, 0], [1, 1]]),
  shape('l3_c', [[0, 0], [0, 1], [1, 0]]),
  shape('l3_d', [[0, 0], [0, 1], [1, 1]]),
  shape('l4_a', [[0, 0], [1, 0], [2, 0], [2, 1]]),
  shape('l4_b', [[0, 1], [1, 1], [2, 1], [2, 0]]),
  shape('l4_c', [[0, 0], [0, 1], [0, 2], [1, 0]]),
  shape('t4', [[0, 0], [0, 1], [0, 2], [1, 1]]),
  shape('z4', [[0, 0], [0, 1], [1, 1], [1, 2]]),
  shape('s4', [[0, 1], [0, 2], [1, 0], [1, 1]]),
  shape('plus', [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]]),
];

export function createEmptyBoard(size: number): BoardGrid {
  return Array.from({ length: size }, () => Array<BlockColorId | null>(size).fill(null));
}

export function canPlaceShape(
  board: BoardGrid,
  pieceShape: BlockShape,
  anchorRow: number,
  anchorCol: number,
): boolean {
  const n = board.length;
  for (const [dr, dc] of pieceShape.cells) {
    const r = anchorRow + dr;
    const c = anchorCol + dc;
    if (r < 0 || r >= n || c < 0 || c >= n) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

export function canShapeFitAnywhere(board: BoardGrid, pieceShape: BlockShape): boolean {
  const n = board.length;
  for (let r = 0; r <= n - pieceShape.rows; r++) {
    for (let c = 0; c <= n - pieceShape.cols; c++) {
      if (canPlaceShape(board, pieceShape, r, c)) return true;
    }
  }
  return false;
}

export function hasAnyLegalMove(board: BoardGrid, hand: ReadonlyArray<TrayPiece | null>): boolean {
  for (const item of hand) {
    if (item && canShapeFitAnywhere(board, item.shape)) return true;
  }
  return false;
}

export function previewClears(
  board: BoardGrid,
  pieceShape: BlockShape,
  anchorRow: number,
  anchorCol: number,
): { rows: number[]; cols: number[] } {
  const n = board.length;
  const placed = new Set<string>();
  for (const [dr, dc] of pieceShape.cells) {
    placed.add(`${anchorRow + dr},${anchorCol + dc}`);
  }
  const rows: number[] = [];
  const cols: number[] = [];
  for (let r = 0; r < n; r++) {
    let full = true;
    for (let c = 0; c < n; c++) {
      if (board[r][c] === null && !placed.has(`${r},${c}`)) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }
  for (let c = 0; c < n; c++) {
    let full = true;
    for (let r = 0; r < n; r++) {
      if (board[r][c] === null && !placed.has(`${r},${c}`)) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }
  return { rows, cols };
}

export interface PlaceResult {
  nextBoard: BoardGrid;
  clearedRows: number[];
  clearedCols: number[];
  linesCleared: number;
  pointsEarned: number;
  nextCombo: number;
}

export function placePieceAndClear(
  board: BoardGrid,
  piece: TrayPiece,
  anchorRow: number,
  anchorCol: number,
  currentCombo: number,
): PlaceResult {
  const n = board.length;
  const nextBoard = board.map((row) => row.slice());
  for (const [dr, dc] of piece.shape.cells) {
    nextBoard[anchorRow + dr][anchorCol + dc] = piece.color;
  }

  const clearedRows: number[] = [];
  const clearedCols: number[] = [];
  for (let r = 0; r < n; r++) {
    if (nextBoard[r].every((cell) => cell !== null)) clearedRows.push(r);
  }
  for (let c = 0; c < n; c++) {
    let full = true;
    for (let r = 0; r < n; r++) {
      if (nextBoard[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) clearedCols.push(c);
  }

  for (const r of clearedRows) {
    for (let c = 0; c < n; c++) nextBoard[r][c] = null;
  }
  for (const c of clearedCols) {
    for (let r = 0; r < n; r++) nextBoard[r][c] = null;
  }

  const linesCleared = clearedRows.length + clearedCols.length;
  const nextCombo = linesCleared > 0 ? currentCombo + 1 : 0;
  const placementPts = piece.shape.cells.length * 10;
  const lineBonus =
    linesCleared > 0
      ? linesCleared * 100 * Math.max(1, nextCombo) + (linesCleared > 1 ? (linesCleared - 1) * 80 : 0)
      : 0;

  return {
    nextBoard,
    clearedRows,
    clearedCols,
    linesCleared,
    pointsEarned: placementPts + lineBonus,
    nextCombo,
  };
}

/**
 * Sinh bộ 3 mảnh mới theo seed RNG. Bảo đảm ít nhất 1 mảnh đặt vừa lên bảng hiện tại
 * (nếu bảng vẫn còn ô trống phù hợp) để hạn chế bế tắc oan ở lượt chia mới.
 */
export function dealHand(
  rng: SeededRng,
  board: BoardGrid,
  nextUid: () => number,
): TrayPiece[] {
  const fittable = BLOCK_SHAPES.filter((s) => canShapeFitAnywhere(board, s));
  const hand: TrayPiece[] = [];
  for (let i = 0; i < 3; i++) {
    const pickedShape =
      i === 0 && fittable.length > 0 && rng.next() < 0.85
        ? rng.pick(fittable)
        : rng.pick(BLOCK_SHAPES);
    hand.push({
      uid: nextUid(),
      shape: pickedShape,
      color: rng.pick(BLOCK_COLORS),
    });
  }
  return hand;
}
