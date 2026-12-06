import { Layers } from 'lucide-react';

interface TripleTileHudProps {
  clearedTriplets: number;
  totalTriplets: number;
  remainingTiles: number;
  pct: number;
  dockLength: number;
  dockCapacity: number;
}

/** Thanh HUD hiển thị số bộ đã ăn, tiến độ và sức chứa khay chờ. */
export function TripleTileHud({
  clearedTriplets,
  totalTriplets,
  remainingTiles,
  pct,
  dockLength,
  dockCapacity,
}: TripleTileHudProps) {
  return (
    <div className="w-full flex items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-2xl px-3.5 py-2 shadow-md">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500/20 to-emerald-500/20 border border-amber-400/30 flex items-center justify-center">
          <Layers className="w-4 h-4 text-amber-300" />
        </div>
        <div>
          <div className="text-[11px] text-slate-400 font-medium">Bộ 3 đã ăn</div>
          <div className="text-base font-extrabold text-white leading-tight tabular-nums">
            {clearedTriplets} <span className="text-slate-500 text-xs font-semibold">/ {totalTriplets}</span>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-[165px] mx-1">
        <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1 font-medium">
          <span>Còn {remainingTiles} ô</span>
          <span className="text-emerald-300 font-bold">{pct}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="text-right">
        <div className="text-[11px] text-slate-400 font-medium">Khay chờ</div>
        <div
          className={`text-sm font-extrabold tabular-nums ${
            dockLength >= 6 ? 'text-rose-400 animate-pulse' : dockLength >= 4 ? 'text-amber-300' : 'text-emerald-300'
          }`}
        >
          {dockLength}/{dockCapacity}
        </div>
      </div>
    </div>
  );
}
