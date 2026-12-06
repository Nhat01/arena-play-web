import { Check } from 'lucide-react';
import { LIQUID_PALETTE } from './palette';
import type { Tube } from './types';

interface WaterTubeProps {
  tubeRef: (el: HTMLButtonElement | null) => void;
  isPourSrc: boolean;
  isSel: boolean;
  isSolved: boolean;
  isValidTarget: boolean;
  displayedTube: Tube;
  transformStyle: string | undefined;
  tubeCapacity: number;
  tubeHeight: number;
  disabled: boolean;
  onClick: () => void;
}

/** Một ống nghiệm thủy tinh chứa các lớp nước màu. */
export function WaterTube({
  tubeRef,
  isPourSrc,
  isSel,
  isSolved,
  isValidTarget,
  displayedTube,
  transformStyle,
  tubeCapacity,
  tubeHeight,
  disabled,
  onClick,
}: WaterTubeProps) {
  return (
    <button
      ref={tubeRef}
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        transform: transformStyle,
        transformOrigin: 'center center',
        transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`group relative flex flex-col items-center cursor-pointer ${
        isPourSrc ? 'z-40' : isSel ? 'z-20' : 'z-10'
      } ${!isSel && !isPourSrc && isValidTarget ? 'hover:-translate-y-1.5' : ''}`}
    >
      {isSolved && !isPourSrc && (
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-lg">
          <Check className="w-3 h-3 stroke-[3]" />
        </div>
      )}

      {/* Rim ống nghiệm */}
      <div
        className={`w-12 sm:w-16 h-2.5 sm:h-3 rounded-full border-2 shadow-inner transition-colors ${
          isSel || isPourSrc
            ? 'border-cyan-300 bg-cyan-400/20'
            : isSolved
              ? 'border-emerald-400/80 bg-emerald-400/15'
              : isValidTarget
                ? 'border-amber-300/80 bg-amber-300/10'
                : 'border-slate-400/60 bg-slate-800/50'
        }`}
      />

      {/* Thân ống thủy tinh */}
      <div
        className={`relative -mt-1.5 w-11 sm:w-14 rounded-b-[24px] sm:rounded-b-[28px] border-2 border-t-0 overflow-hidden flex flex-col justify-end p-1 bg-slate-950/55 backdrop-blur-sm transition-shadow touch-manipulation ${
          isSel || isPourSrc
            ? 'border-cyan-300 shadow-[0_0_26px_rgba(34,211,238,0.45)]'
            : isSolved
              ? 'border-emerald-400/80 shadow-[0_0_18px_rgba(52,211,153,0.3)]'
              : isValidTarget
                ? 'border-amber-300/80'
                : 'border-slate-400/55'
        }`}
        style={{ height: `${tubeHeight}px` }}
      >
        {/* Phản chiếu thủy tinh */}
        <div
          className="absolute inset-0 pointer-events-none z-20"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 22%, rgba(255,255,255,0.0) 75%, rgba(255,255,255,0.16) 100%)',
          }}
        />
        <div className="absolute inset-y-2 left-1.5 w-1 rounded-full bg-white/30 pointer-events-none z-20" />

        {/* Các lớp nước phân tầng rõ nét với đường viền ngăn tầng + sóng mặt thoáng */}
        <div className="w-full flex flex-col-reverse z-10">
          {Array.from({ length: tubeCapacity }, (_, layerIdx) => {
            const colorId = displayedTube[layerIdx];
            const pal = colorId ? LIQUID_PALETTE[(colorId - 1) % LIQUID_PALETTE.length] : null;
            const isTopFilled = colorId != null && layerIdx === displayedTube.length - 1;
            const isBottom = layerIdx === 0;
            const layerH = (tubeHeight - 14) / tubeCapacity;

            return (
              <div
                key={layerIdx}
                style={{
                  height: colorId ? `${layerH}px` : '0px',
                  opacity: colorId ? 1 : 0,
                  background: pal
                    ? `linear-gradient(180deg, ${pal.light} 0%, ${pal.mid} 24%, ${pal.dark} 100%)`
                    : 'transparent',
                  boxShadow: colorId
                    ? 'inset 0 1px 0 rgba(255,255,255,0.38), inset 0 -2px 0 rgba(0,0,0,0.42)'
                    : 'none',
                  transition: 'height 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
                }}
                className={`relative w-full overflow-hidden ${isBottom ? 'rounded-b-[20px] sm:rounded-b-[22px]' : ''}`}
              >
                {/* Sóng nước chuyển động trên lớp mặt thoáng */}
                {isTopFilled && pal && (
                  <div className="absolute top-0 left-0 w-[200%] h-2.5 overflow-hidden animate-water-wave pointer-events-none">
                    <svg viewBox="0 0 120 12" preserveAspectRatio="none" className="w-full h-full">
                      <path
                        d="M0 6 Q15 0 30 6 T60 6 T90 6 T120 6 L120 12 L0 12 Z"
                        fill={pal.light}
                        opacity="0.6"
                      />
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </button>
  );
}
