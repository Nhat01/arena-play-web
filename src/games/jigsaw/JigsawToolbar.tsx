import { Eye, Grid, Undo2 } from 'lucide-react';

interface JigsawToolbarProps {
  pct: number;
  currentScore: number;
  totalPieces: number;
  disabled: boolean;
  showGhost: boolean;
  onReturnLoose: () => void;
  onToggleGhost: () => void;
  onShowRefChange: (show: boolean) => void;
}

/** Thanh công cụ của trò ghép hình: tiến độ, gom mảnh lẻ, nền mờ và xem mẫu. */
export function JigsawToolbar({
  pct,
  currentScore,
  totalPieces,
  disabled,
  showGhost,
  onReturnLoose,
  onToggleGhost,
  onShowRefChange,
}: JigsawToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-semibold text-slate-200">
          Tiến độ ghép:{' '}
          <strong className="font-mono text-emerald-300">
            {pct}% ({currentScore}/{totalPieces})
          </strong>
        </span>
        <span className="text-slate-400 hidden md:inline">
          Kéo mảnh vào khung, ghép các mảnh khớp gần nhau để tự liên kết thành cụm
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={onReturnLoose}
          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
          title="Thu các mảnh chưa liên kết về khay (phím F)"
        >
          <Undo2 className="w-3.5 h-3.5" /> Gom mảnh lẻ
          <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
            F
          </kbd>
        </button>
        <button
          type="button"
          onClick={onToggleGhost}
          title="Bật/tắt nền mờ (phím G)"
          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer transition ${
            showGhost
              ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-200'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <Grid className="w-3.5 h-3.5" /> Nền mờ
          <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
            G
          </kbd>
        </button>
        <button
          type="button"
          onPointerDown={() => onShowRefChange(true)}
          onPointerUp={() => onShowRefChange(false)}
          onPointerLeave={() => onShowRefChange(false)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-cyan-400" /> Giữ xem mẫu
        </button>
      </div>
    </div>
  );
}
