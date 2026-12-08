import { useCallback, useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { createRng } from '../../shared/rng';
import {
  findMagneticSnapPreview,
  isPointInRect,
  removePiecesFromBoard,
  type SnapPreviewSlot,
} from '../tier2Logic';
import { CELL } from './piece';
import { computeDropCluster } from './dropLogic';
import { classifyTrayPointerMove } from './trayLogic';
import type { DragState, PieceDef, PlacedPiece } from './types';

interface UseJigsawDragArgs {
  cols: number;
  rows: number;
  pieces: PieceDef[];
  totalPieces: number;
  boardPieces: Record<number, PlacedPiece>;
  disabled: boolean;
  frameRef: RefObject<HTMLDivElement | null>;
  trayRef: RefObject<HTMLDivElement | null>;
  setBoardPieces: Dispatch<SetStateAction<Record<number, PlacedPiece>>>;
  setZOrder: Dispatch<SetStateAction<number[]>>;
  setSnapFlashGroup: Dispatch<SetStateAction<number | null>>;
  /** Khi giá trị này đổi, bộ đếm group được đặt lại. */
  resetKey: unknown;
}

/** Quản lý kéo thả mảnh jigsaw: từ khay lên khung, giữa bàn, và kéo trả về khay. */
export function useJigsawDrag({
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
  resetKey,
}: UseJigsawDragArgs) {
  const nextGroupIdRef = useRef(1);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [snapPreview, setSnapPreview] = useState<SnapPreviewSlot[]>([]);
  const [isOverTray, setIsOverTray] = useState(false);

  useEffect(() => {
    nextGroupIdRef.current = 1;
    setSnapPreview([]);
    setIsOverTray(false);
  }, [resetKey]);

  const getCellPx = useCallback(() => {
    const rect = frameRef.current?.getBoundingClientRect();
    return rect ? rect.width / cols : 80;
  }, [cols, frameRef]);

  // Chuyển tọa độ client -> tọa độ đơn vị board (0..cols*CELL, 0..rows*CELL)
  const clientToBoard = useCallback(
    (clientX: number, clientY: number) => {
      const rect = frameRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const x = ((clientX - rect.left) / rect.width) * (cols * CELL);
      const y = ((clientY - rect.top) / rect.height) * (rows * CELL);
      return { x, y, rect };
    },
    [cols, rows, frameRef],
  );

  const checkOverTray = useCallback(
    (clientX: number, clientY: number) => {
      const rect = trayRef.current?.getBoundingClientRect() ?? null;
      return isPointInRect(clientX, clientY, rect, 6);
    },
    [trayRef],
  );

  // Thả mảnh/cụm mảnh lên bàn và tự kiểm tra liên kết với các mảnh hàng xóm
  const dropClusterOnBoard = useCallback(
    (pieceIds: number[], anchorId: number, anchorBoardX: number, anchorBoardY: number) => {
      setBoardPieces((prev) => {
        const result = computeDropCluster({
          prev,
          pieceIds,
          anchorId,
          anchorBoardX,
          anchorBoardY,
          pieces,
          cols,
          rows,
          totalPieces,
          nextGroupId: nextGroupIdRef.current,
        });
        nextGroupIdRef.current = result.nextGroupId;
        if (result.mergedGroupId !== null) {
          const mergedId = result.mergedGroupId;
          setSnapFlashGroup(mergedId);
          setTimeout(() => setSnapFlashGroup(null), 380);
        }
        return result.next;
      });

      setZOrder((prev) => [...prev.filter((x) => !pieceIds.includes(x)), ...pieceIds]);
    },
    [cols, rows, pieces, totalPieces, setBoardPieces, setZOrder, setSnapFlashGroup],
  );

  // Pointer listeners cho kéo thả mượt mà
  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      let moved = dragState.moved;

      if (!moved) {
        const gesture = classifyTrayPointerMove(
          dx,
          dy,
          dragState.pointerType ?? e.pointerType,
          dragState.source === 'tray' && !!dragState.fromVerticalDrawer,
        );
        if (gesture === 'scroll') {
          setSnapPreview([]);
          setIsOverTray(false);
          setDragState(null);
          return;
        }
        moved = gesture === 'drag';
      }

      setDragState((prev) => (prev ? { ...prev, clientX: e.clientX, clientY: e.clientY, moved } : null));

      if (moved) {
        const overTray = checkOverTray(e.clientX, e.clientY);
        setIsOverTray(overTray);
        if (overTray) {
          setSnapPreview([]);
          return;
        }
        const pt = clientToBoard(e.clientX - dragState.grabOffsetX, e.clientY - dragState.grabOffsetY);
        if (pt) {
          const preview = findMagneticSnapPreview({
            boardPieces,
            pieceIds: dragState.pieceIds,
            anchorId: dragState.anchorId,
            anchorBoardX: pt.x - CELL / 2,
            anchorBoardY: pt.y - CELL / 2,
            pieces,
            cols,
            rows,
          });
          setSnapPreview(preview);
        } else {
          setSnapPreview([]);
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      if (dragState.moved) {
        const overTray = checkOverTray(e.clientX, e.clientY);
        if (overTray) {
          if (dragState.source === 'board') {
            const idsToReturn = dragState.pieceIds;
            setBoardPieces((prev) => removePiecesFromBoard(prev, idsToReturn));
            setZOrder((prev) => prev.filter((x) => !idsToReturn.includes(x)));
          }
        } else {
          const pt = clientToBoard(e.clientX - dragState.grabOffsetX, e.clientY - dragState.grabOffsetY);
          if (pt) {
            // Chuyển tâm ô vuông core thành góc trên-trái
            dropClusterOnBoard(
              dragState.pieceIds,
              dragState.anchorId,
              pt.x - CELL / 2,
              pt.y - CELL / 2,
            );
          }
        }
      } else if (dragState.source === 'tray') {
        // Click nhanh vào 1 mảnh trong khay -> đặt vào giữa khung để kéo tiếp
        const rng = createRng(Date.now() ^ dragState.anchorId);
        const rx = rng.int(Math.floor(CELL * 0.5), Math.max(CELL, (cols - 1) * CELL));
        const ry = rng.int(Math.floor(CELL * 0.5), Math.max(CELL, (rows - 1) * CELL));
        dropClusterOnBoard([dragState.anchorId], dragState.anchorId, rx, ry);
      }
      setSnapPreview([]);
      setIsOverTray(false);
      setDragState(null);
    };

    const onCancel = () => {
      setSnapPreview([]);
      setIsOverTray(false);
      setDragState(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [dragState, clientToBoard, checkOverTray, dropClusterOnBoard, cols, rows, boardPieces, pieces, setBoardPieces, setZOrder]);

  function handleBoardPiecePointerDown(e: React.PointerEvent<HTMLDivElement>, id: number) {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    const st = boardPieces[id];
    if (!st) return;
    const cellPx = getCellPx();
    const rect = frameRef.current!.getBoundingClientRect();
    const pieceCenterX = rect.left + ((st.x + CELL / 2) / (cols * CELL)) * rect.width;
    const pieceCenterY = rect.top + ((st.y + CELL / 2) / (rows * CELL)) * rect.height;

    const groupPieceIds = Object.entries(boardPieces)
      .filter(([, v]) => v.groupId === st.groupId)
      .map(([k]) => Number(k));

    setDragState({
      source: 'board',
      pieceIds: groupPieceIds,
      anchorId: id,
      clientX: e.clientX,
      clientY: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      grabOffsetX: e.clientX - pieceCenterX,
      grabOffsetY: e.clientY - pieceCenterY,
      cellPx,
      moved: false,
    });
  }

  function handleTrayPiecePointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    id: number,
    fromVerticalDrawer = false,
  ) {
    if (disabled) return;
    if (!(fromVerticalDrawer && e.pointerType === 'touch')) {
      e.preventDefault();
    }
    setDragState({
      source: 'tray',
      pieceIds: [id],
      anchorId: id,
      clientX: e.clientX,
      clientY: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      grabOffsetX: 0,
      grabOffsetY: 0,
      cellPx: getCellPx(),
      moved: false,
      pointerType: e.pointerType,
      fromVerticalDrawer,
    });
  }

  return { dragState, snapPreview, isOverTray, handleBoardPiecePointerDown, handleTrayPiecePointerDown };
}
