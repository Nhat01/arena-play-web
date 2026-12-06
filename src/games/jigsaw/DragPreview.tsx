import { createPortal } from 'react-dom';
import { BOX, CELL } from './piece';
import { PieceSvg } from './PieceSvg';
import type { DragState, PieceDef, PlacedPiece } from './types';

interface DragPreviewProps {
  dragState: DragState | null;
  pieces: PieceDef[];
  boardPieces: Record<number, PlacedPiece>;
  rows: number;
  cols: number;
  imageUrl: string;
  uid: string;
}

/** Cụm mảnh đang kéo, render qua portal để luôn nổi trên toàn bộ giao diện. */
export function DragPreview({ dragState, pieces, boardPieces, rows, cols, imageUrl, uid }: DragPreviewProps) {
  if (!dragState?.moved) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] pointer-events-none">
      {dragState.pieceIds.map((id) => {
        const p = pieces[id];
        const anchorSt = boardPieces[dragState.anchorId];
        const st = boardPieces[id];
        const dxCells = anchorSt && st ? (st.x - anchorSt.x) / CELL : 0;
        const dyCells = anchorSt && st ? (st.y - anchorSt.y) / CELL : 0;
        const boxPx = (BOX / CELL) * dragState.cellPx;
        const centerX = dragState.clientX - dragState.grabOffsetX + dxCells * dragState.cellPx;
        const centerY = dragState.clientY - dragState.grabOffsetY + dyCells * dragState.cellPx;

        return (
          <div
            key={id}
            style={{
              position: 'fixed',
              left: centerX,
              top: centerY,
              width: boxPx,
              height: boxPx,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <PieceSvg
              piece={p}
              rows={rows}
              cols={cols}
              imageUrl={imageUrl}
              uid={uid}
              scope="drag"
              highlight
              className="w-full h-full drop-shadow-[0_12px_20px_rgba(0,0,0,0.75)]"
            />
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
