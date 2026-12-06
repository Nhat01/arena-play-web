import type { BarSpec } from './types';

/** Khoảng cách từ điểm (px, py) đến đoạn trục trung tâm của thanh bo tròn (capsule). */
export function distToBarAxis(px: number, py: number, bar: BarSpec): number {
  const rad = (-bar.angle * Math.PI) / 180;
  const dx = px - bar.cx;
  const dy = py - bar.cy;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
  const coreHalf = Math.max(0, bar.w / 2 - bar.h / 2);
  const clampedX = Math.max(-coreHalf, Math.min(coreHalf, lx));
  return Math.hypot(lx - clampedX, ly);
}

/** Kiểm tra lỗ (px, py) có bị thanh nằm bên trên đè lên không (dist < nửa bề rộng thanh). */
export function isPointCoveredByBar(px: number, py: number, bar: BarSpec): boolean {
  return distToBarAxis(px, py, bar) < bar.h / 2 + 2;
}
