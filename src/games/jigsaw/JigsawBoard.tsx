import type { RefObject, PointerEvent as ReactPointerEvent } from 'react';
import { BOX, CELL, TAB } from './piece';
import { PieceSvg } from './PieceSvg';
import type { PieceDef, PlacedPiece } from './types';

interface JigsawBoardProps {
  frameRef: RefObject<HTMLDivElement | null>;
  cols: number;
  rows: number;
  imageUrl: string;
  uid: string;
  pieces: PieceDef[];
  orderedBoardIds: number[];
  boardPieces: Record<number, PlacedPiece>;
  groupSizes: Map<number, number>;
  snapFlashGroup: number | null;
  draggingSet: Set<number>;
  showGhost: boolean;
  showRefModal: boolean;
  onPiecePointerDown: (e: ReactPointerEvent<HTMLDivElement>, id: number) => void;
}

/** Khung ghép và các mảnh đang nằm tự do trên bàn chơi. */
export function JigsawBoard({
  frameRef,
  cols,
  rows,
  imageUrl,
  uid,
  pieces,
  orderedBoardIds,
  boardPieces,
  groupSizes,
  snapFlashGroup,
  draggingSet,
  showGhost,
  showRefModal,
  onPiecePointerDown,
}: JigsawBoardProps) {
  return (
    <div
      ref={frameRef}
      className="relative w-full max-w-[540px] rounded-xl border-2 border-dashed border-slate-600/80 bg-[#050811] shadow-2xl"
      style={{ aspectRatio: `${cols} / ${rows}` }}
    >
      {showGhost && (
        <img
          src={imageUrl}
          alt="Gợi ý nền"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none rounded-xl"
        />
      )}

      {showRefModal && (
        <div className="absolute inset-0 z-40 rounded-xl overflow-hidden">
          <img src={imageUrl} alt="Ảnh gốc" className="w-full h-full object-cover" />
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 text-xs font-bold text-cyan-300">
            Ảnh gốc tham khảo
          </div>
        </div>
      )}

      {orderedBoardIds.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none">
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Kéo thả (hoặc bấm) các mảnh từ khay vào trong khung này để ghép
          </p>
        </div>
      )}

      {orderedBoardIds.map((id) => {
        const p = pieces[id];
        const st = boardPieces[id];
        if (!p || !st || draggingSet.has(id)) return null;
        const isLinked = (groupSizes.get(st.groupId) ?? 0) >= 2;
        const isFlashing = snapFlashGroup === st.groupId;

        const leftPct = ((st.x - TAB) / (cols * CELL)) * 100;
        const topPct = ((st.y - TAB) / (rows * CELL)) * 100;
        const widthPct = (BOX / (cols * CELL)) * 100;
        const heightPct = (BOX / (rows * CELL)) * 100;

        return (
          <div
            key={id}
            onPointerDown={(e) => onPiecePointerDown(e, id)}
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              width: `${widthPct}%`,
              height: `${heightPct}%`,
            }}
            className={`absolute touch-none cursor-grab active:cursor-grabbing ${
              isFlashing ? 'drop-shadow-[0_0_12px_rgba(52,211,153,0.9)]' : ''
            }`}
          >
            <PieceSvg
              piece={p}
              rows={rows}
              cols={cols}
              imageUrl={imageUrl}
              uid={uid}
              scope="board"
              linked={isLinked}
              className="w-full h-full"
            />
          </div>
        );
      })}
    </div>
  );
}
