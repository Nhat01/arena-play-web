import { createRng } from '../../shared/rng';
import { SYMBOLS } from './symbols';
import type { BoardTile, SlotCoord } from './types';

export function generateLayout(totalTiles: number, seed: number, kinds: number): BoardTile[] {
  const rng = createRng(seed);
  const cols = 6;
  const rows = 5;
  const coords: SlotCoord[] = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      coords.push({ x, y, z: 0 });
    }
  }
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < cols - 1; x++) {
      coords.push({ x: x + 0.5, y: y + 0.5, z: 1 });
    }
  }
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      coords.push({ x, y, z: 2 });
    }
  }
  for (let y = 1; y < rows - 2; y++) {
    for (let x = 1; x < cols - 2; x++) {
      coords.push({ x: x + 0.5, y: y + 0.5, z: 3 });
    }
  }
  for (let y = 1; y <= 2; y++) {
    for (let x = 2; x <= 3; x++) {
      coords.push({ x, y, z: 4 });
    }
  }

  const byLayer: Record<number, SlotCoord[]> = {};
  for (const c of coords) {
    if (!byLayer[c.z]) byLayer[c.z] = [];
    byLayer[c.z].push(c);
  }

  const orderedSlots: SlotCoord[] = [];
  for (let z = 0; z <= 4; z++) {
    const layerSlots = byLayer[z] ?? [];
    rng.shuffle(layerSlots);
    if (z === 0) {
      layerSlots.sort((a, b) => {
        const da = Math.abs(a.x - 2.5) + Math.abs(a.y - 2);
        const db = Math.abs(b.x - 2.5) + Math.abs(b.y - 2);
        return da - db;
      });
    }
    for (const s of layerSlots) orderedSlots.push(s);
  }

  const pickedSlots = orderedSlots.slice(0, Math.min(totalTiles, orderedSlots.length));
  while (pickedSlots.length < totalTiles) {
    const extraLayer = Math.floor(pickedSlots.length / 30);
    const idx = pickedSlots.length % 30;
    pickedSlots.push({
      x: (idx % cols) + (extraLayer % 2 === 1 ? 0.25 : 0),
      y: Math.floor(idx / cols) + (extraLayer % 2 === 1 ? 0.25 : 0),
      z: extraLayer,
    });
  }

  const tripletCount = Math.floor(totalTiles / 3);
  const activeKinds = Math.max(3, Math.min(SYMBOLS.length, kinds));
  const kindPool: number[] = [];
  const shuffledKindIndices = rng
    .shuffle(Array.from({ length: SYMBOLS.length }, (_, i) => i))
    .slice(0, activeKinds);

  for (let t = 0; t < tripletCount; t++) {
    const kind = shuffledKindIndices[t % activeKinds];
    kindPool.push(kind, kind, kind);
  }
  while (kindPool.length < pickedSlots.length) {
    kindPool.push(shuffledKindIndices[0]);
  }
  rng.shuffle(kindPool);

  return pickedSlots.map((slot, i) => ({
    id: i + 1,
    kind: kindPool[i],
    x: slot.x,
    y: slot.y,
    z: slot.z,
  }));
}

export function isTileBlocked(tile: BoardTile, allTiles: BoardTile[]): boolean {
  for (const other of allTiles) {
    if (other.z > tile.z && Math.abs(other.x - tile.x) < 0.85 && Math.abs(other.y - tile.y) < 0.85) {
      return true;
    }
  }
  return false;
}
