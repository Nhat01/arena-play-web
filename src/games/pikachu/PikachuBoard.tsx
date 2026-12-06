import { PikachuSprite, PIKACHU_NAMES } from '../pikachuSprites';
import type { Beam, Point } from './types';

interface PikachuBoardProps {
  grid: number[][];
  rows: number;
  cols: number;
  selected: Point | null;
  beams: Beam[];
  disabled: boolean;
  onCellPress: (r: number, c: number) => void;
}

/** Bàn chơi Pikachu với lưới ô và tia nối phát sáng. */
export function PikachuBoard({ grid, rows, cols, selected, beams, disabled, onCellPress }: PikachuBoardProps) {
  const totalR = rows + 2;
  const totalC = cols + 2;

  return (
    <div className="w-full max-w-[760px] rounded-2xl bg-[#0e1726] border border-slate-700/70 shadow-2xl p-0.5 sm:p-2">
      <div className="relative w-full">
        {beams.length > 0 && (
          <svg
            viewBox={`0 0 ${totalC * 80} ${totalR * 100}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-30"
            preserveAspectRatio="none"
          >
            {beams.map((beam) => {
              const pts = beam.path.map((p) => `${p.c * 80 + 40},${p.r * 100 + 50}`).join(' ');
              return (
                <g key={beam.id}>
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.4"
                    points={pts}
                  />
                  <polyline
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pts}
                  />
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
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onCellPress(r, c);
                    }}
                    className={`w-full h-full rounded-[5px] sm:rounded-[7px] overflow-hidden touch-manipulation cursor-pointer bg-slate-800 border transition-transform duration-75 ${
                      isSel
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
    </div>
  );
}
