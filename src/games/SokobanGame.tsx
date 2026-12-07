import { RotateCcw, Sparkles } from 'lucide-react';
import { SokobanBoard } from './sokoban/SokobanBoard';
import { SokobanDpad } from './sokoban/SokobanDpad';
import { useSokoban } from './sokoban/useSokoban';
import type { SokobanGameProps } from './sokoban/types';

export function SokobanGame({ config, disabled, onScoreChange, onFinish }: SokobanGameProps) {
  const {
    levelIdx,
    totalLevels,
    state,
    boxesOnGoals,
    totalGoals,
    levelDone,
    wonAll,
    move,
    resetLevel,
  } = useSokoban({ config, disabled, onScoreChange, onFinish });

  return (
    <div className="flex flex-col items-center gap-4 p-3 sm:p-5 select-none">
      {/* Toolbar (đã bỏ nút Lùi) */}
      <div className="w-full max-w-[520px] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-semibold text-slate-200">
            Màn:{' '}
            <strong className="font-mono text-cyan-300">
              {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
            </strong>
          </span>
          <span className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-emerald-300">
            Thùng: {boxesOnGoals}/{totalGoals}
          </span>
        </div>

        <button
          type="button"
          disabled={disabled || levelDone}
          onClick={resetLevel}
          title="Chơi lại màn (phím R)"
          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Chơi lại màn
          <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
            R
          </kbd>
        </button>
      </div>

      <SokobanBoard state={state} move={move} />

      <SokobanDpad move={move} />

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Hoàn thành toàn bộ màn Sokoban!
        </div>
      )}
    </div>
  );
}
