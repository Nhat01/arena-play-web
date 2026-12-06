import type { SeededRng } from '../../shared/rng';
import type { Cell, PuzzleLevel } from './types';

export function generateHamiltonianPuzzle(rng: SeededRng, size: number, targetPairs: number): PuzzleLevel {
  // Khởi tạo đường đi rắn phủ kín lưới size x size
  let path: Cell[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      path.push([r, r % 2 === 0 ? c : size - 1 - c]);
    }
  }

  // Random hóa đường đi bằng thuật toán backbite
  const dirs: Cell[] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (let step = 0; step < 320; step++) {
    const fromHead = rng.next() < 0.5;
    const endIdx = fromHead ? 0 : path.length - 1;
    const [er, ec] = path[endIdx];
    const neighbors: number[] = [];

    for (const [dr, dc] of dirs) {
      const nr = er + dr;
      const nc = ec + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const idx = path.findIndex(([pr, pc]) => pr === nr && pc === nc);
      if (idx >= 0 && Math.abs(idx - endIdx) > 1) {
        neighbors.push(idx);
      }
    }
    if (neighbors.length === 0) continue;
    const cutIdx = rng.pick(neighbors);
    if (fromHead) {
      path = [...path.slice(0, cutIdx).reverse(), ...path.slice(cutIdx)];
    } else {
      path = [...path.slice(0, cutIdx + 1), ...path.slice(cutIdx + 1).reverse()];
    }
  }

  // Chia đường đi thành K đoạn có độ dài >= 3 (đảm bảo luôn giải được 100%)
  const total = path.length;
  const maxK = Math.min(8, Math.floor(total / 4));
  const k = Math.max(4, Math.min(maxK, targetPairs));
  const lengths = Array(k).fill(4);
  let rem = total - k * 4;
  while (rem > 0) {
    lengths[rng.int(0, k)]++;
    rem--;
  }

  const pairs: PuzzleLevel['pairs'] = [];
  let cursor = 0;
  for (let i = 0; i < k; i++) {
    const seg = path.slice(cursor, cursor + lengths[i]);
    cursor += lengths[i];
    pairs.push({
      color: i + 1,
      a: seg[0],
      b: seg[seg.length - 1],
    });
  }

  return { size, pairs };
}

export function sameCell(p: Cell, q: Cell): boolean {
  return p[0] === q[0] && p[1] === q[1];
}
