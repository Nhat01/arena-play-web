import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flame,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react';
import { createRng } from '../shared/rng';

interface ColumnsConfig {
  seed: number;
  cols: number;
  rows: number;
  kinds: number;
  speedLevel: number;
  targetScore?: number | null;
}

interface Props {
  config: ColumnsConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

/** 7 vien ngoc cat mat 3D phong cach Bejeweled Blitz */
function GemIcon({ kind, glowing = false }: { kind: number; glowing?: boolean }) {
  const k = ((kind - 1) % 7) + 1;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-[88%] h-[88%] select-none pointer-events-none ${
        glowing ? 'scale-110 brightness-150 drop-shadow-[0_0_10px_rgba(255,255,255,0.95)]' : 'drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]'
      } transition-transform duration-150`}
    >
      <defs>
        <radialGradient id={`g-shine-${k}`} cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.35" />
        </radialGradient>
      </defs>
      {k === 1 && (
        // Ruby (Do bat giac)
        <g>
          <polygon points="20,6 44,6 58,20 58,44 44,58 20,58 6,44 6,20" fill="#dc2626" stroke="#fca5a5" strokeWidth="2.5" />
          <polygon points="22,14 42,14 50,22 50,42 42,50 22,50 14,42 14,22" fill="#ef4444" />
          <polygon points="24,18 40,18 46,24 46,40 40,46 24,46 18,40 18,24" fill="#f87171" opacity="0.65" />
        </g>
      )}
      {k === 2 && (
        // Sapphire (Xanh duong kim cuong)
        <g>
          <polygon points="32,4 58,28 32,60 6,28" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2.5" />
          <polygon points="32,10 50,28 32,52 14,28" fill="#3b82f6" />
          <polygon points="32,16 42,28 32,42 22,28" fill="#bfdbfe" opacity="0.7" />
        </g>
      )}
      {k === 3 && (
        // Emerald (Xanh la vuong bo goc)
        <g>
          <rect x="8" y="8" width="48" height="48" rx="10" fill="#15803d" stroke="#86efac" strokeWidth="2.5" />
          <rect x="15" y="15" width="34" height="34" rx="6" fill="#22c55e" />
          <polygon points="22,20 42,20 44,42 20,42" fill="#bbf7d0" opacity="0.55" />
        </g>
      )}
      {k === 4 && (
        // Topaz (Vang luc giac)
        <g>
          <polygon points="32,4 56,18 56,46 32,60 8,46 8,18" fill="#ca8a04" stroke="#fef08a" strokeWidth="2.5" />
          <polygon points="32,12 48,22 48,42 32,52 16,42 16,22" fill="#facc15" />
          <polygon points="32,18 41,24 41,38 32,44 23,38 23,24" fill="#fef9c3" opacity="0.7" />
        </g>
      )}
      {k === 5 && (
        // Amethyst (Tim tam giac cat giac)
        <g>
          <polygon points="32,6 58,54 6,54" fill="#7e22ce" stroke="#e9d5ff" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="32,16 49,48 15,48" fill="#a855f7" />
          <polygon points="32,26 41,44 23,44" fill="#f3e8ff" opacity="0.65" />
        </g>
      )}
      {k === 6 && (
        // Diamond Ice (Trang xanh bang tron nhieu mat)
        <g>
          <circle cx="32" cy="32" r="26" fill="#0891b2" stroke="#cffafe" strokeWidth="2.5" />
          <polygon points="32,10 50,24 44,48 20,48 14,24" fill="#22d3ee" />
          <polygon points="32,16 42,26 38,40 26,40 22,26" fill="#ecfeff" opacity="0.8" />
        </g>
      )}
      {k === 7 && (
        // Fire Amber (Cam thoi bo tron)
        <g>
          <polygon points="32,4 54,32 32,60 10,32" fill="#c2410c" stroke="#fed7aa" strokeWidth="2.5" />
          <ellipse cx="32" cy="32" rx="14" ry="20" fill="#f97316" />
          <ellipse cx="30" cy="26" rx="6" ry="9" fill="#ffedd5" opacity="0.7" />
        </g>
      )}
      <circle cx="24" cy="20" r="5" fill="url(#g-shine-1)" opacity="0.85" />
      <path d="M18 14 L20 18 L24 20 L20 22 L18 26 L16 22 L12 20 L16 18 Z" fill="#fff" opacity="0.9" />
    </svg>
  );
}

/** Tim tat ca o nam trong chuoi >= 3 cung mau theo 4 huong (ngang, doc, 2 cheo). */
function findMatches(board: number[][], rows: number, cols: number): Set<string> {
  const matched = new Set<string>();
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = board[r][c];
      if (!k) continue;
      for (const [dr, dc] of dirs) {
        const line: Array<[number, number]> = [[r, c]];
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc] === k) {
          line.push([nr, nc]);
          nr += dr;
          nc += dc;
        }
        if (line.length >= 3) {
          for (const [lr, lc] of line) matched.add(`${lr},${lc}`);
        }
      }
    }
  }
  return matched;
}

function applyGravityBoard(board: number[][], rows: number, cols: number): number[][] {
  const next = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let c = 0; c < cols; c++) {
    let writeR = rows - 1;
    for (let r = rows - 1; r >= 0; r--) {
      if (board[r][c] > 0) {
        next[writeR--][c] = board[r][c];
      }
    }
  }
  return next;
}

export function ColumnsGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, cols = 6, rows = 13, kinds = 6, speedLevel = 2, targetScore = null } = config;

  const rngRef = useRef(createRng(seed));
  const nextTriplet = useCallback(() => {
    const r = rngRef.current;
    return [r.int(1, kinds + 1), r.int(1, kinds + 1), r.int(1, kinds + 1)] as [number, number, number];
  }, [kinds]);

  const [board, setBoard] = useState<number[][]>(() =>
    Array.from({ length: rows }, () => Array(cols).fill(0)),
  );
  const [active, setActive] = useState<{
    col: number;
    row: number; // row cua vien day (bottom)
    gems: [number, number, number]; // [top, mid, bot]
  } | null>(null);
  const [nextGems, setNextGems] = useState<[number, number, number]>([1, 2, 3]);
  const [flashing, setFlashing] = useState<Set<string>>(() => new Set());
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const touchRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const scoreRef = useRef(0);

  // Khoi tao van choi tu seed
  useEffect(() => {
    rngRef.current = createRng(seed);
    const empty = Array.from({ length: rows }, () => Array(cols).fill(0));
    setBoard(empty);
    const first = nextTriplet();
    const second = nextTriplet();
    setActive({ col: Math.floor(cols / 2), row: 0, gems: first });
    setNextGems(second);
    setFlashing(new Set());
    setScore(0);
    scoreRef.current = 0;
    setCombo(0);
    setBannerText(null);
    setResolving(false);
    setGameOver(false);
  }, [seed, rows, cols, nextTriplet]);

  const spawnNext = useCallback(
    (curBoard: number[][]) => {
      const spawnCol = Math.floor(cols / 2);
      if (curBoard[0][spawnCol] !== 0) {
        setGameOver(true);
        setActive(null);
        if (!disabledRef.current) {
          onFinishRef.current({ score: scoreRef.current });
        }
        return;
      }
      setActive({ col: spawnCol, row: 0, gems: nextGems });
      setNextGems(nextTriplet());
    },
    [cols, nextGems, nextTriplet],
  );

  // Chuoi no va roi Cascade (Bejeweled Blitz style)
  const resolveBoard = useCallback(
    (initialBoard: number[][]) => {
      const firstMatch = findMatches(initialBoard, rows, cols);
      if (firstMatch.size === 0) {
        setBoard(initialBoard);
        setCombo(0);
        spawnNext(initialBoard);
        return;
      }

      setResolving(true);
      let working = initialBoard;
      let chain = 1;

      const step = () => {
        const matches = findMatches(working, rows, cols);
        if (matches.size === 0) {
          setFlashing(new Set());
          setResolving(false);
          spawnNext(working);
          return;
        }
        setBoard(working);
        setFlashing(matches);
        setCombo(chain);

        const gained = matches.size * 100 * chain;
        const nextScore = scoreRef.current + gained;
        scoreRef.current = nextScore;
        setScore(nextScore);

        if (chain >= 2) {
          setBannerText(chain >= 4 ? `BLAZING x${chain}!` : `COMBO x${chain}! +${gained}`);
        } else if (matches.size >= 5) {
          setBannerText(`TUYỆT VỜI! +${gained}`);
        } else {
          setBannerText(`+${gained}`);
        }

        const progDenom = targetScore ?? 5000;
        onScoreRef.current(nextScore, Math.min(1, nextScore / progDenom));

        if (targetScore != null && nextScore >= targetScore && !disabledRef.current) {
          setResolving(false);
          setGameOver(true);
          setActive(null);
          onFinishRef.current({ score: nextScore });
          return;
        }

        window.setTimeout(() => {
          const cleared = working.map((r) => r.slice());
          for (const key of matches) {
            const [mr, mc] = key.split(',').map(Number);
            cleared[mr][mc] = 0;
          }
          working = applyGravityBoard(cleared, rows, cols);
          setFlashing(new Set());
          setBoard(working);
          chain++;
          window.setTimeout(step, 140);
        }, 210);
      };

      step();
    },
    [rows, cols, spawnNext, targetScore],
  );

  const lockColumn = useCallback(
    (col: number, botRow: number, gems: [number, number, number]) => {
      const next = board.map((r) => r.slice());
      // dat 3 vien (botRow, botRow-1, botRow-2)
      let toppedOut = false;
      for (let i = 0; i < 3; i++) {
        const rr = botRow - i;
        const gemVal = gems[2 - i];
        if (rr < 0) {
          toppedOut = true;
        } else {
          next[rr][col] = gemVal;
        }
      }
      setActive(null);
      if (toppedOut && findMatches(next, rows, cols).size === 0) {
        setBoard(next);
        setGameOver(true);
        if (!disabledRef.current) {
          onFinishRef.current({ score: scoreRef.current });
        }
        return;
      }
      resolveBoard(next);
    },
    [board, rows, cols, resolveBoard],
  );

  const act = useCallback(
    (action: 'left' | 'right' | 'down' | 'cycle' | 'drop') => {
      if (!active || resolving || gameOver || disabledRef.current) return;
      const { col, row, gems } = active;

      if (action === 'left') {
        if (col > 0 && board[Math.max(0, row)][col - 1] === 0) {
          setActive({ col: col - 1, row, gems });
        }
      } else if (action === 'right') {
        if (col < cols - 1 && board[Math.max(0, row)][col + 1] === 0) {
          setActive({ col: col + 1, row, gems });
        }
      } else if (action === 'cycle') {
        // Xoay thu tu 3 vien ngoc trong cot (vien duoi len tren)
        setActive({ col, row, gems: [gems[2], gems[0], gems[1]] });
      } else if (action === 'down') {
        if (row + 1 < rows && board[row + 1][col] === 0) {
          setActive({ col, row: row + 1, gems });
        } else {
          lockColumn(col, row, gems);
        }
      } else if (action === 'drop') {
        let landR = row;
        while (landR + 1 < rows && board[landR + 1][col] === 0) landR++;
        lockColumn(col, landR, gems);
      }
    },
    [active, resolving, gameOver, board, cols, rows, lockColumn],
  );

  // Gravity auto-fall tick
  useEffect(() => {
    if (!active || resolving || gameOver || disabled) return;
    const baseMs = Math.max(220, 780 - (speedLevel - 1) * 115 - Math.floor(score / 1500) * 35);
    const id = window.setInterval(() => {
      act('down');
    }, baseMs);
    return () => clearInterval(id);
  }, [active, resolving, gameOver, disabled, speedLevel, score, act]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowLeft') act('left');
      else if (e.code === 'ArrowRight') act('right');
      else if (e.code === 'ArrowDown') act('down');
      else if (e.code === 'ArrowUp' || e.code === 'KeyX') act('cycle');
      else if (e.code === 'Space') act('drop');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [act]);

  // Ghost drop row
  let ghostRow = active ? active.row : -1;
  if (active) {
    while (ghostRow + 1 < rows && board[ghostRow + 1][active.col] === 0) ghostRow++;
  }

  const pct = targetScore != null ? Math.min(100, Math.round((score / targetScore) * 100)) : null;

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-5 select-none">
      {/* Bejeweled Blitz Target Bar */}
      {targetScore != null && (
        <div className="w-full max-w-[460px] rounded-2xl bg-[#0c1a3a] border border-amber-400/40 px-4 py-2 space-y-1 shadow-lg">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-amber-200 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              Mục tiêu Blitz: <strong className="font-mono text-white">{score}/{targetScore}</strong>
            </span>
            <span className="font-mono font-extrabold text-emerald-300">{pct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-950 overflow-hidden border border-amber-500/20">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-200 rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {/* Mobile Compact Bejeweled HUD */}
      <div className="sm:hidden w-full max-w-[340px] flex items-center justify-between gap-2 rounded-2xl bg-[#0d1c40] border border-amber-400/45 px-3 py-2">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-amber-300/80 font-bold">Điểm Blitz</div>
          <div className="font-mono text-lg font-extrabold text-white">{score}</div>
        </div>
        <div className="flex items-center gap-2">
          {combo >= 2 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400 text-amber-200 font-mono text-xs font-extrabold animate-pulse">
              x{combo}
            </span>
          )}
          <div className="flex items-center gap-1 bg-slate-950/70 rounded-xl p-1 border border-amber-400/30">
            <span className="text-[10px] text-slate-400 px-1">Tiếp</span>
            {nextGems.map((g, i) => (
              <div key={i} className="w-5 h-5 flex items-center justify-center">
                <GemIcon kind={g} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Arena: Bejeweled Gold/Sapphire Frame */}
      <div className="flex items-start gap-4">
        {/* Desktop Left Medallion */}
        <div className="hidden sm:flex flex-col gap-3 w-36">
          <div className="rounded-2xl bg-gradient-to-b from-[#132654] to-[#0a1430] border-2 border-amber-400/50 p-3.5 text-center shadow-xl space-y-1">
            <div className="text-[10px] uppercase tracking-widest font-bold text-amber-300">Điểm Blitz</div>
            <div className="font-mono text-2xl font-extrabold text-white">{score}</div>
            {combo >= 2 && (
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400 text-amber-200 text-xs font-extrabold animate-pulse">
                <Flame className="w-3 h-3" /> x{combo}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-gradient-to-b from-[#132654] to-[#0a1430] border-2 border-amber-400/50 p-3 text-center space-y-2 shadow-xl">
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
            onClick={() => onFinish({ score })}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" /> Nộp sớm
          </button>
        </div>

        {/* Playfield 6x13 */}
        <div
          className="relative rounded-[20px] p-1.5 sm:p-2 touch-none shadow-[0_0_45px_rgba(37,99,235,0.35)]"
          style={{
            background: 'linear-gradient(155deg, #f59e0b 0%, #b45309 45%, #78350f 100%)',
          }}
          onTouchStart={(e) => {
            if (disabled || gameOver) return;
            const t = e.touches[0];
            touchRef.current = { x: t.clientX, y: t.clientY, moved: false };
          }}
          onTouchMove={(e) => {
            const st = touchRef.current;
            if (!st || disabled || gameOver) return;
            const t = e.touches[0];
            const dx = t.clientX - st.x;
            const dy = t.clientY - st.y;
            if (Math.abs(dx) > 26) {
              act(dx > 0 ? 'right' : 'left');
              st.x = t.clientX;
              st.moved = true;
            } else if (dy > 28) {
              act('down');
              st.y = t.clientY;
              st.moved = true;
            }
          }}
          onTouchEnd={() => {
            const st = touchRef.current;
            if (st && !st.moved && !disabled && !gameOver) {
              act('cycle');
            }
            touchRef.current = null;
          }}
        >
          <div className="relative rounded-[14px] bg-gradient-to-b from-[#0b193d] to-[#060d24] p-1 border border-amber-200/30">
            <div
              className="grid gap-[2px] w-[216px] sm:w-[264px]"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: rows }, (_, r) =>
                Array.from({ length: cols }, (_, c) => {
                  let val = board[r][c];
                  let isActiveGem = false;
                  let isGhostGem = false;

                  if (active && active.col === c) {
                    const offset = active.row - r;
                    if (offset >= 0 && offset <= 2) {
                      val = active.gems[2 - offset];
                      isActiveGem = true;
                    } else if (ghostRow >= 0) {
                      const gOff = ghostRow - r;
                      if (gOff >= 0 && gOff <= 2 && val === 0) {
                        val = active.gems[2 - gOff];
                        isGhostGem = true;
                      }
                    }
                  }

                  const isFlash = flashing.has(`${r},${c}`);

                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`aspect-square rounded-[5px] flex items-center justify-center ${
                        isActiveGem
                          ? 'bg-indigo-500/20 ring-1 ring-amber-300/60'
                          : 'bg-[#091330]/95 border border-blue-900/30'
                      }`}
                    >
                      {val > 0 && (
                        <div className={`w-full h-full flex items-center justify-center ${isGhostGem ? 'opacity-25' : ''}`}>
                          <GemIcon kind={val} glowing={isFlash} />
                        </div>
                      )}
                    </div>
                  );
                }),
              )}
            </div>

            {/* Combo Floating Banner */}
            {bannerText && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 text-white font-extrabold text-xs shadow-lg pointer-events-none whitespace-nowrap animate-pop">
                {bannerText}
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 rounded-[14px] bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
                {targetScore != null && score >= targetScore ? (
                  <>
                    <Sparkles className="w-9 h-9 text-amber-300 mb-2" />
                    <div className="text-lg font-extrabold text-emerald-300">HOÀN THÀNH BLITZ!</div>
                    <div className="text-xs text-slate-200 mt-1">Đạt {score} điểm</div>
                  </>
                ) : (
                  <>
                    <div className="text-xl font-extrabold text-rose-400">HẾT CỘT!</div>
                    <div className="text-xs text-slate-300 mt-1">Điểm: {score}</div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Two-Thumb Arcade Controls */}
      <div className="sm:hidden w-full max-w-[340px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              act('left');
            }}
            className="w-12 h-11 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
            aria-label="Trái"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              act('down');
            }}
            className="w-12 h-11 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
            aria-label="Xuống"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              act('right');
            }}
            className="w-12 h-11 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
            aria-label="Phải"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              act('cycle');
            }}
            className="px-3.5 h-11 rounded-2xl bg-amber-600 active:bg-amber-500 text-xs font-extrabold text-white flex items-center gap-1 touch-manipulation"
          >
            <RefreshCw className="w-4 h-4" /> Đổi
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              act('drop');
            }}
            className="px-3.5 h-11 rounded-2xl bg-indigo-600 active:bg-indigo-500 text-xs font-extrabold text-white flex items-center gap-1 touch-manipulation"
          >
            <ArrowUp className="w-4 h-4 rotate-180" /> Thả
          </button>
        </div>
      </div>

      <div className="hidden sm:block text-[11px] text-slate-400">
        Điều khiển: ← → Di chuyển · ↑ / X Đảo thứ tự 3 ngọc · ↓ Rơi nhanh · Space Thả nhanh (Ăn 3+ ngọc ngang/dọc/chéo!)
      </div>
    </div>
  );
}
