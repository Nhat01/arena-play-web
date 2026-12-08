import { useRef } from 'react';
import { motion } from 'motion/react';
import { Check, Sparkles } from 'lucide-react';
import { isSokobanBoxDeadlocked } from '../tier1Logic';
import type { LevelState } from './types';
import type { SokobanBoxEntity, SokobanFacing } from './useSokoban';

interface SokobanBoardProps {
  levelIdx: number;
  state: LevelState;
  boxEntities: SokobanBoxEntity[];
  facing: SokobanFacing;
  pushSeq: number;
  bumpSeq: number;
  levelDone: boolean;
  move: (dr: number, dc: number) => void;
}

const FACING_ROTATION: Record<SokobanFacing, number> = {
  up: 180,
  right: -90,
  down: 0,
  left: 90,
};

/** Bàn Sokoban với chuyển động trượt mượt cho nhân vật và thùng gỗ. */
export function SokobanBoard({
  levelIdx,
  state,
  boxEntities,
  facing,
  pushSeq,
  bumpSeq,
  levelDone,
  move,
}: SokobanBoardProps) {
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  const cellWidthPct = 100 / Math.max(1, state.cols);
  const cellHeightPct = 100 / Math.max(1, state.rows);

  return (
    <div
      className={`w-full max-w-[440px] rounded-2xl bg-[#0b101d] border p-2 sm:p-3 shadow-2xl touch-none transition-colors ${
        levelDone ? 'border-emerald-400/70' : 'border-slate-800'
      }`}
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
      <div className="relative w-full">
        {/* Nền lưới tĩnh: tường, sàn, đích */}
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${state.cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: state.rows }, (_, r) =>
            Array.from({ length: state.cols }, (_, c) => {
              const key = `${r},${c}`;
              const isWall = state.walls[r][c];
              const isGoal = state.goals.has(key);

              return (
                <div key={key} className="aspect-square p-[1.5px]">
                  <div
                    className={`w-full h-full rounded-[5px] flex items-center justify-center relative ${
                      isWall
                        ? 'bg-gradient-to-b from-slate-600 to-slate-700 border border-slate-500/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                        : isGoal
                          ? 'bg-emerald-950/60 border border-emerald-500/45'
                          : 'bg-slate-900/75 border border-slate-800/40'
                    }`}
                  >
                    {isWall && (
                      <div className="w-[70%] h-[2px] bg-slate-500/35 rounded-full -translate-y-1" />
                    )}
                    {isGoal && (
                      <div className="w-3 h-3 rotate-45 rounded-[2px] border-2 border-emerald-400/80 bg-emerald-400/20 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                    )}
                  </div>
                </div>
              );
            }),
          )}
        </div>

        {/* Lớp thực thể trượt mượt bằng CSS transform */}
        <div className="absolute inset-0 pointer-events-none">
          {boxEntities.map((box) => {
            const onGoal = state.goals.has(`${box.r},${box.c}`);
            const deadlocked = isSokobanBoxDeadlocked(box.r, box.c, state.walls, state.goals);
            return (
              <motion.div
                key={`${levelIdx}-box-${box.id}`}
                initial={false}
                animate={{
                  x: `${box.c * 100}%`,
                  y: `${box.r * 100}%`,
                }}
                transition={{ duration: 0.11, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: `${cellWidthPct}%`,
                  height: `${cellHeightPct}%`,
                }}
                className="p-[4px] flex items-center justify-center"
              >
                <motion.div
                  animate={onGoal ? { scale: [1, 1.1, 1] } : { scale: 1 }}
                  transition={{ duration: 0.2 }}
                  className={`relative w-full h-full rounded-lg border-2 flex items-center justify-center shadow-lg transition-colors ${
                    onGoal
                      ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 border-emerald-200 text-slate-950 shadow-[0_0_14px_rgba(52,211,153,0.55)]'
                      : deadlocked
                        ? 'bg-gradient-to-b from-amber-700 to-rose-900 border-rose-400/80 text-rose-100'
                        : 'bg-gradient-to-b from-amber-500 to-amber-700 border-amber-300 text-amber-100'
                  }`}
                >
                  {onGoal ? (
                    <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" />
                  ) : (
                    <>
                      <svg
                        viewBox="0 0 24 24"
                        className="w-[70%] h-[70%] opacity-65"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <line x1="4" y1="4" x2="20" y2="20" />
                        <line x1="20" y1="4" x2="4" y2="20" />
                      </svg>
                      {deadlocked && (
                        <span
                          title="Thùng bị kẹt góc — nhấn R để chơi lại"
                          className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow"
                        >
                          !
                        </span>
                      )}
                    </>
                  )}
                </motion.div>
              </motion.div>
            );
          })}

          {/* Nhân vật đẩy thùng có hướng nhìn */}
          <motion.div
            key={`player-${levelIdx}`}
            initial={false}
            animate={{
              x: `${state.player.c * 100}%`,
              y: `${state.player.r * 100}%`,
            }}
            transition={{ duration: 0.1, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: `${cellWidthPct}%`,
              height: `${cellHeightPct}%`,
              zIndex: 20,
            }}
            className="p-[5px] flex items-center justify-center"
          >
            <motion.div
              key={`${pushSeq}-${bumpSeq}`}
              animate={{
                rotate: FACING_ROTATION[facing],
                scale: pushSeq > 0 ? [0.9, 1.06, 1] : bumpSeq > 0 ? [1, 0.88, 1] : 1,
              }}
              transition={{ duration: 0.14 }}
              className="w-full h-full rounded-full bg-gradient-to-br from-cyan-300 via-cyan-500 to-indigo-600 border-2 border-white shadow-[0_0_14px_rgba(34,211,238,0.65)] flex items-end justify-center pb-[18%]"
            >
              {/* Đôi mắt chỉ hướng di chuyển */}
              <div className="flex items-center gap-[18%]">
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-slate-950" />
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-slate-950" />
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Chớp sáng khi qua màn */}
        {levelDone && (
          <div className="absolute inset-0 z-30 bg-emerald-950/55 rounded-xl flex items-center justify-center pointer-events-none animate-pop">
            <div className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-xl">
              <Sparkles className="w-4 h-4" /> Qua màn!
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
