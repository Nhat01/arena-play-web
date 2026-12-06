import { Flag, Pickaxe, Sparkles } from 'lucide-react';

interface MinesweeperControlsProps {
  flagMode: boolean;
  won: boolean;
  onFlagModeChange: (value: boolean) => void;
}

/** Nút chuyển chế độ mở ô / cắm cờ và thông báo thắng. */
export function MinesweeperControls({ flagMode, won, onFlagModeChange }: MinesweeperControlsProps) {
  return (
    <>
      <div className="w-full max-w-[400px] grid grid-cols-2 gap-2 text-xs">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onFlagModeChange(false);
          }}
          className={`py-2.5 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer transition ${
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
          className={`py-2.5 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer transition ${
            flagMode
              ? 'bg-rose-600 border-rose-400 text-white shadow'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <Flag className="w-4 h-4" /> Cắm cờ
        </button>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Mẹo mobile: Nhấn giữ 0.3s lên ô bất kỳ để cắm/gỡ cờ nhanh, hoặc bấm nút Cắm cờ ở dưới.
      </p>

      {won && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Quét sạch toàn bộ bãi mìn!
        </div>
      )}
    </>
  );
}
