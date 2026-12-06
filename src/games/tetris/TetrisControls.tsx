import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCw } from 'lucide-react';
import type { TetrisAction } from './types';

/** Bộ nút điều khiển cảm ứng cho di động. */
export function MobileControls({ onAction }: { onAction: (action: TetrisAction) => void }) {
  return (
    <div className="sm:hidden w-full max-w-[360px] flex items-center justify-between gap-2 pt-1">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAction('left');
          }}
          className="w-12 h-12 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
          aria-label="Trái"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAction('down');
          }}
          className="w-12 h-12 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
          aria-label="Xuống"
        >
          <ArrowDown className="w-6 h-6" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAction('right');
          }}
          className="w-12 h-12 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
          aria-label="Phải"
        >
          <ArrowRight className="w-6 h-6" />
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAction('rotate');
          }}
          className="w-13 h-12 rounded-2xl bg-indigo-600 active:bg-indigo-500 text-white flex items-center justify-center touch-manipulation"
          aria-label="Xoay"
        >
          <RotateCw className="w-6 h-6" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAction('drop');
          }}
          className="px-4 h-12 rounded-2xl bg-cyan-600 active:bg-cyan-500 text-xs font-extrabold text-white flex items-center gap-1 touch-manipulation"
        >
          <ArrowUp className="w-4 h-4 rotate-180" /> Thả
        </button>
      </div>
    </div>
  );
}
