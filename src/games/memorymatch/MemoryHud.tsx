import { Flame } from 'lucide-react';
import { motion } from 'motion/react';

interface MemoryHudProps {
  matchedPairs: number;
  pairs: number;
  moves: number;
  mistakes: number;
  cols: number;
  rows: number;
  streak: number;
}

/** Thanh thông tin gọn gàng cho Memory Match với số liệu tabular-nums và chuỗi ghép đúng. */
export function MemoryHud({ matchedPairs, pairs, moves, mistakes, cols, rows, streak }: MemoryHudProps) {
  const pct = pairs > 0 ? Math.round((matchedPairs / pairs) * 100) : 0;

  return (
    <div className="w-full space-y-1.5 px-0.5 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-slate-300">
            Cặp:{' '}
            <strong className="font-mono text-sm text-emerald-300">
              {matchedPairs}/{pairs}
            </strong>
          </span>
          <span className="text-slate-600">·</span>
          <span className="font-mono text-slate-300">Lượt {moves}</span>
          <span className="text-slate-600">·</span>
          <span className={`font-mono ${mistakes > 0 ? 'text-rose-300' : 'text-slate-400'}`}>
            Sai {mistakes}
          </span>
          <span className="text-slate-500 font-mono hidden sm:inline">
            ({cols}×{rows})
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {streak >= 2 && (
            <motion.span
              key={streak}
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.16 }}
              className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 font-mono font-extrabold text-amber-300 inline-flex items-center gap-1"
            >
              <Flame className="w-3.5 h-3.5" /> ×{streak}
            </motion.span>
          )}
          <span className="font-mono text-cyan-300 font-bold">{pct}%</span>
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
        <div
          className="h-full bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400 transition-all duration-200 rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
