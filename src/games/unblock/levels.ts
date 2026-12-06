import { createRng, type SeededRng } from '../../shared/rng';
import type { BlockItem, RawBlock } from './types';

// 16 màn 6x6 đã kiểm chứng giải được bằng BFS (tier 1: 5-6 bước, tier 2: 7-10 bước, tier 3: 11-19 bước)
export const UNBLOCK_BANK: Array<{ tier: number; blocks: RawBlock[] }> = [
  { tier: 1, blocks: [[2,0,2,'h',1],[2,3,2,'v'],[0,1,2,'h'],[3,2,2,'v'],[1,3,3,'h'],[3,4,2,'h'],[1,2,2,'v'],[4,3,2,'h']] },
  { tier: 1, blocks: [[2,1,2,'h',1],[4,2,3,'h'],[4,5,2,'v'],[1,3,2,'v'],[3,0,3,'h'],[0,4,2,'h'],[0,0,2,'h'],[2,5,2,'v'],[5,0,2,'h']] },
  { tier: 1, blocks: [[2,0,2,'h',1],[1,4,2,'v'],[0,1,2,'v'],[0,3,2,'h'],[4,4,2,'v'],[3,3,2,'h'],[4,1,2,'h'],[3,0,2,'h'],[2,2,2,'v'],[0,5,2,'v']] },
  { tier: 1, blocks: [[2,0,2,'h',1],[2,3,2,'v'],[1,5,2,'v'],[3,2,2,'v'],[0,4,3,'v'],[4,4,2,'h'],[4,0,2,'v'],[0,0,2,'h']] },
  { tier: 1, blocks: [[2,1,2,'h',1],[4,2,2,'h'],[5,2,2,'h'],[0,4,2,'v'],[0,1,3,'h'],[1,3,3,'v'],[5,0,2,'h'],[4,5,2,'v'],[4,4,2,'v']] },
  { tier: 2, blocks: [[2,1,2,'h',1],[1,0,2,'v'],[5,3,2,'h'],[2,4,3,'v'],[3,1,2,'v'],[4,2,2,'v'],[3,2,2,'h'],[0,4,2,'h'],[2,5,2,'v'],[4,0,2,'v'],[1,4,2,'h']] },
  { tier: 2, blocks: [[2,0,2,'h',1],[3,5,2,'v'],[1,2,2,'h'],[4,1,2,'v'],[0,1,2,'v'],[4,3,2,'h'],[4,2,2,'v'],[3,1,2,'h'],[0,4,3,'v'],[0,0,2,'v']] },
  { tier: 2, blocks: [[2,0,2,'h',1],[3,3,2,'h'],[0,5,3,'v'],[4,3,3,'h'],[0,4,3,'v'],[0,3,3,'v'],[0,2,2,'v'],[5,4,2,'h']] },
  { tier: 2, blocks: [[2,0,2,'h',1],[2,4,2,'v'],[1,2,3,'h'],[3,1,2,'h'],[0,3,2,'h'],[5,3,2,'h'],[1,5,2,'v'],[4,0,3,'h'],[5,0,2,'h'],[4,3,2,'h'],[0,1,2,'v']] },
  { tier: 2, blocks: [[2,0,2,'h',1],[0,0,2,'v'],[1,2,2,'v'],[3,2,2,'h'],[2,4,2,'v'],[4,3,2,'h'],[0,1,3,'h'],[4,1,2,'h'],[0,5,2,'v'],[3,0,2,'v'],[5,3,2,'h']] },
  { tier: 2, blocks: [[2,0,2,'h',1],[4,2,3,'h'],[3,5,2,'v'],[5,2,2,'h'],[2,3,2,'v'],[0,1,3,'h'],[0,4,2,'h'],[2,2,2,'v'],[3,1,2,'v'],[3,0,3,'v'],[5,4,2,'h']] },
  { tier: 3, blocks: [[2,1,2,'h',1],[3,3,2,'h'],[5,3,2,'h'],[4,1,3,'h'],[3,5,2,'v'],[1,4,2,'v'],[0,2,3,'h'],[1,3,2,'v'],[5,0,2,'h'],[3,0,2,'v'],[3,1,2,'h'],[0,1,2,'v']] },
  { tier: 3, blocks: [[2,1,2,'h',1],[3,4,2,'h'],[3,1,2,'h'],[4,0,2,'h'],[5,0,2,'h'],[1,1,3,'h'],[0,4,2,'h'],[2,3,2,'v'],[5,2,2,'h'],[0,0,2,'v'],[2,0,2,'v'],[1,5,2,'v'],[4,2,3,'h']] },
  { tier: 3, blocks: [[2,1,2,'h',1],[1,3,3,'v'],[4,0,2,'v'],[4,2,2,'h'],[0,0,2,'v'],[4,1,2,'v'],[0,2,2,'v'],[5,2,3,'h'],[0,5,3,'v'],[3,4,2,'h']] },
  { tier: 3, blocks: [[2,1,2,'h',1],[3,3,2,'v'],[1,3,2,'v'],[3,0,2,'h'],[1,5,2,'v'],[4,2,2,'v'],[0,2,2,'h'],[0,0,2,'h'],[3,4,2,'h'],[5,3,3,'h'],[4,4,2,'h'],[1,0,2,'v'],[1,4,2,'v']] },
  { tier: 3, blocks: [[2,0,2,'h',1],[3,3,2,'v'],[5,3,3,'h'],[1,2,2,'v'],[1,4,2,'v'],[0,5,3,'v'],[3,0,2,'h'],[4,1,2,'v'],[3,2,2,'v'],[0,1,2,'h'],[0,0,2,'v'],[4,4,2,'h'],[3,4,2,'h']] },
];

