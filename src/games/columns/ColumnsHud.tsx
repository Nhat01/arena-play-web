import { Flame, Send, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { GemIcon } from './GemIcon';

/** Thanh tiến độ mục tiêu phong cách Bejeweled Blitz. */
export function BlitzTargetBar({ score, targetScore }: { score: number; targetScore: number | null }) {
  if (targetScore == null) return null;
  const pct = Math.min(100, Math.round((score / targetScore) * 100));
  return (
    <div className="w-full max-w-[460px] space-y-1.5 px-1">
      <div className="flex items-center justify-between text-xs tabular-nums">
        <span className="font-bold text-amber-200 flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 text-amber-400" />
          Mục tiêu Blitz:{' '}
          <strong className="font-mono text-white">
            {score}/{targetScore}
          </strong>
        </span>
        <span className="font-mono font-extrabold text-emerald-300">{pct}%</span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-950/90 overflow-hidden border border-amber-500/25">
        <div
          className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-200 rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** HUD gọn cho di động. */
export function MobileBlitzHud({
  score,
  combo,
  nextGems,
}: {
  score: number;
  combo: number;
  nextGems: [number, number, number];
}) {
  return (
    <div className="sm:hidden w-full max-w-[340px] flex items-center justify-between gap-2 px-1 py-1 tabular-nums">
      <div>
        <div className="text-[10px] uppercase tracking-wider text-amber-300/80 font-bold">Điểm Blitz</div>
        <div className="font-mono text-xl font-extrabold text-white leading-tight">{score}</div>
      </div>
      <div className="flex items-center gap-2.5">
        {combo >= 2 && (
          <span className="px-2 py-0.5 rounded-lg bg-amber-500/25 border border-amber-400/70 text-amber-200 font-mono text-xs font-extrabold">
            x{combo}
          </span>
        )}
        <div className="flex items-center gap-1 bg-slate-950/80 rounded-xl px-2 py-1 border border-amber-400/30">
          <span className="text-[10px] text-slate-400 pr-0.5">Tiếp</span>
          {nextGems.map((g, i) => (
            <div key={i} className="w-5 h-5 flex items-center justify-center">
              <GemIcon kind={g} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Cột trái desktop: điểm, combo, cột tiếp theo và nút nộp sớm. */
export function DesktopBlitzHud({
  score,
  combo,
  nextGems,
  disabled,
  gameOver,
  onFinish,
}: {
  score: number;
  combo: number;
  nextGems: [number, number, number];
  disabled: boolean;
  gameOver: boolean;
  onFinish: () => void;
}) {
  return (
    <div className="hidden sm:flex flex-col gap-3 w-36 tabular-nums">
      <div className="rounded-2xl bg-gradient-to-b from-[#132654] to-[#0a1430] border border-amber-400/45 p-3.5 text-center shadow-xl space-y-1">
        <div className="text-[10px] uppercase tracking-widest font-bold text-amber-300">Điểm Blitz</div>
        <div className="font-mono text-2xl font-extrabold text-white">{score}</div>
        {combo >= 2 && (
          <motion.div
            key={combo}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400 text-amber-200 text-xs font-extrabold"
          >
            <Flame className="w-3 h-3" /> x{combo}
          </motion.div>
        )}
      </div>

      <div className="rounded-2xl bg-gradient-to-b from-[#132654] to-[#0a1430] border border-amber-400/45 p-3 text-center space-y-2 shadow-xl">
        <div className="text-[10px] uppercase tracking-widest font-bold text-amber-300">Cột tiếp</div>
        <div className="flex flex-col items-center gap-1 bg-[#070f24] rounded-xl p-2 border border-amber-400/25">
          {nextGems.map((g, i) => (
            <div key={i} className="w-8 h-8 flex items-center justify-center">
              <GemIcon kind={g} />
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        disabled={disabled || gameOver}
        onClick={onFinish}
        className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95 transition-transform"
      >
        <Send className="w-3.5 h-3.5" /> Nộp sớm
      </button>
    </div>
  );
}

/** Banner combo trôi nổi trên bàn chơi. */
export function ComboBanner({ text, seq }: { text: string | null; seq: number }) {
  return (
    <AnimatePresence>
      {text && (
        <motion.div
          key={`${seq}-${text}`}
          initial={{ opacity: 0, y: 8, scale: 0.85 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.92 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 text-white font-extrabold text-xs shadow-lg pointer-events-none whitespace-nowrap z-30"
        >
          {text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Lớp phủ kết thúc ván. */
export function ColumnsGameOver({
  gameOver,
  score,
  targetScore,
}: {
  gameOver: boolean;
  score: number;
  targetScore: number | null;
}) {
  if (!gameOver) return null;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 rounded-[14px] bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center z-40"
    >
      {targetScore != null && score >= targetScore ? (
        <>
          <Sparkles className="w-9 h-9 text-amber-300 mb-2" />
          <div className="text-lg font-extrabold text-emerald-300">HOÀN THÀNH BLITZ!</div>
          <div className="text-xs text-slate-200 mt-1 tabular-nums">Đạt {score} điểm</div>
        </>
      ) : (
        <>
          <div className="text-xl font-extrabold text-rose-400">HẾT CỘT!</div>
          <div className="text-xs text-slate-300 mt-1 tabular-nums">Điểm: {score}</div>
        </>
      )}
    </motion.div>
  );
}
