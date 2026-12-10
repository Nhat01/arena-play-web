import type { SeededRng } from '../../shared/rng';
import type { Direction2048 } from './types';

export interface SlideLineResult {
  line: number[];
  gained: number;
  moved: boolean;
  mergedIndices: number[];
}

export function slideLineLeft(row: number[]): SlideLineResult {
  const n = row.length;
  const nonZero = row.filter((v) => v > 0);
  const out: number[] = [];
  const mergedIndices: number[] = [];
  let gained = 0;

  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const merged = nonZero[i] * 2;
      mergedIndices.push(out.length);
      out.push(merged);
      gained += merged;
      i++;
    } else {
      out.push(nonZero[i]);
    }
  }
  while (out.length < n) out.push(0);

  let moved = false;
  for (let i = 0; i < n; i++) {
    if (out[i] !== row[i]) {
      moved = true;
      break;
    }
  }
  return { line: out, gained, moved, mergedIndices };
}

export interface Move2048Result {
  grid: number[][];
  gained: number;
  moved: boolean;
  mergedCells: Set<string>;
}

export function applyMove2048(grid: number[][], dir: Direction2048): Move2048Result {
  const n = grid.length;
  const next = Array.from({ length: n }, () => Array(n).fill(0));
  const mergedCells = new Set<string>();
  let totalGained = 0;
  let movedAny = false;

  for (let i = 0; i < n; i++) {
    const seq: number[] = [];
    for (let j = 0; j < n; j++) {
      if (dir === 'left') seq.push(grid[i][j]);
      else if (dir === 'right') seq.push(grid[i][n - 1 - j]);
      else if (dir === 'up') seq.push(grid[j][i]);
      else seq.push(grid[n - 1 - j][i]);
    }

    const res = slideLineLeft(seq);
    if (res.moved) movedAny = true;
    totalGained += res.gained;

    for (let j = 0; j < n; j++) {
      let r = i;
      let c = j;
      if (dir === 'right') {
        r = i;
        c = n - 1 - j;
      } else if (dir === 'up') {
        r = j;
        c = i;
      } else if (dir === 'down') {
        r = n - 1 - j;
        c = i;
      }
      next[r][c] = res.line[j];
      if (res.mergedIndices.includes(j)) {
        mergedCells.add(`${r},${c}`);
      }
    }
  }

  return { grid: next, gained: totalGained, moved: movedAny, mergedCells };
}

export function spawnTile2048(
  grid: number[][],
  rng: SeededRng,
): { grid: number[][]; spawned: string | null } {
  const empties: Array<[number, number]> = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] === 0) empties.push([r, c]);
    }
  }
  if (empties.length === 0) return { grid, spawned: null };
  const [r, c] = rng.pick(empties);
  const next = grid.map((row) => row.slice());
  next[r][c] = rng.next() < 0.9 ? 2 : 4;
  return { grid: next, spawned: `${r},${c}` };
}

export function createInitialGrid2048(size: number, rng: SeededRng): number[][] {
  let g = Array.from({ length: size }, () => Array(size).fill(0));
  g = spawnTile2048(g, rng).grid;
  g = spawnTile2048(g, rng).grid;
  return g;
}

export function getMaxTile2048(grid: number[][]): number {
  let max = 0;
  for (const row of grid) {
    for (const val of row) {
      if (val > max) max = val;
    }
  }
  return max;
}

export function hasMoves2048(grid: number[][]): boolean {
  const n = grid.length;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = grid[r][c];
      if (v === 0) return true;
      if (r + 1 < n && grid[r + 1][c] === v) return true;
      if (c + 1 < n && grid[r][c + 1] === v) return true;
    }
  }
  return false;
}

export function compute2048Progress(
  maxTile: number,
  score: number,
  targetTile: number | null,
): number {
  if (targetTile != null && targetTile > 2) {
    if (maxTile >= targetTile) return 1;
    const num = Math.max(0, Math.log2(Math.max(2, maxTile)) - 1);
    const den = Math.max(1, Math.log2(targetTile) - 1);
    return Math.min(0.99, num / den);
  }
  return Math.min(0.99, score / 16000);
}

export function getTileClass2048(val: number): string {
  switch (val) {
    case 2:
      return 'bg-slate-700/90 text-slate-100 border-slate-600/80';
    case 4:
      return 'bg-indigo-900/85 text-indigo-100 border-indigo-700/70';
    case 8:
      return 'bg-amber-700/90 text-amber-50 border-amber-500/60';
    case 16:
      return 'bg-amber-600 text-white border-amber-400/70';
    case 32:
      return 'bg-orange-600 text-white border-orange-400/70';
    case 64:
      return 'bg-rose-600 text-white border-rose-400/75';
    case 128:
      return 'bg-amber-400 text-slate-950 border-amber-200/80 shadow-[0_0_14px_rgba(251,191,36,0.3)]';
    case 256:
      return 'bg-yellow-400 text-slate-950 border-yellow-200/85 shadow-[0_0_16px_rgba(250,204,21,0.38)]';
    case 512:
      return 'bg-gradient-to-br from-amber-300 to-cyan-300 text-slate-950 border-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.45)]';
    case 1024:
      return 'bg-gradient-to-br from-cyan-300 to-emerald-400 text-slate-950 border-emerald-200 shadow-[0_0_20px_rgba(52,211,153,0.5)]';
    default:
      return 'bg-gradient-to-br from-emerald-300 via-cyan-300 to-indigo-400 text-slate-950 border-white/80 shadow-[0_0_24px_rgba(52,211,153,0.65)]';
  }
}
