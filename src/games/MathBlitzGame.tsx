import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calculator, Flame, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { getMathStreakLabel } from './tier1Logic';

interface MathBlitzConfig {
  seed: number;
  targetCount: number;
  maxNumber: number;
  ops: 'addsub' | 'basic' | 'all';
}

interface Props {
  config: MathBlitzConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

interface Question {
  text: string;
  answer: number;
  choices: number[];
}

function generateQuestions(seed: number, count: number, maxNum: number, ops: MathBlitzConfig['ops']): Question[] {
  const rng = createRng(seed);
  const opPool = ops === 'addsub' ? ['+', '-'] : ops === 'basic' ? ['+', '-', '×'] : ['+', '-', '×', '÷'];
  const list: Question[] = [];

  for (let i = 0; i < count; i++) {
    const op = rng.pick(opPool);
    let a = 0;
    let b = 0;
    let answer = 0;

    if (op === '+') {
      a = rng.int(2, maxNum + 1);
      b = rng.int(2, maxNum + 1);
      answer = a + b;
    } else if (op === '-') {
      a = rng.int(5, maxNum + 1);
      b = rng.int(1, a);
      answer = a - b;
    } else if (op === '×') {
      const cap = Math.max(9, Math.min(25, Math.floor(Math.sqrt(maxNum * 6))));
      a = rng.int(2, cap + 1);
      b = rng.int(2, 13);
      answer = a * b;
    } else {
      b = rng.int(2, 13);
      answer = rng.int(2, Math.max(6, Math.min(30, Math.floor(maxNum / 2))));
      a = b * answer;
    }

    const choiceSet = new Set<number>([answer]);
    const offsets = [-10, -3, -2, -1, 1, 2, 3, 10, -4, 4, 5, -5];
    let guard = 0;
    while (choiceSet.size < 4 && guard++ < 40) {
      const cand = answer + rng.pick(offsets);
      if (cand >= 0) choiceSet.add(cand);
    }
    while (choiceSet.size < 4) {
      choiceSet.add(answer + choiceSet.size);
    }

    list.push({
      text: `${a} ${op} ${b} = ?`,
      answer,
      choices: rng.shuffle([...choiceSet]),
    });
  }
  return list;
}

export function MathBlitzGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, targetCount, maxNumber, ops } = config;
  const questions = useMemo(
    () => generateQuestions(seed, targetCount, maxNumber, ops),
    [seed, targetCount, maxNumber, ops],
  );

  const [idx, setIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [wrongChoice, setWrongChoice] = useState<number | null>(null);
  const [cooldown, setCooldown] = useState(false);
  const [correctPop, setCorrectPop] = useState<{ id: number; text: string } | null>(null);
  const [pressedKeyIdx, setPressedKeyIdx] = useState<number | null>(null);
  const popTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setIdx(0);
    setStreak(0);
    setBestStreak(0);
    setWrongChoice(null);
    setCooldown(false);
    setCorrectPop(null);
  }, [questions]);

  useEffect(() => {
    return () => {
      if (popTimerRef.current) window.clearTimeout(popTimerRef.current);
    };
  }, []);

  const won = idx >= targetCount;

  useEffect(() => {
    onScoreChange(idx, idx / Math.max(1, targetCount));
    if (won && !disabled) {
      onFinish({ score: targetCount });
    }
  }, [idx, targetCount, won, disabled, onScoreChange, onFinish]);

  const pickChoice = useCallback(
    (choice: number) => {
      if (disabled || won || cooldown) return;
      const cur = questions[idx];
      if (!cur) return;
      if (choice === cur.answer) {
        const nextStreak = streak + 1;
        setWrongChoice(null);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setCorrectPop({
          id: idx + 1,
          text: nextStreak >= 3 ? `Chuỗi ×${nextStreak}` : '+1 Chính xác',
        });
        if (popTimerRef.current) window.clearTimeout(popTimerRef.current);
        popTimerRef.current = window.setTimeout(() => setCorrectPop(null), 550);
        setIdx((i) => i + 1);
      } else {
        setStreak(0);
        setWrongChoice(choice);
        setCooldown(true);
        setTimeout(() => {
          setCooldown(false);
          setWrongChoice(null);
        }, 420);
      }
    },
    [disabled, won, cooldown, questions, idx, streak],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const cur = questions[idx];
      if (!cur) return;
      if (e.key >= '1' && e.key <= '4') {
        const ki = Number(e.key) - 1;
        const c = cur.choices[ki];
        if (c !== undefined) {
          setPressedKeyIdx(ki);
          window.setTimeout(() => setPressedKeyIdx(null), 120);
          pickChoice(c);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [questions, idx, pickChoice]);

  const cur = questions[idx];
  const pct = Math.round((idx / Math.max(1, targetCount)) * 100);
  const streakLabel = getMathStreakLabel(streak);

  return (
    <div
      data-testid="mathblitz-game"
      className="flex flex-col items-center justify-center gap-5 p-4 sm:p-8 select-none max-w-lg mx-auto"
    >
      <div className="w-full space-y-2">
        <div className="flex items-center justify-between text-xs gap-2">
          <div className="flex items-center gap-2 text-slate-300 font-semibold">
            <Calculator className="w-4 h-4 text-cyan-400" />
            <span>
              Câu <strong className="font-mono tabular-nums text-white">{Math.min(idx + 1, targetCount)}</strong>/{targetCount}
            </span>
            {streak >= 2 && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-300 font-bold">
                  <Flame className="w-3.5 h-3.5" /> ×{streak}
                  {streakLabel ? ` (${streakLabel})` : ''}
                </span>
              </>
            )}
          </div>
          <span className="font-mono tabular-nums font-bold text-emerald-300">{pct}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-150 rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {cur && !won ? (
        <>
          <div className="relative w-full">
            <AnimatePresence>
              {correctPop && (
                <motion.div
                  key={correctPop.id}
                  initial={{ opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: -12, scale: 1 }}
                  exit={{ opacity: 0, y: -22 }}
                  transition={{ duration: 0.25 }}
                  className="absolute -top-3 right-4 z-20 font-mono text-xs font-extrabold text-emerald-300 pointer-events-none"
                >
                  {correctPop.text}
                </motion.div>
              )}
            </AnimatePresence>

            <div
              className={`w-full rounded-3xl bg-slate-900/90 border py-9 sm:py-10 px-4 text-center shadow-2xl overflow-hidden transition-colors duration-150 ${
                wrongChoice !== null
                  ? 'border-rose-500/70 animate-shake'
                  : streak >= 5
                    ? 'border-amber-400/50'
                    : 'border-slate-700/80'
              }`}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.96 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="font-mono tabular-nums text-4xl sm:text-5xl font-extrabold tracking-tight text-white"
                >
                  {cur.text}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="w-full grid grid-cols-2 gap-3">
            {cur.choices.map((c, ci) => {
              const isWrong = wrongChoice === c;
              const isKeyPressed = pressedKeyIdx === ci;
              return (
                <motion.button
                  key={`${idx}-${ci}-${c}`}
                  type="button"
                  disabled={disabled || cooldown}
                  whileTap={disabled || cooldown ? undefined : { scale: 0.95 }}
                  animate={isKeyPressed ? { scale: 0.95 } : { scale: 1 }}
                  transition={{ duration: 0.1 }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    pickChoice(c);
                  }}
                  className={`relative py-5 px-4 rounded-2xl border-2 font-mono tabular-nums text-2xl sm:text-3xl font-extrabold touch-manipulation cursor-pointer transition-colors ${
                    isWrong
                      ? 'bg-rose-500/25 border-rose-500 text-rose-200 animate-shake'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 hover:border-cyan-400/70 text-white'
                  }`}
                >
                  <span className="hidden sm:block absolute top-2 left-3 text-[10px] text-slate-500 font-normal">
                    [{ci + 1}]
                  </span>
                  {c}
                </motion.button>
              );
            })}
          </div>
        </>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-2 py-4"
        >
          <div className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-base font-bold">
            <Sparkles className="w-5 h-5" /> Hoàn thành {targetCount} phép tính!
          </div>
          {bestStreak >= 3 && (
            <div className="text-xs text-slate-400">
              Chuỗi đúng dài nhất: <strong className="font-mono text-amber-300">×{bestStreak}</strong>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
