import { RotateCcw, RotateCw } from 'lucide-react';

interface FlowToolbarProps {
  levelIdx: number;
  totalLevels: number;
  connectedPairs: number;
  pairCount: number;
  variantLabel: string;
  isCube: boolean;
  disabled: boolean;
  levelDone: boolean;
  onRotateCube: () => void;
  onClear: () => void;
}

/** Thanh công cụ của Flow Free: màn chơi, số cặp, xoay khối và xóa bảng. */
export function FlowToolbar({
  levelIdx,
  totalLevels,
  connectedPairs,
  pairCount,
  variantLabel,
  isCube,
  disabled,
  levelDone,
  onRotateCube,
  onClear,
}: FlowToolbarProps) {
  return (
    <div className="w-full max-w-[500px] flex flex-wrap items-center justify-between gap-2 text-xs rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 shadow-lg">
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 font-semibold text-slate-200">
          Màn{' '}
          <strong className="font-mono text-cyan-300">
            {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
          </strong>
        </span>
        <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-mono font-bold text-emerald-300">
          Cặp: {connectedPairs}/{pairCount}
        </span>
        <span className="px-2 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-indigo-300">
          {variantLabel}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        {isCube && (
          <button
            type="button"
            disabled={disabled || levelDone}
            onClick={onRotateCube}
            title="Xoay khối lập phương"
            className="px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40 transition active:scale-95"
          >
            <RotateCw className="w-3.5 h-3.5" /> Xoay khối
          </button>
        )}
        <button
          type="button"
          disabled={disabled || levelDone}
          onClick={onClear}
          title="Xóa bảng (phím R)"
          className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 transition active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Xóa bảng
          <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
            R
          </kbd>
        </button>
      </div>
    </div>
  );
}
