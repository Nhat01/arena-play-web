import { createRng } from '../../shared/rng';
import type { Tube } from './types';

export function isSolvedTube(tube: Tube, capacity: number): boolean {
  return tube.length === capacity && tube.every((c) => c === tube[0]);
}

export function canPourTube(
  fromIdx: number,
  toIdx: number,
  tubes: Tube[],
  capacity: number,
): boolean {
  if (fromIdx === toIdx) return false;
  const src = tubes[fromIdx];
  const dst = tubes[toIdx];
  if (!src || !dst || src.length === 0 || dst.length >= capacity) return false;
  if (isSolvedTube(src, capacity)) return false;
  if (dst.length === 0) return true;
  return src[src.length - 1] === dst[dst.length - 1];
}

export interface PourMoveResult {
  nextTubes: Tube[];
  colorId: number;
  pouredCount: number;
  prevDstLen: number;
}

export function applyPourMove(
  fromIdx: number,
  toIdx: number,
  tubes: Tube[],
  capacity: number,
): PourMoveResult | null {
  if (!canPourTube(fromIdx, toIdx, tubes, capacity)) return null;

  const nextTubes = tubes.map((t) => t.slice());
  const src = nextTubes[fromIdx];
  const dst = nextTubes[toIdx];
  const colorId = src[src.length - 1];
  const prevDstLen = dst.length;
  let pouredCount = 0;

  while (src.length > 0 && src[src.length - 1] === colorId && dst.length < capacity) {
    dst.push(src.pop()!);
    pouredCount += 1;
  }

  return {
    nextTubes,
    colorId,
    pouredCount,
    prevDstLen,
  };
}

export function computeWaterSortMetrics(
  tubes: Tube[],
  colors: number,
  tubeCapacity: number,
): { solvedCount: number; visualProgress: number } {
  let solved = 0;
  let sameNeighbors = 0;

  for (const t of tubes) {
    if (isSolvedTube(t, tubeCapacity)) solved += 1;
    for (let i = 1; i < t.length; i += 1) {
      if (t[i] === t[i - 1]) sameNeighbors += 1;
    }
  }

  const maxAdj = colors * (tubeCapacity - 1);
  const visualProgress =
    solved >= colors
      ? 1
      : Math.min(0.99, Math.max(solved / colors, (sameNeighbors / Math.max(1, maxAdj)) * 0.92));

  return { solvedCount: solved, visualProgress };
}

export function generateInitialTubes(
  seed: number,
  colors: number,
  emptyTubes: number,
  capacity: number,
): Tube[] {
  const rng = createRng(seed);
  const pool: number[] = [];
  for (let c = 1; c <= colors; c += 1) {
    for (let k = 0; k < capacity; k += 1) pool.push(c);
  }

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const shuffled = rng.shuffle(pool);
    const tubes: Tube[] = [];
    for (let i = 0; i < colors; i += 1) {
      tubes.push(shuffled.slice(i * capacity, (i + 1) * capacity));
    }
    for (let e = 0; e < emptyTubes; e += 1) tubes.push([]);
    if (!tubes.some((t) => isSolvedTube(t, capacity))) {
      return tubes;
    }
  }

  const tubes: Tube[] = [];
  for (let i = 0; i < colors; i += 1) {
    tubes.push(pool.slice(i * capacity, (i + 1) * capacity));
  }
  for (let i = 0; i < colors; i += 1) {
    const j = (i + 1) % colors;
    const tmp = tubes[i][capacity - 1];
    tubes[i][capacity - 1] = tubes[j][0];
    tubes[j][0] = tmp;
  }
  for (let e = 0; e < emptyTubes; e += 1) tubes.push([]);
  return tubes;
}

export function isMonochromaticTube(tube: Tube): boolean {
  return tube.length > 0 && tube.every((c) => c === tube[0]);
}

export interface WaterSortHint {
  fromIdx: number;
  toIdx: number;
}

