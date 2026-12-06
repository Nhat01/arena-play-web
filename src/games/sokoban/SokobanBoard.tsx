import { useRef } from 'react';
import { Check } from 'lucide-react';
import type { LevelState } from './types';

interface SokobanBoardProps {
  state: LevelState;
  move: (dr: number, dc: number) => void;
}

/** Bàn Sokoban kèm thao tác vuốt trên mobile. */
export function SokobanBoard({ state, move }: SokobanBoardProps) {
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  return (
    <div
      className="w-full max-w-[440px] rounded-2xl bg-[#0b101d] border border-slate-800 p-2 sm:p-3 shadow-2xl touch-none"
      onTouchStart={(e) => {
        const t = e.touches[0];
        touchRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const st = touchRef.current;
        if (!st) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - st.x;
        const dy = t.clientY - st.y;
        touchRef.current = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
        if (Math.abs(dx) > Math.abs(dy)) move(0, dx > 0 ? 1 : -1);
        else move(dy > 0 ? 1 : -1, 0);
      }}
    >
      <div
        className="grid gap-[2px]"
        style={{ gridTemplateColumns: `repeat(${state.cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: state.rows }, (_, r) =>
          Array.from({ length: state.cols }, (_, c) => {
            const key = `${r},${c}`;
            const isWall = state.walls[r][c];
            const isGoal = state.goals.has(key);
            const isBox = state.boxes.has(key);
            const isPlayer = state.player.r === r && state.player.c === c;

            return (
              <div
                key={key}
                className={`aspect-square rounded-[5px] flex items-center justify-center relative ${
                  isWall
                    ? 'bg-slate-700 border border-slate-600/80 shadow-inner'
                    : isGoal
                      ? 'bg-emerald-950/60 border border-emerald-500/35'
                      : 'bg-slate-900/70'
                }`}
              >
                {isGoal && !isBox && !isPlayer && (
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400/70 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                )}

                {isBox && (
                  <div
                    className={`w-[84%] h-[84%] rounded-md border-2 flex items-center justify-center shadow ${
                      isGoal
                        ? 'bg-emerald-500/90 border-emerald-200 text-slate-950'
                        : 'bg-amber-600 border-amber-400 text-amber-100'
                    }`}
                  >
                    {isGoal ? (
                      <Check className="w-4 h-4 stroke-[3]" />
                    ) : (
                      <div className="w-3 h-3 border border-amber-300/60 rounded-xs" />
                    )}
                  </div>
                )}

                {isPlayer && (
                  <div className="w-[74%] h-[74%] rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 border-2 border-white shadow-[0_0_12px_rgba(34,211,238,0.65)]" />
                )}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}
