import { createRng } from '../../shared/rng';

export interface BoardData {
  mineGrid: boolean[][];
  adjGrid: number[][];
  starter: { r: number; c: number };
}

/** Sinh bàn mìn xác định từ seed, bảo đảm ô xuất phát luôn an toàn. */
export function buildBoard(seed: number, rows: number, cols: number, mines: number): BoardData {
  const rng = createRng(seed);
  const sr = rng.int(1, Math.max(2, rows - 1));
  const sc = rng.int(1, Math.max(2, cols - 1));

  const candidates: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (Math.abs(r - sr) <= 1 && Math.abs(c - sc) <= 1) continue;
      candidates.push(r * cols + c);
    }
  }
  const chosen = new Set(rng.shuffle(candidates).slice(0, Math.min(mines, candidates.length)));
  const mineGrid = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => chosen.has(r * cols + c)),
  );
  const adjGrid = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      if (mineGrid[r][c]) return -1;
      let cnt = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && mineGrid[nr][nc]) cnt++;
        }
      }
      return cnt;
    }),
  );
  return { mineGrid, adjGrid, starter: { r: sr, c: sc } };
}
