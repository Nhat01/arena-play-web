import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { generateLayout, isTileBlocked } from './tripletile/layout';
import { SYMBOLS, DOCK_CAPACITY } from './tripletile/symbols';
import { TripleTileBoard } from './tripletile/TripleTileBoard';
import { TripleTileDock } from './tripletile/TripleTileDock';
import { TripleTileHud } from './tripletile/TripleTileHud';
import type { BoardTile, DockTile, TripleTileGameProps } from './tripletile/types';

export function TripleTileGame({ config, disabled, onScoreChange, onFinish }: TripleTileGameProps) {
  const totalTriplets = Math.max(6, config.totalTriplets || 18);
  const totalTiles = totalTriplets * 3;
  const kinds = Math.max(4, Math.min(SYMBOLS.length, config.kinds || 10));

  const [board, setBoard] = useState<BoardTile[]>(() => generateLayout(totalTiles, config.seed || 1, kinds));
  const [dock, setDock] = useState<DockTile[]>([]);
  const [clearedTriplets, setClearedTriplets] = useState(0);
  const [matchFlashKind, setMatchFlashKind] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState<'won' | 'lost' | null>(null);

  // Refs đồng bộ tức thì để bấm liên tiếp nhanh không bao giờ bị nuốt/lag click
  const boardRef = useRef<BoardTile[]>(board);
  const dockRef = useRef<DockTile[]>(dock);
  const clearedRef = useRef<number>(clearedTriplets);
  const finishedRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const fresh = generateLayout(totalTiles, config.seed || 1, kinds);
    boardRef.current = fresh;
    dockRef.current = [];
    clearedRef.current = 0;
    finishedRef.current = false;
    setBoard(fresh);
    setDock([]);
    setClearedTriplets(0);
    setMatchFlashKind(null);
    setGameOver(null);
    onScoreRef.current(0, 0);
  }, [config.seed, totalTiles, kinds]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const blockedSet = useMemo(() => {
    const set = new Set<number>();
    for (const tile of board) {
      if (isTileBlocked(tile, board)) set.add(tile.id);
    }
    return set;
  }, [board]);

  const sortedBoard = useMemo(() => {
    return [...board].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  }, [board]);

  const handleTilePick = useCallback(
    (tileId: number) => {
      if (disabled || finishedRef.current) return;
      const curBoard = boardRef.current;
      const curDock = dockRef.current;
      if (curDock.length >= DOCK_CAPACITY) return;

      const tile = curBoard.find((t) => t.id === tileId);
      if (!tile || isTileBlocked(tile, curBoard)) return;

      const remainingBoard = curBoard.filter((t) => t.id !== tileId);
      const nextDock = [...curDock];
      let insertIdx = nextDock.length;
      for (let i = nextDock.length - 1; i >= 0; i--) {
        if (nextDock[i].kind === tile.kind) {
          insertIdx = i + 1;
          break;
        }
      }
      nextDock.splice(insertIdx, 0, { id: tile.id, kind: tile.kind });

      // Xóa bộ 3 ngay lập tức trên state logic để không chặn các cú chạm tiếp theo
      const sameKindItems = nextDock.filter((d) => d.kind === tile.kind);
      if (sameKindItems.length >= 3) {
        const removeIds = new Set(sameKindItems.slice(0, 3).map((m) => m.id));
        const prunedDock = nextDock.filter((d) => !removeIds.has(d.id));
        const nextCleared = clearedRef.current + 1;
        const pct = Math.min(100, Math.round((nextCleared / totalTriplets) * 100));

        boardRef.current = remainingBoard;
        dockRef.current = prunedDock;
        clearedRef.current = nextCleared;

        setBoard(remainingBoard);
        setDock(prunedDock);
        setClearedTriplets(nextCleared);
        setMatchFlashKind(tile.kind);
        if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => setMatchFlashKind(null), 320);

        onScoreRef.current(nextCleared, pct);

        if (nextCleared >= totalTriplets || (remainingBoard.length === 0 && prunedDock.length === 0)) {
          finishedRef.current = true;
          setGameOver('won');
          onFinishRef.current({ score: nextCleared });
        }
        return;
      }

      boardRef.current = remainingBoard;
      dockRef.current = nextDock;
      setBoard(remainingBoard);
      setDock(nextDock);

      if (nextDock.length >= DOCK_CAPACITY) {
        finishedRef.current = true;
        setGameOver('lost');
        onScoreRef.current(
          clearedRef.current,
          Math.min(100, Math.round((clearedRef.current / totalTriplets) * 100)),
        );
        onFinishRef.current({ score: clearedRef.current });
      }
    },
    [disabled, totalTriplets],
  );

  const remainingTiles = board.length;
  const pct = Math.min(100, Math.round((clearedTriplets / totalTriplets) * 100));

  return (
    <div className="flex flex-col items-center gap-3.5 p-3 sm:p-5 w-full max-w-[540px] mx-auto select-none">
      <TripleTileHud
        clearedTriplets={clearedTriplets}
        totalTriplets={totalTriplets}
        remainingTiles={remainingTiles}
        pct={pct}
        dockLength={dock.length}
        dockCapacity={DOCK_CAPACITY}
      />

      <TripleTileBoard
        sortedBoard={sortedBoard}
        blockedSet={blockedSet}
        disabled={disabled}
        gameOver={gameOver}
        clearedTriplets={clearedTriplets}
        totalTriplets={totalTriplets}
        onTilePick={handleTilePick}
      />

      <TripleTileDock dock={dock} dockCapacity={DOCK_CAPACITY} flashKind={matchFlashKind} />

      <p className="text-[11px] text-slate-400 text-center">
        Chạm nhanh các ô sáng (không bị che phía trên) để gom đủ 3 ô giống nhau — không lo đầy khay 7 ô!
      </p>
    </div>
  );
}
