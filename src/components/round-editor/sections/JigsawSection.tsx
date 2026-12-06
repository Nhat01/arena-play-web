import { Image as ImageIcon, Shuffle } from 'lucide-react';
import { JIGSAW_PRESETS } from '../../../games/jigsawPresets';
import type { ConfigSectionProps } from '../types';
import { NumberStepper } from '../ui';

const GRID_PRESETS = [
  { label: '3×3 (9)', r: 3, c: 3 },
  { label: '4×4 (16)', r: 4, c: 4 },
  { label: '5×5 (25)', r: 5, c: 5 },
  { label: '6×6 (36)', r: 6, c: 6 },
  { label: '8×8 (64)', r: 8, c: 8 },
];

/** Cấu hình Jigsaw: cỡ lưới, ảnh preset và URL ảnh tùy chỉnh. */
export function JigsawSection({ draft: d, disabled, updateDraft, updateOption }: ConfigSectionProps) {
  const rows = Number(d.options.rows ?? 5);
  const cols = Number(d.options.cols ?? 5);
  const currentImg = String(d.options.image ?? '');
  const isCustomUrl = currentImg !== '' && !JIGSAW_PRESETS.some((p) => p.url === currentImg);
  const invalidUrl =
    currentImg !== '' && !currentImg.startsWith('https://') && !currentImg.startsWith('/');

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400">Lưới nhanh:</span>
          {GRID_PRESETS.map((g) => {
            const active = rows === g.r && cols === g.c;
            return (
              <button
                key={g.label}
                type="button"
                disabled={disabled}
                onClick={() => updateDraft({ options: { ...d.options, rows: g.r, cols: g.c } })}
                className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
        <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-[11px]">
          Tổng {rows * cols} mảnh ghép
        </span>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <NumberStepper
          label="Số hàng"
          hint="2 - 12 hàng"
          min={2}
          max={12}
          disabled={disabled}
          value={rows}
          onChange={(val) => updateOption('rows', val)}
        />
        <NumberStepper
          label="Số cột"
          hint="2 - 12 cột"
          min={2}
          max={12}
          disabled={disabled}
          value={cols}
          onChange={(val) => updateOption('cols', val)}
        />
      </div>

      <div className="space-y-2">
        <label className="text-slate-400 flex items-center gap-1.5 font-semibold">
          <ImageIcon className="w-3.5 h-3.5 text-cyan-400" /> Chọn ảnh ghép hình Jigsaw
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => updateOption('image', '')}
            className={`rounded-xl p-2 border text-center flex flex-col items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${
              currentImg === ''
                ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200 ring-1 ring-indigo-400/50'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="w-full aspect-square rounded-lg bg-slate-900 flex items-center justify-center">
              <Shuffle className="w-5 h-5 text-cyan-400" />
            </div>
            <span className="text-[10px] font-semibold leading-tight">Ngẫu nhiên</span>
          </button>

          {JIGSAW_PRESETS.map((preset) => {
            const active = currentImg === preset.url;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                onClick={() => updateOption('image', preset.url)}
                className={`rounded-xl p-1.5 border text-center flex flex-col items-center gap-1 transition cursor-pointer disabled:opacity-50 ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400 text-white ring-1 ring-cyan-400/50'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <img
                  src={preset.url}
                  alt={preset.label}
                  className="w-full aspect-square rounded-lg object-cover bg-slate-900"
                />
                <span className="text-[10px] font-semibold leading-tight line-clamp-1">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 pt-1">
          <div className="flex-1">
            <input
              type="text"
              disabled={disabled}
              value={currentImg}
              maxLength={500}
              placeholder="Hoặc dán URL ảnh tùy chỉnh (https://... hoặc /puzzles/...)"
              onChange={(e) => updateOption('image', e.target.value)}
              className={`w-full px-3 py-2 rounded-xl bg-slate-950 border text-white text-xs ${
                invalidUrl ? 'border-rose-500' : 'border-slate-700'
              }`}
            />
            {invalidUrl && (
              <div className="text-[11px] text-rose-400 mt-1">
                Server chỉ chấp nhận URL bắt đầu bằng <code>https://</code> hoặc <code>/</code> (tối đa 500 ký tự).
              </div>
            )}
          </div>
          {isCustomUrl && !invalidUrl && (
            <img
              src={currentImg}
              alt="Xem trước"
              className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0 bg-slate-900"
            />
          )}
        </div>
      </div>
    </div>
  );
}
