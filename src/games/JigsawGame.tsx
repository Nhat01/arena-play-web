import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { JIGSAW_PRESETS } from './jigsawPresets';
import { DragPreview } from './jigsaw/DragPreview';
import { JigsawBoard } from './jigsaw/JigsawBoard';
import { JigsawTray } from './jigsaw/JigsawTray';
import { buildPieces } from './jigsaw/piece';
import { useJigsawDrag } from './jigsaw/useJigsawDrag';
import type { JigsawGameProps, PlacedPiece } from './jigsaw/types';

export function JigsawGame({ config, startAt, disabled, onScoreChange, onFinish }: JigsawGameProps) {
  const { seed, rows, cols, totalPieces } = config;
  const uid = useId().replace(/:/g, '');
  const effectiveSeed = useMemo(() => ((seed ^ (startAt >>> 0)) >>> 0) || 1, [seed, startAt]);

  const imageUrl = useMemo(() => {
    if (config.image) return config.image;
    const rng = createRng(effectiveSeed);
    return rng.pick(JIGSAW_PRESETS).url;
  }, [config.image, effectiveSeed]);

  const { pieces, shuffledIds } = useMemo(() => {
    const rng = createRng(effectiveSeed);
    const list = buildPieces(rng, rows, cols);
    return { pieces: list, shuffledIds: rng.shuffle(list.map((p) => p.id)) };
  }, [effectiveSeed, rows, cols]);

  // Các mảnh đang nằm trên bàn chơi tự do (không khóa vị trí cố định)
  const [boardPieces, setBoardPieces] = useState<Record<number, PlacedPiece>>({});
  const [zOrder, setZOrder] = useState<number[]>([]);
  const [snapFlashGroup, setSnapFlashGroup] = useState<number | null>(null);

  const frameRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBoardPieces({});
    setZOrder([]);
  }, [shuffledIds]);

  const {
    dragState,
    snapPreview,
    isOverTray,
    handleBoardPiecePointerDown,
    handleTrayPiecePointerDown,
  } = useJigsawDrag({
    cols,
    rows,
    pieces,
    totalPieces,
    boardPieces,
    disabled,
    frameRef,
    trayRef,
    setBoardPieces,
    setZOrder,
    setSnapFlashGroup,
    resetKey: shuffledIds,
  });

  // Tính các cụm liên kết và tiến độ
  const { groupSizes, linkedPiecesCount, largestClusterSize } = useMemo(() => {
    const sizes = new Map<number, number>();
    for (const st of Object.values(boardPieces)) {
      sizes.set(st.groupId, (sizes.get(st.groupId) ?? 0) + 1);
    }
    let linked = 0;
    let maxSize = 0;
    for (const sz of sizes.values()) {
      if (sz >= 2) linked += sz;
      if (sz > maxSize) maxSize = sz;
    }
    return { groupSizes: sizes, linkedPiecesCount: linked, largestClusterSize: maxSize };
  }, [boardPieces]);

  const isCompleted = largestClusterSize === totalPieces;
  const currentScore = isCompleted ? totalPieces : Math.min(totalPieces - 1, linkedPiecesCount);

  useEffect(() => {
    onScoreChange(currentScore, currentScore / totalPieces);
    if (isCompleted && !disabled) {
      onFinish({ score: totalPieces });
    }
  }, [currentScore, isCompleted, totalPieces, disabled, onScoreChange, onFinish]);

  const unplacedIds = useMemo(
    () => shuffledIds.filter((id) => !boardPieces[id]),
    [shuffledIds, boardPieces],
  );

  const orderedBoardIds = useMemo(() => {
    const keys = Object.keys(boardPieces).map(Number);
    const zMap = new Map(zOrder.map((id, idx) => [id, idx]));
    return keys.sort((a, b) => (zMap.get(a) ?? 0) - (zMap.get(b) ?? 0));
  }, [boardPieces, zOrder]);

  const draggingSet = useMemo(() => new Set(dragState?.moved ? dragState.pieceIds : []), [dragState]);

  return (
    <div data-testid="jigsaw-game" className="flex flex-col items-center gap-2.5 sm:gap-3.5 p-2 sm:p-4 select-none w-full min-w-0">
      <JigsawBoard
        frameRef={frameRef}
        cols={cols}
        rows={rows}
        imageUrl={imageUrl}
        uid={uid}
        pieces={pieces}
        orderedBoardIds={orderedBoardIds}
        boardPieces={boardPieces}
        groupSizes={groupSizes}
        snapFlashGroup={snapFlashGroup}
        snapPreview={snapPreview}
        isCompleted={isCompleted}
        draggingSet={draggingSet}
        showGhost={false}
        showRefModal={false}
        onPiecePointerDown={handleBoardPiecePointerDown}
      />

      <JigsawTray
        trayRef={trayRef}
        pieces={pieces}
        unplacedIds={unplacedIds}
        rows={rows}
        cols={cols}
        imageUrl={imageUrl}
        uid={uid}
        isCompleted={isCompleted}
        isOverTray={isOverTray}
        draggingSet={draggingSet}
        onTrayPiecePointerDown={handleTrayPiecePointerDown}
      />

      <DragPreview
        dragState={dragState}
        hasSnap={snapPreview.length > 0}
        pieces={pieces}
        boardPieces={boardPieces}
        rows={rows}
        cols={cols}
        imageUrl={imageUrl}
        uid={uid}
      />

      {isCompleted && (
        <div className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop mx-auto">
          <Sparkles className="w-4 h-4" /> Hoàn thành bức tranh Jigsaw!
        </div>
      )}
    </div>
  );
}
