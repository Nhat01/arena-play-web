import { Sparkles } from 'lucide-react';
import { SYMBOLS } from './symbols';
import type { DockTile } from './types';

interface TripleTileDockProps {
  dock: DockTile[];
  dockCapacity: number;
  flashKind: number | null;
}

/** Khay chờ 7 ô với hiệu ứng nháy khi ăn đủ bộ 3. */
export function TripleTileDock({ dock, dockCapacity, flashKind }: TripleTileDockProps) {
  const flashSym = flashKind != null ? SYMBOLS[flashKind] : null;

  return (
    <div
      className={`relative w-full max-w-[440px] rounded-2xl p-2 bg-gradient-to-b from-amber-950/85 to-stone-950 border-2 shadow-xl transition-colors ${
        flashSym
          ? 'border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.45)]'
          : dock.length >= 6
            ? 'border-rose-500/80 shadow-[0_0_22px_rgba(244,63,94,0.35)]'
            : 'border-amber-700/70'
      }`}
    >
      {flashSym && (
        <div className="absolute -top-6 left-1/2 px-3 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 shadow-lg pointer-events-none animate-float-badge z-30">
          <Sparkles className="w-3 h-3" /> +1 bộ {flashSym.emoji}
        </div>
      )}

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {Array.from({ length: dockCapacity }, (_, idx) => {
          const item = dock[idx];
          const sym = item ? SYMBOLS[item.kind] ?? SYMBOLS[0] : null;

          return (
            <div
              key={idx}
              className={`aspect-square rounded-xl flex items-center justify-center transition-all duration-150 ${
                item
                  ? 'bg-gradient-to-b from-[#fffef9] to-[#ece3d2] border border-amber-200 shadow-[0_3px_0_#c5bba9,0_4px_8px_rgba(0,0,0,0.4)]'
                  : 'bg-black/40 border border-amber-800/45 shadow-inner'
              }`}
            >
              {sym && item && (
                <div
                  key={item.id}
                  className="w-[82%] h-[82%] rounded-lg flex items-center justify-center animate-ball-spawn"
                  style={{
                    backgroundColor: sym.tint,
                  }}
                >
                  <span className="text-[clamp(1.05rem,4vw,1.6rem)] leading-none">{sym.emoji}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
