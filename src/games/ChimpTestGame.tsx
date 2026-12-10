import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Sparkles } from 'lucide-react';
import { playClearSfx, playTapSfx, playWinSfx } from '../shared/sfx';
import {
  CHIMP_COLS,
  generateChimpLayout,
  getChimpTargetCount,
} from './chimptest/logic';
import type { ChimpTestGameProps } from './chimptest/types';

type ChimpPhase = 'showing' | 'hidden' | 'mistake' | 'cleared';

export function ChimpTestGame({
  config,
  disabled,
  onScoreChange,
  onFinish,
}: ChimpTestGameProps) {
  const totalLevels = Math.max(3, Math.min(10, Math.floor(Number(config.levels) || 6)));
  const startCount = Math.max(3, Math.min(7, Math.floor(Number(config.startCount) || 4)));

  const [levelIdx, setLevelIdx] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [nextNum, setNextNum] = useState(1);
  const [phase, setPhase] = useState<ChimpPhase>('showing');
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [justHitIdx, setJustHitIdx] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);

  const finishedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const hitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLevelIdx(0);
    setAttempt(0);
    setNextNum(1);
    setPhase('showing');
    setWrongIdx(null);
    setJustHitIdx(null);
    setMistakes(0);
    finishedRef.current = false;
  }, [config.seed, totalLevels, startCount]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (hitTimerRef.current !== null) window.clearTimeout(hitTimerRef.current);
    };
  }, []);

  const layout = useMemo(
    () => generateChimpLayout(config.seed, levelIdx, attempt, startCount),
    [config.seed, levelIdx, attempt, startCount],
  );

  const targetCount = getChimpTargetCount(startCount, levelIdx);
  const clearedLevels = levelIdx + (phase === 'cleared' ? 1 : 0);
  const wonAll = clearedLevels >= totalLevels && phase === 'cleared';

  useEffect(() => {
    const partial =
      phase === 'cleared' ? 1 : Math.max(0, nextNum - 1) / Math.max(1, targetCount);
    const progress = Math.min(1, (levelIdx + partial) / totalLevels);
    onScoreChange(Math.min(totalLevels, clearedLevels), progress);

    if (wonAll && !disabled && !finishedRef.current) {
      finishedRef.current = true;
      playWinSfx();
      onFinish({ score: totalLevels });
    }
  }, [
    phase,
    nextNum,
    targetCount,
    levelIdx,
    totalLevels,
    clearedLevels,
    wonAll,
    disabled,
    onScoreChange,
    onFinish,
  ]);

  useEffect(() => {
    if (phase !== 'cleared' || levelIdx + 1 >= totalLevels) return;
    playClearSfx(levelIdx + 1);
    timerRef.current = window.setTimeout(() => {
      setLevelIdx((l) => l + 1);
      setAttempt(0);
      setNextNum(1);
      setPhase('showing');
      setWrongIdx(null);
    }, 480);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [phase, levelIdx, totalLevels]);

  const handleCellTap = useCallback(
    (cellIdx: number, num: number | null) => {
      if (disabled || phase === 'cleared' || phase === 'mistake') return;
      if (num === null || num < nextNum) return;

      if (num === nextNum) {
        playTapSfx();
        setJustHitIdx(cellIdx);
        if (hitTimerRef.current !== null) window.clearTimeout(hitTimerRef.current);
        hitTimerRef.current = window.setTimeout(() => setJustHitIdx(null), 220);
        if (nextNum >= targetCount) {
          setPhase('cleared');
          return;
        }
        if (nextNum === 1) {
          setPhase('hidden');
        }
        setNextNum((n) => n + 1);
        return;
      }

      // Chạm sai số -> hé mở vị trí đúng trong 750ms rồi xáo lại màn hiện tại
      setMistakes((m) => m + 1);
      setWrongIdx(cellIdx);
      setPhase('mistake');
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setAttempt((a) => a + 1);
        setNextNum(1);
        setWrongIdx(null);
        setPhase('showing');
      }, 780);
    },
    [disabled, phase, nextNum, targetCount],
  );

  const pct = Math.round((clearedLevels / Math.max(1, totalLevels)) * 100);

  return (
    <div
      data-testid="chimptest-game"
      className="flex flex-col items-center gap-2.5 sm:gap-3.5 p-1.5 sm:p-4 select-none w-full min-w-0"
    >
      {/* Thanh trạng thái */}
      <div className="w-full max-w-[360px] sm:max-w-[400px] space-y-1.5 px-0.5 tabular-nums">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <span className="text-slate-300 font-semibold">
              Màn{' '}
              <strong data-testid="chimptest-level" className="font-mono text-cyan-300">
                {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
              </strong>
            </span>
            <span className="text-slate-300 font-semibold">
              Độ dài:{' '}
              <strong className="font-mono text-amber-300">{targetCount} số</strong>
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-slate-400 font-mono text-xs">
              Lỗi: <strong className={mistakes > 0 ? 'text-rose-300' : 'text-slate-200'}>{mistakes}</strong>
            </span>
            <span className="font-mono font-bold text-emerald-300 text-xs">{pct}%</span>
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-200 rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Lưới 4×5 */}
      <div className="relative w-full max-w-[340px] sm:max-w-[380px] rounded-2xl bg-[#0e1726] border border-slate-700/75 p-2.5 sm:p-3 shadow-2xl">
        <div
          data-testid="chimptest-board"
          className="grid gap-2 w-full"
          style={{
            gridTemplateColumns: `repeat(${CHIMP_COLS}, minmax(0, 1fr))`,
            gridTemplateRows: 'repeat(5, minmax(0, 1fr))',
            aspectRatio: '4 / 5',
          }}
        >
          {layout.map((num, idx) => {
            if (num === null) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-w-0 min-h-0 rounded-xl bg-[#0b1322]/70 border border-slate-800/40"
                />
              );
            }

            const isSolved = num < nextNum;
            const showDigit = phase === 'showing' || phase === 'mistake';
            const isWrong = phase === 'mistake' && wrongIdx === idx;
            const isMasked = phase === 'hidden' && !isSolved;
            const isJustHit = justHitIdx === idx;

            return (
              <button
                key={`cell-${idx}-${num}`}
                type="button"
                data-testid={`chimp-num-${num}`}
                disabled={disabled || isSolved || phase === 'cleared' || phase === 'mistake'}
                aria-label={isMasked ? `Ô ẩn thứ tự` : `Số ${num}`}
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse' && e.button !== 0) return;
                  e.preventDefault();
                  handleCellTap(idx, num);
                }}
                onClick={(e) => {
                  if (e.detail === 0) handleCellTap(idx, num);
                }}
                className={`relative min-w-0 min-h-0 overflow-hidden leading-none rounded-xl border-2 flex items-center justify-center font-mono text-2xl sm:text-3xl font-extrabold tabular-nums touch-manipulation ${
                  isSolved
                    ? 'bg-emerald-500/15 border-emerald-500/25 text-transparent opacity-30'
                    : isWrong
                      ? 'bg-rose-500/25 border-rose-400 text-rose-200 animate-shake'
                      : isMasked
                        ? 'bg-slate-100 border-white text-slate-900 shadow-md cursor-pointer hover:bg-cyan-100 active:scale-[0.92] animate-chimp-mask'
                        : 'bg-gradient-to-b from-slate-700 to-slate-800 border-cyan-400/80 text-white shadow-[0_0_12px_rgba(34,211,238,0.18)] cursor-pointer hover:border-cyan-300 active:scale-[0.92]'
                }`}
              >
                {showDigit ? num : isMasked ? '' : ''}
                {isJustHit && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1 rounded-lg border-2 border-emerald-300 animate-click-ripple"
                  />
                )}
              </button>
            );
          })}
        </div>

        {phase === 'cleared' && !wonAll && (
          <div className="pointer-events-none absolute inset-0 rounded-2xl bg-emerald-500/15 border-2 border-emerald-400 flex items-center justify-center z-20 animate-pop">
            <span className="px-4 py-1.5 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-lg">
              Chuẩn xác! +1 số ở màn sau
            </span>
          </div>
        )}
      </div>

      {wonAll ? (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Trí nhớ siêu phàm! Đã hoàn thành cả {totalLevels} màn!
        </div>
      ) : (
        <p className="text-[11px] text-slate-400 text-center flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>
            {phase === 'showing'
              ? 'Ghi nhớ vị trí các số, bấm số 1 để bắt đầu (các số còn lại sẽ úp lại).'
              : phase === 'mistake'
                ? 'Sai thứ tự rồi! Hãy nhìn nhanh vị trí để thử lại.'
                : `Chạm tiếp ô có số ${nextNum}...`}
          </span>
        </p>
      )}
    </div>
  );
}
