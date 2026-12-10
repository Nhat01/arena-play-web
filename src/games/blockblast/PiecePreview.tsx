import { COLOR_STYLES } from './logic';
import type { TrayPiece } from './types';

interface PiecePreviewProps {
  piece: TrayPiece;
  cellPx: number;
  gapPx?: number;
}

/** Hiển thị hình khối polyomino thu nhỏ trong khay hoặc khi đang kéo trên bảng. */
export function PiecePreview({ piece, cellPx, gapPx = 2 }: PiecePreviewProps) {
  const { shape, color } = piece;
  const filled = new Set(shape.cells.map(([r, c]) => `${r},${c}`));
  const width = shape.cols * cellPx + (shape.cols - 1) * gapPx;
  const height = shape.rows * cellPx + (shape.rows - 1) * gapPx;

  return (
    <div
      className="grid shrink-0 pointer-events-none"
      style={{
        width,
        height,
        gridTemplateColumns: `repeat(${shape.cols}, ${cellPx}px)`,
        gridTemplateRows: `repeat(${shape.rows}, ${cellPx}px)`,
        gap: gapPx,
      }}
    >
      {Array.from({ length: shape.rows }, (_, r) =>
        Array.from({ length: shape.cols }, (_, c) => {
          const on = filled.has(`${r},${c}`);
          return (
            <div
              key={`${r}-${c}`}
              className={
                on
                  ? `rounded-[4px] border ${COLOR_STYLES[color].fill}`
                  : 'opacity-0'
              }
            />
          );
        }),
      )}
    </div>
  );
}
