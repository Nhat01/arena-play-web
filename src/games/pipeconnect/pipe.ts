import type { SeededRng } from '../../shared/rng';
import type { PipeLevel, PipeTile } from './types';

// Bitmask các cổng mở: North=1, East=2, South=4, West=8
export const N = 1;
export const E = 2;
export const S = 4;
export const W = 8;

export function rotateMaskOnce(m: number): number {
  return ((m & N) ? E : 0) | ((m & E) ? S : 0) | ((m & S) ? W : 0) | ((m & W) ? N : 0);
}

export function getEffectiveMask(tile: PipeTile): number {
  let m = tile.baseMask;
  const steps = ((tile.rotSteps % 4) + 4) % 4;
  for (let i = 0; i < steps; i++) m = rotateMaskOnce(m);
  return m;
}

export function isStraightMask(m: number): boolean {
  return m === (N | S) || m === (E | W);
}

function carvePath(rng: SeededRng, size: number, sr: number, tr: number): Array<[number, number]> {
  // Randomized DFS tìm đường uốn lượn từ (sr, 0) đến (tr, size - 1)
  const vis = Array.from({ length: size }, () => Array(size).fill(false));
  const path: Array<[number, number]> = [];

  function dfs(r: number, c: number): boolean {
    vis[r][c] = true;
    path.push([r, c]);
    if (r === tr && c === size - 1) return true;

    const dirs: Array<[number, number]> = [
      [-1, 0],
      [1, 0],
      [0, 1],
      [0, -1],
    ];
    rng.shuffle(dirs);
    // Ưu tiên nhẹ về phía phải để tránh đường đi qua tới tận cùng bị kẹt
    dirs.sort((a, b) => {
      const bonusA = a[1] === 1 && rng.next() < 0.35 ? -1 : 0;
      const bonusB = b[1] === 1 && rng.next() < 0.35 ? -1 : 0;
      return bonusA - bonusB;
    });

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size || vis[nr][nc]) continue;
      if (dfs(nr, nc)) return true;
    }
    path.pop();
    return false;
  }

  dfs(sr, 0);
  return path;
}

function dirBit(r1: number, c1: number, r2: number, c2: number): number {
  if (r2 === r1 - 1) return N;
  if (c2 === c1 + 1) return E;
  if (r2 === r1 + 1) return S;
  return W;
}

export function generatePipeLevel(rng: SeededRng, size: number, difficulty: string): PipeLevel {
  const sourceRow = rng.int(0, size);
  const sinkRow = rng.int(0, size);
  const path = carvePath(rng, size, sourceRow, sinkRow);

  const masks = Array.from({ length: size }, () => Array(size).fill(0));
  for (let i = 0; i < path.length; i++) {
    const [r, c] = path[i];
    let m = 0;
    if (i === 0) {
      m |= W; // Nối với van nguồn bên trái
    } else {
      const [pr, pc] = path[i - 1];
      m |= dirBit(r, c, pr, pc);
    }
    if (i === path.length - 1) {
      m |= E; // Nối với bể chứa bên phải
    } else {
      const [nr, nc] = path[i + 1];
      m |= dirBit(r, c, nr, nc);
    }

    // Thêm nhánh giả (chữ T) ở độ khó trung bình/khó để đánh lừa nhẹ
    if (
      (difficulty === 'hard' || difficulty === 'extreme') &&
      i > 0 &&
      i < path.length - 1 &&
      rng.next() < 0.25
    ) {
      const candidates = [N, E, S, W].filter((b) => (m & b) === 0);
      if (candidates.length > 0) m |= rng.pick(candidates);
    }
    masks[r][c] = m;
  }

  // Điền các ô còn lại bằng ống giả hoặc ô chặn (ô độ khó cao)
  const decoyShapes = [N | S, N | E, E | S, N | E | S];
  const tiles: PipeTile[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      let base = masks[r][c];
      if (base === 0) {
        const blockChance = difficulty === 'hard' ? 0.2 : difficulty === 'extreme' ? 0.3 : 0.08;
        base = rng.next() < blockChance ? 0 : rng.pick(decoyShapes);
      }
      let extraRot = 0;
      if (base !== 0) {
        extraRot = isStraightMask(base) ? (rng.next() < 0.7 ? 1 : 0) : rng.int(1, 4);
      }
      return { baseMask: base, rotSteps: extraRot };
    }),
  );

  // Đảm bảo ván ban đầu chưa thông ngay lập tức
  if (traceWater(tiles, size, sourceRow, sinkRow).connected) {
    const t = tiles[sourceRow][0];
    t.rotSteps += isStraightMask(t.baseMask) ? 1 : 2;
  }

  return { size, sourceRow, sinkRow, tiles };
}

export function traceWater(
  tiles: PipeTile[][],
  size: number,
  sourceRow: number,
  sinkRow: number,
): { wet: Set<string>; connected: boolean } {
  const wet = new Set<string>();
  const startTile = tiles[sourceRow]?.[0];
  if (!startTile) return { wet, connected: false };

  const startMask = getEffectiveMask(startTile);
  // Ô nguồn phải mở cổng West (8) để đón nước từ van bên trái
  if ((startMask & W) === 0) return { wet, connected: false };

  const q: Array<[number, number]> = [[sourceRow, 0]];
  wet.add(`${sourceRow},0`);

  let head = 0;
  while (head < q.length) {
    const [r, c] = q[head++];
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
      if (wet.has(key)) continue;
      const nm = getEffectiveMask(tiles[nr][nc]);
      if ((nm & inBit) !== 0) {
        wet.add(key);
        q.push([nr, nc]);
      }
    }
  }

  const sinkReached =
    wet.has(`${sinkRow},${size - 1}`) &&
    (getEffectiveMask(tiles[sinkRow][size - 1]) & E) !== 0;

  return { wet, connected: sinkReached };
}
