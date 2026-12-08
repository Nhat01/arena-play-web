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

/** Thanh công cụ unboxed của Flow Free: màn chơi, số cặp, biến thể, xoay khối và xóa bảng. */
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
    <div className="w-full max-w-[500px] flex flex-wrap items-center justify-between gap-2.5 text-xs px-1">
      <div className="flex flex-wrap items-center gap-2 text-slate-300">
        <span className="font-semibold">
          Màn{' '}
          <strong className="font-mono text-cyan-300 tabular-nums">
            {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
          </strong>
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="font-mono font-bold text-emerald-300 tabular-nums">
          Cặp {connectedPairs}/{pairCount}
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="font-medium text-indigo-300">{variantLabel}</span>
      </div>

      <div className="flex items-center gap-2">
        {isCube && (
          <button
            type="button"
            disabled={disabled || levelDone}
            onClick={onRotateCube}
            title="Xoay khối lập phương"
            className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-indigo-300 font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 transition active:scale-95"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Xoay khối</span>
          </button>
        )}
        <button
          type="button"
          disabled={disabled || levelDone}
          onClick={onClear}
          title="Xóa bảng (phím R)"
          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-cyan-300 font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 transition active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Xóa bảng</span>
          <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
            R
          </kbd>
        </button>
      </div>
    </div>
  );
}
