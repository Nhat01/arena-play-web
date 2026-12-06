import {
  bridgeTraversalDir,
  cellKey,
  neighborsOf,
  sameCell,
} from './pathUtils';
import { CUBE_RADIUS } from './geometry';
import type { BridgeOverSegment, Cell, CubeFaceGeom, FlowPuzzle } from './types';

/** Bản đồ màu của từng ô (bỏ qua ô cầu) để tô nền lưới. */
export function computeCellTint(paths: Record<number, Cell[]>, bridgeSet: Set<string>): Map<string, number> {
  const map = new Map<string, number>();
  for (const [kStr, arr] of Object.entries(paths)) {
    const color = Number(kStr);
    for (const cell of arr ?? []) {
      const k = cellKey(cell);
      if (!bridgeSet.has(k)) {
        map.set(k, color);
      }
    }
  }
  return map;
}

interface BoardGeom {
  width: number;
  height: number;
  faces: CubeFaceGeom[];
}

/** Đổi tọa độ con trỏ sang ô lưới gần nhất trên bàn (hỗ trợ lưới phẳng và khối lập phương). */
export function cellFromPoint(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  boardGeom: BoardGeom,
  level: FlowPuzzle,
): Cell | null {
  if (
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  ) {
    return null;
  }

  const scale = Math.min(rect.width / boardGeom.width, rect.height / boardGeom.height);
  const ox = (rect.width - boardGeom.width * scale) / 2;
  const oy = (rect.height - boardGeom.height * scale) / 2;
  const vx = (clientX - rect.left - ox) / scale;
  const vy = (clientY - rect.top - oy) / scale;

  if (level.variant === 'cube') {
    let bestCell: [number, number, number] | null = null;
    let bestDist = Infinity;
    for (const fGeom of boardGeom.faces) {
      for (let r = 0; r < level.size; r++) {
        for (let c = 0; c < level.size; c++) {
          const pt = fGeom.centers[r][c];
          const d2 = (vx - pt.x) * (vx - pt.x) + (vy - pt.y) * (vy - pt.y);
          if (d2 < bestDist) {
            bestDist = d2;
            bestCell = [fGeom.face, r, c];
          }
        }
      }
    }
    const maxR = (CUBE_RADIUS / level.size) * 0.7;
    return bestCell && bestDist <= maxR * maxR ? bestCell : null;
  }

  let best = -1;
  let bestD = Infinity;
  for (let r = 0; r < level.size; r++) {
    for (let c = 0; c < level.size; c++) {
      const cx = c * 100 + 50;
      const cy = r * 100 + 50;
      const d = (vx - cx) * (vx - cx) + (vy - cy) * (vy - cy);
      if (d < bestD) {
        bestD = d;
        best = r * level.size + c;
      }
    }
  }
  if (best < 0 || bestD > 74 * 74) return null;
  return [Math.floor(best / level.size), best % level.size];
}

/** Mở rộng đường đang vẽ tới ô mới; trả về state cũ nếu nước đi không hợp lệ. */
export function extendPath(
  prev: Record<number, Cell[]>,
  color: number,
  cell: Cell,
  level: FlowPuzzle,
): Record<number, Cell[]> {
  const targetKey = cellKey(cell);
  const cur = prev[color] ?? [];
  if (!cur.length) return prev;
  const tip = cur[cur.length - 1];
  if (sameCell(tip, cell)) return prev;

  const existingIdx = cur.findIndex((p) => sameCell(p, cell));
  if (existingIdx >= 0) {
    return { ...prev, [color]: cur.slice(0, existingIdx + 1) };
  }

  const pair = level.pairs.find((p) => p.color === color);
  if (pair && cur.length >= 2) {
    const start = cur[0];
    const isCompletedTip =
      (sameCell(start, pair.a) && sameCell(tip, pair.b)) ||
      (sameCell(start, pair.b) && sameCell(tip, pair.a));
    if (isCompletedTip) return prev;
  }

  const adjacent = neighborsOf(tip, level.size, level.variant).some((nb) => sameCell(nb, cell));
  if (!adjacent) return prev;

  const tipKey = cellKey(tip);

  // Nếu tip đang ở trên một ô cầu, người chơi BẮT BUỘC đi thẳng qua cầu (không được rẽ 90° ngay trong ô cầu)
  if (level.variant === 'bridge' && level.bridgeSet.has(tipKey) && cur.length >= 2) {
    const beforeTip = cur[cur.length - 2];
    const drIn = tip[0] - beforeTip[0];
    const dcIn = tip[1] - beforeTip[1];
    const drOut = cell[0] - tip[0];
    const dcOut = cell[1] - tip[1];
    if (drIn !== drOut || dcIn !== dcOut) {
      return prev;
    }
  }

  const isEnteringBridge = level.variant === 'bridge' && level.bridgeSet.has(targetKey);
  const incomingDir: 'h' | 'v' = tip[0] === cell[0] ? 'h' : 'v';

  const next: Record<number, Cell[]> = { ...prev };
  for (const [kStr, arr] of Object.entries(next)) {
    const k = Number(kStr);
    if (k === color || !arr) continue;
    const hit = arr.findIndex((p) => cellKey(p) === targetKey);
    if (hit >= 0) {
      if (isEnteringBridge) {
        // Trên ô cầu: cho phép 1 đường ngang và 1 đường dọc cùng đi qua; chỉ cắt nếu trùng hướng
        const otherDir = bridgeTraversalDir(arr, cell[0], cell[1]);
        if (otherDir === incomingDir) {
          next[k] = arr.slice(0, hit);
        }
      } else {
        next[k] = arr.slice(0, hit);
      }
    }
  }

  next[color] = [...cur, cell];
  return next;
}

/** Tách các đoạn ngang đi TRÊN cầu để vẽ đè lên đường dọc dưới cầu. */
export function computeBridgeOverSegments(
  level: FlowPuzzle,
  paths: Record<number, Cell[]>,
  completedColors: Set<number>,
): BridgeOverSegment[] {
  if (level.variant !== 'bridge' || level.bridges.length === 0) return [];
  const list: BridgeOverSegment[] = [];

  for (const br of level.bridges) {
    const cx = br.c * 100 + 50;
    const cy = br.r * 100 + 50;
    for (const pair of level.pairs) {
      const arr = paths[pair.color];
      if (!arr || arr.length < 2) continue;
      const dir = bridgeTraversalDir(arr, br.r, br.c);
      if (dir === 'h') {
        const idx = arr.findIndex((p) => p[0] === br.r && p[1] === br.c);
        const hasLeft =
          (idx > 0 && arr[idx - 1][1] < br.c) ||
          (idx + 1 < arr.length && arr[idx + 1][1] < br.c);
        const hasRight =
          (idx > 0 && arr[idx - 1][1] > br.c) ||
          (idx + 1 < arr.length && arr[idx + 1][1] > br.c);
        list.push({
          key: `over-${br.key}-${pair.color}`,
          color: pair.color,
          x1: hasLeft ? cx - 50 : cx,
          y1: cy,
          x2: hasRight ? cx + 50 : cx,
          y2: cy,
          complete: completedColors.has(pair.color),
        });
      }
    }
  }
  return list;
}

/** Bán kính bóng: lưới thường cố định, khối lập phương co theo cỡ ô. */
export function ballRadiusFor(isCube: boolean, size: number): number {
  return isCube ? Math.max(14, Math.min(30, (CUBE_RADIUS / size) * 0.3)) : 30;
}
