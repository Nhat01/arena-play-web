import { AlertTriangle, CheckCircle2, Zap } from 'lucide-react';
import type { ConfigSectionProps } from '../types';
import { NumberStepper, OptionalTargetControl, SegmentedChoices } from '../ui';

export function MemoryMatchSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <div className="grid sm:grid-cols-2 gap-3 text-xs items-stretch">
      <NumberStepper
        label="Số cặp thẻ hình"
        hint="6 - 30 cặp"
        min={6}
        max={30}
        disabled={disabled}
        value={Number(d.options.pairs ?? 14)}
        presets={[{ value: 6 }, { value: 10 }, { value: 14 }, { value: 20 }, { value: 28 }]}
        onChange={(val) => updateOption('pairs', val)}
      />
      <div className="rounded-xl bg-slate-950/60 border border-slate-800/80 p-3 text-[11px] text-slate-400 flex items-center">
        <span>
          Tổng cộng sẽ có <strong className="text-cyan-300 font-mono">{Number(d.options.pairs ?? 14) * 2}</strong> thẻ bài được xáo theo seed chung của vòng đấu.
        </span>
      </div>
    </div>
  );
}

export function SpotDiffSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  const levels = Number(d.options.levels ?? 3);
  const diffsPerLevel = Number(d.options.diffsPerLevel ?? 5);
  const maxMistakes = Number(d.options.maxMistakes ?? 5);
  return (
    <div className="space-y-3 text-xs">
      <div className="grid sm:grid-cols-3 gap-3">
        <NumberStepper label="Số màn tranh" hint="1 - 10" min={1} max={10} disabled={disabled} value={levels} presets={[{ value: 2 }, { value: 3 }, { value: 4 }]} onChange={(v) => updateOption('levels', v)} />
        <NumberStepper label="Điểm khác mỗi màn" hint="3 - 7" min={3} max={7} disabled={disabled} value={diffsPerLevel} presets={[{ value: 4 }, { value: 5 }, { value: 6 }, { value: 7 }]} onChange={(v) => updateOption('diffsPerLevel', v)} />
        <NumberStepper label="Bấm nhầm tối đa" hint="2 - 15" min={2} max={15} disabled={disabled} value={maxMistakes} presets={[{ value: 3 }, { value: 5 }, { value: 8 }]} onChange={(v) => updateOption('maxMistakes', v)} />
      </div>
      <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-1.5">
        Tổng cộng <strong className="text-cyan-300 font-mono">{levels * diffsPerLevel}</strong> điểm khác biệt qua <strong className="text-slate-200 font-mono">{levels}</strong> bức tranh.
      </div>
    </div>
  );
}

export function MathBlitzSection({ draft: d, disabled, updateOption }: ConfigSectionProps) {
  return (
    <div className="space-y-3 text-xs">
      <div className="grid sm:grid-cols-2 gap-3">
        <NumberStepper
          label="Số câu hỏi"
          hint="5 - 100 câu"
          min={5}
          max={100}
          step={5}
          disabled={disabled}
          value={Number(d.options.targetCount ?? 25)}
          presets={[{ value: 15 }, { value: 20 }, { value: 25 }, { value: 35 }, { value: 50 }]}
          onChange={(val) => updateOption('targetCount', val)}
        />
        <NumberStepper
          label="Giới hạn số tối đa"
          hint="10 - 500"
          min={10}
          max={500}
          step={10}
          disabled={disabled}
          value={Number(d.options.maxNumber ?? 50)}
          presets={[{ value: 20 }, { value: 40 }, { value: 60 }, { value: 99 }, { value: 200 }]}
          onChange={(val) => updateOption('maxNumber', val)}
        />
      </div>
      <SegmentedChoices
        label="Phép tính cho phép"
        value={String(d.options.ops ?? 'basic')}
        disabled={disabled}
        options={[
          { value: 'addsub', label: 'Cộng & Trừ (+ −)' },
          { value: 'basic', label: 'Cộng, Trừ, Nhân (+ − ×)' },
          { value: 'all', label: 'Cả 4 phép tính (+ − × ÷)' },
        ]}
        onChange={(v) => updateOption('ops', v)}
      />
    </div>
  );
}

export function TapFastSection({ draft: d }: ConfigSectionProps) {
  return (
    <div className="flex items-center gap-2.5 text-xs text-slate-300 bg-slate-900/70 border border-slate-800/80 rounded-xl px-3 py-2.5">
      <Zap className="w-4 h-4 text-amber-400 shrink-0" />
      <span>
        Game đua tốc độ chạm liên tục trong <strong className="text-cyan-300 font-mono">{d.durationSec}s</strong> — chỉ cần điều chỉnh Thời lượng ở phía trên.
      </span>
    </div>
  );
}

export function GenericSection({ draft: d, disabled, updateOption, updateDraft }: ConfigSectionProps) {
  let jsonOk = true;
  try {
    JSON.parse(d.paramsJson || '{}');
  } catch {
    jsonOk = false;
  }
  return (
    <div className="space-y-3 text-xs">
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 space-y-1.5">
          <label className="text-[11px] font-medium text-slate-300 block">Client ID</label>
          <input
            type="text"
            disabled={disabled}
            value={String(d.options.client ?? 'memory-match')}
            onChange={(e) => updateOption('client', e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs"
          />
        </div>
        <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 space-y-1.5">
          <label className="text-[11px] font-medium text-slate-300 block">Tiêu đề hiển thị</label>
          <input
            type="text"
            disabled={disabled}
            value={String(d.options.title ?? '')}
            onChange={(e) => updateOption('title', e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
          />
        </div>
      </div>
      <OptionalTargetControl
        label="Điểm hoàn thành"
        unit="điểm"
        value={d.options.completeScore as number | null | undefined}
        defaultValue={12}
        min={1}
        max={100000}
        presets={[10, 12, 20, 50, 100]}
        disabled={disabled}
        onChange={(val) => updateOption('completeScore', val)}
      />
      <div className="grid sm:grid-cols-2 gap-3">
        <NumberStepper label="Max điểm / giây" min={1} max={10000} disabled={disabled} value={Number(d.options.maxScorePerSec ?? 10)} onChange={(v) => updateOption('maxScorePerSec', v)} />
        <NumberStepper label="Max điểm tổng" min={1} max={1000000} step={50} disabled={disabled} value={Number(d.options.maxScore ?? 1000)} onChange={(v) => updateOption('maxScore', v)} />
      </div>
      <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-medium text-slate-300">Params JSON</label>
          <span className={`inline-flex items-center gap-1 text-[10px] font-mono ${jsonOk ? 'text-emerald-400' : 'text-rose-400'}`}>
            {jsonOk ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
            {jsonOk ? 'JSON hợp lệ' : 'Lỗi cú pháp JSON'}
          </span>
        </div>
        <input
          type="text"
          disabled={disabled}
          value={d.paramsJson}
          onChange={(e) => updateDraft({ paramsJson: e.target.value })}
          className={`w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border text-white font-mono text-xs ${
            jsonOk ? 'border-slate-700' : 'border-rose-500'
          }`}
        />
      </div>
    </div>
  );
}
