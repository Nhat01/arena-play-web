export interface TapHeatTier {
  level: 0 | 1 | 2 | 3;
  label: string;
  accentHex: string;
  glowRgba: string;
  trackClass: string;
}

/** Phân tầng nhiệt độ theo tốc độ bấm (CPS) cho TapFast. */
export function getTapHeatTier(cps: number): TapHeatTier {
  if (cps >= 11) {
    return {
      level: 3,
      label: 'Siêu tốc',
      accentHex: '#f43f5e',
      glowRgba: 'rgba(244, 63, 94, 0.45)',
      trackClass: 'text-rose-400',
    };
  }
  if (cps >= 8) {
    return {
      level: 2,
      label: 'Bùng nổ',
      accentHex: '#f59e0b',
      glowRgba: 'rgba(245, 158, 11, 0.4)',
      trackClass: 'text-amber-300',
    };
  }
  if (cps >= 4) {
    return {
      level: 1,
      label: 'Tăng tốc',
      accentHex: '#22d3ee',
      glowRgba: 'rgba(34, 211, 238, 0.35)',
      trackClass: 'text-cyan-300',
    };
  }
  return {
    level: 0,
    label: 'Khởi động',
    accentHex: '#818cf8',
    glowRgba: 'rgba(129, 140, 248, 0.25)',
    trackClass: 'text-indigo-300',
  };
}

/** Kiểm tra mốc thưởng nhịp bấm (mỗi 25 lần). */
export function isTapMilestone(taps: number): boolean {
  return taps > 0 && taps % 25 === 0;
}

/** Nhãn chuỗi đúng liên tiếp cho MathBlitz. */
export function getMathStreakLabel(streak: number): string | null {
  if (streak >= 10) return 'Thần tốc';
  if (streak >= 6) return 'Bùng cháy';
  if (streak >= 3) return 'Vào nhịp';
  return null;
}

/** Đếm số lượng còn lại cần điền cho từng chữ số 1..9 trên bàn Sudoku. */
export function getRemainingDigitCounts(board: number[][]): Record<number, number> {
  const placed: Record<number, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
    8: 0,
    9: 0,
  };
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = board[r]?.[c] ?? 0;
      if (v >= 1 && v <= 9) placed[v] = (placed[v] ?? 0) + 1;
    }
  }
  const remaining: Record<number, number> = {};
  for (let d = 1; d <= 9; d++) {
    remaining[d] = Math.max(0, 9 - placed[d]);
  }
  return remaining;
}

/** Xác định các hàng, cột và khối 3x3 đã điền đúng hoàn chỉnh trong Sudoku. */
export function getCompletedSudokuUnits(
  board: number[][],
  solution: number[][],
): { rows: Set<number>; cols: Set<number>; boxes: Set<number> } {
  const rows = new Set<number>();
  const cols = new Set<number>();
  const boxes = new Set<number>();

  for (let r = 0; r < 9; r++) {
    let ok = true;
    for (let c = 0; c < 9; c++) {
      if (board[r]?.[c] !== solution[r]?.[c]) {
        ok = false;
        break;
      }
    }
    if (ok) rows.add(r);
  }

  for (let c = 0; c < 9; c++) {
    let ok = true;
    for (let r = 0; r < 9; r++) {
      if (board[r]?.[c] !== solution[r]?.[c]) {
        ok = false;
        break;
      }
    }
    if (ok) cols.add(c);
  }

  for (let b = 0; b < 9; b++) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    let ok = true;
    for (let dr = 0; dr < 3 && ok; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        if (board[br + dr]?.[bc + dc] !== solution[br + dr]?.[bc + dc]) {
          ok = false;
          break;
        }
      }
    }
    if (ok) boxes.add(b);
  }

  return { rows, cols, boxes };
}

/** Xóa ghi chú nháp của chữ số `num` ở cùng hàng, cột, khối 3x3 sau khi ô (r, c) được điền đúng. */
export function pruneSudokuNotes(
  notes: number[][][],
  r: number,
  c: number,
  num: number,
): number[][][] {
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  return notes.map((row, ri) =>
    row.map((cell, ci) => {
      if (ri === r && ci === c) return [];
      const inSameBox = ri >= br && ri < br + 3 && ci >= bc && ci < bc + 3;
      if (ri === r || ci === c || inSameBox) {
        return cell.includes(num) ? cell.filter((d) => d !== num) : cell;
      }
      return cell;
    }),
  );
}

