import { COLORS } from './pieces';
import type { PieceType, TetrisGameState, TetrisVfxState } from './types';

type CollidesFn = (
  board: (PieceType | null)[][],
  shape: number[][],
  px: number,
  py: number,
) => boolean;

export const MAX_TETRIS_PARTICLES = 96;

/** Tạo bộ đệm hạt cố định (zero-GC) cho hiệu ứng Tetris. */
export function createTetrisVfx(): TetrisVfxState {
  return {
    particles: Array.from({ length: MAX_TETRIS_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: '#ffffff',
      life: 0,
      maxLife: 0.4,
    })),
    particleCursor: 0,
    lineFlashes: [],
    dropTrails: [],
    callout: null,
    shakeTrauma: 0,
    lockFlashLife: 0,
  };
}

/** Phát hạt vào ring-buffer có sẵn mà không tạo rác bộ nhớ trong requestAnimationFrame. */
export function spawnTetrisParticle(
  vfx: TetrisVfxState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  color: string,
  maxLife: number,
) {
  const p = vfx.particles[vfx.particleCursor];
  vfx.particleCursor = (vfx.particleCursor + 1) % MAX_TETRIS_PARTICLES;
  p.active = true;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.size = size;
  p.color = color;
  p.life = maxLife;
  p.maxLife = maxLife;
}

/** Cập nhật bộ đếm thời gian hiệu ứng theo dt đã kẹp (<= 0.05s). */
export function stepTetrisVfx(vfx: TetrisVfxState, dt: number) {
  for (let i = 0; i < MAX_TETRIS_PARTICLES; i++) {
    const p = vfx.particles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
  }

  for (let i = vfx.lineFlashes.length - 1; i >= 0; i--) {
    vfx.lineFlashes[i].life -= dt;
    if (vfx.lineFlashes[i].life <= 0) vfx.lineFlashes.splice(i, 1);
  }

  for (let i = vfx.dropTrails.length - 1; i >= 0; i--) {
    vfx.dropTrails[i].life -= dt;
    if (vfx.dropTrails[i].life <= 0) vfx.dropTrails.splice(i, 1);
  }

  if (vfx.callout) {
    vfx.callout.life -= dt;
    if (vfx.callout.life <= 0) vfx.callout = null;
  }

  if (vfx.shakeTrauma > 0) {
    vfx.shakeTrauma = Math.max(0, vfx.shakeTrauma - dt * 2.8);
  }
  if (vfx.lockFlashLife > 0) {
    vfx.lockFlashLife = Math.max(0, vfx.lockFlashLife - dt);
  }
}

