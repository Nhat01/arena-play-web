import type { ConfigSectionProps } from '../types';
import { DifficultySelectPills, NumberStepper, SegmentedChoices } from '../ui';

export function SokobanUnblockSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <div className="grid sm:grid-cols-2 gap-3 text-xs">
      <NumberStepper
        label="Số màn cần vượt qua"
        hint="1 - 10 màn"
        min={1}
        max={10}
        disabled={disabled}
        value={Number(d.options.levels ?? 3)}
        presets={[{ value: 2 }, { value: 3 }, { value: 4 }, { value: 5 }]}
        onChange={(val) => updateOption('levels', val)}
      />
      <DifficultySelectPills
        label="Nhóm độ khó màn chơi"
        value={String(d.options.difficulty ?? 'medium')}
        disabled={disabled}
        onChange={(val) => updateOption('difficulty', val)}
      />
    </div>
  );
}

export function ConnectDotsSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <div className="space-y-3 text-xs">
      <div className="grid sm:grid-cols-2 gap-3">
        <NumberStepper
          label="Số màn cần giải"
          hint="1 - 8 màn"
          min={1}
          max={8}
          disabled={disabled}
          value={Number(d.options.levels ?? 3)}
          presets={[{ value: 2 }, { value: 3 }, { value: 4 }, { value: 5 }]}
          onChange={(val) => updateOption('levels', val)}
        />
        <SegmentedChoices
          label="Kích thước lưới"
          hint="5×5 - 8×8"
          compact
          value={String(d.options.gridSize ?? 6)}
          disabled={disabled}
          options={[
            { value: '5', label: '5×5' },
            { value: '6', label: '6×6' },
            { value: '7', label: '7×7' },
            { value: '8', label: '8×8' },
          ]}
          onChange={(v) => updateOption('gridSize', Number(v))}
        />
      </div>
      <DifficultySelectPills
        label="Độ phức tạp đường nối"
        value={String(d.options.difficulty ?? 'medium')}
        disabled={disabled}
        onChange={(val) => updateOption('difficulty', val)}
      />
    </div>
  );
}

export function FlowFreeSection({ draft: d, disabled, updateDraft, updateOption }: ConfigSectionProps) {
  const isCube = d.options.variant === 'cube';
  const minG = isCube ? 2 : 5;
  const maxG = isCube ? 4 : 8;
  return (
    <div className="space-y-3 text-xs">
      <SegmentedChoices
        label="Kiểu bàn chơi"
        value={String(d.options.variant ?? 'square')}
        disabled={disabled}
        options={[
          { value: 'square', label: 'Lưới vuông', desc: 'Điền kín bảng vuông tiêu chuẩn 4 hướng' },
          { value: 'bridge', label: 'Cầu vượt (Bridges)', desc: 'Có các cây cầu cho phép 2 đường đi giao cắt nhau' },
          { value: 'cube', label: 'Khối lập phương (3D)', desc: 'Nối màu xuyên qua 3 mặt khối lập phương' },
        ]}
        onChange={(v) => {
          const gs = Number(d.options.gridSize ?? 6);
          updateDraft({
            options: {
              ...d.options,
              variant: v,
              gridSize: v === 'cube' ? Math.max(2, Math.min(4, gs > 4 ? 3 : gs)) : Math.max(5, gs),
            },
          });
        }}
      />
      <div className="grid sm:grid-cols-2 gap-3">
        <NumberStepper
          label="Số màn cần giải"
          hint="1 - 8 màn"
          min={1}
          max={8}
          disabled={disabled}
          value={Number(d.options.levels ?? 3)}
          presets={[{ value: 2 }, { value: 3 }, { value: 4 }, { value: 5 }]}
          onChange={(val) => updateOption('levels', val)}
        />
        <NumberStepper
          label={isCube ? 'Cạnh mặt khối 3D' : 'Kích thước lưới N×N'}
          hint={`${minG} - ${maxG} ô`}
          min={minG}
          max={maxG}
          disabled={disabled}
          value={Number(d.options.gridSize ?? (isCube ? 3 : 6))}
          onChange={(val) => updateOption('gridSize', val)}
        />
      </div>
      <DifficultySelectPills
        label="Độ phức tạp đường nối"
        value={String(d.options.difficulty ?? 'medium')}
        disabled={disabled}
        onChange={(val) => updateOption('difficulty', val)}
      />
    </div>
  );
}

export function PipeConnectSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <div className="space-y-3 text-xs">
      <div className="grid sm:grid-cols-2 gap-3">
        <NumberStepper
          label="Số màn"
          hint="1 - 8 màn"
          min={1}
          max={8}
          disabled={disabled}
          value={Number(d.options.levels ?? 3)}
          presets={[{ value: 2 }, { value: 3 }, { value: 4 }, { value: 5 }]}
          onChange={(val) => updateOption('levels', val)}
        />
        <SegmentedChoices
          label="Kích thước lưới"
          hint="4×4 - 7×7"
          compact
          value={String(d.options.gridSize ?? 5)}
          disabled={disabled}
          options={[
            { value: '4', label: '4×4' },
            { value: '5', label: '5×5' },
            { value: '6', label: '6×6' },
            { value: '7', label: '7×7' },
          ]}
          onChange={(v) => updateOption('gridSize', Number(v))}
        />
      </div>
      <DifficultySelectPills
        label="Độ phức tạp đường ống"
        value={String(d.options.difficulty ?? 'medium')}
        disabled={disabled}
        onChange={(val) => updateOption('difficulty', val)}
      />
    </div>
  );
}

export function NutsBoltsSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <div className="grid sm:grid-cols-2 gap-3 text-xs">
      <NumberStepper
        label="Số màn"
        hint="1 - 8 màn"
        min={1}
        max={8}
        disabled={disabled}
        value={Number(d.options.levels ?? 3)}
        presets={[{ value: 2 }, { value: 3 }, { value: 4 }, { value: 5 }]}
        onChange={(val) => updateOption('levels', val)}
      />
      <DifficultySelectPills
        label="Độ phức tạp thanh khóa"
        value={String(d.options.difficulty ?? 'medium')}
        disabled={disabled}
        onChange={(val) => updateOption('difficulty', val)}
      />
    </div>
  );
}
