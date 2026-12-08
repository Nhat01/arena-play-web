import { CELL, FRAME_SNAP, SNAP_DIST } from './jigsaw/piece';
import type { PieceDef, PlacedPiece } from './jigsaw/types';
import type { Point } from './pikachu/types';
import { E, N, S, W, getEffectiveMask } from './pipeconnect/pipe';
import type { PipeTile } from './pipeconnect/types';
import type { BlockItem } from './unblock/types';

export interface ShatterCell {
  r: number;
  c: number;
  kind: number;
}

/**
 * Tính số hàng rơi xuống cho từng ô sau khi xóa các ô nổ và áp dụng trọng lực.
 * Trả về ma trận `dropRows[r][c] >= 0` tương ứng với bảng sau khi rơi.
 */
export function computeColumnsDropDistances(
  boardBeforeClear: number[][],
  matches: Set<string>,
  rows: number,
  cols: number,
): { dropRows: number[][]; shattered: ShatterCell[] } {
  const dropRows = Array.from({ length: rows }, () => Array(cols).fill(0));
  const shattered: ShatterCell[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (matches.has(`${r},${c}`) && boardBeforeClear[r]?.[c] > 0) {
        shattered.push({ r, c, kind: boardBeforeClear[r][c] });
      }
    }
  }

  for (let c = 0; c < cols; c++) {
    let writeR = rows - 1;
    for (let r = rows - 1; r >= 0; r--) {
      if (matches.has(`${r},${c}`)) continue;
      if ((boardBeforeClear[r]?.[c] ?? 0) > 0) {
        dropRows[writeR][c] = Math.max(0, writeR - r);
        writeR--;
      }
    }
  }

  return { dropRows, shattered };
}

/**
 * Tính tổng độ dài đường nối SVG cho tia Pikachu để chạy animation stroke-dashoffset.
 */
export function computePathLength(path: Point[], cellW = 80, cellH = 100): number {
  if (path.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const dx = (path[i].c - path[i - 1].c) * cellW;
    const dy = (path[i].r - path[i - 1].r) * cellH;
    total += Math.hypot(dx, dy);
  }
  return Math.round(total);
}

/**
 * Tính khoảng cách bước (hop distance) từ van nguồn tới từng ô ống đã có nước
 * để tạo hiệu ứng sóng nước lan tỏa theo thứ tự dòng chảy.
 */
export function computeWaterDistances(
  tiles: PipeTile[][],
  size: number,
  sourceRow: number,
): Map<string, number> {
  const dist = new Map<string, number>();
  const startTile = tiles[sourceRow]?.[0];
  if (!startTile) return dist;
  if ((getEffectiveMask(startTile) & W) === 0) return dist;

  const q: Array<[number, number]> = [[sourceRow, 0]];
  dist.set(`${sourceRow},0`, 0);

  let head = 0;
  while (head < q.length) {
    const [r, c] = q[head++];
    const curD = dist.get(`${r},${c}`) ?? 0;
    const m = getEffectiveMask(tiles[r][c]);
    const checks: Array<[number, number, number, number]> = [
      [N, S, r - 1, c],
      [E, W, r, c + 1],
      [S, N, r + 1, c],
      [W, E, r, c - 1],
    ];
    for (const [outBit, inBit, nr, nc] of checks) {
      if ((m & outBit) === 0) continue;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const key = `${nr},${nc}`;
      if (dist.has(key)) continue;
      const nm = getEffectiveMask(tiles[nr][nc]);
      if ((nm & inBit) !== 0) {
        dist.set(key, curD + 1);
        q.push([nr, nc]);
      }
    }
  }
  return dist;
}

/**
 * Kiểm tra xem khối mục tiêu (màu đỏ ở hàng 2) có đang thông đường tới cửa thoát bên phải hay không.
 */
export function computeExitClearance(blocks: BlockItem[]): {
  clear: boolean;
  startCol: number;
} {
  const target = blocks.find((b) => b.isTarget);
  if (!target) return { clear: false, startCol: 0 };

  const targetRow = target.r;
  const frontCol = target.c + target.len;

  for (const b of blocks) {
    if (b.id === target.id) continue;
    if (b.dir === 'h') {
      if (b.r === targetRow && b.c + b.len > frontCol) {
        return { clear: false, startCol: frontCol };
      }
    } else {
      const coversRow = targetRow >= b.r && targetRow < b.r + b.len;
      if (coversRow && b.c >= frontCol) {
        return { clear: false, startCol: frontCol };
      }
    }
  }

  return { clear: true, startCol: frontCol };
}

export interface SnapPreviewSlot {
  pieceId: number;
  x: number;
  y: number;
  kind: 'neighbor' | 'frame';
}

/**
 * Dự đoán xem cụm mảnh đang kéo có nằm trong vùng từ tính hút vào hàng xóm hoặc khung hay không.
 */
