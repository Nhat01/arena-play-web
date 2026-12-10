import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { playClearSfx, playTapSfx, playWinSfx } from '../shared/sfx';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import { PiecePreview } from './blockblast/PiecePreview';
import {
  canPlaceShape,
  canShapeFitAnywhere,
  COLOR_STYLES,
  createEmptyBoard,
  dealHand,
  hasAnyLegalMove,
  placePieceAndClear,
  previewClears,
} from './blockblast/logic';
import type { BlockBlastGameProps, BoardGrid, TrayPiece } from './blockblast/types';

const BOARD_GAP_PX = 3;

interface DragState {
  idx: number;
  piece: TrayPiece;
  clientX: number;
  clientY: number;
  pointerType: string;
  boardCellPx: number;
}

export function BlockBlastGame({
  config,
  disabled,
  onScoreChange,
  onFinish,
}: BlockBlastGameProps) {
  const gridSize = Math.max(8, Math.min(10, Math.floor(Number(config.gridSize) || 8)));
  const targetScore =
    config.targetScore != null && Number(config.targetScore) > 0
      ? Number(config.targetScore)
      : null;

  const rngRef = useRef(createRng(config.seed));
  const uidRef = useRef(1);
  const boardRef = useRef<HTMLDivElement>(null);

  const [board, setBoard] = useState<BoardGrid>(() => createEmptyBoard(gridSize));
  const [hand, setHand] = useState<Array<TrayPiece | null>>(() =>
    dealHand(rngRef.current, createEmptyBoard(gridSize), () => uidRef.current++),
  );
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [linesTotal, setLinesTotal] = useState(0);
  const [combo, setCombo] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [hoverAnchor, setHoverAnchor] = useState<{ row: number; col: number } | null>(null);
  const [flashRows, setFlashRows] = useState<Set<number>>(() => new Set());
  const [flashCols, setFlashCols] = useState<Set<number>>(() => new Set());
  const [justPlacedCells, setJustPlacedCells] = useState<Set<string>>(() => new Set());
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [deadlocked, setDeadlocked] = useState(false);

  const finishedRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);
  const placeTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const resetRun = useCallback(() => {
    if (disabled) return;
    rngRef.current = createRng(config.seed);
    uidRef.current = 1;
    const empty = createEmptyBoard(gridSize);
    setBoard(empty);
    setHand(dealHand(rngRef.current, empty, () => uidRef.current++));
    setScore(0);
    setLinesTotal(0);
    setCombo(0);
    setSelectedIdx(null);
    setDrag(null);
    setHoverAnchor(null);
    setDeadlocked(false);
  }, [config.seed, disabled, gridSize]);

  useEffect(() => {
    rngRef.current = createRng(config.seed);
    uidRef.current = 1;
    const empty = createEmptyBoard(gridSize);
    setBoard(empty);
    setHand(dealHand(rngRef.current, empty, () => uidRef.current++));
    setScore(0);
    setBestScore(0);
    setLinesTotal(0);
    setCombo(0);
    setSelectedIdx(null);
    setDrag(null);
    setHoverAnchor(null);
    setJustPlacedCells(new Set());
    setDeadlocked(false);
    finishedRef.current = false;
  }, [config.seed, gridSize]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (placeTimerRef.current !== null) window.clearTimeout(placeTimerRef.current);
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  useGameHotkeys({
    Escape: () => {
      setSelectedIdx(null);
      setDrag(null);
      setHoverAnchor(null);
    },
    KeyR: resetRun,
  });

  const effectiveBest = Math.max(bestScore, score);
  const won = targetScore !== null && effectiveBest >= targetScore;

  useEffect(() => {
    const progress =
      targetScore !== null
        ? Math.min(1, effectiveBest / targetScore)
        : Math.min(0.99, effectiveBest / 3500);
    onScoreChange(effectiveBest, progress);
    if (won && !disabled && !finishedRef.current) {
      finishedRef.current = true;
      playWinSfx();
      onFinish({ score: effectiveBest });
    }
  }, [effectiveBest, targetScore, won, disabled, onScoreChange, onFinish]);

  const computeAnchorFromPointer = useCallback(
    (clientX: number, clientY: number, piece: TrayPiece, pointerType: string) => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const stride = (rect.width + BOARD_GAP_PX) / gridSize;
      const cellSize = stride - BOARD_GAP_PX;
      // Trên màn hình cảm ứng, nâng tâm mảnh lên ~50px để ngón tay không che vị trí thả
      const liftY = pointerType === 'touch' ? Math.max(44, stride * 1.45) : 0;
      const pieceW = piece.shape.cols * cellSize + (piece.shape.cols - 1) * BOARD_GAP_PX;
      const pieceH = piece.shape.rows * cellSize + (piece.shape.rows - 1) * BOARD_GAP_PX;
      const topLeftX = clientX - pieceW / 2;
      const topLeftY = clientY - liftY - pieceH / 2;
      const col = Math.round((topLeftX - rect.left) / stride);
      const row = Math.round((topLeftY - rect.top) / stride);
      if (!canPlaceShape(board, piece.shape, row, col)) return null;
      return { row, col };
    },
    [board, gridSize],
  );

  const commitPlacement = useCallback(
    (pieceIdx: number, anchorRow: number, anchorCol: number) => {
      if (disabled || won || deadlocked) return false;
      const piece = hand[pieceIdx];
      if (!piece || !canPlaceShape(board, piece.shape, anchorRow, anchorCol)) return false;

      const res = placePieceAndClear(board, piece, anchorRow, anchorCol, combo);
      const newScore = score + res.pointsEarned;
      setBoard(res.nextBoard);
      setScore(newScore);
      setBestScore((b) => Math.max(b, newScore));
      setCombo(res.nextCombo);

      const placedSet = new Set<string>();
      for (const [dr, dc] of piece.shape.cells) {
        const pr = anchorRow + dr;
        const pc = anchorCol + dc;
        if (!res.clearedRows.includes(pr) && !res.clearedCols.includes(pc)) {
          placedSet.add(`${pr},${pc}`);
        }
      }
      setJustPlacedCells(placedSet);
      if (placeTimerRef.current !== null) window.clearTimeout(placeTimerRef.current);
      placeTimerRef.current = window.setTimeout(() => setJustPlacedCells(new Set()), 210);

      if (res.linesCleared > 0) {
        setLinesTotal((l) => l + res.linesCleared);
        playClearSfx(res.nextCombo);
        setFlashRows(new Set(res.clearedRows));
        setFlashCols(new Set(res.clearedCols));
        if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => {
          setFlashRows(new Set());
          setFlashCols(new Set());
        }, 250);

        const label =
          res.nextCombo > 1
            ? `+${res.pointsEarned} · Combo ×${res.nextCombo}`
            : `+${res.pointsEarned} · Phá ${res.linesCleared} hàng!`;
        setBannerText(label);
        if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = window.setTimeout(() => setBannerText(null), 900);
      } else {
        playTapSfx();
      }

      const remaining = hand.map((item, i) => (i === pieceIdx ? null : item));
      const nextHand = remaining.every((item) => item === null)
        ? dealHand(rngRef.current, res.nextBoard, () => uidRef.current++)
        : remaining;

      setHand(nextHand);
      setSelectedIdx(null);
      setHoverAnchor(null);
      if (!hasAnyLegalMove(res.nextBoard, nextHand)) {
        setDeadlocked(true);
      }
      return true;
    },
    [disabled, won, deadlocked, hand, board, combo, score],
  );

  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;
  const isDraggingPiece = drag !== null;

  useEffect(() => {
    if (!isDraggingPiece) return;
    const onMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;
      setDrag((prev) => (prev ? { ...prev, clientX: e.clientX, clientY: e.clientY } : null));
      const anchor = computeAnchorFromPointer(
        e.clientX,
        e.clientY,
        current.piece,
        current.pointerType,
      );
      setHoverAnchor(anchor);
    };
    const onUp = (e: PointerEvent) => {
      const current = dragRef.current;
      if (current) {
        const anchor = computeAnchorFromPointer(
          e.clientX,
          e.clientY,
          current.piece,
          current.pointerType,
        );
        if (anchor) {
          commitPlacement(current.idx, anchor.row, anchor.col);
        }
      }
      setDrag(null);
      setHoverAnchor(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isDraggingPiece, computeAnchorFromPointer, commitPlacement]);

  const activePreviewPiece = drag?.piece ?? (selectedIdx !== null ? hand[selectedIdx] : null);
  const ghostCells = new Set<string>();
  const clearRowsSet = new Set<number>();
  const clearColsSet = new Set<number>();

  if (activePreviewPiece && hoverAnchor) {
    for (const [dr, dc] of activePreviewPiece.shape.cells) {
      ghostCells.add(`${hoverAnchor.row + dr},${hoverAnchor.col + dc}`);
    }
    const clears = previewClears(board, activePreviewPiece.shape, hoverAnchor.row, hoverAnchor.col);
    for (const r of clears.rows) clearRowsSet.add(r);
    for (const c of clears.cols) clearColsSet.add(c);
  }

  const pct =
    targetScore !== null ? Math.min(100, Math.round((effectiveBest / targetScore) * 100)) : null;

  return (
    <div
      data-testid="blockblast-game"
      className="flex flex-col items-center gap-2 sm:gap-3.5 p-1.5 sm:p-4 select-none w-full min-w-0"
    >
      {/* Thanh thông số gọn */}
      <div className="w-full max-w-[400px] space-y-1.5 px-0.5 tabular-nums">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <span className="text-slate-300 font-semibold">
              Điểm:{' '}
              <strong data-testid="blockblast-score" className="font-mono text-emerald-300">
                {score.toLocaleString()}
              </strong>
              {targetScore !== null && (
                <span className="text-slate-500 font-mono">
                  /{targetScore.toLocaleString()}
                </span>
              )}
            </span>
            <span className="text-slate-300 font-semibold">
              Combo:{' '}
              <strong className="font-mono text-amber-300">×{Math.max(1, combo)}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-mono text-xs">
              Hàng phá: <strong className="text-cyan-300">{linesTotal}</strong>
            </span>
            <button
              type="button"
              onClick={resetRun}
              disabled={disabled || won}
              title="Chơi lại bảng mới (Giữ điểm cao nhất)"
              aria-label="Chơi lại bảng mới"
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        {pct !== null && (
          <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-200 rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>

      {/* Bảng 8x8..10x10 */}
      <div className="relative w-full max-w-[368px] sm:max-w-[400px] rounded-2xl bg-[#0e1726] border border-slate-700/75 p-2 sm:p-2.5 shadow-2xl">
        <div
          ref={boardRef}
          data-testid="blockblast-board"
          className="grid gap-[3px] w-full aspect-square"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
          }}
          onPointerLeave={() => {
            if (!drag) setHoverAnchor(null);
          }}
        >
          {board.map((rowArr, r) =>
            rowArr.map((cellColor, c) => {
              const key = `${r},${c}`;
              const isGhost = ghostCells.has(key);
              const willClear = clearRowsSet.has(r) || clearColsSet.has(c);
              const isFlashing = flashRows.has(r) || flashCols.has(c);
              const isJustPlaced = justPlacedCells.has(key);

              const handleCellCommit = () => {
                if (selectedIdx === null || drag) return;
                const selPiece = hand[selectedIdx];
                if (!selPiece) return;
                if (canPlaceShape(board, selPiece.shape, r, c)) {
                  commitPlacement(selectedIdx, r, c);
                } else {
                  const cr = Math.min(r, gridSize - selPiece.shape.rows);
                  const cc = Math.min(c, gridSize - selPiece.shape.cols);
                  commitPlacement(selectedIdx, cr, cc);
                }
              };

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  data-testid={`bb-cell-${r}-${c}`}
                  disabled={disabled || won || deadlocked}
                  aria-label={`Ô hàng ${r + 1} cột ${c + 1}`}
                  onPointerEnter={() => {
                    if (selectedIdx !== null && !drag) {
                      const selPiece = hand[selectedIdx];
                      if (!selPiece) return;
                      const cr = Math.min(r, gridSize - selPiece.shape.rows);
                      const cc = Math.min(c, gridSize - selPiece.shape.cols);
                      if (canPlaceShape(board, selPiece.shape, cr, cc)) {
                        setHoverAnchor({ row: cr, col: cc });
                      } else {
                        setHoverAnchor(null);
                      }
                    }
                  }}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'mouse' && e.button !== 0) return;
                    if (selectedIdx !== null && !drag) {
                      e.preventDefault();
                      handleCellCommit();
                    }
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) handleCellCommit();
                  }}
                  className={`relative w-full h-full rounded-[5px] sm:rounded-[6px] border transition-[transform,colors,box-shadow,filter] duration-100 touch-manipulation ${
                    cellColor
                      ? `${COLOR_STYLES[cellColor].fill} ${
                          isJustPlaced ? 'animate-piece-snap' : ''
                        } ${willClear ? 'ring-2 ring-amber-300 brightness-125' : ''}`
                      : isGhost && activePreviewPiece
                        ? `${COLOR_STYLES[activePreviewPiece.color].ghost} border-dashed scale-[0.96]`
                        : isFlashing
                          ? 'bg-cyan-300/65 border-cyan-200 animate-orb-pop'
                          : willClear
                            ? 'bg-cyan-500/20 border-cyan-400/50'
                            : 'bg-[#121e33] border-slate-800/80'
                  }`}
                />
              );
            }),
          )}
        </div>

        {bannerText && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber-400/95 text-slate-950 font-extrabold text-xs shadow-lg animate-pop whitespace-nowrap z-20">
            {bannerText}
          </div>
        )}

        {deadlocked && !won && (
          <div className="absolute inset-0 bg-slate-950/80 rounded-2xl flex flex-col items-center justify-center gap-3 p-4 text-center z-30">
            <div className="text-base font-extrabold text-white">Không còn chỗ đặt mảnh!</div>
            <p className="text-xs text-slate-300">
              Điểm cao nhất vòng này của bạn (<strong className="text-emerald-300 font-mono">{effectiveBest.toLocaleString()}</strong>) vẫn được giữ nguyên.
            </p>
            <button
              type="button"
              onClick={resetRun}
              disabled={disabled}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm cursor-pointer transition"
            >
              Mở bảng mới chơi tiếp
            </button>
          </div>
        )}
      </div>

      {/* Khay 3 mảnh kéo thả */}
      <div
        data-testid="blockblast-tray"
        className="w-full max-w-[368px] sm:max-w-[400px] grid grid-cols-3 gap-2 rounded-2xl bg-slate-950/85 border border-slate-800/90 p-2 sm:p-2.5"
      >
        {hand.map((piece, idx) => {
          if (!piece) {
            return (
              <div
                key={`empty-${idx}`}
                className="h-[80px] sm:h-[92px] rounded-xl border border-dashed border-slate-800/70 bg-slate-900/30"
              />
            );
          }
          const fits = canShapeFitAnywhere(board, piece.shape);
          const isSelected = selectedIdx === idx;
          const isDragging = drag?.idx === idx;
          const previewCellPx = Math.min(18, Math.floor(62 / Math.max(piece.shape.rows, piece.shape.cols)));

          return (
            <button
              key={piece.uid}
              type="button"
              data-testid={`bb-piece-${idx}`}
              disabled={disabled || won || !fits}
              aria-label={`Mảnh ${idx + 1} (${piece.shape.rows}×${piece.shape.cols})${!fits ? ', chưa có chỗ đặt' : ''}`}
              onPointerDown={(e) => {
                if (disabled || won || !fits) return;
                e.preventDefault();
                const boardRect = boardRef.current?.getBoundingClientRect();
                const boardCellPx = boardRect
                  ? (boardRect.width - (gridSize - 1) * BOARD_GAP_PX) / gridSize
                  : 35;
                setSelectedIdx(idx);
                setDrag({
                  idx,
                  piece,
                  clientX: e.clientX,
                  clientY: e.clientY,
                  pointerType: e.pointerType,
                  boardCellPx,
                });
              }}
              className={`h-[80px] sm:h-[92px] rounded-xl border flex items-center justify-center touch-none cursor-grab active:cursor-grabbing active:scale-[0.95] transition ${
                isDragging
                  ? 'opacity-30 scale-95 border-cyan-400/50 bg-slate-900'
                  : isSelected
                    ? 'border-cyan-400 ring-2 ring-cyan-400/60 bg-slate-900 scale-[1.02]'
                    : fits
                      ? 'border-slate-800 bg-slate-900/75 hover:border-slate-600 hover:scale-[1.02]'
                      : 'border-slate-800/60 bg-slate-950 opacity-40 cursor-not-allowed'
              }`}
            >
              <PiecePreview piece={piece} cellPx={previewCellPx} gapPx={2} />
            </button>
          );
        })}
      </div>

      {won ? (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Đã đạt mục tiêu {targetScore?.toLocaleString()} điểm!
        </div>
      ) : (
        <p className="text-[11px] text-slate-400 text-center">
          Kéo mảnh vào bảng hoặc chạm chọn mảnh rồi chạm ô muốn đặt.
        </p>
      )}

      {/* Mảnh nổi bám theo con trỏ / ngón tay (portal ra body để không bị lệch bởi backdrop-filter/overflow của thẻ cha) */}
      {drag &&
        createPortal(
          <div
            aria-hidden="true"
            className="fixed z-[9999] pointer-events-none"
            style={{
              left: drag.clientX,
              top:
                drag.clientY -
                (drag.pointerType === 'touch'
                  ? Math.max(44, (drag.boardCellPx + BOARD_GAP_PX) * 1.45)
                  : 0),
              transform: 'translate(-50%, -50%) scale(1.05)',
              filter: 'drop-shadow(0 12px 18px rgba(0, 0, 0, 0.5))',
            }}
          >
            <PiecePreview piece={drag.piece} cellPx={drag.boardCellPx} gapPx={BOARD_GAP_PX} />
          </div>,
          document.body,
        )}
    </div>
  );
}
