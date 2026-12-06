import { useRef } from 'react';
import { GemIcon } from './GemIcon';
import { ColumnsGameOver, ComboBanner } from './ColumnsHud';
import type { ActiveColumn, ColumnsAction } from './types';

interface ColumnsBoardProps {
  cols: number;
  rows: number;
  board: number[][];
  active: ActiveColumn | null;
  ghostRow: number;
  flashing: Set<string>;
  bannerText: string | null;
  gameOver: boolean;
  score: number;
  targetScore: number | null;
  disabled: boolean;
  onAct: (action: ColumnsAction) => void;
}

/** Khung bàn chơi Bejeweled 6x13 cùng điều khiển cảm ứng. */
export function ColumnsBoard({
  cols,
  rows,
  board,
  active,
  ghostRow,
  flashing,
  bannerText,
  gameOver,
  score,
  targetScore,
  disabled,
  onAct,
}: ColumnsBoardProps) {
  const touchRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  return (
    <div
      className="relative rounded-[20px] p-1.5 sm:p-2 touch-none shadow-[0_0_45px_rgba(37,99,235,0.35)]"
      style={{
        background: 'linear-gradient(155deg, #f59e0b 0%, #b45309 45%, #78350f 100%)',
      }}
      onTouchStart={(e) => {
        if (disabled || gameOver) return;
        const t = e.touches[0];
        touchRef.current = { x: t.clientX, y: t.clientY, moved: false };
      }}
      onTouchMove={(e) => {
        const st = touchRef.current;
        if (!st || disabled || gameOver) return;
        const t = e.touches[0];
        const dx = t.clientX - st.x;
        const dy = t.clientY - st.y;
        if (Math.abs(dx) > 26) {
          onAct(dx > 0 ? 'right' : 'left');
          st.x = t.clientX;
          st.moved = true;
        } else if (dy > 28) {
          onAct('down');
          st.y = t.clientY;
          st.moved = true;
        }
      }}
      onTouchEnd={() => {
        const st = touchRef.current;
        if (st && !st.moved && !disabled && !gameOver) {
          onAct('cycle');
        }
        touchRef.current = null;
      }}
    >
      <div className="relative rounded-[14px] bg-gradient-to-b from-[#0b193d] to-[#060d24] p-1 border border-amber-200/30">
        <div
          className="grid gap-[2px] w-[216px] sm:w-[264px]"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => {
              let val = board[r][c];
              let isActiveGem = false;
              let isGhostGem = false;

              if (active && active.col === c) {
                const offset = active.row - r;
                if (offset >= 0 && offset <= 2) {
                  val = active.gems[2 - offset];
                  isActiveGem = true;
                } else if (ghostRow >= 0) {
                  const gOff = ghostRow - r;
                  if (gOff >= 0 && gOff <= 2 && val === 0) {
                    val = active.gems[2 - gOff];
                    isGhostGem = true;
                  }
                }
              }

              const isFlash = flashing.has(`${r},${c}`);

              return (
                <div
                  key={`${r}-${c}`}
                  className={`aspect-square rounded-[5px] flex items-center justify-center ${
                    isActiveGem
                      ? 'bg-indigo-500/20 ring-1 ring-amber-300/60'
                      : 'bg-[#091330]/95 border border-blue-900/30'
                  }`}
                >
                  {val > 0 && (
                    <div className={`w-full h-full flex items-center justify-center ${isGhostGem ? 'opacity-25' : ''}`}>
                      <GemIcon kind={val} glowing={isFlash} />
                    </div>
                  )}
                </div>
              );
            }),
          )}
        </div>

        <ComboBanner text={bannerText} />
        <ColumnsGameOver gameOver={gameOver} score={score} targetScore={targetScore} />
      </div>
    </div>
  );
}
