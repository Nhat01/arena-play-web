import { Target } from 'lucide-react';
import type { BUBBLE_PALETTE } from './board';

interface BubbleHudProps {
  score: number;
  targetScore: number | null;
  pct: number | null;
  shotsLeftToDrop: number;
  nextPal: (typeof BUBBLE_PALETTE)[number];
}

/** Thanh HUD hiển thị điểm, số phát tụt hàng và màu bóng kế tiếp. */
export function BubbleHud({ score, targetScore, pct, shotsLeftToDrop, nextPal }: BubbleHudProps) {
  return (
    <div className="w-full max-w-[390px] flex items-center justify-between gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 text-xs shadow-lg">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/30 flex items-center justify-center">
          <Target className="w-4 h-4 text-fuchsia-300" />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            {targetScore != null ? `Mục tiêu (${pct}%)` : 'Điểm Bắn Bóng'}
          </div>
          <div className="font-mono text-lg font-extrabold text-cyan-300 leading-tight">
            {score}
            {targetScore != null && <span className="text-xs text-slate-500">/{targetScore}</span>}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="text-right">
          <div className="text-[10px] text-slate-400">Tụt hàng</div>
          <div className={`font-mono font-bold ${shotsLeftToDrop <= 2 ? 'text-amber-300' : 'text-slate-200'}`}>
            {shotsLeftToDrop} phát
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800">
          <span className="text-[10px] text-slate-400">Kế tiếp:</span>
          <span
            className="w-5 h-5 rounded-full shadow-inner inline-block border border-white/40"
            style={{
              background: `radial-gradient(circle at 30% 26%, #ffffff, ${nextPal.light} 25%, ${nextPal.mid} 70%, ${nextPal.dark})`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
