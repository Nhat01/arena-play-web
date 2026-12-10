import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { playClearSfx, playTapSfx, playWinSfx } from '../shared/sfx';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import { generateOddQuestion } from './oddoneout/logic';
import type { OddOneOutGameProps, OddOneOutMode } from './oddoneout/types';

export function OddOneOutGame({
  config,
  disabled,
  onScoreChange,
  onFinish,
}: OddOneOutGameProps) {
  const targetCount = Math.max(10, Math.min(60, Math.floor(Number(config.targetCount) || 25)));
  const mode: OddOneOutMode =
    config.mode === 'visual' || config.mode === 'stroop' ? config.mode : 'mixed';

  const questions = useMemo(
    () =>
      Array.from({ length: targetCount }, (_, i) =>
        generateOddQuestion(config.seed, i, mode),
      ),
    [config.seed, targetCount, mode],
  );

  const [solved, setSolved] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [nowTick, setNowTick] = useState(0);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);

  const finishedRef = useRef(false);
  const cooldownTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSolved(0);
    setMistakes(0);
    setCooldownUntil(0);
    setWrongIdx(null);
    finishedRef.current = false;
  }, [questions]);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current !== null) window.clearTimeout(cooldownTimerRef.current);
    };
  }, []);

  const won = solved >= targetCount;

  useEffect(() => {
    const progress = Math.min(1, solved / Math.max(1, targetCount));
    onScoreChange(solved, progress);
    if (won && !disabled && !finishedRef.current) {
      finishedRef.current = true;
      playWinSfx();
      onFinish({ score: targetCount });
    }
  }, [solved, targetCount, won, disabled, onScoreChange, onFinish]);

  const isCoolingDown = cooldownUntil > nowTick;
  const q = questions[Math.min(solved, targetCount - 1)];

  const handleAnswer = useCallback(
    (choiceIdx: number) => {
      if (disabled || won || !q) return;
      if (Date.now() < cooldownUntil) return;

      const isCorrect =
        q.kind === 'visual' ? choiceIdx === q.oddIdx : choiceIdx === q.correctIdx;

      if (isCorrect) {
        const nextSolved = solved + 1;
        setSolved(nextSolved);
        setWrongIdx(null);
        if (nextSolved % 5 === 0) playClearSfx(2);
        else playTapSfx();
      } else {
        setMistakes((m) => m + 1);
        setWrongIdx(choiceIdx);
        const until = Date.now() + 480;
        setCooldownUntil(until);
        setNowTick(Date.now());
        if (cooldownTimerRef.current !== null) window.clearTimeout(cooldownTimerRef.current);
        cooldownTimerRef.current = window.setTimeout(() => {
          setNowTick(Date.now() + 10);
          setWrongIdx(null);
        }, 500);
      }
    },
    [disabled, won, q, cooldownUntil, solved],
  );

  useGameHotkeys({
    Digit1: () => q?.kind === 'stroop' && handleAnswer(0),
    Digit2: () => q?.kind === 'stroop' && handleAnswer(1),
    Digit3: () => q?.kind === 'stroop' && handleAnswer(2),
    Digit4: () => q?.kind === 'stroop' && handleAnswer(3),
  });

  const pct = Math.round((solved / Math.max(1, targetCount)) * 100);

  return (
    <div
      data-testid="oddoneout-game"
      className="flex flex-col items-center gap-2.5 sm:gap-4 p-1.5 sm:p-5 select-none w-full min-w-0"
    >
      {/* Thanh tiến độ */}
      <div className="w-full max-w-[368px] sm:max-w-[420px] space-y-1.5 px-0.5 tabular-nums">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="text-slate-300 font-semibold">
            Câu:{' '}
            <strong data-testid="oddoneout-score" className="font-mono text-emerald-300">
              {solved}/{targetCount}
            </strong>
          </span>
          <div className="flex items-center gap-3">
            <span className="text-slate-400 font-mono text-xs">
              Sai: <strong className={mistakes > 0 ? 'text-rose-300' : 'text-slate-200'}>{mistakes}</strong>
            </span>
            <span className="font-mono font-bold text-cyan-300 text-xs">{pct}%</span>
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-150 rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Câu hỏi chính */}
      {!won && q && (
        <div className="w-full max-w-[368px] sm:max-w-[420px] rounded-2xl bg-[#0e1726] border border-slate-700/75 p-3 sm:p-4 shadow-2xl overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={solved}
              initial={{ opacity: 0.35, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -6 }}
              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-slate-100">{q.prompt}</span>
                {isCoolingDown && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/40 text-rose-300 animate-pop shrink-0">
                    Sai! Chờ 0.5s
                  </span>
                )}
              </div>

              {q.kind === 'visual' ? (
                <div
                  data-testid="oddoneout-visual-grid"
                  className="grid gap-1.5 sm:gap-2 w-full aspect-square"
                  style={{
                    gridTemplateColumns: `repeat(${q.gridSize}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${q.gridSize}, minmax(0, 1fr))`,
                  }}
                >
                  {q.cells.map((cell, idx) => (
                    <button
                      key={idx}
                      type="button"
                      data-testid={`ooo-cell-${idx}`}
                      disabled={disabled || isCoolingDown}
                      aria-label={`Ô ${idx + 1}${cell.symbol ? ` ký hiệu ${cell.symbol}` : ''}`}
                      onPointerDown={(e) => {
                        if (e.pointerType === 'mouse' && e.button !== 0) return;
                        e.preventDefault();
                        handleAnswer(idx);
                      }}
                      onClick={(e) => {
                        if (e.detail === 0) handleAnswer(idx);
                      }}
                      style={{ backgroundColor: cell.bg, color: cell.fg }}
                      className={`min-w-0 min-h-0 rounded-xl border-2 flex items-center justify-center font-bold hover:scale-[1.03] active:scale-[0.92] cursor-pointer disabled:opacity-60 touch-manipulation ${
                        wrongIdx === idx
                          ? 'border-rose-400 ring-2 ring-rose-400/70 animate-shake'
                          : 'border-white/15 hover:border-white/55'
                      } ${q.gridSize >= 5 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'}`}
                    >
                      {cell.symbol}
                    </button>
                  ))}
                </div>
              ) : (
                <div data-testid="oddoneout-stroop" className="space-y-4 py-2">
                  <div className="rounded-2xl bg-[#090f1c] border border-slate-800 py-8 sm:py-10 px-4 flex items-center justify-center">
                    <span
                      data-testid="ooo-stroop-word"
                      style={{ color: q.inkHex }}
                      className="text-3xl sm:text-4xl font-black tracking-wide select-none animate-tactile-pop"
                    >
                      {q.wordText}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {q.options.map((opt, idx) => (
                      <button
                        key={opt.label}
                        type="button"
                        data-testid={`ooo-stroop-opt-${idx}`}
                        disabled={disabled || isCoolingDown}
                        onPointerDown={(e) => {
                          if (e.pointerType === 'mouse' && e.button !== 0) return;
                          e.preventDefault();
                          handleAnswer(idx);
                        }}
                        onClick={(e) => {
                          if (e.detail === 0) handleAnswer(idx);
                        }}
                        className={`py-3.5 px-3 rounded-xl border-2 bg-slate-900/90 hover:bg-slate-800 flex items-center justify-center gap-2.5 text-sm sm:text-base font-bold text-white active:scale-[0.93] cursor-pointer disabled:opacity-55 touch-manipulation ${
                          wrongIdx === idx
                            ? 'border-rose-400 ring-2 ring-rose-400/60 animate-shake'
                            : 'border-slate-700 hover:border-cyan-400/70'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: opt.hex }}
                        />
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {won && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Xuất sắc! Đã vượt qua toàn bộ {targetCount} câu phản xạ!
        </div>
      )}
    </div>
  );
}
