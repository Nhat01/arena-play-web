import type { CSSProperties } from 'react';
import { PikachuSprite, PIKACHU_NAMES } from '../pikachuSprites';
import { computePathLength } from '../tier2Logic';
import type { Beam, Point, PoppingTile } from './types';

interface PikachuBoardProps {
  grid: number[][];
  rows: number;
  cols: number;
  selected: Point | null;
  mismatchPt: Point | null;
  beams: Beam[];
  poppingTiles: PoppingTile[];
  shuffleNotice: boolean;
  disabled: boolean;
  onCellPress: (r: number, c: number) => void;
}

/** Bàn chơi Pikachu với lưới ô, mảnh nổ không chặn click và tia sét nối vẽ dọc theo đường đi. */
export function PikachuBoard({
  grid,
  rows,
  cols,
  selected,
  mismatchPt,
  beams,
  poppingTiles,
  shuffleNotice,
  disabled,
  onCellPress,
}: PikachuBoardProps) {
  const totalR = rows + 2;
  const totalC = cols + 2;

  return (
    <div className="relative w-full max-w-[760px] rounded-2xl bg-[#0e1726] border border-slate-700/70 shadow-2xl p-0.5 sm:p-2">
      <div className="relative w-full">
        {/* Non-blocking vanishing ghosts of matched pairs (grid itself clears in 0ms) */}
        {poppingTiles.length > 0 && (
          <div className="absolute inset-0 pointer-events-none z-20">
            {poppingTiles.map((tile) => (
              <div
                key={tile.id}
                style={{
                  left: `${(tile.c / totalC) * 100}%`,
                  top: `${(tile.r / totalR) * 100}%`,
                  width: `${100 / totalC}%`,
                  height: `${100 / totalR}%`,
                }}
                className="absolute p-[1px] sm:p-[2px]"
              >
                <div className="w-full h-full rounded-[5px] sm:rounded-[7px] overflow-hidden bg-slate-800 border-2 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.75)] animate-pikachu-pop">
                  <PikachuSprite kind={tile.kind} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Animated draw-along lightning beams */}
        {beams.length > 0 && (
          <svg
            viewBox={`0 0 ${totalC * 80} ${totalR * 100}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-30"
            preserveAspectRatio="none"
          >
            {beams.map((beam) => {
              const pts = beam.path.map((p) => `${p.c * 80 + 40},${p.r * 100 + 50}`).join(' ');
              const beamLen = Math.max(80, computePathLength(beam.path, 80, 100));
              const startPt = beam.path[0];
              const endPt = beam.path[beam.path.length - 1];

              return (
                <g key={beam.id}>
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.45"
                    points={pts}
                    style={{ '--beam-len': beamLen } as CSSProperties}
                    className="animate-beam-draw"
                  />
                  <polyline
                    fill="none"
                    stroke="#fde047"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pts}
                    style={{ '--beam-len': beamLen } as CSSProperties}
                    className="animate-beam-draw"
                  />
                  {startPt && (
                    <circle
                      cx={startPt.c * 80 + 40}
                      cy={startPt.r * 100 + 50}
                      r="14"
                      fill="#fef08a"
                      opacity="0.85"
                    />
                  )}
                  {endPt && (
                    <circle
                      cx={endPt.c * 80 + 40}
                      cy={endPt.r * 100 + 50}
                      r="14"
                      fill="#fef08a"
                      opacity="0.85"
                    />
                  )}
                </g>
              );
            })}
          </svg>
        )}

        <div
          className="grid w-full"
          style={{
            gridTemplateColumns: `repeat(${totalC}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: totalR }, (_, r) =>
            Array.from({ length: totalC }, (_, c) => {
              const isBorder = r === 0 || r === totalR - 1 || c === 0 || c === totalC - 1;
              const val = isBorder ? 0 : (grid[r]?.[c] ?? 0);
              const isSel = selected?.r === r && selected?.c === c;
              const isMismatch = mismatchPt?.r === r && mismatchPt?.c === c;

              if (val === 0) {
                return <div key={`${r}-${c}`} className="aspect-[4/5]" />;
              }

              const title = PIKACHU_NAMES[(val - 1) % PIKACHU_NAMES.length];

              return (
                <div key={`${r}-${c}`} className="aspect-[4/5] p-[1px] sm:p-[2px]">
                  <button
                    type="button"
                    disabled={disabled}
                    title={title}
                    aria-label={title}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onCellPress(r, c);
                    }}
                    className={`w-full h-full rounded-[5px] sm:rounded-[7px] overflow-hidden touch-manipulation cursor-pointer bg-slate-800 border transition-transform duration-75 ${
                      isMismatch
                        ? 'animate-shake border-rose-400 ring-2 ring-rose-400/75 z-20 relative'
                        : isSel
                          ? 'border-amber-400 ring-2 ring-amber-400 scale-[0.93] brightness-110 z-20 relative shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                          : 'border-slate-700/80 hover:border-cyan-400/60 active:scale-95'
                    }`}
                  >
                    <PikachuSprite kind={val} />
                  </button>
                </div>
              );
            }),
          )}
        </div>
      </div>

      {shuffleNotice && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-cyan-500/90 text-slate-950 font-extrabold text-xs shadow-lg animate-pop z-40">
          Đã tự động đảo bảng!
        </div>
      )}
    </div>
  );
}