export function parseBlocks(raw: RawBlock[]): BlockItem[] {
  return raw.map(([r, c, len, dir, tgt], id) => ({
    id,
    r,
    c,
    len,
    dir,
    isTarget: !!tgt,
  }));
}

/** Chọn danh sách màn theo độ khó và seed. */
export function selectLevels(
  seed: number,
  totalLevels: number,
  difficulty: string,
): RawBlock[][] {
  const rng: SeededRng = createRng(seed);
  const pool =
    difficulty === 'easy'
      ? UNBLOCK_BANK.filter((x) => x.tier === 1)
      : difficulty === 'normal'
        ? UNBLOCK_BANK.filter((x) => x.tier <= 2)
        : difficulty === 'hard' || difficulty === 'extreme'
          ? UNBLOCK_BANK.filter((x) => x.tier >= 2)
          : UNBLOCK_BANK;
  const shuffled = rng.shuffle(pool);
  const out: RawBlock[][] = [];
  for (let i = 0; i < totalLevels; i++) {
    out.push(shuffled[i % shuffled.length].blocks);
  }
  return out;
}

/** Khoảng di chuyển hợp lệ của một khối trên lưới 6x6. */
export function getBounds(blocks: BlockItem[], idx: number): { min: number; max: number } {
  const b = blocks[idx];
  const grid = Array.from({ length: 6 }, () => Array(6).fill(-1));
  blocks.forEach((o, oi) => {
    if (oi === idx) return;
    for (let k = 0; k < o.len; k++) {
      const rr = o.dir === 'h' ? o.r : o.r + k;
      const cc = o.dir === 'h' ? o.c + k : o.c;
      grid[rr][cc] = oi;
    }
  });
  const start = b.dir === 'h' ? b.c : b.r;
  let min = start;
  while (min > 0) {
    const checkR = b.dir === 'h' ? b.r : min - 1;
    const checkC = b.dir === 'h' ? min - 1 : b.c;
    if (grid[checkR][checkC] !== -1) break;
    min--;
  }
  let max = start;
  while (max + b.len < 6) {
    const checkR = b.dir === 'h' ? b.r : max + b.len;
    const checkC = b.dir === 'h' ? max + b.len : b.c;
    if (grid[checkR][checkC] !== -1) break;
    max++;
  }
  return { min, max };
}
