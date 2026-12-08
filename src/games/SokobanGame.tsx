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
    boxEntities,
    facing,
    steps,
    pushSeq,
    bumpSeq,
    boxesOnGoals,
    totalGoals,
    levelDone,
    wonAll,
    move,
    resetLevel,
  } = useSokoban({ config, disabled, onScoreChange, onFinish });

  return (
    <div
      data-testid="sokoban-game"
      className="flex flex-col items-center gap-3.5 p-3 sm:p-5 select-none"
    >
      {/* Thanh thông tin gọn gàng không lạm dụng pill */}
      <div className="w-full max-w-[440px] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-300 font-semibold">
          <span>
            Màn{' '}
            <strong className="font-mono tabular-nums text-cyan-300">
              {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono tabular-nums text-emerald-300">
            Thùng {boxesOnGoals}/{totalGoals}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono tabular-nums text-slate-400">{steps} bước</span>
        </div>

        <button
          type="button"
          disabled={disabled || levelDone}
          onClick={resetLevel}
          title="Chơi lại màn (phím R)"
          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Chơi lại
          <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
            R
          </kbd>
        </button>
      </div>

      <SokobanBoard
        levelIdx={levelIdx}
        state={state}
        boxEntities={boxEntities}
        facing={facing}
        pushSeq={pushSeq}
        bumpSeq={bumpSeq}
        levelDone={levelDone}
        move={move}
      />

      <SokobanDpad move={move} />

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Hoàn thành toàn bộ màn Sokoban!
        </div>
      )}
    </div>
  );
}
