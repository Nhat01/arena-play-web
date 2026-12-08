import type { RefObject } from 'react';
import { BridgeLayer } from './BridgeLayer';
import { DOT_COLORS } from './constants';
import { EndpointDots } from './EndpointDots';
import { ptsToAttr } from './geometry';
import type { BridgeOverSegment, Cell, CubeFaceGeom, FlowPuzzle, Point2D } from './types';

interface FlowBoardProps {
  level: FlowPuzzle;
  boardGeom: { width: number; height: number; faces: CubeFaceGeom[] };
  paths: Record<number, Cell[]>;
  cellTint: Map<string, number>;
  completedColors: Set<number>;
  drawingColor: number | null;
  justCompletedColor: number | null;
  targetHighlightKey: string | null;
  isCube: boolean;
  ballRad: number;
  bridgeOverSegments: BridgeOverSegment[];
  getCellCenter: (cell: Cell) => Point2D;
  boardRef: RefObject<SVGSVGElement | null>;
  onPointerDown: (clientX: number, clientY: number) => void;
}

/** Toàn bộ phần vẽ SVG của bàn Flow Free (lưới thường, khối 3D và cầu vượt). */
export function FlowBoard({
  level,
  boardGeom,
  paths,
  cellTint,
  completedColors,
  drawingColor,
  justCompletedColor,
  targetHighlightKey,
  isCube,
  ballRad,
  bridgeOverSegments,
  getCellCenter,
  boardRef,
  onPointerDown,
}: FlowBoardProps) {
  return (
    <>
      <style>{`
        @keyframes flowDash {
          to { stroke-dashoffset: -28; }
        }
        .flow-pipe-dash {
          animation: flowDash 0.9s linear infinite;
        }
        @keyframes flowBallPulse {
          0%, 100% { transform: scale(1); opacity: 0.22; }
          50% { transform: scale(1.16); opacity: 0.5; }
        }
        .flow-ball-pulse {
          transform-box: fill-box;
          transform-origin: center;
          animation: flowBallPulse 1.9s ease-in-out infinite;
        }
      `}</style>

      <svg
        ref={boardRef}
        viewBox={`0 0 ${boardGeom.width} ${boardGeom.height}`}
        className="block w-full touch-none cursor-crosshair select-none"
        style={{ aspectRatio: `${boardGeom.width} / ${boardGeom.height}` }}
        onPointerDown={(e) => {
          e.preventDefault();
          onPointerDown(e.clientX, e.clientY);
        }}
      >
        <defs>
          {DOT_COLORS.map((col, idx) => (
            <radialGradient key={idx} id={`flow-dot-${idx}`} cx="38%" cy="32%" r="78%">
              <stop offset="0%" stopColor={col.light} />
              <stop offset="42%" stopColor={col.hex} />
              <stop offset="100%" stopColor={col.dark} />
            </radialGradient>
          ))}
        </defs>

        {isCube ? (
          <g>
            {boardGeom.faces.map((fGeom) => {
              const faceShade =
                fGeom.slot === 0
                  ? 'rgba(30,41,59,0.55)'
                  : fGeom.slot === 1
                    ? 'rgba(15,23,42,0.85)'
                    : 'rgba(15,23,42,0.65)';
              return (
                <g key={fGeom.face}>
                  <polygon
                    points={ptsToAttr(fGeom.polygon)}
                    fill={faceShade}
                    stroke="rgba(148,163,184,0.45)"
                    strokeWidth={2}
                  />
                  {fGeom.cellPolys.map((poly, cIdx) => {
                    const r = Math.floor(cIdx / level.size);
                    const c = cIdx % level.size;
                    const k = `${fGeom.face}:${r},${c}`;
                    const tintColor = cellTint.get(k);
                    const tint = tintColor
                      ? DOT_COLORS[(tintColor - 1) % DOT_COLORS.length]
                      : null;
                    const complete = tintColor ? completedColors.has(tintColor) : false;
                    return (
                      <polygon
                        key={k}
                        points={ptsToAttr(poly)}
                        fill={tint ? `${tint.hex}${complete ? '38' : '1d'}` : 'rgba(15,23,42,0.55)'}
                        stroke={tint ? `${tint.hex}${complete ? '99' : '55'}` : 'rgba(71,85,105,0.45)'}
                        strokeWidth={1.5}
                      />
                    );
                  })}
                </g>
              );
            })}
          </g>
        ) : (
          <g>
            {/* Nền lưới vuông sắc nét kiểu Flow Free */}
            {Array.from({ length: level.size * level.size }, (_, idx) => {
              const r = Math.floor(idx / level.size);
              const c = idx % level.size;
              const x = c * 100;
              const y = r * 100;
              const tintColor = cellTint.get(`${r},${c}`);
              const tint = tintColor
                ? DOT_COLORS[(tintColor - 1) % DOT_COLORS.length]
                : null;
              const complete = tintColor ? completedColors.has(tintColor) : false;

              return (
                <rect
                  key={idx}
                  x={x}
                  y={y}
                  width={100}
                  height={100}
                  fill={tint ? `${tint.hex}${complete ? '2b' : '14'}` : '#070b14'}
                  stroke="rgba(71,85,105,0.55)"
                  strokeWidth={2}
                />
              );
            })}
          </g>
        )}

        {/* Lớp 1: Các đoạn đường đi BÊN DƯỚI cầu (hoặc các phần ngoài cầu) */}
        {level.pairs.map((pair) => {
          const arr = paths[pair.color];
          if (!arr || arr.length < 2) return null;
          const col = DOT_COLORS[(pair.color - 1) % DOT_COLORS.length];
          const complete = completedColors.has(pair.color);
          const isActive = drawingColor === pair.color;
          const pts = arr
            .map((cell) => {
              const pt = getCellCenter(cell);
              return `${pt.x},${pt.y}`;
            })
            .join(' ');
          const tipPt = getCellCenter(arr[arr.length - 1]);
          const pipeW = isCube ? Math.round(ballRad * 0.9) : 28;

          return (
            <g key={`pipe-${pair.color}`}>
              <polyline
                points={pts}
                fill="none"
                stroke={col.glow}
                strokeWidth={pipeW + 14}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={complete ? 0.6 : 0.25}
              />
              <polyline
                points={pts}
                fill="none"
                stroke={col.hex}
                strokeWidth={pipeW}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={pts}
                fill="none"
                stroke={col.light}
                strokeWidth={Math.max(3, pipeW * 0.25)}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={complete ? 0.9 : 0.45}
                strokeDasharray={complete ? '12 16' : undefined}
                className={complete ? 'flow-pipe-dash' : undefined}
              />
              {isActive && (
                <g>
                  <circle cx={tipPt.x} cy={tipPt.y} r={pipeW * 0.78} fill={col.light} opacity={0.34} />
                  <circle cx={tipPt.x} cy={tipPt.y} r={pipeW * 0.38} fill="#ffffff" opacity={0.8} />
                </g>
              )}
            </g>
          );
        })}

        <BridgeLayer level={level} bridgeOverSegments={bridgeOverSegments} />

        {/* Điểm đầu / cuối: bóng ngọc 3D */}
        <EndpointDots
          pairs={level.pairs}
          completedColors={completedColors}
          drawingColor={drawingColor}
          justCompletedColor={justCompletedColor}
          targetHighlightKey={targetHighlightKey}
          ballRad={ballRad}
          getCellCenter={getCellCenter}
        />
      </svg>
    </>
  );
}
