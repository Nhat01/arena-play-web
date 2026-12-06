import { createRng } from '../../shared/rng';
import type { GravityMode, Point } from './types';

/** Tìm đường nối 2 ô cùng loại với tối đa 2 lần rẽ (luật Pikachu). */
export function findConnectPath(grid: number[][], a: Point, b: Point): Point[] | null {
  if (a.r === b.r && a.c === b.c) return null;
  if (grid[a.r][a.c] === 0 || grid[a.r][a.c] !== grid[b.r][b.c]) return null;

  const R = grid.length;
  const C = grid[0].length;
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  const best = Array.from({ length: R }, () =>
    Array.from({ length: C }, () => [99, 99, 99, 99]),
  );

  interface Node {
    r: number;
    c: number;
    dir: number;
    turns: number;
    path: Point[];
  }
  const q: Node[] = [];

  for (let d = 0; d < 4; d++) {
    const nr = a.r + dirs[d][0];
    const nc = a.c + dirs[d][1];
    if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
    if (nr === b.r && nc === b.c) return [a, b];
    if (grid[nr][nc] === 0) {
      best[nr][nc][d] = 0;
      q.push({ r: nr, c: nc, dir: d, turns: 0, path: [a, { r: nr, c: nc }] });
    }
  }

  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    for (let d = 0; d < 4; d++) {
      const nTurns = cur.turns + (d === cur.dir ? 0 : 1);
      if (nTurns > 2) continue;
      const nr = cur.r + dirs[d][0];
      const nc = cur.c + dirs[d][1];
      if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
      if (nr === b.r && nc === b.c) {
        return [...cur.path, b];
      }
      if (grid[nr][nc] !== 0) continue;
      if (best[nr][nc][d] <= nTurns) continue;
      best[nr][nc][d] = nTurns;
      q.push({ r: nr, c: nc, dir: d, turns: nTurns, path: [...cur.path, { r: nr, c: nc }] });
    }
  }
  return null;
}

/** Tìm một cặp bất kỳ còn nối được trên bảng. */
export function findAnyPair(grid: number[][]): [Point, Point] | null {
  const byKind = new Map<number, Point[]>();
  for (let r = 1; r < grid.length - 1; r++) {
    for (let c = 1; c < grid[0].length - 1; c++) {
      const k = grid[r][c];
      if (k > 0) {
        const list = byKind.get(k) ?? [];
        list.push({ r, c });
        byKind.set(k, list);
      }
    }
  }
  for (const pts of byKind.values()) {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (findConnectPath(grid, pts[i], pts[j])) return [pts[i], pts[j]];
      }
    }
  }
  return null;
}

function packLine(vals: number[], toStart: boolean): number[] {
  const nz = vals.filter((x) => x > 0);
  const zeros = Array(vals.length - nz.length).fill(0);
  return toStart ? [...nz, ...zeros] : [...zeros, ...nz];
}

/** Áp dụng hướng trọng lực lên bảng sau khi nối xong một cặp. */
export function applyGravity(grid: number[][], mode: GravityMode, rows: number, cols: number): number[][] {
  if (mode === 'none') return grid;
  const g = grid.map((r) => r.slice());

  const compactVert = (dir: 'down' | 'up' | 'center-v') => {
    const mid = Math.floor(rows / 2);
    for (let c = 1; c <= cols; c++) {
      if (dir === 'down' || dir === 'up') {
        const colVals = Array.from({ length: rows }, (_, i) => g[i + 1][c]);
        const packed = packLine(colVals, dir === 'up');
        for (let i = 0; i < rows; i++) g[i + 1][c] = packed[i];
      } else {
        const top = Array.from({ length: mid }, (_, i) => g[i + 1][c]);
        const bot = Array.from({ length: rows - mid }, (_, i) => g[mid + 1 + i][c]);
        const pTop = packLine(top, false);
        const pBot = packLine(bot, true);
        for (let i = 0; i < mid; i++) g[i + 1][c] = pTop[i];
        for (let i = 0; i < rows - mid; i++) g[mid + 1 + i][c] = pBot[i];
      }
    }
  };

  const compactHoriz = (dir: 'left' | 'right' | 'center-h' | 'split-h') => {
    const mid = Math.floor(cols / 2);
    for (let r = 1; r <= rows; r++) {
      if (dir === 'left' || dir === 'right') {
        const rowVals = Array.from({ length: cols }, (_, i) => g[r][i + 1]);
        const packed = packLine(rowVals, dir === 'left');
        for (let i = 0; i < cols; i++) g[r][i + 1] = packed[i];
      } else {
        const leftHalf = Array.from({ length: mid }, (_, i) => g[r][i + 1]);
        const rightHalf = Array.from({ length: cols - mid }, (_, i) => g[r][mid + 1 + i]);
        const pLeft = packLine(leftHalf, dir === 'split-h');
        const pRight = packLine(rightHalf, dir === 'center-h');
        for (let i = 0; i < mid; i++) g[r][i + 1] = pLeft[i];
        for (let i = 0; i < cols - mid; i++) g[r][mid + 1 + i] = pRight[i];
      }
    }
  };

  if (mode === 'down' || mode === 'up' || mode === 'center-v') compactVert(mode);
  else if (mode === 'left' || mode === 'right' || mode === 'center-h' || mode === 'split-h') compactHoriz(mode);
  else if (mode === 'diag-dl') {
    compactVert('down');
    compactHoriz('left');
  } else if (mode === 'diag-dr') {
    compactVert('down');
    compactHoriz('right');
  }
  return g;
}

/** Xáo lại các ô còn lại sao cho vẫn tồn tại ít nhất một cặp nối được. */
export function shuffleRemaining(grid: number[][], rngSeed: number): number[][] {
  const rng = createRng(rngSeed);
  const items: number[] = [];
  for (let r = 1; r < grid.length - 1; r++) {
    for (let c = 1; c < grid[0].length - 1; c++) {
      if (grid[r][c] > 0) items.push(grid[r][c]);
    }
  }
  const next = grid.map((row) => row.slice());
  for (let attempt = 0; attempt < 20; attempt++) {
    const shuffled = rng.shuffle(items);
    let idx = 0;
    for (let r = 1; r < next.length - 1; r++) {
      for (let c = 1; c < next[0].length - 1; c++) {
        if (next[r][c] > 0) next[r][c] = shuffled[idx++];
      }
    }
    if (items.length === 0 || findAnyPair(next)) return next;
  }
  return next;
}
