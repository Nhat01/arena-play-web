import { CheckCircle2, XCircle } from 'lucide-react';
import { SYMBOLS } from './symbols';
import { TileArt } from './TileArt';
import type { BoardTile } from './types';

interface TripleTileBoardProps {
  sortedBoard: BoardTile[];
  blockedSet: Set<number>;
  disabled: boolean;
  gameOver: 'won' | 'lost' | null;
  clearedTriplets: number;
  totalTriplets: number;
  registerTileRef: (id: number, el: HTMLButtonElement | null) => void;
  onTilePick: (tileId: number) => void;
}

/** Bàn cờ xếp lớp 3D với các ô vector sắc nét nhiều tầng. */
export function TripleTileBoard({
  sortedBoard,
  blockedSet,
  disabled,
  gameOver,
  clearedTriplets,
  totalTriplets,
  registerTileRef,
  onTilePick,
}: TripleTileBoardProps) {
  const pctLeft = (x: number) => `${(x / 6) * 100}%`;
  const pctTop = (y: number, z: number) => `calc(${(y / 5) * 100}% - ${z * 4}px)`;

  return (
    <div
      className="relative w-full aspect-[6/5] max-w-[440px] rounded-2xl p-2 sm:p-3 bg-gradient-to-b from-[#132c25]/85 via-[#0d201b]/75 to-transparent overflow-visible"
      style={{
        backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(167,243,208,0.16) 1px, transparent 0)',
        backgroundSize: '18px 18px',
      }}
    >
      <div className="relative w-full h-full">
        {sortedBoard.map((tile) => {
          const sym = SYMBOLS[tile.kind] ?? SYMBOLS[0];
          const blocked = blockedSet.has(tile.id);
          return (
            <button
              key={tile.id}
              ref={(el) => registerTileRef(tile.id, el)}
              type="button"
              disabled={blocked || disabled || !!gameOver}
              onPointerDown={(e) => {
                if (blocked || disabled || gameOver) return;
                e.preventDefault();
                onTilePick(tile.id);
              }}
              aria-label={sym.label}
              style={{
                left: pctLeft(tile.x),
                top: pctTop(tile.y, tile.z),
                width: '15.6%',
                height: '18.6%',
                zIndex: 10 + tile.z * 10 + Math.round(tile.y),
                boxShadow: blocked
                  ? '0 4px 0 #334155, 0 8px 12px rgba(0,0,0,0.55)'
                  : '0 5px 0 #c5bba9, 0 9px 18px rgba(0,0,0,0.6), inset 0 1px 0 #ffffff',
              }}
              className={`absolute rounded-xl flex flex-col items-center justify-center touch-manipulation border transition-transform duration-100 ${
                blocked
                  ? 'bg-gradient-to-b from-slate-600 to-slate-700 border-slate-500/70 cursor-not-allowed brightness-[0.5] saturate-[0.65]'
                  : 'bg-gradient-to-b from-[#fffef9] via-[#fbf6ec] to-[#ece3d2] border-amber-100/90 hover:-translate-y-0.5 hover:brightness-105 active:scale-95 active:translate-y-0.5 cursor-pointer'
              }`}
            >
              <div
                className="w-[82%] h-[80%] rounded-lg flex items-center justify-center relative overflow-hidden pointer-events-none"
                style={{
                  backgroundColor: blocked ? 'rgba(15,23,42,0.28)' : sym.tint,
                }}
              >
                {!blocked && (
                  <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/55 to-transparent" />
                )}
                <TileArt kind={tile.kind} className="w-[78%] h-[78%] relative z-10 drop-shadow-sm" />
              </div>
            </button>
          );
        })}

        {gameOver && (
          <div className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center gap-2 p-4 text-center rounded-2xl animate-pop">
            {gameOver === 'won' ? (
              <>
                <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                <div className="text-xl font-black text-emerald-300">Hoàn thành xuất sắc!</div>
                <div className="text-xs text-slate-300">
                  Bạn đã dọn sạch {clearedTriplets} bộ 3 ô trên bàn cờ.
                </div>
              </>
            ) : (
              <>
                <XCircle className="w-12 h-12 text-rose-400" />
                <div className="text-xl font-black text-rose-300">Khay chờ bị đầy!</div>
                <div className="text-xs text-slate-300">
                  Điểm của bạn: <span className="font-bold text-white">{clearedTriplets}</span>/{totalTriplets} bộ.
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
