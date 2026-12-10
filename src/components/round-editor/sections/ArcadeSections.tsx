import type { ConfigSectionProps } from '../types';
import { NumberStepper, OptionalTargetControl, SegmentedChoices } from '../ui';

export function TetrisSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <OptionalTargetControl
      label="Số Lines cần hoàn thành"
      unit="lines"
      value={d.options.targetLines as number | null | undefined}
      defaultValue={30}
      min={1}
      max={200}
      step={5}
      presets={[10, 20, 30, 40, 60]}
      disabled={disabled}
      onChange={(val) => updateOption('targetLines', val)}
    />
  );
}

export function ColumnsSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <div className="space-y-3 text-xs">
      <OptionalTargetControl
        label="Điểm mục tiêu"
        unit="điểm"
        value={d.options.targetScore as number | null | undefined}
        defaultValue={3000}
        min={300}
        max={100000}
        step={500}
        presets={[1500, 2500, 3500, 5000, 7000]}
        disabled={disabled}
        onChange={(val) => updateOption('targetScore', val)}
      />
      <div className="grid sm:grid-cols-2 gap-3">
        <SegmentedChoices
          label="Số loại ngọc"
          hint="4 - 7 loại"
          compact
          value={String(d.options.kinds ?? 6)}
          disabled={disabled}
          options={[
            { value: '4', label: '4 loại' },
            { value: '5', label: '5 loại' },
            { value: '6', label: '6 loại' },
            { value: '7', label: '7 loại' },
          ]}
          onChange={(v) => updateOption('kinds', Number(v))}
        />
        <SegmentedChoices
          label="Tốc độ rơi ban đầu"
          hint="1 - 5"
          compact
          value={String(d.options.speedLevel ?? 2)}
          disabled={disabled}
          options={[
            { value: '1', label: '1 (Chậm)' },
            { value: '2', label: '2' },
            { value: '3', label: '3' },
            { value: '4', label: '4' },
            { value: '5', label: '5 (Nhanh)' },
          ]}
          onChange={(v) => updateOption('speedLevel', Number(v))}
        />
      </div>
    </div>
  );
}

export function ColorLinesSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <div className="space-y-3 text-xs">
      <OptionalTargetControl
        label="Điểm mục tiêu"
        unit="điểm"
        value={d.options.targetScore as number | null | undefined}
        defaultValue={150}
        min={30}
        max={5000}
        step={20}
        presets={[80, 120, 160, 240, 350]}
        disabled={disabled}
        onChange={(val) => updateOption('targetScore', val)}
      />
      <div className="grid sm:grid-cols-2 gap-3">
        <SegmentedChoices
          label="Số màu bi"
          hint="5 - 7 màu"
          compact
          value={String(d.options.colors ?? 7)}
          disabled={disabled}
          options={[
            { value: '5', label: '5 màu' },
            { value: '6', label: '6 màu' },
            { value: '7', label: '7 màu' },
          ]}
          onChange={(v) => updateOption('colors', Number(v))}
        />
        <SegmentedChoices
          label="Số bi thẳng hàng để ăn"
          hint="4 hoặc 5 bi"
          compact
          value={String(d.options.minLine ?? 5)}
          disabled={disabled}
          options={[
            { value: '4', label: '4 bi (Dễ)' },
            { value: '5', label: '5 bi (Chuẩn)' },
          ]}
          onChange={(v) => updateOption('minLine', Number(v))}
        />
      </div>
    </div>
  );
}

export function BubbleShooterSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <div className="space-y-3 text-xs">
      <OptionalTargetControl
        label="Điểm mục tiêu"
        unit="điểm"
        value={d.options.targetScore as number | null | undefined}
        defaultValue={1500}
        min={200}
        max={50000}
        step={100}
        presets={[800, 1200, 1500, 2200, 3200]}
        disabled={disabled}
        onChange={(val) => updateOption('targetScore', val)}
      />
      <div className="grid sm:grid-cols-2 gap-3">
        <SegmentedChoices
          label="Số màu bóng"
          hint="4 - 7 màu"
          compact
          value={String(d.options.colors ?? 5)}
          disabled={disabled}
          options={[
            { value: '4', label: '4 màu' },
            { value: '5', label: '5 màu' },
            { value: '6', label: '6 màu' },
            { value: '7', label: '7 màu' },
          ]}
          onChange={(v) => updateOption('colors', Number(v))}
        />
        <NumberStepper
          label="Số hàng bóng ban đầu"
          hint="3 - 7 hàng"
          min={3}
          max={7}
          disabled={disabled}
          value={Number(d.options.initialRows ?? 5)}
          presets={[{ value: 4 }, { value: 5 }, { value: 6 }]}
          onChange={(val) => updateOption('initialRows', val)}
        />
      </div>
    </div>
  );
}

export function TripleTileSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  const totalTriplets = Number(d.options.totalTriplets ?? 18);
  const kinds = Number(d.options.kinds ?? 10);
  return (
    <div className="space-y-3 text-xs">
      <div className="grid sm:grid-cols-2 gap-3">
        <NumberStepper
          label="Số bộ 3 ô"
          hint="6 - 40 bộ"
          min={6}
          max={40}
          disabled={disabled}
          value={totalTriplets}
          presets={[{ value: 10 }, { value: 14 }, { value: 18 }, { value: 24 }, { value: 30 }]}
          onChange={(val) => updateOption('totalTriplets', val)}
        />
        <NumberStepper
          label="Số loại hình"
          hint="4 - 18 loại"
          min={4}
          max={18}
          disabled={disabled}
          value={kinds}
          presets={[{ value: 6 }, { value: 8 }, { value: 10 }, { value: 13 }, { value: 16 }]}
          onChange={(val) => updateOption('kinds', val)}
        />
      </div>
      <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-1.5">
        Tổng cộng <strong className="text-cyan-300 font-mono">{totalTriplets * 3}</strong> ô trên bàn • Trung bình ~<strong className="text-slate-200 font-mono">{(totalTriplets / Math.max(1, kinds)).toFixed(1)}</strong> bộ 3 mỗi loại hình.
      </div>
    </div>
  );
}

export function BlockBlastSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <div className="space-y-3 text-xs">
      <OptionalTargetControl
        label="Điểm mục tiêu"
        unit="điểm"
        value={d.options.targetScore as number | null | undefined}
        defaultValue={1500}
        min={200}
        max={50000}
        step={200}
        presets={[800, 1200, 1800, 2800, 4500]}
        disabled={disabled}
        onChange={(val) => updateOption('targetScore', val)}
      />
      <SegmentedChoices
        label="Kích thước lưới"
        hint="8×8 - 10×10"
        compact
        value={String(d.options.gridSize ?? 8)}
        disabled={disabled}
        options={[
          { value: '8', label: '8×8 (Chuẩn)' },
          { value: '9', label: '9×9' },
          { value: '10', label: '10×10' },
        ]}
        onChange={(v) => updateOption('gridSize', Number(v))}
      />
    </div>
  );
}

