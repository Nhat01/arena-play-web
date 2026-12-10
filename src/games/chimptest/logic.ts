import { createRng } from '../../shared/rng';

export const CHIMP_COLS = 4;
export const CHIMP_ROWS = 5;
export const CHIMP_TOTAL_CELLS = CHIMP_COLS * CHIMP_ROWS;

export function getChimpTargetCount(startCount: number, levelIdx: number): number {
  return Math.max(3, Math.min(15, startCount + levelIdx));
}

export function generateChimpLayout(
  seed: number,
  levelIdx: number,
  attempt: number,
  startCount: number,
): Array<number | null> {
  const count = getChimpTargetCount(startCount, levelIdx);
  const rng = createRng((seed ^ ((levelIdx + 1) * 0x9e3779b1) ^ ((attempt + 1) * 0x517cc1b7)) >>> 0);
  const positions = rng
    .shuffle(Array.from({ length: CHIMP_TOTAL_CELLS }, (_, i) => i))
    .slice(0, count);

  const cells = Array<number | null>(CHIMP_TOTAL_CELLS).fill(null);
  positions.forEach((cellIdx, orderIdx) => {
    cells[cellIdx] = orderIdx + 1;
  });
  return cells;
}
