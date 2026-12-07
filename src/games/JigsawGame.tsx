import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import { JIGSAW_PRESETS } from './jigsawPresets';
import { DragPreview } from './jigsaw/DragPreview';
import { JigsawBoard } from './jigsaw/JigsawBoard';
import { JigsawTray } from './jigsaw/JigsawTray';
import { JigsawToolbar } from './jigsaw/JigsawToolbar';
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
  const [trayOrder, setTrayOrder] = useState<number[]>(shuffledIds);
  const [trayFilter, setTrayFilter] = useState<'all' | 'edge'>('all');
  const [showGhost, setShowGhost] = useState(false);
  const [showRefModal, setShowRefModal] = useState(false);
  const [zOrder, setZOrder] = useState<number[]>([]);
  const [snapFlashGroup, setSnapFlashGroup] = useState<number | null>(null);

  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBoardPieces({});
    setTrayOrder(shuffledIds);
    setZOrder([]);
  }, [shuffledIds]);

  const { dragState, handleBoardPiecePointerDown, handleTrayPiecePointerDown } = useJigsawDrag({
    cols,
    rows,
    pieces,
    totalPieces,
    boardPieces,
    disabled,
    frameRef,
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
    () =>
      trayOrder.filter((id) => {
        if (boardPieces[id]) return false;
        if (trayFilter === 'edge') return pieces[id]?.isEdge;
        return true;
      }),
    [trayOrder, boardPieces, trayFilter, pieces],
  );

  // Thu hồi các mảnh lẻ chưa ghép nhóm về lại khay
  function returnLooseToTray() {
    if (disabled) return;
    setBoardPieces((prev) => {
      const next: Record<number, PlacedPiece> = {};
      for (const [idStr, st] of Object.entries(prev)) {
        if ((groupSizes.get(st.groupId) ?? 0) >= 2) {
          next[Number(idStr)] = st;
        }
      }
      return next;
    });
  }

  const shuffleTray = useCallback(() => {
    if (disabled) return;
    const rng = createRng(Date.now() ^ effectiveSeed);
    setTrayOrder((prev) => rng.shuffle(prev));
  }, [disabled, effectiveSeed]);

  useGameHotkeys({
    KeyR: shuffleTray,
    KeyG: () => {
      if (!disabled) setShowGhost((v) => !v);
    },
    KeyF: returnLooseToTray,
  });

  const orderedBoardIds = useMemo(() => {
    const keys = Object.keys(boardPieces).map(Number);
    const zMap = new Map(zOrder.map((id, idx) => [id, idx]));
    return keys.sort((a, b) => (zMap.get(a) ?? 0) - (zMap.get(b) ?? 0));
  }, [boardPieces, zOrder]);

  const draggingSet = useMemo(() => new Set(dragState?.moved ? dragState.pieceIds : []), [dragState]);
  const pct = Math.round((currentScore / totalPieces) * 100);

  return (
    <div className="flex flex-col gap-4 p-3 sm:p-5 select-none">
      <JigsawToolbar
        pct={pct}
        currentScore={currentScore}
        totalPieces={totalPieces}
        disabled={disabled}
        showGhost={showGhost}
        onReturnLoose={returnLooseToTray}
        onToggleGhost={() => setShowGhost((v) => !v)}
        onShowRefChange={setShowRefModal}
      />

      {/* Main Workspace: Freeform Puzzle Frame + Pieces Tray */}
      <div className="grid xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 flex justify-center">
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
            draggingSet={draggingSet}
            showGhost={showGhost}
            showRefModal={showRefModal}
            onPiecePointerDown={handleBoardPiecePointerDown}
          />
        </div>

        <JigsawTray
          pieces={pieces}
          unplacedIds={unplacedIds}
          rows={rows}
          cols={cols}
          imageUrl={imageUrl}
          uid={uid}
          totalPieces={totalPieces}
          boardCount={Object.keys(boardPieces).length}
          isCompleted={isCompleted}
          disabled={disabled}
          trayFilter={trayFilter}
          draggingSet={draggingSet}
          onFilterChange={setTrayFilter}
          onShuffle={shuffleTray}
          onTrayPiecePointerDown={handleTrayPiecePointerDown}
        />
      </div>

      <DragPreview
        dragState={dragState}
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
