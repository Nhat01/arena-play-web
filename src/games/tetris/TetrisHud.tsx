import { Send, Sparkles } from 'lucide-react';
import { MiniPiece } from './MiniPiece';
import type { TetrisHud } from './types';

/** Thanh tiến độ mục tiêu số hàng. */
export function TargetProgress({ hud, targetLines }: { hud: TetrisHud; targetLines: number | null }) {
  if (targetLines == null) return null;
  const pct = Math.min(100, Math.round((hud.lines / targetLines) * 100));
  return (
    <div className="w-full max-w-[460px] rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2 space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-300">
          Mục tiêu: <strong className="font-mono text-cyan-300">{hud.lines}/{targetLines}</strong> lines
        </span>
        <span className="font-mono font-bold text-emerald-300">{pct}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-200 rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** HUD gọn cho di động: Giữ + Lines + Tiếp. */
export function MobileHud({
  hud,
  targetLines,
  onHold,
}: {
  hud: TetrisHud;
  targetLines: number | null;
  onHold: () => void;
}) {
  return (
    <div className="sm:hidden w-full max-w-[360px] grid grid-cols-3 gap-2 text-center">
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onHold();
        }}
        className="rounded-xl bg-slate-900/90 border border-slate-800 p-1.5 flex flex-col items-center justify-center touch-manipulation active:bg-slate-800"
      >
        <span className="text-[10px] text-slate-400 uppercase font-bold">Giữ</span>
        <div className="scale-75 -my-1.5">
          <MiniPiece type={hud.hold} />
        </div>
      </button>
      <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-1.5 flex flex-col justify-center">
        <div className="text-[10px] text-slate-400 uppercase">Lines · Cấp {hud.level}</div>
        <div className="font-mono text-base font-extrabold text-cyan-300">
          {hud.lines}
          {targetLines != null ? `/${targetLines}` : ''}
        </div>
      </div>
      <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-1.5 flex flex-col items-center justify-center">
        <span className="text-[10px] text-slate-400 uppercase font-bold">Tiếp</span>
        <div className="scale-75 -my-1.5">
          <MiniPiece type={hud.next[0] ?? null} />
        </div>
      </div>
    </div>
  );
}

/** Cột trái desktop: khối Giữ và thống kê. */
export function DesktopLeftHud({ hud, targetLines }: { hud: TetrisHud; targetLines: number | null }) {
  return (
    <div className="hidden sm:flex flex-col gap-3 w-32">
      <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-center flex-1 sm:flex-none">
        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">Giữ (C)</div>
        <MiniPiece type={hud.hold} />
      </div>
      <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-2 flex-1 sm:flex-none text-center">
        <div>
          <div className="text-[10px] uppercase text-slate-400">Số Line</div>
          <div className="font-mono tabular-nums text-lg font-extrabold text-cyan-300">
            {hud.lines}
            {targetLines != null ? `/${targetLines}` : ''}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1 text-xs">
          <div>
            <div className="text-[10px] text-slate-400">Điểm</div>
            <div className="font-mono tabular-nums font-bold text-white">{hud.score}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">Cấp</div>
            <div className="font-mono tabular-nums font-bold text-amber-300">{hud.level}</div>
          </div>
        </div>
        {hud.combo >= 2 && (
          <div className="text-[11px] font-mono tabular-nums font-bold text-emerald-300">
            Combo ×{hud.combo}
          </div>
        )}
      </div>
    </div>
  );
}

/** Cột phải desktop: hàng chờ kế tiếp và nút nộp sớm. */
export function DesktopRightHud({
  hud,
  disabled,
  onSubmitEarly,
}: {
  hud: TetrisHud;
  disabled: boolean;
  onSubmitEarly: () => void;
}) {
  return (
    <div className="hidden sm:flex flex-col gap-3 w-32">
      <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-center space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Tiếp theo</div>
        {hud.next.map((t, i) => (
          <MiniPiece key={i} type={t} />
        ))}
      </div>
      <button
        type="button"
        disabled={disabled || hud.gameOver}
        onClick={onSubmitEarly}
        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
      >
        <Send className="w-3.5 h-3.5" /> Nộp sớm
      </button>
    </div>
  );
}

/** Lớp phủ khi kết thúc ván. */
export function GameOverOverlay({ hud }: { hud: TetrisHud }) {
  if (!hud.gameOver) return null;
  return (
    <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center p-4 text-center">
      {hud.completed ? (
        <>
          <Sparkles className="w-8 h-8 text-emerald-400 mb-2" />
          <div className="text-lg font-extrabold text-emerald-300">HOÀN THÀNH!</div>
          <div className="text-xs text-slate-300 mt-1">Đạt đủ {hud.lines} lines</div>
        </>
      ) : (
        <>
          <div className="text-xl font-extrabold text-rose-400">GAME OVER</div>
          <div className="text-xs text-slate-300 mt-1">Đã xóa: {hud.lines} lines</div>
        </>
      )}
    </div>
  );
}
