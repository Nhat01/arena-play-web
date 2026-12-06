interface NumberStepperProps {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  presets?: Array<{ label?: string; value: number }>;
  disabled?: boolean;
  onChange: (val: number) => void;
}

/** Ô nhập số có nút tăng/giảm và các preset nhanh. */
export function NumberStepper({
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  unit,
  presets,
  disabled,
  onChange,
}: NumberStepperProps) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  return (
    <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 flex flex-col justify-between gap-2">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-300 leading-tight">{label}</span>
        {hint && <span className="text-[10px] font-mono text-slate-500 shrink-0">{hint}</span>}
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={disabled || value <= min}
          onClick={() => onChange(clamp(value - step))}
          className="w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold flex items-center justify-center cursor-pointer disabled:opacity-35 transition active:scale-95 shrink-0"
        >
          −
        </button>
        <div className="flex-1 relative min-w-0">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            value={Number.isFinite(value) ? value : min}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') return;
              const num = Number(raw);
              if (!Number.isNaN(num)) onChange(num);
            }}
            onBlur={() => onChange(clamp(Number.isFinite(value) ? value : min))}
            className={`w-full py-1 rounded-lg bg-slate-900 border border-slate-800 text-center text-white font-mono text-xs font-semibold focus:outline-none focus:border-cyan-500/70 ${
              unit ? 'pl-2 pr-7' : 'px-2'
            }`}
          />
          {unit && (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-500 pointer-events-none">
              {unit}
            </span>
          )}
        </div>
        <button
          type="button"
          disabled={disabled || value >= max}
          onClick={() => onChange(clamp(value + step))}
          className="w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold flex items-center justify-center cursor-pointer disabled:opacity-35 transition active:scale-95 shrink-0"
        >
          +
        </button>
      </div>
      {presets && presets.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-0.5">
          {presets.map((p) => (
            <button
              key={p.value}
              type="button"
              disabled={disabled}
              onClick={() => onChange(clamp(p.value))}
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold border transition cursor-pointer disabled:opacity-40 ${
                value === p.value
                  ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                  : 'bg-slate-900/90 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {p.label ?? p.value}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
