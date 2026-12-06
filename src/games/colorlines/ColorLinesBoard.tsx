import { Sparkles } from 'lucide-react';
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
  flyingBall: FlyingBall | null;
  scorePop: string | null;
  gameOver: boolean;
  score: number;
  targetScore: number | null;
  disabled: boolean;
  onCellPress: (r: number, c: number) => void;
}

/** Bàn cờ Line 98 với hiệu ứng bi bay và nổ. */
export function ColorLinesBoard({
  size,
  grid,
  selected,
  blockedCell,
  poppingKeys,
  spawnedKeys,
  spawnMap,
  flyingBall,
  scorePop,
  gameOver,
  score,
  targetScore,
  disabled,
  onCellPress,
}: ColorLinesBoardProps) {
  return (
    <div className="relative w-full max-w-[460px] aspect-square rounded-2xl bg-[#0d1424] border-2 border-slate-700/80 p-1.5 sm:p-2 shadow-2xl">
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
              const previewColor = val === 0 ? spawnMap.get(key) : undefined;

              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled || gameOver}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onCellPress(r, c);
                  }}
                  className={`w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center touch-manipulation cursor-pointer transition-colors duration-150 ${
                    isBlocked
                      ? 'bg-rose-500/35 border border-rose-400 animate-shake'
                      : isSel
                        ? 'bg-cyan-500/25 border border-cyan-300 shadow-[inset_0_0_12px_rgba(34,211,238,0.4)]'
                        : 'bg-gradient-to-b from-[#1e2943] to-[#131b2e] hover:from-[#263556] border border-slate-700/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.06)]'
                  }`}
                >
                  {val > 0 ? (
                    <BallOrb
                      color={val}
                      bouncing={isSel}
                      popping={isPopping}
                      spawning={isSpawning}
                    />
                  ) : previewColor ? (
                    <BallOrb color={previewColor} small />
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
        <div className="absolute top-6 left-1/2 px-3.5 py-1 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-mono font-extrabold text-sm shadow-[0_0_20px_rgba(52,211,153,0.75)] pointer-events-none animate-float-badge">
          {scorePop}
        </div>
      )}

      {gameOver && (
        <div className="absolute inset-0 rounded-2xl bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
          {targetScore != null && score >= targetScore ? (
            <>
              <Sparkles className="w-9 h-9 text-emerald-400 mb-2" />
              <div className="text-lg font-extrabold text-emerald-300">HOÀN THÀNH LINE 98!</div>
              <div className="text-xs text-slate-200 mt-1">Đạt {score} điểm</div>
            </>
          ) : (
            <>
              <div className="text-xl font-extrabold text-rose-400">HẾT Ô TRỐNG!</div>
              <div className="text-xs text-slate-300 mt-1">Điểm đạt được: {score}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
