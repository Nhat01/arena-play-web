import { BALL_STYLES } from './balls';
import { BallOrb } from './BallOrb';
import type { SpawnItem } from './types';

interface ColorLinesHudProps {
  score: number;
  targetScore: number | null;
  spawns: SpawnItem[];
}

/** HUD trên cùng unboxed: điểm, tiến độ mục tiêu và 3 viên bi sắp xuất hiện. */
export function ColorLinesHud({ score, targetScore, spawns }: ColorLinesHudProps) {
  const pct = targetScore != null ? Math.min(100, Math.round((score / targetScore) * 100)) : null;

  return (
    <div className="w-full max-w-[460px] space-y-1.5">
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

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] text-slate-400">Sắp ra:</span>
          <div className="flex items-center gap-1.5">
            {spawns.map((sp, i) => {
              const pal = BALL_STYLES[(sp.color - 1) % BALL_STYLES.length];
              return (
                <div
                  key={i}
                  className="w-5 h-5 flex items-center justify-center rounded-full"
                  style={{ boxShadow: `0 0 8px ${pal.glow}` }}
                >
                  <BallOrb color={sp.color} />
                </div>
              );
            })}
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
