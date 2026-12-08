import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Eraser, Heart, HeartCrack, Pencil, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { toast } from '../components/Toast';
import {
  getCompletedSudokuUnits,
  getRemainingDigitCounts,
  pruneSudokuNotes,
} from './tier1Logic';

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

function emptyNotesGrid(): number[][][] {
  return Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []));
}

export function SudokuGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, clues, blanks, maxMistakes = 3 } = config;
  const { solution, initial } = useMemo(() => generateSudoku(seed, clues), [seed, clues]);

  const [board, setBoard] = useState<number[][]>(() => initial.map((r) => r.slice()));
  const [notes, setNotes] = useState<number[][][]>(() => emptyNotesGrid());
  const [notesMode, setNotesMode] = useState(false);
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [lastPlacedCell, setLastPlacedCell] = useState<string | null>(null);
  const [flashUnits, setFlashUnits] = useState<{
    rows: Set<number>;
    cols: Set<number>;
    boxes: Set<number>;
  }>({ rows: new Set(), cols: new Set(), boxes: new Set() });

  const prevUnitsRef = useRef<{ rows: Set<number>; cols: Set<number>; boxes: Set<number> }>({
    rows: new Set(),
    cols: new Set(),
    boxes: new Set(),
  });
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const fresh = initial.map((r) => r.slice());
    setBoard(fresh);
    setNotes(emptyNotesGrid());
    setNotesMode(false);
    setSelected(null);
    setMistakes(0);
    setWrongFlash(null);
    setLastPlacedCell(null);
    prevUnitsRef.current = getCompletedSudokuUnits(fresh, solution);
    setFlashUnits({ rows: new Set(), cols: new Set(), boxes: new Set() });
  }, [initial, solution]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const correctBlanks = useMemo(() => {
    let okCount = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (initial[r][c] === 0 && board[r][c] === solution[r][c]) okCount++;
      }
    }
    return okCount;
  }, [board, initial, solution]);

  const remainingCounts = useMemo(() => getRemainingDigitCounts(board), [board]);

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
        setNotes((prev) =>
          prev.map((row, ri) => row.map((cell, ci) => (ri === r && ci === c ? [] : cell))),
        );
        return;
      }

      if (notesMode) {
        setNotes((prev) =>
          prev.map((row, ri) =>
            row.map((cell, ci) => {
              if (ri !== r || ci !== c) return cell;
              return cell.includes(num)
                ? cell.filter((d) => d !== num)
                : [...cell, num].sort((a, b) => a - b);
            }),
          ),
        );
        return;
      }

      if (num === solution[r][c]) {
        const nextBoard = board.map((row) => row.slice());
        nextBoard[r][c] = num;
        setBoard(nextBoard);
        setNotes((prev) => pruneSudokuNotes(prev, r, c, num));
        setLastPlacedCell(`${r}-${c}`);

        const nextUnits = getCompletedSudokuUnits(nextBoard, solution);
        const newRows = new Set<number>();
        const newCols = new Set<number>();
        const newBoxes = new Set<number>();
        nextUnits.rows.forEach((ri) => {
          if (!prevUnitsRef.current.rows.has(ri)) newRows.add(ri);
        });
        nextUnits.cols.forEach((ci) => {
          if (!prevUnitsRef.current.cols.has(ci)) newCols.add(ci);
        });
        nextUnits.boxes.forEach((bi) => {
          if (!prevUnitsRef.current.boxes.has(bi)) newBoxes.add(bi);
        });
        prevUnitsRef.current = nextUnits;

        if (newRows.size > 0 || newCols.size > 0 || newBoxes.size > 0) {
          setFlashUnits({ rows: newRows, cols: newCols, boxes: newBoxes });
          if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
          flashTimerRef.current = window.setTimeout(() => {
            setFlashUnits({ rows: new Set(), cols: new Set(), boxes: new Set() });
          }, 680);
        }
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
    [
      disabled,
      won,
      failedOut,
      selected,
      initial,
      board,
      solution,
      notesMode,
      mistakes,
      maxMistakes,
      onFinish,
    ],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled || won || failedOut) return;
      if (e.key >= '1' && e.key <= '9') {
        setCell(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        setCell(0);
      } else if (e.code === 'KeyN') {
        e.preventDefault();
        setNotesMode((v) => !v);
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
  const pct = Math.round((correctBlanks / Math.max(1, blanks)) * 100);
  const canEditSelected =
    Boolean(selected) &&
    !disabled &&
    !won &&
    !failedOut &&
    initial[selected!.r][selected!.c] === 0 &&
    board[selected!.r][selected!.c] !== solution[selected!.r][selected!.c];

  return (
    <div
      data-testid="sudoku-game"
      className="flex flex-col items-center gap-3 p-2.5 sm:p-5 select-none"
    >
      {/* Thanh thông tin gọn gàng không lạm dụng pill */}
      <div className="w-full max-w-[440px] flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-300 font-semibold">
          <span>
            Tiến độ:{' '}
            <strong className="font-mono tabular-nums text-emerald-300">{pct}%</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono tabular-nums text-slate-400">
            {correctBlanks}/{blanks}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={disabled || won || failedOut}
            onClick={() => setNotesMode((v) => !v)}
            aria-pressed={notesMode}
            title="Bật/tắt chế độ ghi chú nháp (phím N)"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-40 ${
              notesMode
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Nháp</span>
            <kbd className="hidden sm:inline rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
              N
            </kbd>
          </button>

          <div className="flex items-center gap-1.5" aria-label={`Lỗi ${mistakes}/${maxMistakes}`}>
            <span className="font-mono tabular-nums font-bold text-rose-300">
              {mistakes}/{maxMistakes}
            </span>
            <div className="flex items-center gap-0.5">
              {Array.from({ length: maxMistakes }, (_, i) => {
                const alive = i < maxMistakes - mistakes;
                return alive ? (
                  <Heart key={i} className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                ) : (
                  <HeartCrack key={i} className="w-3.5 h-3.5 text-slate-600 animate-shake" />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bàn Sudoku 9x9 */}
      <div className="relative w-full max-w-[420px] aspect-square rounded-xl overflow-hidden border-2 border-slate-500/90 bg-slate-950 grid grid-cols-9 shadow-2xl">
        {board.map((row, r) =>
          row.map((val, c) => {
            const boxIdx = Math.floor(r / 3) * 3 + Math.floor(c / 3);
            const isAltBox = (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 1;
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
            const isUnitFlash =
              flashUnits.rows.has(r) || flashUnits.cols.has(c) || flashUnits.boxes.has(boxIdx);
            const cellNotes = notes[r]?.[c] ?? [];

            const borderR =
              c === 2 || c === 5
                ? 'border-r-2 border-r-slate-500'
                : 'border-r border-r-slate-800/90';
            const borderB =
              r === 2 || r === 5
                ? 'border-b-2 border-b-slate-500'
                : 'border-b border-b-slate-800/90';

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={disabled || failedOut}
                aria-label={`Ô hàng ${r + 1} cột ${c + 1}${val > 0 ? `, giá trị ${val}` : ''}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setSelected({ r, c });
                }}
                className={`relative flex items-center justify-center font-mono tabular-nums text-base sm:text-lg font-bold touch-manipulation cursor-pointer transition-colors ${borderR} ${borderB} ${
                  isWrong
                    ? 'bg-rose-600/65 text-white animate-shake'
                    : isSel
                      ? 'bg-indigo-600/50 text-white ring-2 ring-inset ring-cyan-300/90'
                      : isSameNum
                        ? 'bg-cyan-500/25 text-cyan-200'
                        : isRelated
                          ? 'bg-slate-800/80'
                          : isAltBox
                            ? 'bg-slate-900/55'
                            : 'bg-slate-950'
                } ${isUnitFlash ? 'animate-unit-flash' : ''} ${
                  isFixed
                    ? 'text-slate-100'
                    : isSolvedCell
                      ? 'text-emerald-300'
                      : 'text-cyan-300'
                }`}
              >
                {val > 0 ? (
                  lastPlacedCell === `${r}-${c}` ? (
                    <motion.span
                      key={`${r}-${c}-${val}`}
                      initial={{ scale: 0.55, opacity: 0.4 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {val}
                    </motion.span>
                  ) : (
                    <span>{val}</span>
                  )
                ) : cellNotes.length > 0 ? (
                  <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-[2px] pointer-events-none">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                      <span
                        key={d}
                        className={`flex items-center justify-center text-[8px] sm:text-[9px] leading-none font-mono ${
                          cellNotes.includes(d)
                            ? d === selVal
                              ? 'text-cyan-200 font-extrabold'
                              : isSel
                                ? 'text-white/95 font-semibold'
                                : 'text-slate-300'
                            : 'text-transparent'
                        }`}
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                ) : null}
              </button>
            );
          }),
        )}

        {failedOut && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-4 text-center">
            <HeartCrack className="w-10 h-10 text-rose-400 mb-2" />
            <div className="text-xl font-extrabold text-rose-400">ĐÃ BỊ LOẠI</div>
            <div className="text-xs text-slate-300 mt-1">
              Bạn đã nhập sai {mistakes}/{maxMistakes} lần cho phép
            </div>
          </div>
        )}
      </div>

      {/* Bàn phím 1..9 kèm số lượng còn lại */}
      <div className="w-full max-w-[420px] grid grid-cols-5 gap-1.5 sm:gap-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
          const left = remainingCounts[n] ?? 0;
          const isComplete = left === 0;
          const btnDisabled = !canEditSelected || (!notesMode && isComplete);
          return (
            <button
              key={n}
              type="button"
              disabled={btnDisabled}
              onPointerDown={(e) => {
                e.preventDefault();
                setCell(n);
              }}
              aria-label={`Số ${n}, còn ${left} ô`}
              className={`relative h-12 sm:h-13 rounded-xl border font-mono touch-manipulation cursor-pointer transition active:scale-95 flex flex-col items-center justify-center ${
                isComplete
                  ? 'bg-slate-900/50 border-slate-800 text-slate-600'
                  : notesMode
                    ? 'bg-slate-900 hover:bg-cyan-950/60 border-cyan-500/40 text-cyan-200'
                    : 'bg-slate-800 hover:bg-slate-700 active:bg-indigo-600 border-slate-700 text-white'
              } disabled:opacity-40`}
            >
              <span className="text-base sm:text-lg font-extrabold leading-none">{n}</span>
              <span className="text-[9px] leading-none mt-1 tabular-nums text-slate-400">
                {isComplete ? (
                  <Check className="w-2.5 h-2.5 text-emerald-400 inline" />
                ) : (
                  `còn ${left}`
                )}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          disabled={!canEditSelected}
          onPointerDown={(e) => {
            e.preventDefault();
            setCell(0);
          }}
          className="h-12 sm:h-13 rounded-xl bg-slate-900 hover:bg-rose-500/20 border border-slate-700 text-rose-300 flex flex-col items-center justify-center gap-0.5 touch-manipulation cursor-pointer disabled:opacity-40"
          title="Xóa số hoặc ghi chú"
          aria-label="Xóa số"
        >
          <Eraser className="w-4 h-4" />
          <span className="text-[9px] font-semibold">Xóa</span>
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
