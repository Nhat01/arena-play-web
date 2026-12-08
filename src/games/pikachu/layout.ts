export interface PikachuVisualCoord {
  vr: number;
  vc: number;
  vRows: number;
  vCols: number;
}

/**
 * Chỉ xoay dọc (hoán vị hàng ↔ cột) trên màn hình điện thoại dọc khi bảng nằm ngang (cols > rows),
 * giúp ô thú rộng hơn ~65–80% và tận dụng chiều cao màn hình dọc.
 */
export function shouldTransposePikachu(
  rows: number,
  cols: number,
  isMobilePortrait: boolean,
): boolean {
  return isMobilePortrait && cols > rows;
}

/** Ánh xạ tọa độ lưới logic (0..rows+1, 0..cols+1) sang tọa độ hiển thị (kể cả đường tia nối & hiệu ứng nổ). */
export function getPikachuVisualCoord(
  r: number,
  c: number,
  rows: number,
  cols: number,
  transpose: boolean,
): PikachuVisualCoord {
  const totalR = rows + 2;
  const totalC = cols + 2;
  if (!transpose) {
    return { vr: r, vc: c, vRows: totalR, vCols: totalC };
  }
  return { vr: c, vc: r, vRows: totalC, vCols: totalR };
}
