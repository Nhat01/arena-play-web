import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { generateLayout, isTileBlocked } from './tripletile/layout';
import { SYMBOLS, DOCK_CAPACITY } from './tripletile/symbols';
import { TileArt } from './tripletile/TileArt';
import { TripleTileBoard } from './tripletile/TripleTileBoard';
import { TripleTileDock } from './tripletile/TripleTileDock';
import { TripleTileHud } from './tripletile/TripleTileHud';
import type { BoardTile, DockTile, TripleTileGameProps } from './tripletile/types';

interface FlyingTile {
  id: number;
  kind: number;
  fromX: number;
  fromY: number;
  fromW: number;
  fromH: number;
  toX: number;
  toY: number;
  toW: number;
  toH: number;
}

export function TripleTileGame({ config, disabled, onScoreChange, onFinish }: TripleTileGameProps) {
  const totalTriplets = Math.max(6, config.totalTriplets || 18);
  const totalTiles = totalTriplets * 3;
  const kinds = Math.max(4, Math.min(SYMBOLS.length, config.kinds || 10));

  const [board, setBoard] = useState<BoardTile[]>(() => generateLayout(totalTiles, config.seed || 1, kinds));
  const [dock, setDock] = useState<DockTile[]>([]);
  const [clearedTriplets, setClearedTriplets] = useState(0);
  const [matchFlashKind, setMatchFlashKind] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState<'won' | 'lost' | null>(null);
  const [flyingTiles, setFlyingTiles] = useState<FlyingTile[]>([]);

  // Refs đồng bộ tức thì để bấm liên tiếp nhanh không bao giờ bị nuốt/lag click
  const boardRef = useRef<BoardTile[]>(board);
  const dockRef = useRef<DockTile[]>(dock);
  const clearedRef = useRef<number>(clearedTriplets);
  const finishedRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const tileElRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const slotElRefs = useRef<Array<HTMLDivElement | null>>([]);
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const registerTileRef = useCallback((id: number, el: HTMLButtonElement | null) => {
    if (el) tileElRefs.current.set(id, el);
    else tileElRefs.current.delete(id);
  }, []);

  const registerSlotRef = useCallback((idx: number, el: HTMLDivElement | null) => {
    slotElRefs.current[idx] = el;
  }, []);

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
    setFlyingTiles([]);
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

  const hiddenDockIds = useMemo(() => {
    return new Set(flyingTiles.map((f) => f.id));
  }, [flyingTiles]);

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

      // Tính tọa độ bay mượt từ ô trên bàn xuống khe trên khay chờ
      const cRect = containerRef.current?.getBoundingClientRect();
      const srcRect = tileElRefs.current.get(tileId)?.getBoundingClientRect();
      const dstRect = slotElRefs.current[Math.min(insertIdx, DOCK_CAPACITY - 1)]?.getBoundingClientRect();
      if (cRect && srcRect && dstRect) {
        setFlyingTiles((prev) => [
          ...prev.slice(-6),
          {
            id: tile.id,
            kind: tile.kind,
            fromX: srcRect.left - cRect.left,
            fromY: srcRect.top - cRect.top,
            fromW: srcRect.width,
            fromH: srcRect.height,
            toX: dstRect.left - cRect.left,
            toY: dstRect.top - cRect.top,
            toW: dstRect.width,
            toH: dstRect.height,
          },
        ]);
      }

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
        flashTimerRef.current = window.setTimeout(() => setMatchFlashKind(null), 420);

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
    <div
      ref={containerRef}
      data-testid="tripletile-game"
      className="relative flex flex-col items-center gap-3.5 p-3 sm:p-5 w-full max-w-[540px] mx-auto select-none"
    >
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
        registerTileRef={registerTileRef}
        onTilePick={handleTilePick}
      />

      <TripleTileDock
        dock={dock}
        dockCapacity={DOCK_CAPACITY}
        flashKind={matchFlashKind}
        hiddenIds={hiddenDockIds}
        registerSlotRef={registerSlotRef}
      />

      {/* Lớp thẻ bay theo đường cung từ bàn xuống khay */}
      <div className="absolute inset-0 pointer-events-none z-40 overflow-hidden">
        <AnimatePresence>
          {flyingTiles.map((ft) => {
            const sym = SYMBOLS[ft.kind] ?? SYMBOLS[0];
            const scaleX = ft.toW / Math.max(1, ft.fromW);
            const scaleY = ft.toH / Math.max(1, ft.fromH);
            const scale = (scaleX + scaleY) / 2;
            const dx = ft.toX - ft.fromX + (ft.toW - ft.fromW) / 2;
            const dy = ft.toY - ft.fromY + (ft.toH - ft.fromH) / 2;
            return (
              <motion.div
                key={`fly-${ft.id}`}
                initial={{
                  x: ft.fromX,
                  y: ft.fromY,
                  scale: 1.06,
                  opacity: 1,
                }}
                animate={{
                  x: ft.fromX + dx,
                  y: ft.fromY + dy,
                  scale,
                  opacity: 1,
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                onAnimationComplete={() =>
                  setFlyingTiles((prev) => prev.filter((item) => item.id !== ft.id))
                }
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: ft.fromW,
                  height: ft.fromH,
                }}
                className="rounded-xl bg-gradient-to-b from-[#fffef9] via-[#fbf6ec] to-[#ece3d2] border border-amber-100 shadow-2xl flex items-center justify-center"
              >
                <div
                  className="w-[82%] h-[80%] rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: sym.tint }}
                >
                  <TileArt kind={ft.kind} className="w-[78%] h-[78%]" />
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Chạm nhanh các ô sáng để gom đủ 3 ô giống nhau — không để đầy khay 7 ô
      </p>
    </div>
  );
}
