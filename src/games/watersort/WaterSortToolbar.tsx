import { RotateCcw } from 'lucide-react';

interface WaterSortToolbarProps {
  solvedCount: number;
  colors: number;
  pct: number;
  moves: number;
  disabled: boolean;
  onReset: () => void;
}

/** Thanh tiến độ và nút chơi lại. */
export function WaterSortToolbar({ solvedCount, colors, pct, moves, disabled, onReset }: WaterSortToolbarProps) {
  return (
    <div className="w-full max-w-[700px] flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold">
          Hoàn thành:{' '}
          <strong className="font-mono text-emerald-300">
            {solvedCount}/{colors}
          </strong>{' '}
          ống ({pct}%)
        </span>
        <span className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-slate-400">
          {moves} bước
        </span>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={onReset}
        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
      >
        <RotateCcw className="w-3.5 h-3.5" /> Chơi lại
      </button>
    </div>
  );
}
