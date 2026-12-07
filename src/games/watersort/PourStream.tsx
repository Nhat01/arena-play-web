import { LIQUID_PALETTE } from './palette';
import type { PourAnim } from './types';

/** Tia nước rót từ ống nguồn sang ống đích. */
export function PourStream({ pourAnim }: { pourAnim: PourAnim | null }) {
  if (!pourAnim) return null;
  // Chỉ hiện tia nước trong giai đoạn 'pour' (ống đã bay tới và bắt đầu rót).
  const isPouring = pourAnim.stage === 'pour';
  const pal = LIQUID_PALETTE[(pourAnim.colorId - 1) % LIQUID_PALETTE.length];
  const midX = (pourAnim.sx + pourAnim.ex) / 2;
  const midY = pourAnim.sy + (pourAnim.ey - pourAnim.sy) * 0.35;
  const pathD = `M ${pourAnim.sx} ${pourAnim.sy} Q ${midX} ${midY} ${pourAnim.ex} ${pourAnim.ey}`;
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none z-30 overflow-visible">
      <defs>
        <linearGradient id="pour-stream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.light} />
          <stop offset="55%" stopColor={pal.mid} />
          <stop offset="100%" stopColor={pal.dark} />
        </linearGradient>
      </defs>
      {/* Tia nước chính */}
      <path
        d={pathD}
        fill="none"
        stroke="url(#pour-stream)"
        strokeWidth={isPouring ? 8 : 1}
        strokeLinecap="round"
        opacity={isPouring ? 0.92 : 0}
        style={{ transition: 'opacity 140ms ease, stroke-width 180ms ease' }}
      />
      {/* Dòng chảy chuyển động liên tục bên trong tia nước */}
      {isPouring && (
        <path
          d={pathD}
          fill="none"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="10 8"
          opacity="0.55"
          className="animate-pour-flow"
        />
      )}
      {/* Bọt nước & lóe sáng tại điểm chạm */}
      {isPouring && (
        <>
          <ellipse cx={pourAnim.ex} cy={pourAnim.ey} rx="12" ry="4" fill={pal.light} opacity="0.8" />
          <circle cx={pourAnim.ex - 5} cy={pourAnim.ey - 6} r="2.2" fill={pal.light} opacity="0.85" />
          <circle cx={pourAnim.ex + 6} cy={pourAnim.ey - 4} r="1.8" fill="#fff" opacity="0.75" />
        </>
      )}
    </svg>
  );
}
