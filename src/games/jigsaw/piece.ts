import type { SeededRng } from '../../shared/rng';
import type { PieceDef } from './types';

export const CELL = 100;
export const TAB = 26;
export const BOX = CELL + TAB * 2; // 152
export const SNAP_DIST = 34; // ngưỡng hút liên kết các mảnh (đơn vị board)
export const FRAME_SNAP = 18; // hút nhẹ vào khung khi kéo gần mép khung

function appendEdge(parts: string[], x1: number, y1: number, x2: number, y2: number, dir: number) {
  if (dir === 0) {
    parts.push(`L ${x2} ${y2}`);
    return;
  }
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = uy * dir * TAB;
  const ny = -ux * dir * TAB;

  const pt = (t: number, h: number) => {
    const px = x1 + dx * t + nx * h;
    const py = y1 + dy * t + ny * h;
    return `${px.toFixed(2)} ${py.toFixed(2)}`;
  };

  parts.push(`L ${pt(0.34, 0)}`);
  parts.push(`C ${pt(0.42, 0)}, ${pt(0.36, 0.34)}, ${pt(0.33, 0.60)}`);
  parts.push(`C ${pt(0.29, 0.96)}, ${pt(0.71, 0.96)}, ${pt(0.67, 0.60)}`);
  parts.push(`C ${pt(0.64, 0.34)}, ${pt(0.58, 0)}, ${pt(0.66, 0)}`);
  parts.push(`L ${x2} ${y2}`);
}

export function buildPiecePath(top: number, right: number, bottom: number, left: number): string {
  const x0 = TAB;
  const y0 = TAB;
  const x1 = TAB + CELL;
  const y1 = TAB + CELL;
  const parts = [`M ${x0} ${y0}`];
  appendEdge(parts, x0, y0, x1, y0, top);
  appendEdge(parts, x1, y0, x1, y1, right);
  appendEdge(parts, x1, y1, x0, y1, bottom);
  appendEdge(parts, x0, y1, x0, y0, left);
  parts.push('Z');
  return parts.join(' ');
}

/** Sinh tab/blank ngẫu nhiên theo seed rồi dựng path SVG cho từng mảnh. */
export function buildPieces(rng: SeededRng, rows: number, cols: number): PieceDef[] {
  const hEdges = Array.from({ length: Math.max(0, rows - 1) }, () =>
    Array.from({ length: cols }, () => (rng.next() < 0.5 ? 1 : -1)),
  );
  const vEdges = Array.from({ length: rows }, () =>
    Array.from({ length: Math.max(0, cols - 1) }, () => (rng.next() < 0.5 ? 1 : -1)),
  );

  const list: PieceDef[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const top = r === 0 ? 0 : -hEdges[r - 1][c];
      const bottom = r === rows - 1 ? 0 : hEdges[r][c];
      const left = c === 0 ? 0 : -vEdges[r][c - 1];
      const right = c === cols - 1 ? 0 : vEdges[r][c];
      const id = r * cols + c;
      list.push({
        id,
        r,
        c,
        top,
        right,
        bottom,
        left,
        path: buildPiecePath(top, right, bottom, left),
        isEdge: r === 0 || r === rows - 1 || c === 0 || c === cols - 1,
      });
    }
  }
  return list;
}
