import { BallOrb } from './BallOrb';
import type { SpawnItem } from './types';

interface ColorLinesHudProps {
  score: number;
  targetScore: number | null;
  spawns: SpawnItem[];
}

/** HUD trên cùng: điểm và 3 viên bi sắp xuất hiện. */
export function ColorLinesHud({ score, targetScore, spawns }: ColorLinesHudProps) {
  const pct = targetScore != null ? Math.min(100, Math.round((score / targetScore) * 100)) : null;
  return (
    <div className="w-full max-w-[440px] flex items-center justify-between gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 text-xs">
      <div>
        <div className="text-[10px] uppercase tracking-wider text-slate-400">
          {targetScore != null ? `Mục tiêu (${pct}%)` : 'Điểm Line 98'}
        </div>
        <div className="font-mono text-xl font-extrabold text-cyan-300">
          {score}
          {targetScore != null && <span className="text-xs text-slate-400 font-normal">/{targetScore}</span>}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[11px] text-slate-400">Sắp ra:</span>
        <div className="flex items-center gap-1.5 bg-slate-950 rounded-xl px-2.5 py-1.5 border border-slate-800">
          {spawns.map((sp, i) => (
            <div key={i} className="w-5 h-5 flex items-center justify-center">
              <BallOrb color={sp.color} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
