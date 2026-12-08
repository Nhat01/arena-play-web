import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildBoard } from './generation';
import { computeMinesweeperFlood, getMinesweeperChordTargets } from '../tier1Logic';
import type { MinesweeperGameProps } from './types';

/** Sinh bàn, xử lý mở ô lan theo đợt sóng BFS, cắm cờ và chord preview của Minesweeper. */
export function useMinesweeper({ config, disabled, onScoreChange, onFinish }: MinesweeperGameProps) {
  const { seed, rows, cols, mines, safeCells } = config;

  const { mineGrid, adjGrid, starter } = useMemo(
    () => buildBoard(seed, rows, cols, mines),
    [seed, rows, cols, mines],
  );

  const [revealed, setRevealed] = useState<boolean[][]>(() =>
    Array.from({ length: rows }, () => Array(cols).fill(false)),
  );
  const [flagged, setFlagged] = useState<boolean[][]>(() =>
    Array.from({ length: rows }, () => Array(cols).fill(false)),
  );
  const [flagMode, setFlagMode] = useState(false);
  const [exploded, setExploded] = useState<{ r: number; c: number } | null>(null);
  const [waveDepths, setWaveDepths] = useState<Map<string, number>>(() => new Map());
  const [revealSeq, setRevealSeq] = useState(0);
  const [chordPreview, setChordPreview] = useState<Set<string>>(() => new Set());

  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);

  useEffect(() => {
    setRevealed(Array.from({ length: rows }, () => Array(cols).fill(false)));
    setFlagged(Array.from({ length: rows }, () => Array(cols).fill(false)));
    setExploded(null);
    setFlagMode(false);
    setWaveDepths(new Map());
    setChordPreview(new Set());
  }, [mineGrid, rows, cols]);

  const safeOpened = useMemo(() => {
    let n = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (revealed[r]?.[c] && !mineGrid[r]?.[c]) n++;
      }
    }
    return n;
  }, [revealed, mineGrid, rows, cols]);

  const flagCount = useMemo(
    () => flagged.reduce((sum, row) => sum + row.filter(Boolean).length, 0),
    [flagged],
  );

  const won = safeOpened >= safeCells && !exploded;

  useEffect(() => {
    onScoreChange(safeOpened, safeOpened / Math.max(1, safeCells));
    if (won && !disabled) {
      onFinish({ score: safeCells });
    }
  }, [safeOpened, safeCells, won, disabled, onScoreChange, onFinish]);

  function toggleFlag(r: number, c: number) {
    if (disabled || exploded || won || revealed[r][c]) return;
    navigator.vibrate?.(18);
    setFlagged((prev) => {
      const next = prev.map((row) => row.slice());
      next[r][c] = !next[r][c];
      return next;
    });
  }

  function handleCellClick(r: number, c: number) {
    setChordPreview(new Set());
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    if (disabled || exploded || won) return;
    if (flagMode && !revealed[r][c]) {
      toggleFlag(r, c);
      return;
    }
    if (flagged[r][c]) return;

    let starts: Array<[number, number]> = [];
    if (revealed[r][c]) {
      const need = adjGrid[r][c];
      if (need <= 0) return;
      let flagsAround = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && flagged[nr][nc]) flagsAround++;
        }
      }
      if (flagsAround !== need) return;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr !== 0 || dc !== 0) starts.push([r + dr, c + dc]);
        }
      }
    } else {
      starts = [[r, c]];
    }

    const result = computeMinesweeperFlood(
      starts,
      rows,
      cols,
      mineGrid,
      adjGrid,
      revealed,
      flagged,
    );

    if (result.waveDepths.size === 0 && !result.hitMine) return;

    setRevealed(result.nextRevealed);
    setWaveDepths(result.waveDepths);
    setRevealSeq((s) => s + 1);

    if (result.hitMine) {
      setExploded(result.hitMine);
      let finalSafe = 0;
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          if (result.nextRevealed[i][j] && !mineGrid[i][j]) finalSafe++;
        }
      }
      onFinish({ score: finalSafe });
    }
  }

  function clearLongPress() {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setChordPreview(new Set());
  }

  /** Bắt đầu bấm giữ: nếu là ô đã mở thì hiện vùng chord; nếu ô đóng thì cắm/gỡ cờ sau 0.3s. */
  function handleCellPointerDown(r: number, c: number) {
    longPressFiredRef.current = false;
    clearLongPress();
    if (revealed[r]?.[c]) {
      if ((adjGrid[r]?.[c] ?? 0) > 0) {
        setChordPreview(getMinesweeperChordTargets(r, c, rows, cols, revealed, flagged));
      }
      return;
    }
    longPressTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      toggleFlag(r, c);
    }, 300);
  }

  /** Chơi lại cùng bàn: giấu toàn bộ ô, gỡ cờ và xóa trạng thái nổ. */
  const resetBoard = useCallback(() => {
    if (disabled || won) return;
    setRevealed(Array.from({ length: rows }, () => Array(cols).fill(false)));
    setFlagged(Array.from({ length: rows }, () => Array(cols).fill(false)));
    setExploded(null);
    setWaveDepths(new Map());
    setChordPreview(new Set());
  }, [disabled, won, rows, cols]);

  return {
    mineGrid,
    adjGrid,
    starter,
    revealed,
    flagged,
    flagMode,
    setFlagMode,
    exploded,
    waveDepths,
    revealSeq,
    chordPreview,
    safeOpened,
    flagCount,
    won,
    handleCellPointerDown,
    clearLongPress,
    handleCellClick,
    toggleFlag,
    resetBoard,
  };
}
