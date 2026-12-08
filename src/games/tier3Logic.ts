import { cellCenter, DANGER_Y, R, rowCols, W } from './bubbleshooter/board';
import { findBallPath } from './colorlines/logic';
import type { Pos } from './colorlines/types';
import { cellKey, isPairConnected } from './flowfree/pathUtils';
import type { Cell as FlowCell, FlowPair } from './flowfree/types';
import type { HoleSpec } from './nutsbolts/types';
import { canPourTube, isSolvedTube } from './watersort/logic';
import type { Tube } from './watersort/types';

export interface BubbleDangerState {
  lowestBottomY: number;
  proximity: number;
  isCritical: boolean;
}

/**
 * Tính mức độ tiến sát vạch đỏ của hàng bóng thấp nhất trong Bubble Shooter.
 */
export function computeBubbleDangerProximity(
  grid: number[][],
  parity: number,
  dangerY = DANGER_Y,
): BubbleDangerState {
  let lowestBottomY = 0;
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      if (row[c] > 0) {
        const pos = cellCenter(r, c, parity);
        const bottom = pos.y + R;
        if (bottom > lowestBottomY) lowestBottomY = bottom;
      }
    }
  }
  if (lowestBottomY <= 0) {
    return { lowestBottomY: 0, proximity: 0, isCritical: false };
  }
  const safeBaseline = R * 4;
  const span = Math.max(1, dangerY - safeBaseline);
  const proximity = Math.max(0, Math.min(1, (lowestBottomY - safeBaseline) / span));
  return {
    lowestBottomY,
    proximity,
    isCritical: proximity >= 0.72,
  };
}

export interface AimRaySegment {
  points: Array<{ x: number; y: number }>;
  bounced: boolean;
}

/**
 * Mô phỏng tia ngắm bắn bóng (tối đa 1 lần phản xạ tường) để vẽ reticle điểm chạm.
 */
export function computeBubbleAimRay(
  grid: number[][],
  parity: number,
  startX: number,
  startY: number,
  angle: number,
): AimRaySegment {
  const points: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
  let lx = startX;
  let ly = startY;
  let dx = Math.cos(angle);
  let dy = Math.sin(angle);
  let bounced = false;

  for (let step = 0; step < 36; step++) {
    lx += dx * 12;
    ly += dy * 12;
    if (lx <= R) {
      lx = R;
      dx = Math.abs(dx);
      bounced = true;
      points.push({ x: lx, y: ly });
    } else if (lx >= W - R) {
      lx = W - R;
      dx = -Math.abs(dx);
      bounced = true;
      points.push({ x: lx, y: ly });
    }
    if (ly <= R + 6) {
      ly = R + 6;
      break;
    }
    let hitGrid = false;
    for (let r = 0; r < grid.length && !hitGrid; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] > 0) {
          const p = cellCenter(r, c, parity);
          if (Math.hypot(lx - p.x, ly - p.y) <= R * 1.78) {
            hitGrid = true;
            break;
          }
        }
      }
    }
    if (hitGrid) break;
  }

  points.push({ x: lx, y: ly });
  return { points, bounced };
}

/**
 * Tìm đường đi BFS xem trước cho Color Lines (loại bỏ ô xuất phát, giữ lại các bước trống).
 */
export function computeColorLinesPreviewPath(
  grid: number[][],
  selected: Pos | null,
  hoverCell: Pos | null,
): Pos[] {
  if (!selected || !hoverCell) return [];
  if (selected[0] === hoverCell[0] && selected[1] === hoverCell[1]) return [];
  if (grid[hoverCell[0]]?.[hoverCell[1]] !== 0) return [];
  const path = findBallPath(grid, selected, hoverCell);
  if (!path || path.length < 2) return [];
  return path.slice(1);
}

/**
 * Trả về tập các màu vừa hoàn thành ở bước cập nhật mới nhất (dùng chung cho Connect Dots & Flow Free).
 */
export function detectNewlyCompletedColors(
  prevCompleted: Set<number>,
  nextCompleted: Set<number>,
): number[] {
  const newly: number[] = [];
  for (const color of nextCompleted) {
    if (!prevCompleted.has(color)) newly.push(color);
  }
  return newly;
}

/**
 * Tính thông tin đầu bút đang kéo và ô đích còn lại trong Flow Free / Connect Dots.
 */
export function computeActiveFlowTip(
  paths: Record<number, FlowCell[]>,
  pairs: FlowPair[],
  drawingColor: number | null,
): { tip: FlowCell; targetCell: FlowCell | null; isNearTarget: boolean } | null {
  if (drawingColor === null) return null;
  const arr = paths[drawingColor];
  if (!arr || arr.length === 0) return null;
  const pair = pairs.find((p) => p.color === drawingColor);
  if (!pair || isPairConnected(pair, arr)) return null;

  const startKey = cellKey(arr[0]);
  const tip = arr[arr.length - 1];
  const targetCell =
    cellKey(pair.a) === startKey ? pair.b : cellKey(pair.b) === startKey ? pair.a : null;
  const isNearTarget =
    targetCell !== null &&
    arr[0].length === targetCell.length &&
    Math.abs(tip[tip.length - 1] - targetCell[targetCell.length - 1]) +
      Math.abs(tip[tip.length - 2] - targetCell[targetCell.length - 2]) ===
      1;

  return { tip, targetCell, isNearTarget };
}

/**
 * Trả về danh sách ID các lỗ trống hợp lệ có thể cắm ốc đang chọn trong Nuts & Bolts.
 */
export function computeOpenTargetHoles(
  holes: HoleSpec[],
  boltedHoles: Set<string>,
  blockedHoleSet: Set<string>,
  selectedHoleId: string | null,
): Set<string> {
  const out = new Set<string>();
  if (!selectedHoleId) return out;
  for (const h of holes) {
    if (!boltedHoles.has(h.id) && !blockedHoleSet.has(h.id)) {
      out.add(h.id);
    }
  }
  return out;
}

/**
 * Trả về các ống đích hợp lệ để rót từ ống đang chọn và danh sách ống đã hoàn thành trong Water Sort.
 */
export function computeWaterSortUiHints(
  tubes: Tube[],
  selectedIdx: number | null,
  tubeCapacity: number,
): { validTargets: Set<number>; solvedIndices: Set<number> } {
  const validTargets = new Set<number>();
  const solvedIndices = new Set<number>();

  for (let i = 0; i < tubes.length; i++) {
    if (isSolvedTube(tubes[i], tubeCapacity)) {
      solvedIndices.add(i);
    }
    if (
      selectedIdx !== null &&
      selectedIdx !== i &&
      canPourTube(selectedIdx, i, tubes, tubeCapacity)
    ) {
      validTargets.add(i);
    }
  }

  return { validTargets, solvedIndices };
}

export { rowCols };
