import { Flag, Pickaxe, RotateCcw, Sparkles } from 'lucide-react';

interface MinesweeperControlsProps {
  flagMode: boolean;
  won: boolean;
  disabled: boolean;
  onFlagModeChange: (value: boolean) => void;
  onReset: () => void;
}

/** Nút chuyển chế độ mở ô / cắm cờ, chơi lại và thông báo thắng. */
export function MinesweeperControls({
  flagMode,
  won,
  disabled,
  onFlagModeChange,
  onReset,
}: MinesweeperControlsProps) {
  return (
    <>
      <div className="w-full max-w-[400px] grid grid-cols-2 gap-1.5 sm:gap-2 text-xs">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onFlagModeChange(false);
          }}
          title="Chế độ mở ô (phím F để chuyển)"
          className={`py-2 sm:py-2.5 px-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer transition ${
            !flagMode
              ? 'bg-cyan-600 border-cyan-400 text-white shadow'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <Pickaxe className="w-4 h-4" /> Mở ô
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onFlagModeChange(true);
          }}
          title="Chế độ cắm cờ (phím F để chuyển)"
          className={`py-2 sm:py-2.5 px-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer transition ${
            flagMode
              ? 'bg-rose-600 border-rose-400 text-white shadow'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <Flag className="w-4 h-4" /> Cắm cờ
        </button>
        <button
          type="button"
          disabled={disabled || won}
          onClick={onReset}
          title="Chơi lại bàn này (phím R)"
          className="col-span-2 py-2 sm:py-2.5 px-3 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-cyan-300 font-bold flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer transition disabled:opacity-40"
        >
          <RotateCcw className="w-4 h-4" /> Chơi lại
          <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
            R
          </kbd>
        </button>
      </div>

      <p className="text-[11px] text-slate-400 text-center leading-tight">
        <span className="sm:hidden">Nhấn giữ 0.3s lên ô để cắm/gỡ cờ nhanh</span>
        <span className="hidden sm:inline">
          Mẹo mobile: Nhấn giữ 0.3s lên ô bất kỳ để cắm/gỡ cờ nhanh, hoặc bấm nút Cắm cờ ở dưới.
        </span>
      </p>

      {won && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Quét sạch toàn bộ bãi mìn!
        </div>
      )}
    </>
  );
}
