import { ArrowRight } from 'lucide-react';
import type { RefObject } from 'react';
import { getBounds } from './levels';
import type { BlockItem, UnblockDrag } from './types';

interface UnblockBoardProps {
  boardRef: RefObject<HTMLDivElement | null>;
  blocks: BlockItem[];
  drag: UnblockDrag | null;
  disabled: boolean;
  levelSolved: boolean;
  onDragStart: (drag: UnblockDrag) => void;
}

/** Bàn gỗ 6x6 với các khối trượt và cửa thoát bên phải. */
export function UnblockBoard({ boardRef, blocks, drag, disabled, levelSolved, onDragStart }: UnblockBoardProps) {
  return (
    <div className="relative w-full max-w-[400px] pr-5">
      <div
        ref={boardRef}
        className="relative w-full aspect-square rounded-[20px] p-1.5 touch-none shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
        style={{
          background: 'linear-gradient(145deg, #6e3b1b 0%, #4a240e 55%, #311607 100%)',
          boxShadow:
            '0 18px 40px rgba(0,0,0,0.7), inset 0 2px 2px rgba(255,215,170,0.35), inset 0 -4px 6px rgba(20,8,2,0.8)',
        }}
      >
        {/* Inner Recessed Wood Well */}
        <div
          className="relative w-full h-full rounded-[13px] overflow-visible"
          style={{
            background: 'linear-gradient(180deg, #24130a 0%, #1c0e07 100%)',
            boxShadow: 'inset 0 6px 14px rgba(0,0,0,0.85), inset 0 0 0 2px rgba(90,48,22,0.7)',
          }}
        >
          {/* Exit Gate Cutout on row 2 (top: 33.33% .. 50%) */}
          <div
            className="absolute -right-[22px] w-[26px] rounded-r-xl flex items-center justify-center z-20"
            style={{
              top: '33.333%',
              height: '16.666%',
              background: 'linear-gradient(90deg, #1c0e07 0%, #3b2010 45%, #10b98133 100%)',
              boxShadow: 'inset 0 3px 5px rgba(0,0,0,0.7), 0 0 12px rgba(52,211,153,0.25)',
              borderTop: '2px solid #784220',
              borderBottom: '2px solid #784220',
              borderRight: '2px dashed rgba(52,211,153,0.7)',
            }}
          >
            <ArrowRight className="w-4 h-4 text-emerald-300 animate-pulse" />
          </div>

          {/* Subtle 6x6 Recessed Plank Tiles */}
          <div className="absolute inset-1.5 grid grid-cols-6 grid-rows-6 gap-1 pointer-events-none">
            {Array.from({ length: 36 }, (_, i) => (
              <div
                key={i}
                className="rounded-md"
                style={{
                  background: 'linear-gradient(145deg, #2b180e 0%, #211109 100%)',
                  boxShadow: 'inset 0 1px 1px rgba(255,200,140,0.04), inset 0 -1px 2px rgba(0,0,0,0.6)',
                }}
              />
            ))}
          </div>

          {/* Sliding 3D Wood Blocks */}
          <div className="absolute inset-1.5">
            {blocks.map((b, idx) => {
              const isDragging = drag?.idx === idx;
              const r = isDragging && b.dir === 'v' ? drag.curPos : b.r;
              const c = isDragging && b.dir === 'h' ? drag.curPos : b.c;
              const topPct = (r / 6) * 100;
              const leftPct = (c / 6) * 100;
              const widthPct = ((b.dir === 'h' ? b.len : 1) / 6) * 100;
              const heightPct = ((b.dir === 'v' ? b.len : 1) / 6) * 100;

              // Wood grain SVG pattern inline
              const grainSvg = b.isTarget
                ? encodeURIComponent(
                    `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><path d="M0 10 Q20 6 40 10 T80 10 M0 24 Q25 28 50 23 T80 25 M0 35 Q20 32 45 36 T80 34" fill="none" stroke="rgba(90,10,10,0.22)" stroke-width="1.5"/></svg>`,
                  )
                : b.dir === 'h'
                  ? encodeURIComponent(
                      `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="40"><path d="M0 8 Q25 4 50 9 T90 8 M0 19 Q30 23 60 18 T90 20 M0 31 Q22 27 48 32 T90 30" fill="none" stroke="rgba(92,42,8,0.22)" stroke-width="1.4"/></svg>`,
                    )
                  : encodeURIComponent(
                      `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="90"><path d="M8 0 Q4 25 9 50 T8 90 M19 0 Q23 30 18 60 T20 90 M31 0 Q27 22 32 48 T30 90" fill="none" stroke="rgba(92,42,8,0.22)" stroke-width="1.4"/></svg>`,
                    );

              return (
                <div
                  key={b.id}
                  onPointerDown={(e) => {
                    if (disabled || levelSolved) return;
                    e.preventDefault();
                    const rect = boardRef.current?.getBoundingClientRect();
                    const cellPx = rect ? rect.width / 6 : 60;
                    const { min, max } = getBounds(blocks, idx);
                    const startPos = b.dir === 'h' ? b.c : b.r;
                    onDragStart({
                      idx,
                      startClient: b.dir === 'h' ? e.clientX : e.clientY,
                      startPos,
                      curPos: startPos,
                      min,
                      max,
                      cellPx,
                    });
                  }}
                  style={{
                    top: `${topPct}%`,
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    height: `${heightPct}%`,
                    transition: isDragging ? 'none' : 'top 110ms ease-out, left 110ms ease-out',
                  }}
                  className={`absolute p-[3px] touch-none cursor-grab active:cursor-grabbing ${
                    isDragging ? 'z-30' : 'z-10'
                  }`}
                >
                  <div
                    className={`relative w-full h-full rounded-[10px] flex items-center justify-center overflow-hidden transition-transform ${
                      isDragging ? 'scale-[1.03]' : ''
                    }`}
                    style={{
                      backgroundImage: b.isTarget
                        ? `url("data:image/svg+xml,${grainSvg}"), linear-gradient(155deg, #f87171 0%, #dc2626 42%, #991b1b 100%)`
                        : b.len === 3
                          ? `url("data:image/svg+xml,${grainSvg}"), linear-gradient(155deg, #d89b56 0%, #ad692b 48%, #7c4213 100%)`
                          : `url("data:image/svg+xml,${grainSvg}"), linear-gradient(155deg, #ebb876 0%, #c68341 48%, #93541d 100%)`,
                      boxShadow: isDragging
                        ? '0 10px 22px rgba(0,0,0,0.75), inset 0 2px 2px rgba(255,245,225,0.65), inset 0 -3px 3px rgba(45,18,4,0.7), 0 0 0 2px rgba(34,211,238,0.85)'
                        : '0 4px 8px rgba(0,0,0,0.6), inset 0 2px 1px rgba(255,245,225,0.5), inset 0 -3px 3px rgba(45,18,4,0.65), inset 0 0 0 1px rgba(60,25,6,0.65)',
                    }}
                  >
                    {/* Nổi bật đường ranh khắc gỗ nhẹ ở hai đầu thanh gỗ */}
                    <div
                      className="absolute inset-[3px] rounded-[7px] pointer-events-none"
                      style={{
                        border: b.isTarget
                          ? '1px solid rgba(254,202,202,0.28)'
                          : '1px solid rgba(255,235,200,0.22)',
                      }}
                    />

                    {b.isTarget ? (
                      <div className="flex items-center gap-1.5 text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                        <span className="w-2 h-2 rounded-full bg-amber-200/80" />
                        <ArrowRight className="w-5 h-5 stroke-[2.8]" />
                      </div>
                    ) : (
                      <div
                        className={`flex ${b.dir === 'h' ? 'flex-row gap-1' : 'flex-col gap-1'} opacity-30 pointer-events-none`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#3a1a06] shadow-[0_1px_0_rgba(255,220,175,0.45)]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#3a1a06] shadow-[0_1px_0_rgba(255,220,175,0.45)]" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
