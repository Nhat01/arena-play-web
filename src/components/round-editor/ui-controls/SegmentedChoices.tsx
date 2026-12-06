interface SegmentedChoicesProps<T extends string> {
  label: string;
  hint?: string;
  value: T;
  options: Array<{ value: T; label: string; desc?: string }>;
  disabled?: boolean;
  compact?: boolean;
  onChange: (val: T) => void;
}

/** Nhóm nút chọn một trong nhiều giá trị. */
export function SegmentedChoices<T extends string>({
  label,
  hint,
  value,
  options,
  disabled,
  compact,
  onChange,
}: SegmentedChoicesProps<T>) {
  return (
    <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-300">{label}</span>
        {hint && <span className="text-[10px] font-mono text-slate-500">{hint}</span>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              onClick={() => onChange(opt.value)}
              title={opt.desc}
              className={`flex-1 ${compact ? 'min-w-[54px] px-2 py-1' : 'min-w-[84px] px-2.5 py-1.5'} rounded-lg border text-[11px] font-semibold transition cursor-pointer disabled:opacity-40 ${
                active
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.18)]'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
