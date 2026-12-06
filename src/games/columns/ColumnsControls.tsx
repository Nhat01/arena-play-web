import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RefreshCw } from 'lucide-react';
import type { ColumnsAction } from './types';

/** Bộ nút điều khiển cảm ứng cho di động. */
export function ColumnsControls({ onAct }: { onAct: (action: ColumnsAction) => void }) {
  return (
    <div className="sm:hidden w-full max-w-[340px] flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAct('left');
          }}
          className="w-12 h-11 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
          aria-label="Trái"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAct('down');
          }}
          className="w-12 h-11 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
          aria-label="Xuống"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAct('right');
          }}
          className="w-12 h-11 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
          aria-label="Phải"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAct('cycle');
          }}
          className="px-3.5 h-11 rounded-2xl bg-amber-600 active:bg-amber-500 text-xs font-extrabold text-white flex items-center gap-1 touch-manipulation"
        >
          <RefreshCw className="w-4 h-4" /> Đổi
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAct('drop');
          }}
          className="px-3.5 h-11 rounded-2xl bg-indigo-600 active:bg-indigo-500 text-xs font-extrabold text-white flex items-center gap-1 touch-manipulation"
        >
          <ArrowUp className="w-4 h-4 rotate-180" /> Thả
        </button>
      </div>
    </div>
  );
}
