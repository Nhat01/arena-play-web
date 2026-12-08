import type { Layout } from './types';

export const MAX_COLS = 10;
export const TARGET_RATIO = 1.6; // tỉ lệ cột/hàng ưu tiên khi nhiều lưới cho ô to bằng nhau
export const GAP = 6; // khoảng cách giữa các thẻ (px)
export const MAX_CELL = 160; // thẻ không to quá mức này (px)
export const MAX_LINE = 16; // số cột / số hàng tối đa khi chọn lưới
/**
 * Giữ bảng thẻ vừa trọn chiều cao màn hình hiện có (không ép cuộn trang ở độ khó cao).
 */
export const HEIGHT_FACTOR = 1;

/** Tính chiều cao khả dụng cho lưới thẻ sau khi trừ thanh tiêu đề, HUD và chú thích. */
export function computeMemoryAvailableHeight(innerHeight: number): number {
  const raw = Math.round((innerHeight * HEIGHT_FACTOR - 235) / 20) * 20;
  return Math.max(280, raw);
}

/** Cạnh ô vuông lớn nhất để lưới cols × rows vừa khung w × h. */
export function fitCell(cols: number, rows: number, w: number, h: number): number {
  const byW = (w - GAP * (cols - 1)) / cols;
  const byH = (h - GAP * (rows - 1)) / rows;
  return Math.max(24, Math.min(MAX_CELL, byW, byH));
}

/**
 * Chọn lưới cho `pairs` cặp sao cho cols × rows = pairs × 2 (hình chữ nhật đầy đủ)
 * VÀ thẻ vuông to nhất có thể trong khung đang có (w × h):
 *  - màn hình ngang rộng → lưới nằm ngang (ví dụ 7×4);
 *  - điện thoại dọc → lưới đứng, ít cột hơn (ví dụ 4×7) nên thẻ to, dễ chạm.
 * Có thể ép số cột bằng config.cols (ví dụ 15 cặp + cols=10 → 10×3).
 * Với các số cặp 17, 19, 23, 29 (tổng thẻ = 2 × số nguyên tố lớn) không có hình chữ nhật hợp lý,
 * khi đó dùng lưới gần vuông và hàng cuối bị thiếu thẻ.
 */
export function layoutFor(
  pairs: number,
  preferredCols: number | undefined,
  avail: { w: number; h: number },
): Layout {
  const total = pairs * 2;

  const forced = Math.floor(Number(preferredCols) || 0);
  if (forced >= 2 && total % forced === 0 && total / forced >= 2) {
    const rows = total / forced;
    return { cols: forced, rows, full: true, cell: fitCell(forced, rows, avail.w, avail.h) };
  }

  let best: Layout | null = null;
  let bestDiff = Infinity;
  for (let rows = 2; rows <= MAX_LINE; rows++) {
    if (total % rows !== 0) continue;
    const cols = total / rows;
    if (cols < 2 || cols > MAX_LINE) continue;
    const cell = fitCell(cols, rows, avail.w, avail.h);
    const diff = Math.abs(cols / rows - TARGET_RATIO);
    if (!best || cell > best.cell + 0.5 || (Math.abs(cell - best.cell) <= 0.5 && diff < bestDiff)) {
      best = { cols, rows, full: true, cell };
      bestDiff = diff;
    }
  }
  if (best) return best;

  const cols = Math.min(MAX_COLS, Math.max(3, Math.ceil(Math.sqrt(total * TARGET_RATIO))));
  const rows = Math.ceil(total / cols);
  return { cols, rows, full: false, cell: fitCell(cols, rows, avail.w, avail.h) };
}
