import { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { BALL_STYLES } from './balls';
import { BallOrb } from './BallOrb';
import type { FlyingBall, Pos } from './types';

interface ColorLinesBoardProps {
  size: number;
  grid: number[][];
  selected: Pos | null;
  blockedCell: string | null;
  poppingKeys: Set<string>;
  spawnedKeys: Set<string>;
  spawnMap: Map<string, number>;
  previewPath: Pos[];
  previewColor: number;
  flyingBall: FlyingBall | null;
  scorePop: string | null;
  gameOver: boolean;
  score: number;
  targetScore: number | null;
  disabled: boolean;
  onCellHover: (cell: Pos | null) => void;
  onCellPress: (r: number, c: number) => void;
}

/** Bàn cờ Line 98 với xem trước đường đi, bi bay mượt 60fps và hiệu ứng nổ hàng. */
export function ColorLinesBoard({
  size,
  grid,
  selected,
  blockedCell,
  poppingKeys,
  spawnedKeys,
  spawnMap,
  previewPath,
  previewColor,
  flyingBall,
  scorePop,
  gameOver,
  score,
  targetScore,
  disabled,
  onCellHover,
  onCellPress,
}: ColorLinesBoardProps) {
  const previewSet = useMemo(() => {
    const m = new Map<string, boolean>();
    previewPath.forEach(([r, c], idx) => {
      m.set(`${r},${c}`, idx === previewPath.length - 1);
    });
    return m;
  }, [previewPath]);

  const previewPalette =
    previewColor > 0 ? BALL_STYLES[(previewColor - 1) % BALL_STYLES.length] : null;

  return (
    <div
      onMouseLeave={() => onCellHover(null)}
      className="relative w-full max-w-[460px] aspect-square rounded-2xl bg-[#0d1424] border-2 border-slate-700/80 p-1.5 sm:p-2 shadow-2xl"
    >
      <div className="relative w-full h-full">
        <div
          className="w-full h-full grid gap-[2px] sm:gap-[3px]"
          style={{
            gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
          }}
        >
          {grid.map((row, r) =>
            row.map((val, c) => {
              const key = `${r},${c}`;
              const isSel = selected?.[0] === r && selected?.[1] === c;
              const isBlocked = blockedCell === key;
              const isPopping = poppingKeys.has(key);
              const isSpawning = spawnedKeys.has(key);
              const previewSpawnColor = val === 0 ? spawnMap.get(key) : undefined;
              const isPathStep = val === 0 && previewSet.has(key);
              const isPathDest = isPathStep && previewSet.get(key) === true;

              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled || gameOver}
                  aria-label={`Ô ${r + 1},${c + 1}`}
                  onMouseEnter={() => onCellHover([r, c])}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onCellPress(r, c);
                  }}
                  className={`relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center touch-manipulation cursor-pointer transition-colors duration-150 ${
                    isBlocked
                      ? 'bg-rose-500/35 border border-rose-400 animate-shake'
                      : isSel
                        ? 'bg-cyan-500/25 border border-cyan-300 shadow-[inset_0_0_12px_rgba(34,211,238,0.4)]'
                        : isPathDest && previewPalette
                          ? 'bg-slate-800/90 border border-cyan-300/60'
                          : 'bg-gradient-to-b from-[#1e2943] to-[#131b2e] hover:from-[#263556] border border-slate-700/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.06)]'
                  }`}
                >
                  {/* Vòng nổ khi ăn hàng 5+ */}
                  {isPopping && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1 rounded-full border-2 border-white/80 animate-blast-ring z-10"
                    />
                  )}

                  {/* Dấu đường đi xem trước khi rê qua ô trống */}
                  {isPathStep && previewPalette && !previewSpawnColor && (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none rounded-full transition-transform duration-150 ${
                        isPathDest ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 ring-2 ring-white/40' : 'w-2 h-2'
                      }`}
                      style={{
                        backgroundColor: previewPalette.light,
                        opacity: isPathDest ? 0.85 : 0.45,
                      }}
                    />
                  )}

                  {val > 0 ? (
                    <BallOrb
                      color={val}
                      bouncing={isSel}
                      popping={isPopping}
                      spawning={isSpawning}
                    />
                  ) : previewSpawnColor ? (
                    <BallOrb color={previewSpawnColor} small />
                  ) : null}
                </button>
              );
            }),
          )}
        </div>

        {/* Floating 60fps gliding ball */}
        {flyingBall && (
          <div
            style={{
              left: `${(flyingBall.c / size) * 100}%`,
              top: `${(flyingBall.r / size) * 100}%`,
              width: `${100 / size}%`,
              height: `${100 / size}%`,
            }}
            className="absolute pointer-events-none flex items-center justify-center z-20 will-change-transform"
          >
            <BallOrb color={flyingBall.color} />
          </div>
        )}
      </div>

      {scorePop && (
        <div className="absolute top-6 left-1/2 px-3.5 py-1 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-mono font-extrabold text-sm tabular-nums shadow-[0_0_20px_rgba(52,211,153,0.75)] pointer-events-none animate-float-badge">
          {scorePop}
        </div>
      )}

      {gameOver && (
        <div className="absolute inset-0 rounded-2xl bg-slate-950/90 flex flex-col items-center justify-center p-4 text-center animate-pop">
          {targetScore != null && score >= targetScore ? (
            <>
              <Sparkles className="w-9 h-9 text-emerald-400 mb-2" />
              <div className="text-lg font-extrabold text-emerald-300">Hoàn thành Line 98!</div>
              <div className="text-xs text-slate-200 mt-1 tabular-nums">Đạt {score} điểm</div>
            </>
          ) : (
            <>
              <div className="text-xl font-extrabold text-rose-400">Hết ô trống!</div>
              <div className="text-xs text-slate-300 mt-1 tabular-nums">Điểm đạt được: {score}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
