import type { BUBBLE_PALETTE } from './board';

interface BubbleHudProps {
  score: number;
  targetScore: number | null;
  pct: number | null;
  shotsLeftToDrop: number;
  nextPal: (typeof BUBBLE_PALETTE)[number];
}

/** Thanh HUD unboxed hiển thị điểm, tiến độ mục tiêu, số phát tụt hàng và bóng kế tiếp. */
export function BubbleHud({ score, targetScore, pct, shotsLeftToDrop, nextPal }: BubbleHudProps) {
  return (
    <div className="w-full max-w-[390px] space-y-1.5">
      <div className="flex items-center justify-between gap-3 px-1 text-xs">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {targetScore != null ? 'Mục tiêu' : 'Điểm'}
          </span>
          <span className="font-mono text-xl font-extrabold text-cyan-300 tabular-nums leading-none">
            {score}
            {targetScore != null && (
              <span className="text-xs text-slate-500 font-semibold">/{targetScore}</span>
            )}
          </span>
          {pct != null && (
            <span className="font-mono text-[11px] font-bold text-emerald-300 tabular-nums">
              · {pct}%
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400">Tụt hàng:</span>
            <span
              className={`font-mono font-bold tabular-nums ${
                shotsLeftToDrop <= 2 ? 'text-amber-300' : 'text-slate-200'
              }`}
            >
              {shotsLeftToDrop}
            </span>
          </div>

          <span className="text-slate-700" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400">Kế:</span>
            <span
              className="w-5 h-5 rounded-full shadow-inner inline-block border border-white/40"
              style={{
                background: `radial-gradient(circle at 30% 26%, #ffffff, ${nextPal.light} 25%, ${nextPal.mid} 70%, ${nextPal.dark})`,
              }}
            />
          </div>
        </div>
      </div>

      {pct != null && (
        <div className="w-full h-1.5 rounded-full bg-slate-800/80 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}
