import { Infinity as InfinityIcon, Target } from 'lucide-react';

interface OptionalTargetControlProps {
  label: string;
  unit?: string;
  value: number | null | undefined;
  defaultValue: number;
  min: number;
  max: number;
  step?: number;
  presets: number[];
  disabled?: boolean;
  onChange: (val: number | null) => void;
}

/** Mục tiêu điểm tùy chọn: bật/tắt chế độ đua điểm hoặc đặt mốc cụ thể. */
export function OptionalTargetControl({
  label,
  unit,
  value,
  defaultValue,
  min,
  max,
  step = 1,
  presets,
  disabled,
  onChange,
}: OptionalTargetControlProps) {
  const hasTarget = value != null && Number(value) > 0;
  const currentNum = hasTarget ? Number(value) : defaultValue;
  const clamp = (v: number) => Math.max(min, Math.min(max, v));

  return (
    <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-300 flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5 text-cyan-400" />
          {label}
        </span>
        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(hasTarget ? null : defaultValue)}
            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition cursor-pointer flex items-center gap-1 ${
              !hasTarget
                ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <InfinityIcon className="w-3 h-3" /> Đua điểm
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(currentNum)}
            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition cursor-pointer ${
              hasTarget
                ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Đặt mục tiêu
          </button>
        </div>
      </div>
      {hasTarget ? (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={disabled || currentNum <= min}
              onClick={() => onChange(clamp(currentNum - step))}
              className="w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold flex items-center justify-center cursor-pointer disabled:opacity-35 transition active:scale-95 shrink-0"
            >
              −
            </button>
            <div className="flex-1 relative">
              <input
                type="number"
                min={min}
                max={max}
                step={step}
                disabled={disabled}
                value={currentNum}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!Number.isNaN(v) && v > 0) onChange(v);
                }}
                onBlur={() => onChange(clamp(currentNum))}
                className={`w-full py-1 rounded-lg bg-slate-900 border border-slate-800 text-center text-white font-mono text-xs font-semibold focus:outline-none focus:border-cyan-500/70 ${
                  unit ? 'pl-2 pr-12' : 'px-2'
                }`}
              />
              {unit && (
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-500 pointer-events-none">
                  {unit}
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={disabled || currentNum >= max}
              onClick={() => onChange(clamp(currentNum + step))}
              className="w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold flex items-center justify-center cursor-pointer disabled:opacity-35 transition active:scale-95 shrink-0"
            >
              +
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {presets.map((p) => (
              <button
                key={p}
                type="button"
                disabled={disabled}
                onClick={() => onChange(p)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border transition cursor-pointer ${
                  currentNum === p
                    ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-[11px] text-slate-400 bg-slate-900/60 border border-slate-800/70 rounded-lg px-2.5 py-1.5">
          Không giới hạn mục tiêu — người chơi thi đấu ghi điểm cao nhất đến khi hết giờ.
        </div>
      )}
    </div>
  );
}
