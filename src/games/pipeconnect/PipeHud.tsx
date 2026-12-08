import { Droplets, RotateCcw } from 'lucide-react';

interface PipeHudProps {
  levelIdx: number;
  totalLevels: number;
  wetCount: number;
  disabled: boolean;
  connected: boolean;
  onReset: () => void;
}

/** HUD gọn gàng của Pipe Connect với số ô có nước và nút xoay lại màn >= 40px. */
export function PipeHud({ levelIdx, totalLevels, wetCount, disabled, connected, onReset }: PipeHudProps) {
  return (
    <div className="w-full max-w-[490px] flex flex-wrap items-center justify-between gap-2 px-1 py-1 text-xs tabular-nums">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
          <Droplets className="w-4 h-4 text-cyan-300" />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400">Dẫn nước về bể</div>
          <div className="font-mono text-sm font-extrabold text-white">
            Màn <span className="text-cyan-300">{Math.min(levelIdx + 1, totalLevels)}</span>/{totalLevels}
            <span className="text-slate-400 font-normal text-xs ml-2">· {wetCount} ống đang chảy</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={disabled || connected}
        onClick={onReset}
        title="Xoay lại từ đầu màn (phím R)"
        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 active:scale-95 transition-transform"
      >
        <RotateCcw className="w-3.5 h-3.5" /> Đặt lại
        <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
          R
        </kbd>
      </button>
    </div>
  );
}
