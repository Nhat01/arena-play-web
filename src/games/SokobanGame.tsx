import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { createRng } from '../shared/rng';

interface SokobanConfig {
  seed: number;
  levels: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
}

interface Props {
  config: SokobanConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

// Da kiem chung giai duoc 100% bang BFS
const SOKOBAN_BANK: Array<{ tier: number; grid: string[] }> = [
  { tier: 1, grid: ['#######', '#     #', '# #   #', '#.$.$ #', '# #@  #', '#######'] },
  { tier: 1, grid: ['#######', '##@# ##', '#  $ .#', '#  #  #', '# $.  #', '#######'] },
  { tier: 1, grid: ['#######', '#   $.#', '# $@ ##', '###.  #', '#    ##', '#######'] },
  { tier: 1, grid: ['#######', '# . . #', '# $ $ #', '#  @  #', '#######'] },
  { tier: 2, grid: ['########', '# #    #', '#   # $#', '#    #.#', '# * @  #', '#*     #', '########'] },
  { tier: 2, grid: ['########', '#  @$. #', '#* # # #', '#      #', '#      #', '# $.   #', '########'] },
  { tier: 2, grid: ['########', '#   # *#', '#$     #', '#.   #*#', '##     #', '#     @#', '########'] },
  { tier: 2, grid: ['########', '#.   @ #', '# #$ $.#', '#     ##', '# #  # #', '#   *# #', '########'] },
  { tier: 3, grid: ['########', '#   @  #', '#  #   #', '#  . ###', '# $    #', '# $.  *#', '########'] },
  { tier: 3, grid: ['########', '#* @#  #', '#  $ ..#', '#   #  #', '#     $#', '#      #', '########'] },
  { tier: 3, grid: ['########', '#@   .##', '#   #  #', '# .  $ #', '#  *$  #', '#    # #', '########'] },
  { tier: 3, grid: ['########', '## @   #', '#  $ # #', '#$.    #', '#.     #', '#  *  *#', '########'] },
  { tier: 3, grid: ['########', '# . .  #', '# $  @*#', '##  $  #', '#  #  $#', '# #   .#', '########'] },
];

interface LevelState {
  rows: number;
  cols: number;
  walls: boolean[][];
  goals: Set<string>;
  player: { r: number; c: number };
  boxes: Set<string>;
}

function parseLevel(grid: string[]): LevelState {
  const rows = grid.length;
  const cols = grid[0].length;
  const walls = Array.from({ length: rows }, () => Array(cols).fill(false));
  const goals = new Set<string>();
  const boxes = new Set<string>();
  let player = { r: 1, c: 1 };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = grid[r][c];
      const key = `${r},${c}`;
      if (ch === '#') walls[r][c] = true;
      if (ch === '.' || ch === '+' || ch === '*') goals.add(key);
      if (ch === '$' || ch === '*') boxes.add(key);
      if (ch === '@' || ch === '+') player = { r, c };
    }
  }
  return { rows, cols, walls, goals, player, boxes };
}

