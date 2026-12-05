import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calculator, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';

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
  const [wrongChoice, setWrongChoice] = useState<number | null>(null);
  const [cooldown, setCooldown] = useState(false);

  useEffect(() => {
    setIdx(0);
    setWrongChoice(null);
    setCooldown(false);
  }, [questions]);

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
        setWrongChoice(null);
        setIdx((i) => i + 1);
      } else {
        setWrongChoice(choice);
        setCooldown(true);
        setTimeout(() => {
          setCooldown(false);
          setWrongChoice(null);
        }, 420);
      }
    },
    [disabled, won, cooldown, questions, idx],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const cur = questions[idx];
      if (!cur) return;
      if (e.key >= '1' && e.key <= '4') {
        const c = cur.choices[Number(e.key) - 1];
        if (c !== undefined) pickChoice(c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [questions, idx, pickChoice]);

  const cur = questions[idx];
  const pct = Math.round((idx / Math.max(1, targetCount)) * 100);

  return (
    <div className="flex flex-col items-center justify-center gap-6 p-4 sm:p-8 select-none max-w-lg mx-auto">
      <div className="w-full space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Calculator className="w-4 h-4 text-cyan-400" />
            Câu <strong className="font-mono text-white">{Math.min(idx + 1, targetCount)}</strong>/{targetCount}
          </span>
          <span className="font-mono font-bold text-emerald-300">{pct}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-150 rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {cur && !won ? (
        <>
          <div className="w-full rounded-3xl bg-slate-900/90 border border-slate-700/80 py-10 px-4 text-center shadow-2xl">
            <div className="font-mono text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
              {cur.text}
            </div>
          </div>

          <div className="w-full grid grid-cols-2 gap-3">
            {cur.choices.map((c, ci) => {
              const isWrong = wrongChoice === c;
              return (
                <button
                  key={`${idx}-${ci}-${c}`}
                  type="button"
                  disabled={disabled || cooldown}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    pickChoice(c);
                  }}
                  className={`relative py-5 px-4 rounded-2xl border-2 font-mono text-2xl sm:text-3xl font-extrabold touch-manipulation cursor-pointer transition active:scale-95 ${
                    isWrong
                      ? 'bg-rose-500/25 border-rose-500 text-rose-200'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 hover:border-cyan-400/70 text-white'
                  }`}
                >
                  <span className="hidden sm:block absolute top-2 left-3 text-[10px] text-slate-500 font-normal">
                    [{ci + 1}]
                  </span>
                  {c}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-base font-bold animate-pop">
          <Sparkles className="w-5 h-5" /> Hoàn thành xuất sắc {targetCount} phép tính!
        </div>
      )}
    </div>
  );
}
