import { RotateCcw } from 'lucide-react';

interface UnblockToolbarProps {
  levelIdx: number;
  totalLevels: number;
  moves: number;
  disabled: boolean;
  levelSolved: boolean;
  onRestart: () => void;
}

/** Thanh công cụ hiển thị màn chơi, số bước và nút chơi lại. */
export function UnblockToolbar({
  levelIdx,
  totalLevels,
  moves,
  disabled,
  levelSolved,
  onRestart,
}: UnblockToolbarProps) {
  return (
    <div className="w-full max-w-[440px] flex items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-semibold text-slate-200">
          Màn:{' '}
          <strong className="font-mono text-cyan-300">
            {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
          </strong>
        </span>
        <span className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-slate-400">
          {moves} bước
        </span>
      </div>

      <button
        type="button"
        disabled={disabled || levelSolved}
        onClick={onRestart}
        title="Chơi lại màn (phím R)"
        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
      >
        <RotateCcw className="w-3.5 h-3.5" /> Chơi lại màn
        <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
          R
        </kbd>
      </button>
    </div>
  );
}
