import type { ConfigSectionProps } from '../types';
import { NumberStepper } from '../ui';

/** Cấu hình Sudoku: số ô gợi ý và số lần sai tối đa. */
export function SudokuSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  const clues = Number(d.options.clues ?? 36);
  const maxMistakes = Number(d.options.maxMistakes ?? 3);
  return (
    <div className="space-y-3 text-xs">
      <div className="grid sm:grid-cols-2 gap-3">
        <NumberStepper
          label="Số ô gợi ý ban đầu"
          hint="20 - 60 / 81 ô"
          min={20}
          max={60}
          disabled={disabled}
          value={clues}
          presets={[
            { label: '46 Dễ', value: 46 },
            { label: '38 Thường', value: 38 },
            { label: '32 TB', value: 32 },
            { label: '27 Khó', value: 27 },
            { label: '22 Cực khó', value: 22 },
          ]}
          onChange={(val) => updateOption('clues', val)}
        />
        <NumberStepper
          label="Sai tối đa để không bị loại"
          hint="1 - 10 lỗi"
          min={1}
          max={10}
          disabled={disabled}
          value={maxMistakes}
          presets={[{ value: 1 }, { value: 2 }, { value: 3 }, { value: 5 }]}
          onChange={(val) => updateOption('maxMistakes', val)}
        />
      </div>
      <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-1.5">
        Cần tự điền <strong className="text-cyan-300 font-mono">{81 - clues}</strong> ô trống • Sai quá <strong className="text-rose-300 font-mono">{maxMistakes}</strong> lần sẽ bị loại.
      </div>
    </div>
  );
}
