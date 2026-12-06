import { Flame } from 'lucide-react';

interface MemoryHudProps {
  matchedPairs: number;
  pairs: number;
  moves: number;
  mistakes: number;
  cols: number;
  rows: number;
  streak: number;
}

/** Thanh thông tin số cặp, lượt, lỗi, kích thước lưới và chuỗi ghép đúng. */
export function MemoryHud({ matchedPairs, pairs, moves, mistakes, cols, rows, streak }: MemoryHudProps) {
  return (
    <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 shadow-lg">
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 font-semibold text-slate-200">
          Cặp:{' '}
          <strong className="font-mono text-emerald-300">
            {matchedPairs}/{pairs}
          </strong>
        </span>
        <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-slate-300">
          Lượt: {moves}
        </span>
        <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-rose-300">
          Sai: {mistakes}
        </span>
        <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-indigo-300">
          {cols}×{rows}
        </span>
        {streak >= 2 && (
          <span className="px-2 py-1 rounded-xl bg-amber-500/15 border border-amber-400/40 font-mono font-bold text-amber-300 inline-flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" /> ×{streak}
          </span>
        )}
      </div>
      <span className="font-mono text-cyan-300 font-bold">Điểm: {matchedPairs}</span>
    </div>
  );
}
