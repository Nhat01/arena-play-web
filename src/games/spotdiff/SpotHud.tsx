import { Eye, Search } from 'lucide-react';

interface SpotHudProps {
  folderName: string;
  levelIdx: number;
  totalLevels: number;
  foundCount: number;
  targetInLevel: number;
  mistakes: number;
  maxMistakes: number;
}

/** Thanh HUD của Spot the Difference. */
export function SpotHud({
  folderName,
  levelIdx,
  totalLevels,
  foundCount,
  targetInLevel,
  mistakes,
  maxMistakes,
}: SpotHudProps) {
  return (
    <div className="w-full flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 px-3 py-2 text-xs shadow-lg">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
          <Search className="w-4 h-4 text-cyan-300" />
        </div>
        <div>
          <div className="text-[11px] text-slate-400 leading-tight">{folderName}</div>
          <div className="font-mono text-xs sm:text-sm font-extrabold text-white">
            Màn <span className="text-cyan-300">{Math.min(levelIdx + 1, totalLevels)}</span>/{totalLevels}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <span className="px-2 sm:px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-mono font-bold text-emerald-300 flex items-center gap-1">
          <Eye className="w-3.5 h-3.5" /> {foundCount}/{targetInLevel}
        </span>
        <span
          className={`px-2 sm:px-2.5 py-1 rounded-xl font-mono font-bold border ${
            mistakes >= maxMistakes - 1
              ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
              : 'bg-slate-950 border-slate-800 text-slate-300'
          }`}
        >
          Sai: {mistakes}/{maxMistakes}
        </span>
      </div>
    </div>
  );
}
