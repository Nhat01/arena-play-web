import { useRef, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { motion } from 'motion/react';
import type { DataLevelEntry, WrongPing } from './types';

interface SpotPanelProps {
  current: DataLevelEntry;
  modified: boolean;
  foundIndices: number[];
  wrongPing: WrongPing | null;
  zoomed: boolean;
  scrollRef: RefObject<HTMLDivElement | null>;
  onSyncScroll: () => void;
  onTap: (e: PointerEvent<SVGSVGElement>) => void;
}

/** Một khung ảnh (gốc hoặc đã chỉnh sửa) với vòng tròn vẽ nét động & chế độ phóng to đồng bộ. */
export function SpotPanel({
  current,
  modified,
  foundIndices,
  wrongPing,
  zoomed,
  scrollRef,
  onSyncScroll,
  onTap,
}: SpotPanelProps) {
  const vw = current.width || 1200;
  const vh = current.height || 896;
  const imgSrc = `/spotdiff/${modified ? current.image_b : current.image_a}`;
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const mobileMaxWidthExpr = `min(100%, calc((100dvh - 205px) * ${(vw / (vh * 2)).toFixed(4)}))`;

  return (
    <div
      data-testid={modified ? 'spotdiff-panel-b' : 'spotdiff-panel-a'}
      style={{ '--spot-mobile-w': mobileMaxWidthExpr } as CSSProperties}
      className={`relative w-[var(--spot-mobile-w)] md:w-full mx-auto rounded-xl sm:rounded-2xl overflow-hidden border-2 bg-slate-950 shadow-2xl transition-colors duration-150 ${
        wrongPing ? 'border-rose-500/80 shadow-[0_0_24px_rgba(244,63,94,0.3)]' : 'border-slate-700/80'
      }`}
    >
      <div className="absolute top-1 left-1 sm:top-2 sm:left-2 z-20 px-1.5 sm:px-2 py-0.5 rounded-md bg-slate-950/85 border border-slate-700/80 text-[10px] sm:text-[11px] font-bold text-slate-200 pointer-events-none">
        {modified ? (
          <>
            Ảnh B <span className="hidden sm:inline">(Khác biệt)</span>
          </>
        ) : (
          <>
            Ảnh A <span className="hidden sm:inline">(Bản gốc)</span>
          </>
        )}
      </div>

      <div
        ref={scrollRef}
        onScroll={onSyncScroll}
        className={`relative w-full ${zoomed ? 'overflow-auto' : 'overflow-hidden'}`}
        style={{ aspectRatio: `${vw} / ${vh}` }}
      >
        <div
          className="relative transition-[width] duration-200 ease-out"
          style={{ width: zoomed ? '185%' : '100%' }}
        >
          <svg
            viewBox={`0 0 ${vw} ${vh}`}
            onPointerDown={(e) => {
              if (!zoomed) {
                onTap(e);
                return;
              }
              downPosRef.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={(e) => {
              if (!zoomed || !downPosRef.current) return;
              const dist = Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y);
              downPosRef.current = null;
              if (dist < 9) {
                onTap(e);
              }
            }}
            className="w-full h-auto block touch-pan-x touch-pan-y cursor-crosshair select-none"
          >
            <image href={imgSrc} x="0" y="0" width={vw} height={vh} preserveAspectRatio="none" />

            {/* Khoanh vòng xanh vẽ nét động đồng thời trên cả 2 ảnh */}
            {foundIndices.map((idx) => {
              const d = current.differences[idx];
              if (!d) return null;
              const radius = Math.max(32, d.radius);
              return (
                <g key={`${d.name}-${idx}`} className="pointer-events-none">
                  <circle
                    cx={d.x}
                    cy={d.y}
                    r={radius + 10}
                    fill="none"
                    stroke="rgba(52, 211, 153, 0.35)"
                    strokeWidth="4"
                  />
                  <circle
                    cx={d.x}
                    cy={d.y}
                    r={radius}
                    fill="rgba(16,185,129,0.16)"
                    stroke="#34d399"
                    strokeWidth="8"
                    strokeLinecap="round"
                    className="animate-spot-ring"
                  />
                </g>
              );
            })}
          </svg>

          {wrongPing && (
            <motion.div
              key={wrongPing.id}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              style={{ left: `${wrongPing.xPct}%`, top: `${wrongPing.yPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 border-rose-400 bg-rose-500/45 flex items-center justify-center text-white font-bold text-sm pointer-events-none shadow-[0_0_16px_rgba(244,63,94,0.75)]"
            >
              ✕
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
