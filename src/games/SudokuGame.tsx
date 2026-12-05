import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eraser, Heart, HeartCrack, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { toast } from '../components/Toast';

interface SudokuConfig {
  seed: number;
  clues: number;
  maxMistakes?: number;
  blanks: number;
}

interface Props {
  config: SudokuConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number; failed?: boolean }) => void;
}

function generateSudoku(seed: number, clues: number) {
  const rng = createRng(seed);
  const digits = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const bandOrderR = rng.shuffle([0, 1, 2]);
  const bandOrderC = rng.shuffle([0, 1, 2]);
  const rowMap: number[] = [];
  const colMap: number[] = [];
  for (const b of bandOrderR) {
    for (const o of rng.shuffle([0, 1, 2])) rowMap.push(b * 3 + o);
  }
  for (const b of bandOrderC) {
    for (const o of rng.shuffle([0, 1, 2])) colMap.push(b * 3 + o);
  }

  const solution = Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => {
      const rr = rowMap[r];
      const cc = colMap[c];
      const val = (rr * 3 + Math.floor(rr / 3) + cc) % 9;
      return digits[val];
    }),
  );

  const allIdx = rng.shuffle(Array.from({ length: 81 }, (_, i) => i));
  const keepSet = new Set(allIdx.slice(0, clues));
  const initial = solution.map((row, r) =>
    row.map((v, c) => (keepSet.has(r * 9 + c) ? v : 0)),
  );
  return { solution, initial };
}

