import { RotateCcw } from 'lucide-react';

interface ConnectDotsToolbarProps {
  levelIdx: number;
  totalLevels: number;
  connectedPairs: number;
  pairCount: number;
  coveragePct: number;
  disabled: boolean;
  levelDone: boolean;
  onClear: () => void;
}

/** Thanh công cụ unboxed hiển thị màn chơi, số cặp đã nối, độ phủ lưới và nút xóa bảng. */
export function ConnectDotsToolbar({
  levelIdx,
  totalLevels,
  connectedPairs,
  pairCount,
  coveragePct,
  disabled,
  levelDone,
  onClear,
}: ConnectDotsToolbarProps) {
  return (
    <div className="w-full max-w-[430px] flex flex-wrap items-center justify-between gap-2.5 text-xs px-1">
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
        <span className="font-mono text-slate-400 tabular-nums">{coveragePct}% lưới</span>
      </div>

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
  );
}