/** Kiểm tra xem một thùng chưa vào đích trong Sokoban có bị kẹt cứng ở góc 2 bức tường không. */
export function isSokobanBoxDeadlocked(
  r: number,
  c: number,
  walls: boolean[][],
  goals: Set<string>,
): boolean {
  if (goals.has(`${r},${c}`)) return false;
  const rows = walls.length;
  const cols = walls[0]?.length ?? 0;
  const isWall = (rr: number, cc: number) =>
    rr < 0 || rr >= rows || cc < 0 || cc >= cols || Boolean(walls[rr]?.[cc]);

  const verticalBlocked = isWall(r - 1, c) || isWall(r + 1, c);
  const horizontalBlocked = isWall(r, c - 1) || isWall(r, c + 1);
  return verticalBlocked && horizontalBlocked;
}

/**
 * Mở loang BFS cho Minesweeper, trả về lưới mới và độ sâu sóng (wave depth)
 * để các ô mới mở bung ra theo hiệu ứng gợn sóng từ điểm chạm.
 */
export function computeMinesweeperFlood(
  starts: Array<[number, number]>,
  rows: number,
  cols: number,
  mineGrid: boolean[][],
  adjGrid: number[][],
  prevRevealed: boolean[][],
  flagged: boolean[][],
): {
  nextRevealed: boolean[][];
  hitMine: { r: number; c: number } | null;
  waveDepths: Map<string, number>;
} {
  const nextRevealed = prevRevealed.map((row) => row.slice());
  const waveDepths = new Map<string, number>();
  const queue: Array<[number, number, number]> = [];
  let hitMine: { r: number; c: number } | null = null;

  for (const [sr, sc] of starts) {
    if (sr < 0 || sr >= rows || sc < 0 || sc >= cols) continue;
    if (nextRevealed[sr][sc] || flagged[sr][sc]) continue;
    nextRevealed[sr][sc] = true;
    waveDepths.set(`${sr},${sc}`, 0);
    if (mineGrid[sr][sc]) {
      if (!hitMine) hitMine = { r: sr, c: sc };
      continue;
    }
    if (adjGrid[sr][sc] === 0) {
      queue.push([sr, sc, 0]);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const [r, c, depth] = queue[head++];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (nextRevealed[nr][nc] || flagged[nr][nc]) continue;
        nextRevealed[nr][nc] = true;
        waveDepths.set(`${nr},${nc}`, depth + 1);
        if (mineGrid[nr][nc]) {
          if (!hitMine) hitMine = { r: nr, c: nc };
          continue;
        }
        if (adjGrid[nr][nc] === 0) {
          queue.push([nr, nc, depth + 1]);
        }
      }
    }
  }

  return { nextRevealed, hitMine, waveDepths };
}

/** Danh sách ô xung quanh chưa mở và chưa cắm cờ (dùng để highlight khi chuẩn bị chord-click). */
export function getMinesweeperChordTargets(
  r: number,
  c: number,
  rows: number,
  cols: number,
  revealed: boolean[][],
  flagged: boolean[][],
): Set<string> {
  const targets = new Set<string>();
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !revealed[nr]?.[nc] && !flagged[nr]?.[nc]) {
        targets.add(`${nr},${nc}`);
      }
    }
  }
  return targets;
}

/** Tạo thông báo chữ khi xóa dòng trong Tetris. */
export function getTetrisClearText(cleared: number, combo: number): string | null {
  if (cleared <= 0) return null;
  const base =
    cleared >= 4 ? 'TETRIS!' : cleared === 3 ? 'TRIPLE!' : cleared === 2 ? 'DOUBLE!' : 'LINE!';
  return combo >= 2 ? `${base} ×${combo}` : base;
}

/** Đánh giá mức đầy khay chờ trong Triple Tile. */
export function getTripleTileDockState(
  dockCount: number,
  capacity: number,
): 'safe' | 'warn' | 'critical' {
  if (dockCount >= capacity - 1) return 'critical';
  if (dockCount >= Math.max(4, capacity - 3)) return 'warn';
  return 'safe';
}
