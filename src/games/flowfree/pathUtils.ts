import type { SeededRng } from '../../shared/rng';
import type { Cell, FlowPair, FlowVariant, Point2D } from './types';

export const cellKey = (cell: Cell): string =>
  cell.length === 3 ? `${cell[0]}:${cell[1]},${cell[2]}` : `${cell[0]},${cell[1]}`;

export const sameCell = (a: Cell, b: Cell): boolean => cellKey(a) === cellKey(b);

export function gridNeighbors(r: number, c: number, size: number): [number, number][] {
  const dirs: ReadonlyArray<readonly [number, number]> = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  const out: [number, number][] = [];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < size && nc >= 0 && nc < size) out.push([nr, nc]);
  }
  return out;
}

/**
 * Láng giềng trên khối lập phương 3 mặt (0 = Top, 1 = Left, 2 = Right),
 * nối liền mạch qua các cạnh chung của khối.
 */
export function cubeNeighbors(face: number, r: number, c: number, n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  const pushIfValid = (f: number, nr: number, nc: number) => {
    if (nr >= 0 && nr < n && nc >= 0 && nc < n) out.push([f, nr, nc]);
  };

  pushIfValid(face, r - 1, c);
  pushIfValid(face, r + 1, c);
  pushIfValid(face, r, c - 1);
  pushIfValid(face, r, c + 1);

  // Quy ước hình học (khớp với buildCubeGeometry): 3 mặt gặp nhau tại đỉnh gần người xem.
  //  - Mặt trên (0): cạnh c=0 chạm mặt trái, cạnh r=n-1 chạm mặt phải.
  //  - Mặt trái (1): cạnh r=0 chạm mặt trên, cạnh c=n-1 chạm mặt phải.
  //  - Mặt phải (2): cạnh r=0 chạm mặt trên, cạnh c=0 chạm mặt trái.
  if (face === 0) {
    if (c === 0) out.push([1, 0, r]);
    if (r === n - 1) out.push([2, 0, c]);
  } else if (face === 1) {
    if (r === 0) out.push([0, c, 0]);
    if (c === n - 1) out.push([2, r, 0]);
  } else if (face === 2) {
    if (r === 0) out.push([0, n - 1, c]);
    if (c === 0) out.push([1, r, n - 1]);
  }

  const seen = new Set<string>();
  return out.filter((item) => {
    const k = cellKey(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function neighborsOf(cell: Cell, size: number, variant: FlowVariant): Cell[] {
  if (variant === 'cube' && cell.length === 3) {
    return cubeNeighbors(cell[0], cell[1], cell[2], size);
  }
  return gridNeighbors(cell[0], cell[1], size);
}

export function snakePath2D(size: number): [number, number][] {
  const path: [number, number][] = [];
  for (let r = 0; r < size; r++) {
    for (let i = 0; i < size; i++) {
      path.push([r, r % 2 === 0 ? i : size - 1 - i]);
    }
  }
  return path;
}

/**
 * Tìm một đường đi đi qua MỌI ô của khối đúng 1 lần, mỗi bước luôn sang ô kề nhau thật sự
 * (DFS + ưu tiên ô ít lối đi nhất). Kết quả cố định theo n nên không phụ thuộc seed.
 */
export function cubeSnakePath(n: number): [number, number, number][] {
  const total = 3 * n * n;
  const idOf = (f: number, r: number, c: number) => f * n * n + r * n + c;
  const cells: [number, number, number][] = [];
  for (let f = 0; f < 3; f++) {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cells.push([f, r, c]);
  }
  const adj: number[][] = cells.map(([f, r, c]) =>
    cubeNeighbors(f, r, c, n).map(([nf, nr, nc]) => idOf(nf, nr, nc)),
  );

  const visited = new Array<boolean>(total).fill(false);
  const path: number[] = [];
  let budget = 400000;

  const dfs = (cur: number): boolean => {
    if (budget-- <= 0) return false;
    visited[cur] = true;
    path.push(cur);
    if (path.length === total) return true;

    const next = adj[cur]
      .filter((x) => !visited[x])
      .map((x) => ({ x, deg: adj[x].filter((y) => !visited[y]).length }))
      .sort((p, q) => p.deg - q.deg || p.x - q.x);
    for (const { x } of next) {
      if (dfs(x)) return true;
    }
    visited[cur] = false;
    path.pop();
    return false;
  };

  // Thử lần lượt các ô xuất phát (ưu tiên ô ít láng giềng) cho tới khi tìm được
  const starts = cells
    .map((_, i) => i)
    .sort((p, q) => adj[p].length - adj[q].length || p - q);
  for (const st of starts) {
    visited.fill(false);
    path.length = 0;
    budget = 400000;
    if (dfs(st)) return path.map((i) => cells[i]);
  }
  return cells; // không xảy ra với n = 2..4
}

export function randomizePath(
  rng: SeededRng,
  initial: Cell[],
  size: number,
  variant: FlowVariant,
): Cell[] {
  let path = initial.slice();
  const pos = new Map<string, number>();
  const reindex = () => {
    pos.clear();
    path.forEach((cell, i) => pos.set(cellKey(cell), i));
  };
  reindex();

  const steps = Math.max(240, path.length * 10);
  for (let step = 0; step < steps; step++) {
    const fromHead = rng.next() < 0.5;
    const endIdx = fromHead ? 0 : path.length - 1;
    const candidates: number[] = [];

    for (const nb of neighborsOf(path[endIdx], size, variant)) {
      const idx = pos.get(cellKey(nb));
      if (idx !== undefined && Math.abs(idx - endIdx) > 1) {
        candidates.push(idx);
      }
    }
    if (!candidates.length) continue;

    const cut = rng.pick(candidates);
    path = fromHead
      ? [...path.slice(0, cut).reverse(), ...path.slice(cut)]
      : [...path.slice(0, cut + 1), ...path.slice(cut + 1).reverse()];
    reindex();
  }
  return path;
}

export function isPairConnected(pair: FlowPair, path: Cell[] | undefined): boolean {
  if (!path || path.length < 2) return false;
  const first = path[0];
  const last = path[path.length - 1];
  return (
    (sameCell(first, pair.a) && sameCell(last, pair.b)) ||
    (sameCell(first, pair.b) && sameCell(last, pair.a))
  );
}

/**
 * Kiểm tra xem đường đi `arr` có đi xuyên thẳng qua ô cầu (r, c) theo hướng ngang ('h') hay dọc ('v') không.
 */
export function bridgeTraversalDir(arr: Cell[] | undefined, r: number, c: number): 'h' | 'v' | null {
  if (!arr || arr.length < 2) return null;
  for (let i = 0; i < arr.length; i++) {
    const cur = arr[i];
    if (cur[0] !== r || cur[1] !== c) continue;
    const prev = i > 0 ? arr[i - 1] : null;
    const next = i + 1 < arr.length ? arr[i + 1] : null;
    const ref = prev ?? next;
    if (!ref) return null;
    if (ref[0] === r) return 'h';
    if (ref[1] === c) return 'v';
  }
  return null;
}

/** Tiện ích nhỏ dùng chung cho phần render. */
export function samePoint(a: Point2D, b: Point2D): boolean {
  return a.x === b.x && a.y === b.y;
}
