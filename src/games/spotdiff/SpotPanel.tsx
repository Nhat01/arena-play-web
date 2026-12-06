import type { PointerEvent } from 'react';
import type { DataLevelEntry, WrongPing } from './types';

interface SpotPanelProps {
  current: DataLevelEntry;
  modified: boolean;
  foundIndices: number[];
  wrongPing: WrongPing | null;
  onTap: (e: PointerEvent<SVGSVGElement>) => void;
}

/** Một khung ảnh (gốc hoặc đã chỉnh sửa) với các vòng tròn điểm khác biệt. */
export function SpotPanel({ current, modified, foundIndices, wrongPing, onTap }: SpotPanelProps) {
  const vw = current.width || 1200;
  const vh = current.height || 896;
  const imgSrc = `/spotdiff/${modified ? current.image_b : current.image_a}`;

  return (
    <div
      className={`relative rounded-xl sm:rounded-2xl overflow-hidden border-2 border-slate-700/80 bg-slate-950 shadow-2xl ${
        wrongPing ? 'animate-shake' : ''
      }`}
    >
      <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 z-10 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-sm border border-slate-700 text-[10px] sm:text-[11px] font-bold text-slate-200 pointer-events-none">
        {modified ? 'Ảnh B (Khác biệt)' : 'Ảnh A (Bản gốc)'}
      </div>

      <div className="relative w-full" style={{ aspectRatio: `${vw} / ${vh}` }}>
        <svg
          viewBox={`0 0 ${vw} ${vh}`}
          onPointerDown={onTap}
          className="w-full h-full block touch-manipulation cursor-crosshair select-none"
        >
          <image href={imgSrc} x="0" y="0" width={vw} height={vh} preserveAspectRatio="none" />

          {/* Khoanh vòng xanh đồng thời trên cả 2 ảnh */}
          {foundIndices.map((idx) => {
            const d = current.differences[idx];
            if (!d) return null;
            return (
              <g key={`${d.name}-${idx}`} className="pointer-events-none">
                <circle
                  cx={d.x}
                  cy={d.y}
                  r={Math.max(32, d.radius)}
                  fill="rgba(16,185,129,0.16)"
                  stroke="#34d399"
                  strokeWidth="8"
                />
              </g>
            );
          })}
        </svg>

        {wrongPing && (
          <div
            style={{ left: `${wrongPing.xPct}%`, top: `${wrongPing.yPct}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 border-rose-400 bg-rose-500/35 flex items-center justify-center text-white font-bold text-sm pointer-events-none"
          >
            ✕
          </div>
        )}
      </div>
    </div>
  );
}
