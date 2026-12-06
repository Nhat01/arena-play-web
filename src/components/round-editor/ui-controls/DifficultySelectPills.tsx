import { DIFFICULTY_LEVELS } from '../constants';
import type { DifficultyKey } from '../types';

interface DifficultySelectPillsProps {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (val: DifficultyKey) => void;
}

/** Hàng nút chọn độ khó. */
export function DifficultySelectPills({
  label,
  value,
  disabled,
  onChange,
}: DifficultySelectPillsProps) {
  return (
    <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 space-y-2">
      <span className="text-[11px] font-medium text-slate-300 block">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {DIFFICULTY_LEVELS.map((lv) => {
          const active = value === lv.key;
          return (
            <button
              key={lv.key}
              type="button"
              disabled={disabled}
              onClick={() => onChange(lv.key)}
              className={`flex-1 min-w-[72px] px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition cursor-pointer disabled:opacity-40 ${
                active
                  ? lv.activeCls
                  : `bg-slate-900 border-slate-800 text-slate-400 ${lv.idleCls}`
              }`}
            >
              {lv.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