function canonicalBoardKey(tubes: Tube[]): string {
  return tubes
    .map((t) => t.join(','))
    .slice()
    .sort()
    .join('|');
}

function getScoredMoves(tubes: Tube[], capacity: number): Array<WaterSortHint & { priority: number }> {
  const moves: Array<WaterSortHint & { priority: number }> = [];

  for (let fromIdx = 0; fromIdx < tubes.length; fromIdx += 1) {
    const src = tubes[fromIdx];
    if (!src || src.length === 0 || isSolvedTube(src, capacity)) continue;

    let usedEmptyTarget = false;
    const srcMono = isMonochromaticTube(src);

    for (let toIdx = 0; toIdx < tubes.length; toIdx += 1) {
      if (!canPourTube(fromIdx, toIdx, tubes, capacity)) continue;
      const dst = tubes[toIdx];

      // Tránh di chuyển toàn bộ ống đơn sắc sang một ống rỗng vô ích
      if (dst.length === 0) {
        if (srcMono || usedEmptyTarget) continue;
        usedEmptyTarget = true;
      }

      let priority = 1;
      if (dst.length > 0) {
        const dstMono = isMonochromaticTube(dst);
        let topRun = 0;
        const topColor = src[src.length - 1];
        for (let k = src.length - 1; k >= 0 && src[k] === topColor; k -= 1) {
          topRun += 1;
        }
        const freeSpace = capacity - dst.length;
        if (dstMono) {
          priority = 4; // Hoàn thành ống hoặc gom vào ống đơn sắc đang xây
        } else if (topRun <= freeSpace) {
          priority = 3; // Gom toàn bộ khối màu trên cùng sang ống khác (không bị tách đôi)
        } else {
          priority = 0; // Tránh tách đôi khối màu sang ống hỗn hợp gây lặp qua lại
        }
      }

      moves.push({ fromIdx, toIdx, priority });
    }
  }

  moves.sort((a, b) => b.priority - a.priority);
  return moves;
}

/**
 * Tìm nước đi gợi ý: ưu tiên tìm lời giải thắng thật bằng DFS giới hạn trạng thái,
 * nếu hết ngân sách tìm kiếm thì fallback về nước đi tham lam tốt nhất,
 * và trả về null nếu xác định bàn chơi đã bế tắc hoàn toàn.
 */
export function findWaterSortHint(tubes: Tube[], capacity: number): WaterSortHint | null {
  if (tubes.every((t) => t.length === 0 || isSolvedTube(t, capacity))) {
    return null;
  }

  const rootMoves = getScoredMoves(tubes, capacity);
  if (rootMoves.length === 0) return null;

  const MAX_VISITED = 20000;
  const MAX_DEPTH = 56;
  const visited = new Set<string>([canonicalBoardKey(tubes)]);

  function search(state: Tube[], depth: number): WaterSortHint | null {
    if (state.every((t) => t.length === 0 || isSolvedTube(t, capacity))) {
      return { fromIdx: -1, toIdx: -1 };
    }
    if (depth >= MAX_DEPTH || visited.size >= MAX_VISITED) {
      return null;
    }

    const candidates = getScoredMoves(state, capacity);
    for (const move of candidates) {
      const moved = applyPourMove(move.fromIdx, move.toIdx, state, capacity);
      if (!moved) continue;
      const key = canonicalBoardKey(moved.nextTubes);
      if (visited.has(key)) continue;
      visited.add(key);

      if (search(moved.nextTubes, depth + 1)) {
        return { fromIdx: move.fromIdx, toIdx: move.toIdx };
      }
      if (visited.size >= MAX_VISITED) {
        return null;
      }
    }
    return null;
  }

  const solvedMove = search(tubes, 0);
  if (solvedMove && solvedMove.fromIdx >= 0) {
    return solvedMove;
  }

  // Nếu đã duyệt hết toàn bộ không gian trạng thái (< MAX_VISITED) mà không có lời giải -> bế tắc thật sự
  if (visited.size < MAX_VISITED) {
    return null;
  }

  return { fromIdx: rootMoves[0].fromIdx, toIdx: rootMoves[0].toIdx };
}

export interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PourGeometry {
  dx: number;
  dy: number;
  tiltDeg: number;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
}

/**
 * Tính chính xác tọa độ dịch chuyển (dx, dy) để mép rót của ống nguồn sau khi xoay
 * nằm đúng phía trên miệng ống đích tại (sx, sy), giúp tia nước xuất phát khớp từng pixel.
 */
export function computePourGeometry(
  boardRect: Pick<RectBox, 'left' | 'top' | 'width'>,
  srcRect: RectBox,
  dstRect: RectBox,
  prevDstLen: number,
  pouredCount: number,
  tubeCapacity: number,
): PourGeometry {
  const sameCol = Math.abs(dstRect.left - srcRect.left) < 8;
  const srcCenterX = srcRect.left - boardRect.left + srcRect.width / 2;
  const srcCenterY = srcRect.top - boardRect.top + srcRect.height / 2;
  const dstCenterX = dstRect.left - boardRect.left + dstRect.width / 2;
  const dstTopY = dstRect.top - boardRect.top;

  const pouringRight = sameCol
    ? dstCenterX > boardRect.width / 2
    : dstRect.left >= srcRect.left;

  const side = pouringRight ? 1 : -1;
  const tiltDeg = side * 52;
  const rad = (tiltDeg * Math.PI) / 180;

  const lipOffsetX = side * (srcRect.width / 2 - 6);
  const lipOffsetY = -srcRect.height / 2 + 2;

  const rx = lipOffsetX * Math.cos(rad) - lipOffsetY * Math.sin(rad);
  const ry = lipOffsetX * Math.sin(rad) + lipOffsetY * Math.cos(rad);

  const sx = dstCenterX - side * 4;
  const sy = dstTopY - 22;

  const dx = sx - srcCenterX - rx;
  const dy = sy - srcCenterY - ry;

  const ex = dstCenterX;
  const targetFillRatio = (prevDstLen + pouredCount * 0.5) / tubeCapacity;
  const ey =
    dstTopY +
    dstRect.height * (1 - Math.min(0.92, Math.max(0.16, targetFillRatio)));

  return { dx, dy, tiltDeg, sx, sy, ex, ey };
}

export interface WaterSortGridLayout {
  colsClass: string;
  mobileCols: number;
  isDense: boolean;
  isUltraDense: boolean;
}

/**
 * Chọn số cột và mật độ hiển thị theo tổng số ống để trên mobile (390px)
 * toàn bộ ống kể cả mức Cực khó (14-15 ống) nằm gọn trong 2 hàng, không phải scroll.
 */
export function getWaterSortGridLayout(totalTubes: number): WaterSortGridLayout {
  if (totalTubes <= 5) {
    return {
      colsClass: 'grid-cols-4 sm:grid-cols-5',
      mobileCols: 4,
      isDense: false,
      isUltraDense: false,
    };
  }
  if (totalTubes <= 8) {
    return {
      colsClass: 'grid-cols-4 sm:grid-cols-4 md:grid-cols-8',
      mobileCols: 4,
      isDense: false,
      isUltraDense: false,
    };
  }
  if (totalTubes <= 10) {
    return {
      colsClass: 'grid-cols-5 sm:grid-cols-5',
      mobileCols: 5,
      isDense: false,
      isUltraDense: false,
    };
  }
  if (totalTubes <= 12) {
    return {
      colsClass: 'grid-cols-6 sm:grid-cols-6',
      mobileCols: 6,
      isDense: true,
      isUltraDense: false,
    };
  }
  return {
    colsClass: 'grid-cols-7 sm:grid-cols-7',
    mobileCols: 7,
    isDense: true,
    isUltraDense: true,
  };
}



