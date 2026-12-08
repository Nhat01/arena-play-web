import type { RefObject } from 'react';
import { Sparkles } from 'lucide-react';
import { DOT_COLORS } from './colors';
import type { Cell, PuzzleLevel } from './types';

interface ConnectDotsBoardProps {
  boardRef: RefObject<HTMLDivElement | null>;
  level: PuzzleLevel;
  levelIdx: number;
  paths: Record<number, Cell[]>;
  drawingColor: number | null;
  completedColors: Set<number>;
  justCompletedColor: number | null;
  targetHighlightCell: Cell | null;
  levelDone: boolean;
  wonAll: boolean;
  onPointerDown: (clientX: number, clientY: number) => void;
}

/** Bàn nối điểm với ống neon, điểm đích phát sáng và vòng sóng hoàn thành cặp. */
export function ConnectDotsBoard({
  boardRef,
  level,
  levelIdx,
  paths,
  drawingColor,
  completedColors,
  justCompletedColor,
  targetHighlightCell,
  levelDone,
  wonAll,
  onPointerDown,
}: ConnectDotsBoardProps) {
  return (
    <div
      ref={boardRef}
      onPointerDown={(e) => {
        e.preventDefault();
        onPointerDown(e.clientX, e.clientY);
      }}
      className="relative w-full max-w-[430px] aspect-square rounded-3xl bg-gradient-to-b from-[#0b1326] to-[#060a14] border-2 border-slate-700/80 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden touch-none cursor-crosshair"
    >
      {/* Grid cells */}
      <div
        className="w-full h-full grid gap-1"
        style={{
          gridTemplateColumns: `repeat(${level.size}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${level.size}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: level.size * level.size }, (_, idx) => {
          const r = Math.floor(idx / level.size);
          const c = idx % level.size;
          let cellTint: string | null = null;
          let cellComplete = false;
          for (const [kStr, arr] of Object.entries(paths)) {
            if (arr.some((p) => p[0] === r && p[1] === c)) {
              const k = Number(kStr);
              cellTint = DOT_COLORS[(k - 1) % DOT_COLORS.length].hex;
              cellComplete = completedColors.has(k);
              break;
            }
          }
          return (
            <div
              key={idx}
              className="rounded-lg sm:rounded-xl border transition-colors duration-150"
              style={{
                borderColor: cellComplete
                  ? `${cellTint}66`
                  : cellTint
                    ? `${cellTint}35`
                    : 'rgba(51,65,85,0.45)',
                backgroundColor: cellComplete
                  ? `${cellTint}26`
                  : cellTint
                    ? `${cellTint}15`
                    : 'rgba(15,23,42,0.72)',
                boxShadow: cellComplete
                  ? `inset 0 0 12px ${cellTint}2e`
                  : 'inset 0 2px 4px rgba(0,0,0,0.45)',
              }}
            />
          );
        })}
      </div>

      {/* SVG Neon Pipes + 3D Glowing Orbs */}
      <svg
        viewBox={`0 0 ${level.size * 100} ${level.size * 100}`}
        className="absolute inset-1.5 w-[calc(100%-12px)] h-[calc(100%-12px)] pointer-events-none"
      >
        <defs>
          {DOT_COLORS.map((col, idx) => (
            <radialGradient key={idx} id={`dot-grad-${idx}`} cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="28%" stopColor={col.light} />
              <stop offset="68%" stopColor={col.hex} />
              <stop offset="100%" stopColor="#090d16" stopOpacity="0.9" />
            </radialGradient>
          ))}
        </defs>

        {/* Pipes */}
        {level.pairs.map((pair) => {
          const arr = paths[pair.color];
          if (!arr || arr.length < 2) return null;
          const col = DOT_COLORS[(pair.color - 1) % DOT_COLORS.length];
          const isComplete = completedColors.has(pair.color);
          const isActive = drawingColor === pair.color;
          const pts = arr.map(([r, c]) => `${c * 100 + 50},${r * 100 + 50}`).join(' ');
          const tip = arr[arr.length - 1];
          return (
            <g key={`pipe-${pair.color}`}>
              <polyline
                points={pts}
                fill="none"
                stroke={col.glow}
                strokeWidth={isComplete ? 46 : 38}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={isComplete ? 0.72 : 0.45}
              />
              <polyline
                points={pts}
                fill="none"
                stroke={col.hex}
                strokeWidth="26"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={pts}
                fill="none"
                stroke={col.light}
                strokeWidth={isComplete ? 9 : 7}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={isComplete ? '16 14' : undefined}
                className={isComplete ? 'animate-pipe-flow' : undefined}
                opacity={isComplete ? 0.85 : 0.55}
              />
              {isActive && (
                <g>
                  <circle
                    cx={tip[1] * 100 + 50}
                    cy={tip[0] * 100 + 50}
                    r="26"
                    fill={col.light}
                    opacity="0.32"
                  />
                  <circle
                    cx={tip[1] * 100 + 50}
                    cy={tip[0] * 100 + 50}
                    r="13"
                    fill="#ffffff"
                    opacity="0.72"
                  />
                </g>
              )}
            </g>
          );
        })}

        {/* Endpoints - Handcrafted 3D Crystal Jewel Orbs */}
        {level.pairs.map((pair) => {
          const colIdx = (pair.color - 1) % DOT_COLORS.length;
          const col = DOT_COLORS[colIdx];
          const isComplete = completedColors.has(pair.color);
          const isJustCompleted = justCompletedColor === pair.color;
          const isDrawing = drawingColor === pair.color;
          return [pair.a, pair.b].map(([r, c], ei) => {
            const cx = c * 100 + 50;
            const cy = r * 100 + 50;
            const orbR = isDrawing ? 33 : 30;
            const isTargetPartner =
              targetHighlightCell !== null &&
              targetHighlightCell[0] === r &&
              targetHighlightCell[1] === c;
            return (
              <g key={`dot-${pair.color}-${ei}`}>
                {isJustCompleted && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={orbR + 8}
                    fill="none"
                    stroke={col.light}
                    strokeWidth="4"
                    className="animate-node-ring"
                  />
                )}
                {/* Outer halo & titanium socket */}
                <circle cx={cx} cy={cy} r={orbR + 9} fill={col.glow} opacity={isComplete ? 0.85 : 0.45} />
                <circle cx={cx} cy={cy} r={orbR + 4} fill="#090f1e" stroke="#475569" strokeWidth="2.5" />
                {(isComplete || isDrawing || isTargetPartner) && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={orbR + (isTargetPartner ? 15 : 11)}
                    fill="none"
                    stroke={isTargetPartner ? '#ffffff' : col.light}
                    strokeWidth={isTargetPartner ? '3.5' : '3'}
                    strokeDasharray={isComplete ? undefined : '8 6'}
                    opacity={isDrawing || isTargetPartner ? 0.92 : 0.6}
                  />
                )}
                {/* 3D Crystal sphere body */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={orbR}
                  fill={`url(#dot-grad-${colIdx})`}
                  stroke={isComplete ? '#ffffff' : col.light}
                  strokeWidth={isComplete ? 3.5 : 2}
                />
                {/* Bottom-right internal caustic reflection */}
                <path
                  d={`M ${cx - 10} ${cy + 16} A 20 20 0 0 0 ${cx + 18} ${cy - 4}`}
                  fill="none"
                  stroke={col.light}
                  strokeWidth="4"
                  strokeLinecap="round"
                  opacity="0.5"
                />
                {/* Inner glowing emblem or completion check */}
                {isComplete ? (
                  <path
                    d={`M ${cx - 10} ${cy + 2} L ${cx - 2} ${cy + 10} L ${cx + 12} ${cy - 8}`}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : (
                  <>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={orbR * 0.36}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                      opacity="0.65"
                    />
                    <circle cx={cx} cy={cy} r={orbR * 0.16} fill="#ffffff" opacity="0.85" />
                  </>
                )}
                {/* Top-left glossy curved specular shine */}
                <ellipse
                  cx={cx - 10}
                  cy={cy - 12}
                  rx="11"
                  ry="5.5"
                  fill="#ffffff"
                  opacity="0.72"
                  transform={`rotate(-32 ${cx - 10} ${cy - 12})`}
                />
                <circle cx={cx - 16} cy={cy - 4} r="2.6" fill="#ffffff" opacity="0.75" />
              </g>
            );
          });
        })}
      </svg>

      {levelDone && !wonAll && (
        <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center pointer-events-none animate-pop">
          <div className="px-4 py-2 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-2xl flex items-center gap-1.5 tabular-nums">
            <Sparkles className="w-4 h-4" /> Qua màn {levelIdx + 1}!
          </div>
        </div>
      )}
    </div>
  );
}
