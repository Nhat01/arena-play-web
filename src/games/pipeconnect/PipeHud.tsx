import { Droplets, RotateCw } from 'lucide-react';

/** HUD đầu trang của trò nối ống nước. */
export function PipeHud({ levelIdx, totalLevels }: { levelIdx: number; totalLevels: number }) {
  return (
    <div className="w-full max-w-[480px] flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 text-xs shadow-lg">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
          <Droplets className="w-4 h-4 text-cyan-300" />
        </div>
        <div>
          <div className="text-[11px] text-slate-400">Dẫn nước về bể</div>
          <div className="font-mono text-sm font-extrabold text-white">
            Màn <span className="text-cyan-300">{Math.min(levelIdx + 1, totalLevels)}</span>/{totalLevels}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-[11px]">
        <span className="px-2.5 py-1 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-semibold flex items-center gap-1">
          <RotateCw className="w-3 h-3" /> Chạm ống để xoay 90°
        </span>
      </div>
    </div>
  );
}
