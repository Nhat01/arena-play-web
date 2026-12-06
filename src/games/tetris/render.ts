import { COLORS } from './pieces';
import type { PieceType, TetrisGameState } from './types';

type CollidesFn = (
  board: (PieceType | null)[][],
  shape: number[][],
  px: number,
  py: number,
) => boolean;

/** Vẽ toàn bộ khung hình Tetris: nền lưới, khối đã khóa, bóng mờ và khối đang rơi. */
export function drawTetrisFrame(
  ctx: CanvasRenderingContext2D,
  g: TetrisGameState,
  collides: CollidesFn,
  cols: number,
  rows: number,
  cellSize: number,
) {
  ctx.fillStyle = '#060a13';
  ctx.fillRect(0, 0, cols * cellSize, rows * cellSize);

  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= cols; x++) {
    ctx.beginPath();
    ctx.moveTo(x * cellSize, 0);
    ctx.lineTo(x * cellSize, rows * cellSize);
    ctx.stroke();
  }
  for (let y = 0; y <= rows; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * cellSize);
    ctx.lineTo(cols * cellSize, y * cellSize);
    ctx.stroke();
  }

  const drawBlock = (bx: number, by: number, color: string, alpha = 1) => {
    if (by < 0) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(bx * cellSize + 1, by * cellSize + 1, cellSize - 2, cellSize - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(bx * cellSize + 1, by * cellSize + 1, cellSize - 2, 4);
    ctx.globalAlpha = 1;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = g.board[r][c];
      if (t) drawBlock(c, r, COLORS[t]);
    }
  }

  if (g.gameOver) return;

  let gy = g.cur.y;
  while (!collides(g.board, g.cur.shape, g.cur.x, gy + 1)) gy++;

  // Bóng mờ (ghost) của khối đang rơi
  for (let r = 0; r < g.cur.shape.length; r++) {
    for (let c = 0; c < g.cur.shape[r].length; c++) {
      if (g.cur.shape[r][c]) {
        drawBlock(g.cur.x + c, gy + r, COLORS[g.cur.type], 0.2);
      }
    }
  }

  for (let r = 0; r < g.cur.shape.length; r++) {
    for (let c = 0; c < g.cur.shape[r].length; c++) {
      if (g.cur.shape[r][c]) {
        drawBlock(g.cur.x + c, g.cur.y + r, COLORS[g.cur.type], 1);
      }
    }
  }
}