export function SudokuGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, clues, blanks, maxMistakes = 3 } = config;
  const { solution, initial } = useMemo(() => generateSudoku(seed, clues), [seed, clues]);

  const [board, setBoard] = useState<number[][]>(() => initial.map((r) => r.slice()));
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);

  useEffect(() => {
    setBoard(initial.map((r) => r.slice()));
    setSelected(null);
    setMistakes(0);
    setWrongFlash(null);
  }, [initial]);

  const correctBlanks = useMemo(() => {
    let okCount = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (initial[r][c] === 0 && board[r][c] === solution[r][c]) okCount++;
      }
    }
    return okCount;
  }, [board, initial, solution]);

  const failedOut = mistakes >= maxMistakes;
  const won = !failedOut && correctBlanks >= blanks;

  useEffect(() => {
    if (failedOut) return;
    onScoreChange(correctBlanks, correctBlanks / Math.max(1, blanks));
    if (won && !disabled) {
      onFinish({ score: blanks });
    }
  }, [correctBlanks, blanks, won, failedOut, disabled, onScoreChange, onFinish]);

  const setCell = useCallback(
    (num: number) => {
      if (disabled || won || failedOut || !selected) return;
      const { r, c } = selected;
      // Khong cho sua o goi y hoac o da dien dung
      if (initial[r][c] !== 0 || board[r][c] === solution[r][c]) return;

      if (num === 0) {
        setBoard((prev) => {
          const next = prev.map((row) => row.slice());
          next[r][c] = 0;
          return next;
        });
        return;
      }

      if (num === solution[r][c]) {
        setBoard((prev) => {
          const next = prev.map((row) => row.slice());
          next[r][c] = num;
          return next;
        });
      } else {
        const nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        setWrongFlash(`${r}-${c}`);
        setTimeout(() => setWrongFlash(null), 400);

        if (nextMistakes >= maxMistakes) {
          toast.error(`Bạn đã sai ${nextMistakes}/${maxMistakes} lần và bị loại!`);
          onFinish({ score: 0, failed: true });
        } else {
          toast.error(`Sai rồi! Còn ${maxMistakes - nextMistakes} lần thử.`);
        }
      }
    },
    [disabled, won, failedOut, selected, initial, board, solution, mistakes, maxMistakes, onFinish],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled || won || failedOut) return;
      if (e.key >= '1' && e.key <= '9') {
        setCell(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        setCell(0);
      } else if (selected && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const dr = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
        const dc = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        setSelected({
          r: (selected.r + dr + 9) % 9,
          c: (selected.c + dc + 9) % 9,
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, won, failedOut, selected, setCell]);

  const selVal = selected ? board[selected.r][selected.c] : 0;

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-5 select-none">
      <div className="w-full max-w-[440px] flex items-center justify-between gap-2 text-xs">
        <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold">
          Tiến độ:{' '}
          <strong className="font-mono text-emerald-300">
            {Math.round((correctBlanks / Math.max(1, blanks)) * 100)}%
          </strong>{' '}
          ({correctBlanks}/{blanks})
        </span>

        <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-1.5">
          <span className="text-slate-400">Lỗi:</span>
          <span className="font-mono font-bold text-rose-300">
            {mistakes}/{maxMistakes}
          </span>
          <div className="flex items-center gap-0.5 ml-1">
            {Array.from({ length: maxMistakes }, (_, i) =>
              i < maxMistakes - mistakes ? (
                <Heart key={i} className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              ) : (
                <HeartCrack key={i} className="w-3.5 h-3.5 text-slate-600" />
              ),
            )}
          </div>
        </div>
      </div>

      {/* 9x9 Grid */}
      <div className="relative w-full max-w-[420px] aspect-square rounded-xl overflow-hidden border-2 border-slate-500 bg-slate-950 grid grid-cols-9">
        {board.map((row, r) =>
          row.map((val, c) => {
            const isFixed = initial[r][c] !== 0;
            const isSolvedCell = !isFixed && val === solution[r][c];
            const isSel = selected?.r === r && selected?.c === c;
            const isRelated =
              selected &&
              (selected.r === r ||
                selected.c === c ||
                (Math.floor(selected.r / 3) === Math.floor(r / 3) &&
                  Math.floor(selected.c / 3) === Math.floor(c / 3)));
            const isSameNum = selVal !== 0 && val === selVal;
            const isWrong = wrongFlash === `${r}-${c}`;

            const borderR = c === 2 || c === 5 ? 'border-r-2 border-r-slate-500' : 'border-r border-r-slate-800';
            const borderB = r === 2 || r === 5 ? 'border-b-2 border-b-slate-500' : 'border-b border-b-slate-800';

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={disabled || failedOut}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setSelected({ r, c });
                }}
                className={`flex items-center justify-center font-mono text-base sm:text-lg font-bold touch-manipulation cursor-pointer transition-colors ${borderR} ${borderB} ${
                  isWrong
                    ? 'bg-rose-600/60 text-white'
                    : isSel
                      ? 'bg-indigo-600/45 text-white'
                      : isSameNum
                        ? 'bg-cyan-500/25 text-cyan-200'
                        : isRelated
                          ? 'bg-slate-800/75'
                          : 'bg-slate-950'
                } ${isFixed ? 'text-slate-100' : isSolvedCell ? 'text-emerald-300' : 'text-cyan-300'}`}
              >
                {val > 0 ? val : ''}
              </button>
            );
          }),
        )}

        {failedOut && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
            <HeartCrack className="w-10 h-10 text-rose-400 mb-2" />
            <div className="text-xl font-extrabold text-rose-400">ĐÃ BỊ LOẠI</div>
            <div className="text-xs text-slate-300 mt-1">
              Bạn đã nhập sai {mistakes}/{maxMistakes} lần cho phép
            </div>
          </div>
        )}
      </div>

      {/* Touch-friendly 1..9 Number Pad */}
      <div className="w-full max-w-[420px] grid grid-cols-5 gap-1.5 sm:gap-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            type="button"
            disabled={
              disabled ||
              won ||
              failedOut ||
              !selected ||
              initial[selected.r][selected.c] !== 0 ||
              board[selected.r][selected.c] === solution[selected.r][selected.c]
            }
            onPointerDown={(e) => {
              e.preventDefault();
              setCell(n);
            }}
            className="h-11 sm:h-12 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-indigo-600 border border-slate-700 font-mono text-lg font-extrabold text-white touch-manipulation cursor-pointer disabled:opacity-40"
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          disabled={
            disabled ||
            won ||
            failedOut ||
            !selected ||
            initial[selected.r][selected.c] !== 0 ||
            board[selected.r][selected.c] === solution[selected.r][selected.c]
          }
          onPointerDown={(e) => {
            e.preventDefault();
            setCell(0);
          }}
          className="h-11 sm:h-12 rounded-xl bg-slate-900 hover:bg-rose-500/20 border border-slate-700 text-rose-300 flex items-center justify-center touch-manipulation cursor-pointer disabled:opacity-40"
          title="Xóa số"
        >
          <Eraser className="w-5 h-5" />
        </button>
      </div>

      {won && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Giải xong Sudoku chính xác!
        </div>
      )}
    </div>
  );
}
