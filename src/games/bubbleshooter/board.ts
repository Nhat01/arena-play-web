export const W = 360;
export const H = 520;
export const R = 20;
export const ROW_H = R * Math.sqrt(3);
export const COLS_EVEN = 9;
export const COLS_ODD = 8;
export const CANNON_X = W / 2;
export const CANNON_Y = H - 38;
export const DANGER_Y = CANNON_Y - 58;

export const BUBBLE_PALETTE = [
  { mid: '#ef4444', light: '#fca5a5', dark: '#7f1d1d', glow: 'rgba(239,68,68,0.55)' },
  { mid: '#3b82f6', light: '#93c5fd', dark: '#1e3a8a', glow: 'rgba(59,130,246,0.55)' },
  { mid: '#22c55e', light: '#86efac', dark: '#14532d', glow: 'rgba(34,197,94,0.55)' },
  { mid: '#eab308', light: '#fef08a', dark: '#713f12', glow: 'rgba(234,179,8,0.55)' },
  { mid: '#a855f7', light: '#d8b4fe', dark: '#581c87', glow: 'rgba(168,85,247,0.55)' },
  { mid: '#06b6d4', light: '#67e8f9', dark: '#164e63', glow: 'rgba(6,182,212,0.55)' },
  { mid: '#f97316', light: '#fdba74', dark: '#7c2d12', glow: 'rgba(249,115,22,0.55)' },
];

export function rowCols(r: number, parity: number): number {
  return (r + parity) % 2 === 0 ? COLS_EVEN : COLS_ODD;
}

export function cellCenter(r: number, c: number, parity: number): { x: number; y: number } {
  const isOdd = (r + parity) % 2 === 1;
  return {
    x: R + c * (R * 2) + (isOdd ? R : 0),
    y: R + r * ROW_H + 6,
  };
}

export function getHexNeighbors(
  r: number,
  c: number,
  parity: number,
  totalRows: number,
): Array<[number, number]> {
  const isOdd = (r + parity) % 2 === 1;
  const offsets: Array<[number, number]> = isOdd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];

  const out: Array<[number, number]> = [];
  for (const [dr, dc] of offsets) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= totalRows) continue;
    const maxC = rowCols(nr, parity);
    if (nc >= 0 && nc < maxC) out.push([nr, nc]);
  }
  return out;
}
