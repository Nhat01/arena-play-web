import { computeBubbleAimRay, computeBubbleDangerProximity } from '../tier3Logic';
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
  // Nhẹ hơn shadowBlur rất nhiều trên Canvas2D phần mềm mà vẫn có viền phát sáng sắc nét
  ctx.beginPath();
  ctx.arc(x, y, radius + 1.4, 0, Math.PI * 2);
  ctx.fillStyle = pal.glow;
  ctx.globalAlpha = 0.28;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Điểm sáng bóng trên vành
  ctx.beginPath();
  ctx.arc(x - radius * 0.3, y - radius * 0.34, radius * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.fill();
  ctx.restore();
}

/** Vẽ toàn bộ khung cảnh: nền, vùng cảnh báo, lưới bóng, tia ngắm có điểm chạm, pháo và hiệu ứng hạt. */
export function drawArena(ctx: CanvasRenderingContext2D, st: BubbleGameState, nowMs = 0) {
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

  // Cảnh báo phát sáng nhẹ khi bóng chạm gần vạch đỏ
  const danger = computeBubbleDangerProximity(st.grid, st.parity, DANGER_Y);
  if (danger.isCritical && !st.ended) {
    const pulse = 0.55 + 0.45 * Math.sin(nowMs * 0.008);
    const warnGrad = ctx.createLinearGradient(0, DANGER_Y - 56, 0, DANGER_Y + 6);
    warnGrad.addColorStop(0, 'rgba(244,63,94,0)');
    warnGrad.addColorStop(1, `rgba(244,63,94,${(0.22 * pulse).toFixed(3)})`);
    ctx.fillStyle = warnGrad;
    ctx.fillRect(0, DANGER_Y - 56, W, 62);
  }

  // Vạch cảnh báo
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = danger.isCritical ? 'rgba(251,113,133,0.85)' : 'rgba(244,63,94,0.52)';
  ctx.lineWidth = danger.isCritical ? 2.4 : 2;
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

  // Tia ngắm có phản xạ & vòng điểm chạm
  if (!st.bullet && !st.ended) {
    const pal = BUBBLE_PALETTE[(st.curColor - 1) % BUBBLE_PALETTE.length];
    const ray = computeBubbleAimRay(st.grid, st.parity, CANNON_X, CANNON_Y, st.angle);
    if (ray.points.length >= 2) {
      ctx.save();
      ctx.strokeStyle = pal.light;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(ray.points[0].x, ray.points[0].y);
      for (let i = 1; i < ray.points.length; i++) {
        ctx.lineTo(ray.points[i].x, ray.points[i].y);
      }
      ctx.stroke();

      // Điểm phản xạ tường
      if (ray.bounced && ray.points.length >= 3) {
        const bPt = ray.points[1];
        ctx.setLineDash([]);
        ctx.fillStyle = pal.light;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(bPt.x, bPt.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vòng tâm ngắm tại điểm va chạm dự kiến
      const endPt = ray.points[ray.points.length - 1];
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = pal.light;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(endPt.x, endPt.y, R * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = pal.mid;
      ctx.fill();
      ctx.restore();
    }
  }

  // Nòng pháo (có độ giật khi bắn)
  const recoilShift = st.recoil * 6;
  ctx.save();
  ctx.translate(CANNON_X, CANNON_Y);
  ctx.rotate(st.angle + Math.PI / 2);
  ctx.translate(0, recoilShift);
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

  // Vòng sóng nổ & bóng rơi & hạt nổ
  for (const rg of st.rings) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, rg.alpha);
    ctx.strokeStyle = rg.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rg.x, rg.y, rg.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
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
