import type { ConfigSectionProps } from '../types';
import { NumberStepper, SegmentedChoices } from '../ui';

/** Cấu hình Water Sort: số màu, số ống trống và số lớp mỗi ống. */
export function WaterSortSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  const colors = Number(d.options.colors ?? 7);
  const emptyTubes = Number(d.options.emptyTubes ?? 2);
  const tubeCapacity = Number(d.options.tubeCapacity ?? 4);
  return (
    <div className="space-y-3 text-xs">
      <div className="grid sm:grid-cols-3 gap-3">
        <NumberStepper
          label="Số màu nước"
          hint="3 - 12 màu"
          min={3}
          max={12}
          disabled={disabled}
          value={colors}
          presets={[{ value: 4 }, { value: 6 }, { value: 8 }, { value: 10 }, { value: 12 }]}
          onChange={(val) => updateOption('colors', val)}
        />
        <SegmentedChoices
          label="Số ống trống"
          hint="1 - 3 ống"
          compact
          value={String(emptyTubes)}
          disabled={disabled}
          options={[
            { value: '1', label: '1 ống' },
            { value: '2', label: '2 ống' },
            { value: '3', label: '3 ống' },
          ]}
          onChange={(v) => updateOption('emptyTubes', Number(v))}
        />
        <SegmentedChoices
          label="Số lớp mỗi ống"
          hint="3 - 5 lớp"
          compact
          value={String(tubeCapacity)}
          disabled={disabled}
          options={[
            { value: '3', label: '3 lớp' },
            { value: '4', label: '4 lớp' },
            { value: '5', label: '5 lớp' },
          ]}
          onChange={(v) => updateOption('tubeCapacity', Number(v))}
        />
      </div>
      <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-1.5 flex items-center justify-between">
        <span>Tổng cộng <strong className="text-cyan-300 font-mono">{colors + emptyTubes}</strong> ống nghiệm ({colors} ống màu + {emptyTubes} ống trống)</span>
        <span className="font-mono text-slate-500">{colors * tubeCapacity} đơn vị nước</span>
      </div>
    </div>
  );
}