export function SokobanGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, levels: totalLevels, difficulty = 'medium' } = config;

  const selectedLevels = useMemo(() => {
    const rng = createRng(seed);
    const pool =
      difficulty === 'easy'
        ? SOKOBAN_BANK.filter((x) => x.tier <= 2)
        : difficulty === 'normal'
          ? SOKOBAN_BANK.filter((x) => x.tier <= 2)
          : difficulty === 'hard' || difficulty === 'extreme'
            ? SOKOBAN_BANK.filter((x) => x.tier >= 2)
            : SOKOBAN_BANK;
    const shuffled = rng.shuffle(pool);
    const out: string[][] = [];
    for (let i = 0; i < totalLevels; i++) {
      out.push(shuffled[i % shuffled.length].grid);
    }
    return out;
  }, [seed, totalLevels, difficulty]);

  const [levelIdx, setLevelIdx] = useState(0);
  const [state, setState] = useState<LevelState>(() => parseLevel(selectedLevels[0]));
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setLevelIdx(0);
    setState(parseLevel(selectedLevels[0]));
  }, [selectedLevels]);

  const { boxesOnGoals, totalGoals, levelDone } = useMemo(() => {
    let onGoal = 0;
    for (const b of state.boxes) {
      if (state.goals.has(b)) onGoal++;
    }
    const tot = state.goals.size;
    return { boxesOnGoals: onGoal, totalGoals: tot, levelDone: tot > 0 && onGoal === tot };
  }, [state]);

  const clearedCount = levelIdx + (levelDone ? 1 : 0);
  const wonAll = clearedCount >= totalLevels && levelDone;

  useEffect(() => {
    const prog = Math.min(
      1,
      (levelIdx + (totalGoals > 0 ? boxesOnGoals / totalGoals : 0)) / Math.max(1, totalLevels),
    );
    onScoreChange(Math.min(totalLevels, clearedCount), prog);
    if (wonAll && !disabled) {
      onFinish({ score: totalLevels });
    }
  }, [clearedCount, levelIdx, boxesOnGoals, totalGoals, totalLevels, wonAll, disabled, onScoreChange, onFinish]);

  useEffect(() => {
    if (!levelDone || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      const nextIdx = levelIdx + 1;
      setLevelIdx(nextIdx);
      setState(parseLevel(selectedLevels[nextIdx]));
    }, 380);
    return () => clearTimeout(id);
  }, [levelDone, levelIdx, totalLevels, selectedLevels]);

  const move = useCallback(
    (dr: number, dc: number) => {
      if (disabled || levelDone) return;
      setState((cur) => {
        const nr = cur.player.r + dr;
        const nc = cur.player.c + dc;
        if (nr < 0 || nr >= cur.rows || nc < 0 || nc >= cur.cols || cur.walls[nr][nc]) return cur;

        const nextKey = `${nr},${nc}`;
        const nextBoxes = new Set(cur.boxes);
        if (nextBoxes.has(nextKey)) {
          const br = nr + dr;
          const bc = nc + dc;
          const boxDestKey = `${br},${bc}`;
          if (br < 0 || br >= cur.rows || bc < 0 || bc >= cur.cols || cur.walls[br][bc] || nextBoxes.has(boxDestKey)) {
            return cur;
          }
          nextBoxes.delete(nextKey);
          nextBoxes.add(boxDestKey);
        }

        return { ...cur, player: { r: nr, c: nc }, boxes: nextBoxes };
      });
    },
    [disabled, levelDone],
  );

  const resetLevel = useCallback(() => {
    if (disabled || levelDone) return;
    setState(parseLevel(selectedLevels[levelIdx]));
  }, [disabled, levelDone, selectedLevels, levelIdx]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.code === 'ArrowUp' || e.code === 'KeyW') move(-1, 0);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') move(1, 0);
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') move(0, -1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') move(0, 1);
      else if (e.code === 'KeyR') resetLevel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [move, resetLevel]);

  return (
    <div className="flex flex-col items-center gap-4 p-3 sm:p-5 select-none">
      {/* Toolbar (da bo nut Lui) */}
      <div className="w-full max-w-[520px] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-semibold text-slate-200">
            Màn:{' '}
            <strong className="font-mono text-cyan-300">
              {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
            </strong>
          </span>
          <span className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-emerald-300">
            Thùng: {boxesOnGoals}/{totalGoals}
          </span>
        </div>

        <button
          type="button"
          disabled={disabled || levelDone}
          onClick={resetLevel}
          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Chơi lại màn
        </button>
      </div>

      {/* Board (ho tro vuot tren mobile) */}
      <div
        className="w-full max-w-[440px] rounded-2xl bg-[#0b101d] border border-slate-800 p-2 sm:p-3 shadow-2xl touch-none"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          const st = touchRef.current;
          if (!st) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - st.x;
          const dy = t.clientY - st.y;
          touchRef.current = null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
          if (Math.abs(dx) > Math.abs(dy)) move(0, dx > 0 ? 1 : -1);
          else move(dy > 0 ? 1 : -1, 0);
        }}
      >
        <div
          className="grid gap-[2px]"
          style={{ gridTemplateColumns: `repeat(${state.cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: state.rows }, (_, r) =>
            Array.from({ length: state.cols }, (_, c) => {
              const key = `${r},${c}`;
              const isWall = state.walls[r][c];
              const isGoal = state.goals.has(key);
              const isBox = state.boxes.has(key);
              const isPlayer = state.player.r === r && state.player.c === c;

              return (
                <div
                  key={key}
                  className={`aspect-square rounded-[5px] flex items-center justify-center relative ${
                    isWall
                      ? 'bg-slate-700 border border-slate-600/80 shadow-inner'
                      : isGoal
                        ? 'bg-emerald-950/60 border border-emerald-500/35'
                        : 'bg-slate-900/70'
                  }`}
                >
                  {isGoal && !isBox && !isPlayer && (
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400/70 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                  )}

                  {isBox && (
                    <div
                      className={`w-[84%] h-[84%] rounded-md border-2 flex items-center justify-center shadow ${
                        isGoal
                          ? 'bg-emerald-500/90 border-emerald-200 text-slate-950'
                          : 'bg-amber-600 border-amber-400 text-amber-100'
                      }`}
                    >
                      {isGoal ? <Check className="w-4 h-4 stroke-[3]" /> : <div className="w-3 h-3 border border-amber-300/60 rounded-xs" />}
                    </div>
                  )}

                  {isPlayer && (
                    <div className="w-[74%] h-[74%] rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 border-2 border-white shadow-[0_0_12px_rgba(34,211,238,0.65)]" />
                  )}
                </div>
              );
            }),
          )}
        </div>
      </div>

      {/* D-Pad cho Mobile & Mouse */}
      <div className="grid grid-cols-3 gap-1.5 w-40">
        <div />
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            move(-1, 0);
          }}
          className="h-11 rounded-xl bg-slate-800 active:bg-indigo-600 border border-slate-700 text-white flex items-center justify-center touch-manipulation cursor-pointer"
          aria-label="Lên"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            move(0, -1);
          }}
          className="h-11 rounded-xl bg-slate-800 active:bg-indigo-600 border border-slate-700 text-white flex items-center justify-center touch-manipulation cursor-pointer"
          aria-label="Trái"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            move(1, 0);
          }}
          className="h-11 rounded-xl bg-slate-800 active:bg-indigo-600 border border-slate-700 text-white flex items-center justify-center touch-manipulation cursor-pointer"
          aria-label="Xuống"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            move(0, 1);
          }}
          className="h-11 rounded-xl bg-slate-800 active:bg-indigo-600 border border-slate-700 text-white flex items-center justify-center touch-manipulation cursor-pointer"
          aria-label="Phải"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Hoàn thành toàn bộ màn Sokoban!
        </div>
      )}
    </div>
  );
}
