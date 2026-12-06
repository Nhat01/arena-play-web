import { AlertTriangle } from 'lucide-react';
import { GRAVITY_LABELS, type GravityMode } from '../../../games/PikachuGame';
import type { ConfigSectionProps } from '../types';
import { NumberStepper } from '../ui';

const PIKACHU_GRAVITY_ICONS: Record<GravityMode, string> = {
  none: '•',
  down: '↓',
  up: '↑',
  left: '←',
  right: '→',
  'center-v': '↕',
  'center-h': '↔',
  'split-h': '⇄',
  'diag-dl': '↙',
  'diag-dr': '↘',
};

const BOARD_PRESETS = [
  { label: '6×10', r: 6, c: 10, k: 12 },
  { label: '8×12', r: 8, c: 12, k: 18 },
  { label: '8×14', r: 8, c: 14, k: 22 },
  { label: '10×16', r: 10, c: 16, k: 28 },
];

/** Cấu hình Pikachu: kích thước bảng, số loại Pokémon và hiệu ứng rơi/dồn. */
export function PikachuSection({ draft: d, disabled, updateDraft, updateOption }: ConfigSectionProps) {
  const rows = Number(d.options.rows ?? 8);
  const cols = Number(d.options.cols ?? 14);
  const kinds = Number(d.options.kinds ?? 20);
  const gravity = String(d.options.gravity ?? 'none') as GravityMode;
  const totalTiles = rows * cols;
  const oddTiles = totalTiles % 2 !== 0;

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400">Bảng nhanh:</span>
          {BOARD_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              disabled={disabled}
              onClick={() => updateDraft({ options: { ...d.options, rows: p.r, cols: p.c, kinds: p.k } })}
              className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-semibold cursor-pointer ${
                rows === p.r && cols === p.c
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
            oddTiles
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
          }`}
        >
          {totalTiles} ô • {Math.floor(totalTiles / 2)} cặp
        </span>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <NumberStepper label="Số hàng" hint="4 - 12" min={4} max={12} disabled={disabled} value={rows} onChange={(v) => updateOption('rows', v)} />
        <NumberStepper label="Số cột" hint="4 - 18" min={4} max={18} disabled={disabled} value={cols} onChange={(v) => updateOption('cols', v)} />
        <NumberStepper label="Số loại Pokémon" hint="4 - 36" min={4} max={36} disabled={disabled} value={kinds} onChange={(v) => updateOption('kinds', v)} />
      </div>
      <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 space-y-2">
        <span className="text-[11px] font-medium text-slate-300 block">Hiệu ứng rơi / dồn ô</span>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {(Object.entries(GRAVITY_LABELS) as Array<[GravityMode, string]>).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              disabled={disabled}
              onClick={() => updateOption('gravity', k)}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium text-left flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                gravity === k
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <span className="w-4 text-center font-mono text-cyan-400 shrink-0">{PIKACHU_GRAVITY_ICONS[k]}</span>
              <span className="truncate">{lbl}</span>
            </button>
          ))}
        </div>
      </div>
      {oddTiles && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          Tổng số ô ({totalTiles}) là số lẻ — hãy chọn hàng hoặc cột chẵn để đủ cặp!
        </div>
      )}
    </div>
  );
}
