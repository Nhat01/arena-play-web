import { createRng } from '../../shared/rng';
import type { Tube } from './types';

export function isSolvedTube(tube: Tube, capacity: number): boolean {
  return tube.length === capacity && tube.every((c) => c === tube[0]);
}

export function generateInitialTubes(seed: number, colors: number, emptyTubes: number, capacity: number): Tube[] {
  const rng = createRng(seed);
  const pool: number[] = [];
  for (let c = 1; c <= colors; c++) {
    for (let k = 0; k < capacity; k++) pool.push(c);
  }

  for (let attempt = 0; attempt < 30; attempt++) {
    const shuffled = rng.shuffle(pool);
    const tubes: Tube[] = [];
    for (let i = 0; i < colors; i++) {
      tubes.push(shuffled.slice(i * capacity, (i + 1) * capacity));
    }
    for (let e = 0; e < emptyTubes; e++) tubes.push([]);
    if (!tubes.some((t) => isSolvedTube(t, capacity))) {
      return tubes;
    }
  }

  const tubes: Tube[] = [];
  for (let i = 0; i < colors; i++) {
    tubes.push(pool.slice(i * capacity, (i + 1) * capacity));
  }
  for (let i = 0; i < colors; i++) {
    const j = (i + 1) % colors;
    const tmp = tubes[i][capacity - 1];
    tubes[i][capacity - 1] = tubes[j][0];
    tubes[j][0] = tmp;
  }
  for (let e = 0; e < emptyTubes; e++) tubes.push([]);
  return tubes;
}
