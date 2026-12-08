import { AlertTriangle, CheckCircle2, Lock } from 'lucide-react';
import type { DetachFlash } from '../NutsBoltsGame';
import { isPointCoveredByBar } from './geometry';
import { PLANK_THEMES } from './themes';
import type { BarSpec, Blueprint, FallingBar, HoleSpec } from './types';

interface NutsBoltsBoardProps {
  bp: Blueprint;
  boltedHoles: Set<string>;
  blockedHoleSet: Set<string>;
  openTargetHoles: Set<string>;
  selectedHoleId: string | null;
  shakeHoleId: string | null;
  blockedWarn: string | null;
  sortedAttached: BarSpec[];
  attachedBars: BarSpec[];
  holeMap: Map<string, HoleSpec>;
  fallingBars: FallingBar[];
  detachFlashes: DetachFlash[];
  levelCleared: boolean;
  wonAll: boolean;
  levelIdx: number;
  onHoleTap: (hole: HoleSpec) => void;
}

/** Sân chơi pegboard: khung gỗ, các thanh gỗ xếp theo z-depth, ốc vặn nổi và tia sáng tháo thanh. */
export function NutsBoltsBoard({
  bp,
  boltedHoles,
  blockedHoleSet,
  openTargetHoles,
  selectedHoleId,
  shakeHoleId,
  blockedWarn,
  sortedAttached,
  attachedBars,
  holeMap,
  fallingBars,
  detachFlashes,
  levelCleared,
  wonAll,
  levelIdx,
  onHoleTap,
}: NutsBoltsBoardProps) {
  return (
    <div className="relative w-full max-w-[450px] aspect-square rounded-3xl overflow-hidden border-4 border-amber-900/70 bg-gradient-to-b from-[#3f2a1d] via-[#312016] to-[#23160f] shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_2px_10px_rgba(255,215,160,0.12)]">
      {/* Vân gỗ mờ */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'repeating-linear-gradient(12deg, rgba(255,220,175,0.08) 0px, rgba(255,220,175,0.08) 2px, transparent 2px, transparent 14px)',
        }}
      />

      {/* Cảnh báo khi bấm vào lỗ/ốc đang bị thanh khác đè */}
      {blockedWarn && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-full bg-amber-500 text-slate-950 font-bold text-xs shadow-xl flex items-center gap-1.5 whitespace-nowrap animate-pop pointer-events-none">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          {blockedWarn}
        </div>
      )}

      <svg viewBox="0 0 400 400" className="w-full h-full block touch-manipulation">
        <defs>
          {PLANK_THEMES.map((th, i) => (
            <linearGradient key={i} id={`plank-${i}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={th.top} />
              <stop offset="65%" stopColor={th.mid} />
              <stop offset="100%" stopColor={th.dark} />
            </linearGradient>
          ))}
          <radialGradient id="steel-bolt" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="45%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#475569" />
          </radialGradient>
          <radialGradient id="selected-bolt" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#ecfeff" />
            <stop offset="45%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" />
          </radialGradient>
        </defs>

        {/* 0. Khay đựng ốc dự phòng phía trên */}
        <rect x="60" y="16" width="280" height="48" rx="14" fill="#1f140d" stroke="#573d2c" strokeWidth="2" />

        {/* 1. Các lỗ trên bảng bên dưới */}
        {bp.holes.map((h) => {
          const isOpenTarget = openTargetHoles.has(h.id);
          return (
            <g
              key={`sock-${h.id}`}
              onPointerDown={(e) => {
                e.preventDefault();
                onHoleTap(h);
              }}
              className="cursor-pointer"
            >
              <circle cx={h.x} cy={h.y} r="14" fill="#180f0a" stroke="#644530" strokeWidth="2.5" />
              <circle cx={h.x} cy={h.y} r="8.5" fill="#0f0906" />
              {isOpenTarget && (
                <circle
                  cx={h.x}
                  cy={h.y}
                  r="16.5"
                  fill="rgba(34,211,238,0.18)"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                  strokeDasharray="4 3"
                  className="animate-hole-beacon"
                />
              )}
            </g>
          );
        })}

        {/* 2. Các thanh gỗ gắn trên bảng, sắp xếp nghiêm ngặt theo z-depth */}
        {sortedAttached.map((bar) => {
          const th = PLANK_THEMES[bar.colorIdx % PLANK_THEMES.length];
          const radius = bar.h / 2;
          return (
            <g key={bar.id} style={{ filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.58))' }}>
              <g transform={`rotate(${bar.angle} ${bar.cx} ${bar.cy})`}>
                <rect
                  x={bar.cx - bar.w / 2}
                  y={bar.cy - bar.h / 2}
                  width={bar.w}
                  height={bar.h}
                  rx={radius}
                  fill={`url(#plank-${bar.colorIdx % PLANK_THEMES.length})`}
                  stroke={th.border}
                  strokeWidth="2"
                  opacity="0.96"
                />
                <rect
                  x={bar.cx - bar.w / 2 + 10}
                  y={bar.cy - bar.h / 2 + 4}
                  width={Math.max(12, bar.w - 20)}
                  height="5"
                  rx="2.5"
                  fill="#ffffff"
                  opacity="0.26"
                />
              </g>

              {/* Các lỗ khoan trên thanh (chỉ hiện ở lỗ không bị thanh trên che) */}
              {bar.holeIds.map((hid) => {
                const h = holeMap.get(hid);
                if (!h) return null;
                const coveredAbove = attachedBars.some(
                  (up) => up.z > bar.z && !up.holeIds.includes(hid) && isPointCoveredByBar(h.x, h.y, up),
                );
                if (coveredAbove) return null;
                const emptyAndOpen = openTargetHoles.has(hid);

                return (
                  <g
                    key={`bar-hole-${bar.id}-${hid}`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onHoleTap(h);
                    }}
                    className="cursor-pointer"
                  >
                    <circle cx={h.x} cy={h.y} r="12.5" fill="#180f0a" stroke="#472f21" strokeWidth="2.5" />
                    <circle cx={h.x} cy={h.y} r="8" fill="#0b0704" />
                    {emptyAndOpen && (
                      <circle
                        cx={h.x}
                        cy={h.y}
                        r="15.5"
                        fill="rgba(34,211,238,0.22)"
                        stroke="#22d3ee"
                        strokeWidth="2.5"
                        strokeDasharray="4 3"
                        className="animate-hole-beacon"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* 3. Ốc & vùng chạm */}
        {bp.holes.map((h) => {
          const hasBolt = boltedHoles.has(h.id);
          const isBlocked = blockedHoleSet.has(h.id);
          const isSel = selectedHoleId === h.id;
          const isShaking = shakeHoleId === h.id;

          if (!hasBolt) {
            return (
              <circle
                key={`hit-${h.id}`}
                cx={h.x}
                cy={h.y}
                r="22"
                fill="transparent"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onHoleTap(h);
                }}
                className={isBlocked ? 'cursor-not-allowed' : 'cursor-pointer'}
              />
            );
          }

          return (
            <g
              key={`bolt-${h.id}`}
              transform={`translate(${isShaking ? 4 : 0}, ${isSel ? -9 : 0}) scale(${isSel ? 1.15 : 1})`}
              style={{ transformOrigin: `${h.x}px ${h.y}px`, transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              onPointerDown={(e) => {
                e.preventDefault();
                onHoleTap(h);
              }}
              className={isBlocked ? 'cursor-not-allowed' : 'cursor-pointer'}
            >
              <circle cx={h.x} cy={h.y} r="22" fill="transparent" />
              {isSel && (
                <circle cx={h.x} cy={h.y} r="18" fill="none" stroke="#38bdf8" strokeWidth="3" opacity="0.9" />
              )}
              <g
                opacity={isBlocked ? 0.38 : 1}
                transform={isSel ? `rotate(38 ${h.x} ${h.y})` : undefined}
                style={{ transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              >
                <circle
                  cx={h.x}
                  cy={h.y}
                  r="12.5"
                  fill={isSel ? 'url(#selected-bolt)' : 'url(#steel-bolt)'}
                  stroke={isBlocked ? '#64748b' : '#f1f5f9'}
                  strokeWidth="2"
                  style={{ filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.7))' }}
                />
                <line
                  x1={h.x - 5.5}
                  y1={h.y}
                  x2={h.x + 5.5}
                  y2={h.y}
                  stroke="#1e293b"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <line
                  x1={h.x}
                  y1={h.y - 5.5}
                  x2={h.x}
                  y2={h.y + 5.5}
                  stroke="#1e293b"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </g>
              {isBlocked && (
                <g transform={`translate(${h.x + 8}, ${h.y - 12})`}>
                  <circle r="6" fill="#0f172a" stroke="#f59e0b" strokeWidth="1" />
                  <Lock className="w-2.5 h-2.5 text-amber-400" x="-5" y="-5" width="10" height="10" />
                </g>
              )}
            </g>
          );
        })}

        {/* Tia sáng khi thanh gỗ rơi tự do */}
        {detachFlashes.map((fl) => (
          <circle
            key={fl.id}
            cx={fl.x}
            cy={fl.y}
            r="24"
            fill="none"
            stroke={fl.color}
            strokeWidth="3.5"
            className="animate-node-ring"
          />
        ))}

        {/* 4. Thanh đã tháo rời đang rơi xuống */}
        {fallingBars.map((fb) => (
          <g
            key={`fall-${fb.bar.id}`}
            opacity={fb.opacity}
            transform={`translate(${fb.dx}, ${fb.dy}) rotate(${fb.bar.angle + fb.dAngle} ${fb.bar.cx} ${fb.bar.cy})`}
          >
            <rect
              x={fb.bar.cx - fb.bar.w / 2}
              y={fb.bar.cy - fb.bar.h / 2}
              width={fb.bar.w}
              height={fb.bar.h}
              rx={fb.bar.h / 2}
              fill={`url(#plank-${fb.bar.colorIdx % PLANK_THEMES.length})`}
              stroke="#ffffff"
              strokeWidth="2"
            />
          </g>
        ))}
      </svg>

      {levelCleared && !wonAll && (
        <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center pointer-events-none animate-pop">
          <div className="px-4 py-2 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-2xl flex items-center gap-1.5 tabular-nums">
            <CheckCircle2 className="w-4 h-4" /> Tháo sạch màn {levelIdx + 1}!
          </div>
        </div>
      )}
    </div>
  );
}
