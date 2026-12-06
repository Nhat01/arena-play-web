import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

interface SokobanDpadProps {
  move: (dr: number, dc: number) => void;
}

/** Cụm nút điều hướng cho mobile và chuột. */
export function SokobanDpad({ move }: SokobanDpadProps) {
  const btnClass =
    'h-11 rounded-xl bg-slate-800 active:bg-indigo-600 border border-slate-700 text-white flex items-center justify-center touch-manipulation cursor-pointer';

  return (
    <div className="grid grid-cols-3 gap-1.5 w-40">
      <div />
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          move(-1, 0);
        }}
        className={btnClass}
        aria-label="Lên"
      >
        <ArrowUp className="w-5 h-5" />
      </button>
      <div />
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          move(0, -1);
        }}
        className={btnClass}
        aria-label="Trái"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          move(1, 0);
        }}
        className={btnClass}
        aria-label="Xuống"
      >
        <ArrowDown className="w-5 h-5" />
      </button>
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          move(0, 1);
        }}
        className={btnClass}
        aria-label="Phải"
      >
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
}
