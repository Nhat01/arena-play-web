export interface MinesweeperBoardSizing {
  isDense: boolean;
  canZoom: boolean;
  minWidthPx: number | undefined;
}

/**
 * Tính kích thước lưới Dò mìn:
 * - Mặc định vừa khít khung nhìn mobile (không cuộn ngang ngay cả ở 12×12 hay 14×14).
 * - Khi người chơi bật Zoom 1.5× trên bảng lớn (> 10 cột), mở rộng để phóng to ô bấm.
 */
export function getMinesweeperBoardSizing(
  cols: number,
  zoomed: boolean,
): MinesweeperBoardSizing {
  const canZoom = cols > 10;
  const isDense = cols >= 12;
  return {
    isDense,
    canZoom,
    minWidthPx: canZoom && zoomed ? cols * 36 : undefined,
  };
}
