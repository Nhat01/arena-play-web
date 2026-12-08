import { Eye, Search, ZoomIn, ZoomOut } from 'lucide-react';

interface SpotHudProps {
  folderName: string;
  levelIdx: number;
  totalLevels: number;
  foundCount: number;
  targetInLevel: number;
  mistakes: number;
  maxMistakes: number;
  zoomed: boolean;
  onToggleZoom: () => void;
}

/** Thanh HUD gọn gàng của Spot the Difference với nút phóng to 2× đồng bộ. */
export function SpotHud({
  folderName,
  levelIdx,
  totalLevels,
  foundCount,
  targetInLevel,
  mistakes,
  maxMistakes,
  zoomed,
  onToggleZoom,
}: SpotHudProps) {
  return (
    <div className="w-full flex items-center justify-between gap-2 px-1 py-0.5 sm:py-1 text-xs tabular-nums">
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
          <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />
        </div>
        <div className="min-w-0">
          <div className="hidden sm:block text-[10px] uppercase tracking-wider text-slate-400 leading-tight truncate">
            {folderName}
          </div>
          <div className="font-mono text-xs sm:text-sm font-extrabold text-white whitespace-nowrap">
            Màn <span className="text-cyan-300">{Math.min(levelIdx + 1, totalLevels)}</span>/{totalLevels}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <span className="font-mono font-bold text-emerald-300 flex items-center gap-1">
          <Eye className="w-3.5 h-3.5" /> {foundCount}/{targetInLevel}
        </span>
        <span className="text-slate-600">·</span>
        <span
          className={`font-mono font-bold ${
            mistakes >= maxMistakes - 1 ? 'text-rose-400' : 'text-slate-300'
          }`}
        >
          Sai {mistakes}/{maxMistakes}
        </span>

        <button
          type="button"
          onClick={onToggleZoom}
          aria-pressed={zoomed}
          aria-label={zoomed ? 'Thu nhỏ về 1x' : 'Phóng to 2x để soi chi tiết'}
          className={`min-h-[34px] sm:min-h-[40px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl border font-semibold flex items-center gap-1.5 cursor-pointer transition-colors active:scale-95 ${
            zoomed
              ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
              : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-200'
          }`}
        >
          {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
          <span>{zoomed ? '2×' : '1×'}</span>
        </button>
      </div>
    </div>
  );
}