export function findMagneticSnapPreview(args: {
  boardPieces: Record<number, PlacedPiece>;
  pieceIds: number[];
  anchorId: number;
  anchorBoardX: number;
  anchorBoardY: number;
  pieces: PieceDef[];
  cols: number;
  rows: number;
}): SnapPreviewSlot[] {
  const { boardPieces, pieceIds, anchorId, anchorBoardX, anchorBoardY, pieces, cols, rows } = args;
  const anchorOrig = boardPieces[anchorId];
  const movingSet = new Set(pieceIds);
  const placedCluster: Record<number, { x: number; y: number }> = {};

  for (const id of pieceIds) {
    if (anchorOrig && boardPieces[id]) {
      placedCluster[id] = {
        x: anchorBoardX + (boardPieces[id].x - anchorOrig.x),
        y: anchorBoardY + (boardPieces[id].y - anchorOrig.y),
      };
    } else {
      placedCluster[id] = { x: anchorBoardX, y: anchorBoardY };
    }
  }

  const margin = CELL * 0.9;
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const pos of Object.values(placedCluster)) {
    minX = Math.min(minX, pos.x);
    maxX = Math.max(maxX, pos.x + CELL);
    minY = Math.min(minY, pos.y);
    maxY = Math.max(maxY, pos.y + CELL);
  }
  let clampDx = 0;
  let clampDy = 0;
  if (minX < -margin) clampDx = -margin - minX;
  else if (maxX > cols * CELL + margin) clampDx = cols * CELL + margin - maxX;
  if (minY < -margin) clampDy = -margin - minY;
  else if (maxY > rows * CELL + margin) clampDy = rows * CELL + margin - maxY;

  for (const id of pieceIds) {
    placedCluster[id].x += clampDx;
    placedCluster[id].y += clampDy;
  }

  for (const id of pieceIds) {
    const p = pieces[id];
    const pos = placedCluster[id];
    if (!p || !pos) continue;
    const neighbors = [
      p.r > 0 ? (p.r - 1) * cols + p.c : -1,
      p.r < rows - 1 ? (p.r + 1) * cols + p.c : -1,
      p.c > 0 ? p.r * cols + (p.c - 1) : -1,
      p.c < cols - 1 ? p.r * cols + (p.c + 1) : -1,
    ];
    for (const nid of neighbors) {
      if (nid < 0 || movingSet.has(nid)) continue;
      const nPlaced = boardPieces[nid];
      if (!nPlaced) continue;
      const np = pieces[nid];
      const idealX = nPlaced.x + (p.c - np.c) * CELL;
      const idealY = nPlaced.y + (p.r - np.r) * CELL;
      if (Math.hypot(pos.x - idealX, pos.y - idealY) <= SNAP_DIST) {
        const shiftX = idealX - pos.x;
        const shiftY = idealY - pos.y;
        return pieceIds.map((pid) => ({
          pieceId: pid,
          x: placedCluster[pid].x + shiftX,
          y: placedCluster[pid].y + shiftY,
          kind: 'neighbor',
        }));
      }
    }
  }

  const anchorPos = placedCluster[anchorId];
  const ap = pieces[anchorId];
  if (anchorPos && ap) {
    const frameX = ap.c * CELL;
    const frameY = ap.r * CELL;
    if (Math.hypot(anchorPos.x - frameX, anchorPos.y - frameY) <= FRAME_SNAP) {
      const shiftX = frameX - anchorPos.x;
      const shiftY = frameY - anchorPos.y;
      return pieceIds.map((pid) => ({
        pieceId: pid,
        x: placedCluster[pid].x + shiftX,
        y: placedCluster[pid].y + shiftY,
        kind: 'frame',
      }));
    }
  }

  return [];
}

export interface RectBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Kiểm tra xem con trỏ (clientX, clientY) có nằm trong vùng khay (cho phép nới nhẹ padding px).
 */
export function isPointInRect(clientX: number, clientY: number, rect: RectBox | null, pad = 6): boolean {
  if (!rect) return false;
  return (
    clientX >= rect.left - pad &&
    clientX <= rect.right + pad &&
    clientY >= rect.top - pad &&
    clientY <= rect.bottom + pad
  );
}

/**
 * Xóa danh sách mảnh khỏi bàn chơi để trả chúng về lại khay.
 */
export function removePiecesFromBoard(
  boardPieces: Record<number, PlacedPiece>,
  pieceIds: number[],
): Record<number, PlacedPiece> {
  if (pieceIds.length === 0) return boardPieces;
  const removeSet = new Set(pieceIds);
  const next: Record<number, PlacedPiece> = {};
  for (const [idStr, placed] of Object.entries(boardPieces)) {
    const id = Number(idStr);
    if (!removeSet.has(id)) {
      next[id] = placed;
    }
  }
  return next;
}

