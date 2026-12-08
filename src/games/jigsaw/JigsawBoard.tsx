import type { RefObject, PointerEvent as ReactPointerEvent } from 'react';
import type { SnapPreviewSlot } from '../tier2Logic';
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
  snapPreview: SnapPreviewSlot[];
  isCompleted: boolean;
  draggingSet: Set<number>;
  showGhost: boolean;
  showRefModal: boolean;
  onPiecePointerDown: (e: ReactPointerEvent<HTMLDivElement>, id: number) => void;
}

/** Khung ghép và các mảnh đang nằm tự do trên bàn chơi cùng gợi ý khớp từ tính và ánh kim hoàn thành. */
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
  snapPreview,
  isCompleted,
  draggingSet,
  showGhost,
  showRefModal,
  onPiecePointerDown,
}: JigsawBoardProps) {
  return (
    <div
      ref={frameRef}
      className={`relative w-full max-w-[540px] rounded-xl border-2 bg-[#050811] shadow-2xl overflow-hidden transition-colors duration-300 ${
        isCompleted
          ? 'border-emerald-400/75 shadow-[0_0_32px_rgba(52,211,153,0.3)]'
          : 'border-dashed border-slate-600/80'
      }`}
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

      {orderedBoardIds.length === 0 && snapPreview.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none">
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Kéo thả (hoặc bấm) các mảnh từ khay vào trong khung này để ghép
          </p>
        </div>
      )}

      {/* Magnetic snap preview silhouette when dragging near a matching slot or neighbor */}
      {snapPreview.map((slot) => {
        const p = pieces[slot.pieceId];
        if (!p) return null;
        const leftPct = ((slot.x - TAB) / (cols * CELL)) * 100;
        const topPct = ((slot.y - TAB) / (rows * CELL)) * 100;
        const widthPct = (BOX / (cols * CELL)) * 100;
        const heightPct = (BOX / (rows * CELL)) * 100;

        return (
          <div
            key={`preview-${slot.pieceId}`}
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              width: `${widthPct}%`,
              height: `${heightPct}%`,
            }}
            className="absolute pointer-events-none z-10 opacity-45"
          >
            <svg viewBox={`0 0 ${BOX} ${BOX}`} className="w-full h-full overflow-visible">
              <path
                d={p.path}
                fill={slot.kind === 'neighbor' ? 'rgba(52, 211, 153, 0.25)' : 'rgba(56, 189, 248, 0.2)'}
                stroke={slot.kind === 'neighbor' ? '#34d399' : '#38bdf8'}
                strokeWidth="4"
                strokeDasharray="8 6"
              />
            </svg>
          </div>
        );
      })}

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
            className={`absolute touch-none cursor-grab active:cursor-grabbing transition-transform duration-150 ${
              isFlashing ? 'scale-[1.03] drop-shadow-[0_0_14px_rgba(52,211,153,0.95)] z-20' : ''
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

      {/* Golden completion light sweep */}
      {isCompleted && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/45 to-transparent animate-jigsaw-sweep z-30"
        />
      )}
    </div>
  );
}
