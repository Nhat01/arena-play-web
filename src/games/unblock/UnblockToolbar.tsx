import { RotateCcw } from 'lucide-react';

interface UnblockToolbarProps {
  levelIdx: number;
  totalLevels: number;
  moves: number;
  disabled: boolean;
  levelSolved: boolean;
  onRestart: () => void;
}

/** Thanh công cụ gọn của Unblock Me: màn chơi, số bước và nút chơi lại >= 40px. */
export function UnblockToolbar({
  levelIdx,
  totalLevels,
  moves,
  disabled,
  levelSolved,
  onRestart,
}: UnblockToolbarProps) {
  return (
    <div className="w-full max-w-[440px] flex items-center justify-between gap-2 px-1 text-xs tabular-nums">
      <div className="flex items-center gap-3">
        <span className="font-semibold text-slate-300">
          Màn:{' '}
          <strong className="font-mono text-sm text-cyan-300">
            {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
          </strong>
        </span>
        <span className="text-slate-600">·</span>
        <span className="font-mono text-slate-300">{moves} bước</span>
      </div>

      <button
        type="button"
        disabled={disabled || levelSolved}
        onClick={onRestart}
        title="Chơi lại màn (phím R)"
        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 active:scale-95 transition-transform"
      >
        <RotateCcw className="w-3.5 h-3.5" /> Chơi lại màn
        <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
          R
        </kbd>
      </button>
    </div>
  );
}
