import { AlertTriangle } from 'lucide-react';
import type { ConfigSectionProps } from '../types';
import { NumberStepper } from '../ui';

const BOARD_PRESETS = [
  { label: '8×8 (8)', r: 8, c: 8, m: 8 },
  { label: '9×9 (10)', r: 9, c: 9, m: 10 },
  { label: '10×10 (15)', r: 10, c: 10, m: 15 },
  { label: '12×12 (24)', r: 12, c: 12, m: 24 },
  { label: '14×14 (38)', r: 14, c: 14, m: 38 },
];

/** Cấu hình Minesweeper: kích thước bàn và mật độ mìn. */
export function MinesweeperSection({ draft: d, disabled, updateDraft, updateOption }: ConfigSectionProps) {
  const rows = Number(d.options.rows ?? 9);
  const cols = Number(d.options.cols ?? 9);
  const mines = Number(d.options.mines ?? 10);
  const totalCells = rows * cols;
  const density = totalCells > 0 ? Math.round((mines / totalCells) * 1000) / 10 : 0;
  const tooMany = mines >= totalCells - 4;
  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400">Bàn nhanh:</span>
          {BOARD_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              disabled={disabled}
              onClick={() => updateDraft({ options: { ...d.options, rows: p.r, cols: p.c, mines: p.m } })}
              className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-semibold cursor-pointer ${
                rows === p.r && cols === p.c && mines === p.m
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <span
          className={`px-2 py-0.5 rounded-md font-mono text-[11px] border ${
            tooMany ? 'bg-rose-500/15 border-rose-500/40 text-rose-300' : 'bg-slate-900 border-slate-800 text-slate-300'
          }`}
        >
          {totalCells} ô • {density}% mìn
        </span>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <NumberStepper label="Số hàng" hint="6 - 16" min={6} max={16} disabled={disabled} value={rows} onChange={(v) => updateOption('rows', v)} />
        <NumberStepper label="Số cột" hint="6 - 16" min={6} max={16} disabled={disabled} value={cols} onChange={(v) => updateOption('cols', v)} />
        <NumberStepper label="Số quả mìn" hint={`4 - ${Math.min(80, Math.max(4, totalCells - 5))}`} min={4} max={80} disabled={disabled} value={mines} onChange={(v) => updateOption('mines', v)} />
      </div>
      {tooMany && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          Số mìn quá lớn so với bàn {totalCells} ô!
        </div>
      )}
    </div>
  );
}
