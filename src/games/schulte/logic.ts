import { createRng } from '../../shared/rng';

export function generateSchulteBoard(seed: number, gridSize: number, levelIdx: number): number[] {
  const total = gridSize * gridSize;
  const nums = Array.from({ length: total }, (_, i) => i + 1);
  const rng = createRng((seed ^ ((levelIdx + 1) * 0x9e3779b1)) >>> 0);
  return rng.shuffle(nums);
}

export function evaluateSchulteTap(
  value: number,
  expectedTarget: number,
  gridSize: number,
): {
  hit: boolean;
  levelCleared: boolean;
  nextTarget: number;
} {
  const total = gridSize * gridSize;
  if (value !== expectedTarget) {
    return { hit: false, levelCleared: false, nextTarget: expectedTarget };
  }
  const levelCleared = expectedTarget >= total;
  return {
    hit: true,
    levelCleared,
    nextTarget: levelCleared ? expectedTarget : expectedTarget + 1,
  };
}
