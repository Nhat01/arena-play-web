import { useCallback, useEffect, useRef, useState } from 'react';
import { createRng } from '../shared/rng';
import { applyGravityBoard, findMatches } from './columns/board';
import { ColumnsBoard } from './columns/ColumnsBoard';
import { ColumnsControls } from './columns/ColumnsControls';
import {
  BlitzTargetBar,
  DesktopBlitzHud,
  MobileBlitzHud,
} from './columns/ColumnsHud';
import type { ActiveColumn, ColumnsAction, ColumnsGameProps } from './columns/types';

export function ColumnsGame({ config, disabled, onScoreChange, onFinish }: ColumnsGameProps) {
  const { seed, cols = 6, rows = 13, kinds = 6, speedLevel = 2, targetScore = null } = config;

  const rngRef = useRef(createRng(seed));
  const nextTriplet = useCallback(() => {
    const r = rngRef.current;
    return [r.int(1, kinds + 1), r.int(1, kinds + 1), r.int(1, kinds + 1)] as [number, number, number];
  }, [kinds]);

  const [board, setBoard] = useState<number[][]>(() =>
    Array.from({ length: rows }, () => Array(cols).fill(0)),
  );
  const [active, setActive] = useState<ActiveColumn | null>(null);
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
  const scoreRef = useRef(0);

  // Khởi tạo ván chơi từ seed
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

  // Chuỗi nổ và rơi Cascade (Bejeweled Blitz style)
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
      // Đặt 3 viên (botRow, botRow-1, botRow-2)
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
    (action: ColumnsAction) => {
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
        // Xoay thứ tự 3 viên ngọc trong cột (viên dưới lên trên)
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

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-5 select-none">
      <BlitzTargetBar score={score} targetScore={targetScore} />

      <MobileBlitzHud score={score} combo={combo} nextGems={nextGems} />

      {/* Main Arena: Bejeweled Gold/Sapphire Frame */}
      <div className="flex items-start gap-4">
        <DesktopBlitzHud
          score={score}
          combo={combo}
          nextGems={nextGems}
          disabled={disabled}
          gameOver={gameOver}
          onFinish={() => onFinish({ score })}
        />

        <ColumnsBoard
          cols={cols}
          rows={rows}
          board={board}
          active={active}
          ghostRow={ghostRow}
          flashing={flashing}
          bannerText={bannerText}
          gameOver={gameOver}
          score={score}
          targetScore={targetScore}
          disabled={disabled}
          onAct={act}
        />
      </div>

      <ColumnsControls onAct={act} />

      <div className="hidden sm:block text-[11px] text-slate-400">
        Điều khiển: ← → Di chuyển · ↑ / X Đảo thứ tự 3 ngọc · ↓ Rơi nhanh · Space Thả nhanh (Ăn 3+ ngọc ngang/dọc/chéo!)
      </div>
    </div>
  );
}
