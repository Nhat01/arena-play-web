import { createRng } from '../../shared/rng';
import { PIECE_DEFS, SHAPE_POLYGONS, TANGRAM_PUZZLES } from './puzzles';
import type {
  Point2D,
  TangramPieceId,
  TangramPieceState,
  TangramPuzzle,
  TangramShapeKind,
  TangramSlot,
} from './types';

export function normalizeAngleDeg(deg: number): number {
  const m = Math.round(deg) % 360;
  return m < 0 ? m + 360 : m;
}

export const TANGRAM_SWIPE_PX_PER_45 = 22;

export function computeSwipeRotation(
  startVisualAngle: number,
  deltaX: number,
  pxPerStep = TANGRAM_SWIPE_PX_PER_45,
): { visualAngle: number; snappedAngle: number; steps: number } {
  const safePx = Math.max(1, pxPerStep);
  const steps = Math.round(deltaX / safePx);
  const visualAngle = startVisualAngle + (deltaX / safePx) * 45;
  const snappedAngle = normalizeAngleDeg(startVisualAngle + steps * 45);
  return { visualAngle, snappedAngle, steps };
}

export function getPolygonVertices(
  kind: TangramShapeKind,
  cx: number,
  cy: number,
  angleDeg: number,
  flipped = false,
): Point2D[] {
  const base = SHAPE_POLYGONS[kind];
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  return base.map((p) => {
    const lx = flipped ? -p.x : p.x;
    const ly = p.y;
    return {
      x: cx + lx * cos - ly * sin,
      y: cy + lx * sin + ly * cos,
    };
  });
}

export function polygonPointsAttr(pts: Point2D[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export function isOrientationMatch(
  kind: TangramShapeKind,
  pieceAngle: number,
  pieceFlipped: boolean,
  slotAngle: number,
  slotFlipped = false,
): boolean {
  const a1 = normalizeAngleDeg(pieceAngle);
  const a2 = normalizeAngleDeg(slotAngle);
  if (kind === 'square') {
    return a1 % 90 === a2 % 90;
  }
  if (kind === 'para') {
    return Boolean(pieceFlipped) === Boolean(slotFlipped) && a1 % 180 === a2 % 180;
  }
  return a1 === a2;
}

/**
 * Căn nhẹ vị trí về tâm slot gần nhất khi thả mảnh gần khung mẫu mà KHÔNG kiểm tra đúng/sai hình hay góc xoay,
 * giúp thao tác trên cảm ứng gọn gàng nhưng vẫn không thể "mò" vị trí đúng.
 */
export function findNearestSlotCenter(
  dropX: number,
  dropY: number,
  slots: TangramSlot[],
  otherPlacedCoords: Array<Pick<Point2D, 'x' | 'y'>>,
  tolerancePx = 15,
): Point2D | null {
  let best: Point2D | null = null;
  let bestDist = Infinity;

  for (const slot of slots) {
    const taken = otherPlacedCoords.some(
      (pt) => Math.hypot(pt.x - slot.cx, pt.y - slot.cy) < 10,
    );
    if (taken) continue;
    const dist = Math.hypot(dropX - slot.cx, dropY - slot.cy);
    if (dist <= tolerancePx && dist < bestDist) {
      bestDist = dist;
      best = { x: slot.cx, y: slot.cy };
    }
  }
  return best;
}

/**
 * Kiểm tra toàn bộ 7 mảnh đã được đặt trên bảng và tạo thành song ánh 1-1 hợp lệ với 7 slot của mẫu.
 * Chỉ khi cả 7 mảnh đều khớp vị trí + hướng + mặt lật thì màn chơi mới hoàn thành.
 */
export function isTangramSolved(
  pieces: Array<Pick<TangramPieceState, 'kind' | 'placed' | 'cx' | 'cy' | 'angle' | 'flipped'>>,
  slots: TangramSlot[],
  posTolerance = 14,
): boolean {
  if (pieces.length !== 7 || slots.length !== 7) return false;
  if (pieces.some((p) => !p.placed)) return false;

  const usedSlots = new Array<boolean>(slots.length).fill(false);

  const matchFrom = (idx: number): boolean => {
    if (idx === pieces.length) return true;
    const piece = pieces[idx];
    for (let sIdx = 0; sIdx < slots.length; sIdx++) {
      if (usedSlots[sIdx]) continue;
      const slot = slots[sIdx];
      if (slot.kind !== piece.kind) continue;
      if (!isOrientationMatch(piece.kind, piece.angle, piece.flipped, slot.angle, slot.flipped)) {
        continue;
      }
      if (Math.hypot(piece.cx - slot.cx, piece.cy - slot.cy) > posTolerance) {
        continue;
      }
      usedSlots[sIdx] = true;
      if (matchFrom(idx + 1)) return true;
      usedSlots[sIdx] = false;
    }
    return false;
  };

  return matchFrom(0);
}

export function selectTangramPuzzles(seed: number, levels: number): TangramPuzzle[] {
  const rng = createRng((seed ^ 0x45d9f3b) >>> 0);
  const order = rng.shuffle(TANGRAM_PUZZLES);
  return order.slice(0, Math.min(levels, order.length));
}

export function createInitialTangramPieces(seed: number, puzzle: TangramPuzzle, levelIdx: number): TangramPieceState[] {
  const rng = createRng((seed ^ ((levelIdx + 1) * 0x27d4eb2d)) >>> 0);
  const slotById = new Map(puzzle.slots.map((s) => [s.id, s]));

  return PIECE_DEFS.map((def, idx) => {
    const slot = slotById.get(def.id);
    // Đặt góc khởi tạo lệch 45-135 độ so với đáp án
    const offsetSteps = 1 + rng.int(0, 3);
    const startAngle = normalizeAngleDeg((slot?.angle ?? 0) + offsetSteps * 45);
    return {
      id: def.id,
      kind: def.kind,
      label: def.label,
      fill: def.fill,
      stroke: def.stroke,
      placed: false,
      cx: 34 + (idx % 4) * 56,
      cy: 200,
      angle: startAngle,
      flipped: def.kind === 'para' ? rng.int(0, 1) === 1 : false,
    };
  });
}
