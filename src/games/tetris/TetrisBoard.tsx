import { useRef } from 'react';
import { GameOverOverlay } from './TetrisHud';
import type { RefObject } from 'react';
import type { TetrisAction, TetrisHud } from './types';

interface TetrisBoardProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  cols: number;
  rows: number;
  hud: TetrisHud;
  disabled: boolean;
  onAction: (action: TetrisAction) => void;
}

/** Khung bàn chơi Tetris kèm thao tác vuốt/chạm trên thiết bị cảm ứng. */
export function TetrisBoard({ canvasRef, cols, rows, hud, disabled, onAction }: TetrisBoardProps) {
  const touchStartRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  return (
    <div
      className="relative rounded-2xl overflow-hidden border-2 border-slate-700/90 shadow-2xl bg-[#060a13] touch-none"
      onTouchStart={(e) => {
        if (disabled || hud.gameOver) return;
        const t = e.touches[0];
        touchStartRef.current = { x: t.clientX, y: t.clientY, moved: false };
      }}
      onTouchMove={(e) => {
        const st = touchStartRef.current;
        if (!st || disabled || hud.gameOver) return;
        const t = e.touches[0];
        const dx = t.clientX - st.x;
        const dy = t.clientY - st.y;
        if (Math.abs(dx) > 26) {
          onAction(dx > 0 ? 'right' : 'left');
          st.x = t.clientX;
          st.moved = true;
        } else if (dy > 28) {
          onAction('down');
          st.y = t.clientY;
          st.moved = true;
        }
      }}
      onTouchEnd={() => {
        const st = touchStartRef.current;
        if (st && !st.moved && !disabled && !hud.gameOver) {
          onAction('rotate');
        }
        touchStartRef.current = null;
      }}
    >
      <canvas
        ref={canvasRef}
        width={cols * 26}
        height={rows * 26}
        className="block max-h-[50vh] sm:max-h-none w-auto h-auto"
      />
      <GameOverOverlay hud={hud} />
    </div>
  );
}
