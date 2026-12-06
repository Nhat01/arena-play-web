import {
  BUBBLE_PALETTE,
  CANNON_X,
  CANNON_Y,
  DANGER_Y,
  H,
  R,
  W,
  cellCenter,
} from './board';
import type { BubbleGameState } from './types';

export function drawBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  colorId: number,
  radius = R - 1.2,
) {
  const pal = BUBBLE_PALETTE[(colorId - 1) % BUBBLE_PALETTE.length];
  const grad = ctx.createRadialGradient(
    x - radius * 0.32,
    y - radius * 0.32,
    radius * 0.1,
    x,
    y,
    radius,
  );
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.24, pal.light);
  grad.addColorStop(0.68, pal.mid);
  grad.addColorStop(1, pal.dark);

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Điểm sáng bóng trên vành
  ctx.beginPath();
  ctx.arc(x - radius * 0.3, y - radius * 0.34, radius * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fill();
  ctx.restore();
}

/** Vẽ toàn bộ khung cảnh: nền, lưới bóng, tia ngắm, pháo và hiệu ứng hạt. */
export function drawArena(ctx: CanvasRenderingContext2D, st: BubbleGameState) {
  // Nền vũ trụ
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#070d1f');
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Chấm sao mờ
  ctx.fillStyle = 'rgba(148,163,184,0.22)';
  for (let sx = 24; sx < W; sx += 56) {
    for (let sy = 26; sy < DANGER_Y; sy += 64) {
      ctx.fillRect(sx + ((sy * 7) % 19), sy, 2, 2);
    }
  }

  // Vạch cảnh báo
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(244,63,94,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, DANGER_Y);
  ctx.lineTo(W - 10, DANGER_Y);
  ctx.stroke();
  ctx.restore();

  // Bóng trên lưới
  for (let r = 0; r < st.grid.length; r++) {
    for (let c = 0; c < st.grid[r].length; c++) {
      const color = st.grid[r][c];
      if (color > 0) {
        const pos = cellCenter(r, c, st.parity);
        drawBubble(ctx, pos.x, pos.y, color);
      }
    }
  }

  // Tia ngắm có phản xạ 1 lần
  if (!st.bullet && !st.ended) {
    ctx.save();
    const pal = BUBBLE_PALETTE[(st.curColor - 1) % BUBBLE_PALETTE.length];
    ctx.strokeStyle = pal.light;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    let lx = CANNON_X;
    let ly = CANNON_Y;
    let dx = Math.cos(st.angle);
    let dy = Math.sin(st.angle);
    ctx.moveTo(lx, ly);

    for (let step = 0; step < 32; step++) {
      lx += dx * 12;
      ly += dy * 12;
      if (lx <= R) {
        lx = R;
        dx = Math.abs(dx);
        ctx.lineTo(lx, ly);
      } else if (lx >= W - R) {
        lx = W - R;
        dx = -Math.abs(dx);
        ctx.lineTo(lx, ly);
      }
      if (ly <= R + 6) break;
      let hitGrid = false;
      for (let r = 0; r < st.grid.length && !hitGrid; r++) {
        for (let c = 0; c < st.grid[r].length; c++) {
          if (st.grid[r][c] > 0) {
            const p = cellCenter(r, c, st.parity);
            if (Math.hypot(lx - p.x, ly - p.y) <= R * 1.78) {
              hitGrid = true;
              break;
            }
          }
        }
      }
      if (hitGrid) break;
    }
    ctx.lineTo(lx, ly);
    ctx.stroke();
    ctx.restore();
  }

  // Nòng pháo
  ctx.save();
  ctx.translate(CANNON_X, CANNON_Y);
  ctx.rotate(st.angle + Math.PI / 2);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-12, -36, 24, 34, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Đế pháo & bóng hiện tại
  ctx.beginPath();
  ctx.arc(CANNON_X, CANNON_Y + 4, 24, 0, Math.PI * 2);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (!st.bullet && !st.ended) {
    drawBubble(ctx, CANNON_X, CANNON_Y, st.curColor, R - 2);
  }

  // Bóng đang bay
  if (st.bullet) {
    drawBubble(ctx, st.bullet.x, st.bullet.y, st.bullet.color, R - 1.5);
  }

  // Bóng rơi & hạt nổ
  for (const fb of st.falling) {
    drawBubble(ctx, fb.x, fb.y, fb.color, R - 2);
  }
  for (const pt of st.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
