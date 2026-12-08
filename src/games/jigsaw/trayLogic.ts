/**
 * Phân biệt cử chỉ chạm trong khay cuộn dọc (mobile Option B) với thao tác kéo/chạm.
 * - Trên touch trong khay cuộn dọc: vuốt dọc trả về 'scroll' để khay cuộn mượt,
 *   kéo ngang/chéo hoặc thả nhanh (tap) giữ tương tác đưa mảnh lên bảng.
 * - Trên chuột / desktop: kéo bất kỳ hướng > 4px đều bắt đầu kéo mảnh ngay.
 */
export function classifyTrayPointerMove(
  dx: number,
  dy: number,
  pointerType: string,
  isVerticalScrollDrawer: boolean,
): 'pending' | 'drag' | 'scroll' {
  const dist = Math.hypot(dx, dy);
  if (pointerType !== 'touch' || !isVerticalScrollDrawer) {
    return dist > 4 ? 'drag' : 'pending';
  }
  if (Math.abs(dx) < 6 && Math.abs(dy) < 6) {
    return 'pending';
  }
  if (Math.abs(dy) > Math.abs(dx) * 1.15) {
    return 'scroll';
  }
  return 'drag';
}
