import { CELL, FRAME_SNAP, SNAP_DIST } from './piece';
import type { PieceDef, PlacedPiece } from './types';

export interface ComputeDropArgs {
  prev: Record<number, PlacedPiece>;
  pieceIds: number[];
  anchorId: number;
  anchorBoardX: number;
  anchorBoardY: number;
  pieces: PieceDef[];
  cols: number;
  rows: number;
  totalPieces: number;
  nextGroupId: number;
}

export interface ComputeDropResult {
  next: Record<number, PlacedPiece>;
  /** Nhóm vừa được gộp (nếu có) để kích hoạt hiệu ứng nháy. */
  mergedGroupId: number | null;
  /** Giá trị bộ đếm group kế tiếp sau thao tác. */
  nextGroupId: number;
}

/**
 * Tính toán kết quả thả một mảnh/cụm mảnh lên bàn: cập nhật tọa độ,
 * tự phát hiện liên kết với hàng xóm và gộp nhóm khi đủ gần.
 */
export function computeDropCluster({
  prev,
  pieceIds,
  anchorId,
  anchorBoardX,
  anchorBoardY,
  pieces,
  cols,
  rows,
  totalPieces,
  nextGroupId,
}: ComputeDropArgs): ComputeDropResult {
  const next: Record<number, PlacedPiece> = { ...prev };
  const anchorOrig = prev[anchorId];

  // Tính tọa độ mới cho từng mảnh trong cụm đang kéo
  const movingSet = new Set(pieceIds);
  const placedCluster: Record<number, { x: number; y: number }> = {};

  for (const id of pieceIds) {
    if (anchorOrig && prev[id]) {
      placedCluster[id] = {
        x: anchorBoardX + (prev[id].x - anchorOrig.x),
        y: anchorBoardY + (prev[id].y - anchorOrig.y),
      };
    } else {
      placedCluster[id] = { x: anchorBoardX, y: anchorBoardY };
    }
  }

  // Giới hạn nhẹ trong vùng bàn làm việc (cho phép đặt thoải mái cả bên ngoài mép khung một chút)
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

  // Kiểm tra liên kết với các mảnh hàng xóm đã có trên bàn
  let targetGroupId = anchorOrig ? anchorOrig.groupId : nextGroupId;
  const usedNewGroupId = !anchorOrig;
  let shiftX = 0;
  let shiftY = 0;
  const groupsToMerge = new Set<number>([targetGroupId]);

  for (const id of pieceIds) {
    const p = pieces[id];
    const pos = placedCluster[id];
    const neighbors = [
      p.r > 0 ? (p.r - 1) * cols + p.c : -1,
      p.r < rows - 1 ? (p.r + 1) * cols + p.c : -1,
      p.c > 0 ? p.r * cols + (p.c - 1) : -1,
      p.c < cols - 1 ? p.r * cols + (p.c + 1) : -1,
    ];
    for (const nid of neighbors) {
      if (nid < 0 || movingSet.has(nid)) continue;
      const nPlaced = next[nid];
      if (!nPlaced) continue;
      const np = pieces[nid];
      const idealX = nPlaced.x + (p.c - np.c) * CELL;
      const idealY = nPlaced.y + (p.r - np.r) * CELL;
      const dist = Math.hypot(pos.x + shiftX - idealX, pos.y + shiftY - idealY);
      const alreadySnapped = groupsToMerge.size > 1;
      if (dist <= (alreadySnapped ? 4 : SNAP_DIST)) {
        if (!alreadySnapped) {
          shiftX = idealX - pos.x;
          shiftY = idealY - pos.y;
          targetGroupId = nPlaced.groupId;
        }
        groupsToMerge.add(nPlaced.groupId);
      }
    }
  }

  // Nếu chưa dính vào mảnh nào nhưng đặt gần vị trí khung thì hút nhẹ vào lưới khung
  if (groupsToMerge.size === 1) {
    const anchorPos = placedCluster[anchorId];
    const ap = pieces[anchorId];
    const frameX = ap.c * CELL;
    const frameY = ap.r * CELL;
    if (Math.hypot(anchorPos.x - frameX, anchorPos.y - frameY) <= FRAME_SNAP) {
      shiftX = frameX - anchorPos.x;
      shiftY = frameY - anchorPos.y;
    }
  }

  // Áp dụng vị trí & gộp cụm
  for (const id of pieceIds) {
    next[id] = {
      x: placedCluster[id].x + shiftX,
      y: placedCluster[id].y + shiftY,
      groupId: targetGroupId,
    };
  }

  let mergedGroupId: number | null = null;
  if (groupsToMerge.size > 1) {
    for (const [eidStr, est] of Object.entries(next)) {
      if (groupsToMerge.has(est.groupId)) {
        next[Number(eidStr)] = { ...est, groupId: targetGroupId };
      }
    }
    mergedGroupId = targetGroupId;
  }

  // Nếu toàn bộ các mảnh đã liên kết thành 1 khối duy nhất, căn ngay vào giữa khung
  const uniqueGroups = new Set(Object.values(next).map((x) => x.groupId));
  if (Object.keys(next).length === totalPieces && uniqueGroups.size === 1) {
    for (const id of Object.keys(next).map(Number)) {
      const p = pieces[id];
      next[id] = { x: p.c * CELL, y: p.r * CELL, groupId: targetGroupId };
    }
  }

  return {
    next,
    mergedGroupId,
    nextGroupId: usedNewGroupId ? nextGroupId + 1 : nextGroupId,
  };
}
