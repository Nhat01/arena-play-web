import type { SeededRng } from '../../shared/rng';
import type { Pos, SpawnItem } from './types';

/** Tìm đường đi BFS ngắn nhất giữa hai ô trống (không đi xuyên qua bi). */
export function findBallPath(grid: number[][], start: Pos, end: Pos): Pos[] | null {
  const N = grid.length;
  if (grid[end[0]][end[1]] !== 0) return null;
  const vis = Array.from({ length: N }, () => Array(N).fill(false));
  const parent = new Map<string, Pos>();
  const q: Pos[] = [start];
  vis[start[0]][start[1]] = true;

  let head = 0;
  while (head < q.length) {
    const [r, c] = q[head++];
    if (r === end[0] && c === end[1]) {
      const path: Pos[] = [end];
      let curKey = `${end[0]},${end[1]}`;
      while (parent.has(curKey)) {
        const p = parent.get(curKey)!;
        path.push(p);
        curKey = `${p[0]},${p[1]}`;
      }
      return path.reverse();
    }
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
      if (vis[nr][nc] || grid[nr][nc] !== 0) continue;
      vis[nr][nc] = true;
      parent.set(`${nr},${nc}`, [r, c]);
      q.push([nr, nc]);
    }
  }
  return null;
}

/** Tìm mọi ô thuộc chuỗi >= minLine cùng màu theo 4 hướng. */
export function findLines(grid: number[][], minLine: number): Set<string> {
  const N = grid.length;
  const matched = new Set<string>();
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const k = grid[r][c];
      if (!k) continue;
      for (const [dr, dc] of dirs) {
        const line: Pos[] = [[r, c]];
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < N && nc >= 0 && nc < N && grid[nr][nc] === k) {
          line.push([nr, nc]);
          nr += dr;
          nc += dc;
        }
        if (line.length >= minLine) {
          for (const [lr, lc] of line) matched.add(`${lr},${lc}`);
        }
      }
    }
  }
  return matched;
}

export function pickUpcomingSpawns(rng: SeededRng, grid: number[][], colors: number, count = 3): SpawnItem[] {
  const empty: Pos[] = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid.length; c++) {
      if (grid[r][c] === 0) empty.push([r, c]);
    }
  }
  const picked = rng.shuffle(empty).slice(0, count);
  return picked.map(([r, c]) => ({ r, c, color: rng.int(1, colors + 1) }));
}