/** Vẽ toàn bộ khung hình Tetris: lưới, khối bevel 3D, bóng mờ nét đứt, vệt rơi và hạt vỡ. */
export function drawTetrisFrame(
  ctx: CanvasRenderingContext2D,
  g: TetrisGameState,
  collides: CollidesFn,
  cols: number,
  rows: number,
  cellSize: number,
) {
  const width = cols * cellSize;
  const height = rows * cellSize;
  const { vfx } = g;

  ctx.save();
  ctx.fillStyle = '#060a13';
  ctx.fillRect(0, 0, width, height);

  // Rung nhẹ khung hình theo bình phương trauma khi ăn 2-4 hàng
  if (vfx.shakeTrauma > 0) {
    const mag = vfx.shakeTrauma * vfx.shakeTrauma * 5;
    const sx = (Math.sin(performance.now() * 0.09) * 0.7 + (Math.random() - 0.5) * 0.6) * mag;
    const sy = (Math.cos(performance.now() * 0.11) * 0.7 + (Math.random() - 0.5) * 0.6) * mag;
    ctx.translate(sx, sy);
  }

  // Lưới nền dịu mắt
  ctx.strokeStyle = 'rgba(148,163,184,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= cols; x++) {
    ctx.beginPath();
    ctx.moveTo(x * cellSize, 0);
    ctx.lineTo(x * cellSize, height);
    ctx.stroke();
  }
  for (let y = 0; y <= rows; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * cellSize);
    ctx.lineTo(width, y * cellSize);
    ctx.stroke();
  }

  // Vệt tia sáng khi Hard Drop
  for (let i = 0; i < vfx.dropTrails.length; i++) {
    const tr = vfx.dropTrails[i];
    const alpha = Math.max(0, tr.life / tr.maxLife) * 0.28;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let r = 0; r < tr.shape.length; r++) {
      for (let c = 0; c < tr.shape[r].length; c++) {
        if (!tr.shape[r][c]) continue;
        const px = (tr.x + c) * cellSize + 2;
        const pyTop = Math.max(0, (tr.fromY + r) * cellSize);
        const pyBot = (tr.toY + r + 1) * cellSize;
        if (pyBot <= pyTop) continue;
        const grad = ctx.createLinearGradient(0, pyTop, 0, pyBot);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(1, tr.color);
        ctx.fillStyle = grad;
        ctx.fillRect(px, pyTop, cellSize - 4, pyBot - pyTop);
      }
    }
    ctx.restore();
  }

  const drawBlock = (bx: number, by: number, color: string) => {
    if (by < 0) return;
    const x = bx * cellSize + 1;
    const y = by * cellSize + 1;
    const s = cellSize - 2;

    ctx.fillStyle = color;
    ctx.fillRect(x, y, s, s);

    // Viền sáng cạnh trên + trái tạo khối nổi arcade
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(x, y, s, 3);
    ctx.fillRect(x, y, 2.5, s);

    // Bóng cạnh dưới + phải
    ctx.fillStyle = 'rgba(2,6,23,0.34)';
    ctx.fillRect(x, y + s - 3, s, 3);
    ctx.fillRect(x + s - 2.5, y, 2.5, s);

    // Tâm tinh thể nhẹ
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 4, y + 4, s - 8, s - 8);
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = g.board[r][c];
      if (t) drawBlock(c, r, COLORS[t]);
    }
  }

  if (!g.gameOver) {
    let gy = g.cur.y;
    while (!collides(g.board, g.cur.shape, g.cur.x, gy + 1)) gy++;

    // Bóng mờ (ghost) dạng khung viền sáng rõ ràng
    ctx.save();
    for (let r = 0; r < g.cur.shape.length; r++) {
      for (let c = 0; c < g.cur.shape[r].length; c++) {
        if (!g.cur.shape[r][c]) continue;
        const py = gy + r;
        if (py < 0) continue;
        const gx = (g.cur.x + c) * cellSize + 2;
        const gyy = py * cellSize + 2;
        const gs = cellSize - 4;
        ctx.fillStyle = COLORS[g.cur.type];
        ctx.globalAlpha = 0.14;
        ctx.fillRect(gx, gyy, gs, gs);
        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = COLORS[g.cur.type];
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx + 0.5, gyy + 0.5, gs - 1, gs - 1);
      }
    }
    ctx.restore();

    for (let r = 0; r < g.cur.shape.length; r++) {
      for (let c = 0; c < g.cur.shape[r].length; c++) {
        if (g.cur.shape[r][c]) {
          drawBlock(g.cur.x + c, g.cur.y + r, COLORS[g.cur.type]);
        }
      }
    }
  }

  // Tia quét ngang khi xóa hàng
  for (let i = 0; i < vfx.lineFlashes.length; i++) {
    const lf = vfx.lineFlashes[i];
    const ratio = Math.max(0, lf.life / lf.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio * 0.9;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, lf.row * cellSize, width, cellSize);
    ctx.restore();
  }

  // Hạt vỡ tinh thể
  for (let i = 0; i < MAX_TETRIS_PARTICLES; i++) {
    const p = vfx.particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    ctx.restore();
  }

  // Thông báo nổi TETRIS! / COMBO ngay trên canvas
  if (vfx.callout) {
    const ratio = Math.max(0, vfx.callout.life / vfx.callout.maxLife);
    const rise = (1 - ratio) * 26;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.4);
    ctx.font = '800 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
    ctx.strokeText(vfx.callout.text, width / 2, height * 0.42 - rise);
    ctx.fillStyle = vfx.callout.color;
    ctx.fillText(vfx.callout.text, width / 2, height * 0.42 - rise);
    ctx.restore();
  }

  ctx.restore();
}
