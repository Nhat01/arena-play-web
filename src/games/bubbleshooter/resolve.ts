import {
  BUBBLE_PALETTE,
  DANGER_Y,
  R,
  cellCenter,
  getHexNeighbors,
  rowCols,
} from './board';
import type { BubbleGameState } from './types';

export interface SnapHooks {
  colors: number;
  initialRows: number;
  pickActiveColor: (grid: number[][], rng: BubbleGameState['rng']) => number;
  addPoints: (pts: number) => void;
  onShotsChange: (shotsLeftToDrop: number) => void;
  onNextColorChange: (color: number) => void;
  onLost: () => void;
}

/** Gắn bóng vào ô gần nhất, xử lý nổ cụm, bóng rơi và kiểm tra thua cuộc. */
export function snapBullet(
  st: BubbleGameState,
  bx: number,
  by: number,
  color: number,
  hooks: SnapHooks,
) {
  const { colors, initialRows, pickActiveColor, addPoints } = hooks;

  // Tìm ô lục giác trống gần nhất
  let bestR = 0;
  let bestC = 0;
  let bestDist = Infinity;
  for (let r = 0; r < st.grid.length; r++) {
    const cols = rowCols(r, st.parity);
    for (let c = 0; c < cols; c++) {
      if (st.grid[r][c] !== 0) continue;
      const pos = cellCenter(r, c, st.parity);
      const d = Math.hypot(bx - pos.x, by - pos.y);
      if (d < bestDist) {
        bestDist = d;
        bestR = r;
        bestC = c;
      }
    }
  }

  st.grid[bestR][bestC] = color;
  st.bullet = null;

  // BFS tìm cụm cùng màu
  const vis = new Set<string>([`${bestR},${bestC}`]);
  const cluster: Array<[number, number]> = [[bestR, bestC]];
  let qHead = 0;
  while (qHead < cluster.length) {
    const [cr, cc] = cluster[qHead++];
    for (const [nr, nc] of getHexNeighbors(cr, cc, st.parity, st.grid.length)) {
      const key = `${nr},${nc}`;
      if (!vis.has(key) && st.grid[nr][nc] === color) {
        vis.add(key);
        cluster.push([nr, nc]);
      }
    }
  }

  let gained = 0;
  if (cluster.length >= 3) {
    const pal = BUBBLE_PALETTE[(color - 1) % BUBBLE_PALETTE.length];
    let sumX = 0;
    let sumY = 0;
    for (const [mr, mc] of cluster) {
      st.grid[mr][mc] = 0;
      const p = cellCenter(mr, mc, st.parity);
      sumX += p.x;
      sumY += p.y;
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + st.rng.next() * 0.5;
        st.particles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * (1.8 + st.rng.next() * 2.4),
          vy: Math.sin(a) * (1.8 + st.rng.next() * 2.4),
          radius: 3.5 + st.rng.next() * 2.5,
          color: pal.light,
          alpha: 1,
        });
      }
    }
    st.rings.push({
      x: sumX / cluster.length,
      y: sumY / cluster.length,
      radius: R * 0.8,
      maxRadius: R * (2.2 + Math.min(2.5, cluster.length * 0.32)),
      color: pal.light,
      alpha: 0.9,
    });
    gained += cluster.length * 15 + Math.max(0, cluster.length - 3) * 10;

    // Làm rơi các bóng không còn neo vào hàng 0
    const anchored = new Set<string>();
    const aq: Array<[number, number]> = [];
    for (let c = 0; c < rowCols(0, st.parity); c++) {
      if (st.grid[0][c] > 0) {
        anchored.add(`0,${c}`);
        aq.push([0, c]);
      }
    }
    let aHead = 0;
    while (aHead < aq.length) {
      const [ar, ac] = aq[aHead++];
      for (const [nr, nc] of getHexNeighbors(ar, ac, st.parity, st.grid.length)) {
        const k = `${nr},${nc}`;
        if (!anchored.has(k) && st.grid[nr][nc] > 0) {
          anchored.add(k);
          aq.push([nr, nc]);
        }
      }
    }

    let dropped = 0;
    for (let r = 1; r < st.grid.length; r++) {
      for (let c = 0; c < st.grid[r].length; c++) {
        if (st.grid[r][c] > 0 && !anchored.has(`${r},${c}`)) {
          const pos = cellCenter(r, c, st.parity);
          st.falling.push({
            x: pos.x,
            y: pos.y,
            vx: (st.rng.next() - 0.5) * 2.2,
            vy: -1.5,
            color: st.grid[r][c],
          });
          st.grid[r][c] = 0;
          dropped++;
        }
      }
    }
    if (dropped > 0) gained += dropped * 25;
    st.shotsWithoutPop = 0;
  } else {
    st.shotsWithoutPop++;
    if (st.shotsWithoutPop >= 6) {
      st.shotsWithoutPop = 0;
      // Đẩy 1 hàng mới từ trần theo seed
      const newParity = st.parity ^ 1;
      const newRow = Array.from({ length: rowCols(0, newParity) }, () =>
        st.rng.int(1, colors + 1),
      );
      st.grid.pop();
      st.grid.unshift(newRow);
      st.parity = newParity;
    }
  }

  // Thưởng nếu xóa sạch bảng
  const anyLeft = st.grid.some((row) => row.some((v) => v > 0));
  if (!anyLeft) {
    gained += 300;
    for (let r = 0; r < Math.min(4, initialRows); r++) {
      for (let c = 0; c < st.grid[r].length; c++) {
        st.grid[r][c] = st.rng.int(1, colors + 1);
      }
    }
  }

  hooks.onShotsChange(6 - st.shotsWithoutPop);
  if (gained > 0) addPoints(gained);

  // Chuyển bóng kế tiếp vào pháo
  st.curColor = st.nextColor;
  st.nextColor = pickActiveColor(st.grid, st.rng);
  hooks.onNextColorChange(st.nextColor);

  // Kiểm tra tràn vạch đỏ
  for (let r = 0; r < st.grid.length; r++) {
    for (let c = 0; c < st.grid[r].length; c++) {
      if (st.grid[r][c] > 0) {
        const p = cellCenter(r, c, st.parity);
        if (p.y + R >= DANGER_Y && !st.ended) {
          hooks.onLost();
          return;
        }
      }
    }
  }
}
