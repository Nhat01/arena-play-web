import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlipHorizontal2, MoveHorizontal, RotateCcw, RotateCw, Sparkles, Undo2 } from 'lucide-react';
import { playClearSfx, playTapSfx, playWinSfx } from '../shared/sfx';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import {
  computeSwipeRotation,
  createInitialTangramPieces,
  findNearestSlotCenter,
  getPolygonVertices,
  isTangramSolved,
  normalizeAngleDeg,
  polygonPointsAttr,
  selectTangramPuzzles,
} from './tangram/logic';
import { SHAPE_POLYGONS, TANGRAM_VIEWBOX } from './tangram/puzzles';
import type { TangramGameProps, TangramPieceId, TangramPieceState } from './tangram/types';

interface DragBoardState {
  pieceId: TangramPieceId;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  pointerType: string;
  fromTray: boolean;
  onBoard: boolean;
}

interface SwipeRotateState {
  pieceId: TangramPieceId;
  startClientX: number;
  startVisualAngle: number;
  lastSteps: number;
}

export function TangramGame({ config, disabled, onScoreChange, onFinish }: TangramGameProps) {
  const totalLevels = Math.max(1, Math.min(6, Math.floor(Number(config.levels) || 3)));
  const puzzles = useMemo(
    () => selectTangramPuzzles(config.seed, totalLevels),
    [config.seed, totalLevels],
  );

  const svgRef = useRef<SVGSVGElement>(null);
  const [levelIdx, setLevelIdx] = useState(0);
  const [pieces, setPieces] = useState<TangramPieceState[]>(() =>
    createInitialTangramPieces(config.seed, puzzles[0], 0),
  );
  const [selectedId, setSelectedId] = useState<TangramPieceId | null>(null);
  const [drag, setDrag] = useState<DragBoardState | null>(null);
  const [swipeRotate, setSwipeRotate] = useState<SwipeRotateState | null>(null);
  const [visualAngles, setVisualAngles] = useState<Record<string, number>>({});
  const [justDroppedId, setJustDroppedId] = useState<TangramPieceId | null>(null);

  const finishedRef = useRef(false);
  const dropTimerRef = useRef<number | null>(null);

  const puzzle = puzzles[Math.min(levelIdx, puzzles.length - 1)];

  useEffect(() => {
    setLevelIdx(0);
    setPieces(createInitialTangramPieces(config.seed, puzzles[0], 0));
    setSelectedId(null);
    setDrag(null);
    setSwipeRotate(null);
    setVisualAngles({});
    setJustDroppedId(null);
    finishedRef.current = false;
  }, [config.seed, puzzles]);

  useEffect(() => {
    return () => {
      if (dropTimerRef.current !== null) window.clearTimeout(dropTimerRef.current);
    };
  }, []);

  const placedOnBoardCount = pieces.filter((p) => p.placed).length;
  const levelSolved = useMemo(
    () => isTangramSolved(pieces, puzzle.slots),
    [pieces, puzzle.slots],
  );
  const totalSolvedLevels = levelIdx + (levelSolved ? 1 : 0);
  const wonAll = totalSolvedLevels >= totalLevels && levelSolved;

  useEffect(() => {
    const partial = levelSolved ? 1 : (placedOnBoardCount / 7) * 0.75;
    const progress = Math.min(1, (levelIdx + partial) / totalLevels);
    onScoreChange(Math.min(totalLevels, totalSolvedLevels), progress);

    if (wonAll && !disabled && !finishedRef.current) {
      finishedRef.current = true;
      playWinSfx();
      onFinish({ score: totalLevels });
    }
  }, [
    levelSolved,
    placedOnBoardCount,
    levelIdx,
    totalLevels,
    totalSolvedLevels,
    wonAll,
    disabled,
    onScoreChange,
    onFinish,
  ]);

  useEffect(() => {
    if (!levelSolved || levelIdx + 1 >= totalLevels) return;
    playClearSfx(levelIdx + 1);
    const id = window.setTimeout(() => {
      const next = levelIdx + 1;
      setLevelIdx(next);
      setPieces(createInitialTangramPieces(config.seed, puzzles[next], next));
      setSelectedId(null);
      setDrag(null);
      setSwipeRotate(null);
      setVisualAngles({});
      setJustDroppedId(null);
    }, 620);
    return () => window.clearTimeout(id);
  }, [levelSolved, levelIdx, totalLevels, config.seed, puzzles]);

  const toSvgCoords = useCallback((clientX: number, clientY: number, pointerType: string) => {
    const svg = svgRef.current;
    if (!svg) return { x: 120, y: 120 };
    const rect = svg.getBoundingClientRect();
    const liftPx = pointerType === 'touch' ? 32 : 0;
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * TANGRAM_VIEWBOX;
    const y = ((clientY - liftPx - rect.top) / Math.max(1, rect.height)) * TANGRAM_VIEWBOX;
    return {
      x: Math.max(12, Math.min(TANGRAM_VIEWBOX - 12, x)),
      y: Math.max(12, Math.min(TANGRAM_VIEWBOX - 12, y)),
    };
  }, []);

  const triggerDropPulse = useCallback((id: TangramPieceId) => {
    setJustDroppedId(id);
    if (dropTimerRef.current !== null) window.clearTimeout(dropTimerRef.current);
    dropTimerRef.current = window.setTimeout(() => setJustDroppedId(null), 180);
  }, []);

  const tryCommitDrop = useCallback(
    (pieceId: TangramPieceId, x: number, y: number) => {
      if (disabled || levelSolved) return;
      playTapSfx();
      triggerDropPulse(pieceId);
      setPieces((prev) => {
        const piece = prev.find((p) => p.id === pieceId);
        if (!piece) return prev;

        const otherCoords = prev
          .filter((p) => p.id !== pieceId && p.placed)
          .map((p) => ({ x: p.cx, y: p.cy }));
        const aligned = findNearestSlotCenter(x, y, puzzle.slots, otherCoords, 15);
        const targetX = aligned ? aligned.x : x;
        const targetY = aligned ? aligned.y : y;

        return prev.map((p) =>
          p.id === pieceId
            ? {
                ...p,
                placed: true,
                cx: targetX,
                cy: targetY,
              }
            : p,
        );
      });
    },
    [disabled, levelSolved, puzzle.slots, triggerDropPulse],
  );

  const rotateSelected = useCallback(
    (delta = 45) => {
      if (disabled || levelSolved || !selectedId) return;
      const target = pieces.find((p) => p.id === selectedId);
      if (!target) return;
      playTapSfx();
      setVisualAngles((prev) => ({
        ...prev,
        [selectedId]: (prev[selectedId] ?? target.angle) + delta,
      }));
      const nextAngle = normalizeAngleDeg(target.angle + delta);
      setPieces((prev) => prev.map((p) => (p.id === selectedId ? { ...p, angle: nextAngle } : p)));
    },
    [disabled, levelSolved, selectedId, pieces],
  );

  const flipSelected = useCallback(() => {
    if (disabled || levelSolved || !selectedId) return;
    const target = pieces.find((p) => p.id === selectedId);
    if (!target || target.kind !== 'para') return;
    playTapSfx();
    setPieces((prev) =>
      prev.map((p) => (p.id === selectedId ? { ...p, flipped: !p.flipped } : p)),
    );
  }, [disabled, levelSolved, selectedId, pieces]);

  const returnPieceToTray = useCallback(
    (pieceId: TangramPieceId) => {
      if (disabled || levelSolved) return;
      playTapSfx();
      setPieces((prev) =>
        prev.map((p) => (p.id === pieceId ? { ...p, placed: false } : p)),
      );
      setSelectedId(pieceId);
    },
    [disabled, levelSolved],
  );

  const clearBoard = useCallback(() => {
    if (disabled || levelSolved || placedOnBoardCount === 0) return;
    playTapSfx();
    setPieces((prev) => prev.map((p) => ({ ...p, placed: false })));
  }, [disabled, levelSolved, placedOnBoardCount]);

  useGameHotkeys({
    KeyR: () => rotateSelected(45),
    KeyF: flipSelected,
  });

  const dragRef = useRef<DragBoardState | null>(null);
  dragRef.current = drag;
  const isDragging = drag !== null;

  useEffect(() => {
    if (!isDragging) return;
    const isInsideSvgBoard = (clientX: number, clientY: number, pointerType: string) => {
      const svg = svgRef.current;
      if (!svg) return false;
      const rect = svg.getBoundingClientRect();
      const liftPx = pointerType === 'touch' ? 32 : 0;
      const py = clientY - liftPx;
      return (
        clientX >= rect.left - 10 &&
        clientX <= rect.right + 10 &&
        py >= rect.top - 10 &&
        py <= rect.bottom + 10
      );
    };
    const onMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const pos = toSvgCoords(e.clientX, e.clientY, cur.pointerType);
      const inside = isInsideSvgBoard(e.clientX, e.clientY, cur.pointerType);
      setDrag((d) =>
        d
          ? {
              ...d,
              x: pos.x + d.offsetX,
              y: pos.y + d.offsetY,
              onBoard: cur.onBoard || inside,
            }
          : null,
      );
    };
    const onUp = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (cur) {
        const inside = isInsideSvgBoard(e.clientX, e.clientY, cur.pointerType);
        if (!cur.fromTray && !inside) {
          // Kéo mảnh ra khỏi bảng -> trả về khay
          returnPieceToTray(cur.pieceId);
        } else if (inside || !cur.fromTray) {
          const pos = toSvgCoords(e.clientX, e.clientY, cur.pointerType);
          tryCommitDrop(cur.pieceId, pos.x + cur.offsetX, pos.y + cur.offsetY);
        }
      }
      setDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isDragging, toSvgCoords, tryCommitDrop, returnPieceToTray]);

  const swipeRef = useRef<SwipeRotateState | null>(null);
  swipeRef.current = swipeRotate;
  const isSwipingRotate = swipeRotate !== null;

  useEffect(() => {
    if (!isSwipingRotate) return;
    const onMove = (e: PointerEvent) => {
      const cur = swipeRef.current;
      if (!cur) return;
      const dx = e.clientX - cur.startClientX;
      const { visualAngle, snappedAngle, steps } = computeSwipeRotation(cur.startVisualAngle, dx);
      setVisualAngles((prev) => ({ ...prev, [cur.pieceId]: visualAngle }));
      if (steps !== cur.lastSteps) {
        cur.lastSteps = steps;
        playTapSfx();
        setPieces((prev) =>
          prev.map((p) => (p.id === cur.pieceId ? { ...p, angle: snappedAngle } : p)),
        );
      }
    };
    const onUp = (e: PointerEvent) => {
      const cur = swipeRef.current;
      if (cur) {
        const dx = e.clientX - cur.startClientX;
        const { snappedAngle, steps } = computeSwipeRotation(cur.startVisualAngle, dx);
        const snappedVisual = cur.startVisualAngle + steps * 45;
        setVisualAngles((prev) => ({ ...prev, [cur.pieceId]: snappedVisual }));
        setPieces((prev) =>
          prev.map((p) => (p.id === cur.pieceId ? { ...p, angle: snappedAngle } : p)),
        );
      }
      setSwipeRotate(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isSwipingRotate]);

  const activePiece = pieces.find((p) => p.id === selectedId) ?? null;
  const dragPiece = drag ? pieces.find((p) => p.id === drag.pieceId) ?? null : null;

  const pct = Math.round(((levelIdx + (levelSolved ? 1 : 0)) / totalLevels) * 100);

  return (
    <div
      data-testid="tangram-game"
      className="flex flex-col items-center gap-2 sm:gap-3 p-1.5 sm:p-4 select-none w-full min-w-0"
    >
      {/* Thanh tiến độ & tên mẫu hình */}
      <div className="w-full max-w-[368px] sm:max-w-[420px] space-y-1.5 px-0.5 tabular-nums">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-slate-300 font-semibold shrink-0">
              Mẫu{' '}
              <strong className="font-mono text-cyan-300">
                {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
              </strong>
            </span>
            <span className="text-amber-300 font-bold truncate">{puzzle.name}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span data-testid="tangram-placed" className="font-mono text-xs text-slate-300 font-bold">
              {placedOnBoardCount}/7
            </span>
            <button
              type="button"
              data-testid="tangram-clear"
              onClick={clearBoard}
              disabled={disabled || levelSolved || placedOnBoardCount === 0}
              aria-label="Xóa toàn bộ mảnh khỏi bảng"
              title="Thu hồi tất cả mảnh về khay"
              className="p-1 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:text-white active:scale-90 cursor-pointer disabled:opacity-35"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-200 rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Khung ghép hình SVG */}
      <div className="relative w-full max-w-[320px] sm:max-w-[360px] aspect-square rounded-2xl bg-[#0e1726] border border-slate-700/75 p-2 shadow-2xl">
        <svg
          ref={svgRef}
          data-testid="tangram-board"
          viewBox={`0 0 ${TANGRAM_VIEWBOX} ${TANGRAM_VIEWBOX}`}
          className="w-full h-full touch-none"
          onClick={(e) => {
            if (!selectedId || drag || disabled || levelSolved) return;
            const coords = toSvgCoords(e.clientX, e.clientY, 'mouse');
            tryCommitDrop(selectedId, coords.x, coords.y);
          }}
        >
          {/* Bóng hình mẫu (ẩn nét chia mảnh) */}
          <g>
            {puzzle.slots.map((slot) => {
              const pts = polygonPointsAttr(
                getPolygonVertices(slot.kind, slot.cx, slot.cy, slot.angle, slot.flipped),
              );
              return (
                <polygon
                  key={`slot-${slot.id}`}
                  points={pts}
                  fill="#17253e"
                  stroke="#17253e"
                  strokeWidth={0.8}
                  strokeLinejoin="round"
                />
              );
            })}
          </g>

          {/* Các mảnh đã đưa lên bảng — luôn có thể kéo lại, xoay, lật hoặc bỏ ra khay */}
          {pieces
            .filter((p) => p.placed)
            .map((p) => {
              const isDraggingThis = drag?.pieceId === p.id;
              const isSwipingThis = swipeRotate?.pieceId === p.id;
              const cx = isDraggingThis && drag ? drag.x : p.cx;
              const cy = isDraggingThis && drag ? drag.y : p.cy;
              const visAngle = visualAngles[p.id] ?? p.angle;
              const isSel = selectedId === p.id;
              const isJustDropped = justDroppedId === p.id;
              const scaleMult = isDraggingThis ? 1.04 : isJustDropped ? 1.04 : 1;

              return (
                <polygon
                  key={p.id}
                  data-testid={`tangram-board-piece-${p.id}`}
                  points={polygonPointsAttr(SHAPE_POLYGONS[p.kind])}
                  fill={p.fill}
                  fillOpacity={isDraggingThis ? 0.88 : 0.92}
                  stroke={isSel ? '#ffffff' : p.stroke}
                  strokeWidth={isSel ? 2.4 : 1.4}
                  style={{
                    transform: `translate(${cx}px, ${cy}px) rotate(${visAngle}deg) scale(${(p.flipped ? -1 : 1) * scaleMult}, ${scaleMult})`,
                    transformOrigin: '0px 0px',
                    transition:
                      isDraggingThis || isSwipingThis
                        ? 'none'
                        : 'transform 165ms cubic-bezier(0.22, 1, 0.36, 1), stroke 150ms ease, fill-opacity 150ms ease',
                  }}
                  className={levelSolved ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'}
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => {
                    if (disabled || levelSolved) return;
                    e.stopPropagation();
                    e.preventDefault();
                    setSelectedId(p.id);
                    const pos = toSvgCoords(e.clientX, e.clientY, e.pointerType);
                    setDrag({
                      pieceId: p.id,
                      x: p.cx,
                      y: p.cy,
                      offsetX: p.cx - pos.x,
                      offsetY: p.cy - pos.y,
                      pointerType: e.pointerType,
                      fromTray: false,
                      onBoard: true,
                    });
                  }}
                />
              );
            })}

          {/* Mảnh đang kéo từ khay vào bảng */}
          {drag && dragPiece && !dragPiece.placed && drag.onBoard && (
            <polygon
              points={polygonPointsAttr(SHAPE_POLYGONS[dragPiece.kind])}
              fill={dragPiece.fill}
              fillOpacity={0.86}
              stroke="#ffffff"
              strokeWidth={2.2}
              pointerEvents="none"
              style={{
                transform: `translate(${drag.x}px, ${drag.y}px) rotate(${visualAngles[dragPiece.id] ?? dragPiece.angle}deg) scale(${dragPiece.flipped ? -1.04 : 1.04}, 1.04)`,
                transformOrigin: '0px 0px',
              }}
            />
          )}
        </svg>

        {levelSolved && !wonAll && (
          <div className="pointer-events-none absolute inset-0 rounded-2xl bg-emerald-500/15 border-2 border-emerald-400 flex items-center justify-center z-20 animate-pop">
            <span className="px-4 py-1.5 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-lg">
              Hoàn thành mẫu {puzzle.name}!
            </span>
          </div>
        )}
      </div>

      {/* Thanh thao tác xoay (bấm / vuốt) / lật / bỏ ra khay */}
      <div className="w-full max-w-[368px] sm:max-w-[420px] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="tangram-rotate"
              disabled={disabled || levelSolved || !activePiece}
              onClick={() => rotateSelected(45)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 active:scale-95 text-xs font-bold text-slate-100 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
              Xoay 45°
            </button>
            {activePiece?.kind === 'para' && (
              <button
                type="button"
                data-testid="tangram-flip"
                disabled={disabled || levelSolved}
                onClick={flipSelected}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-purple-400 active:scale-95 text-xs font-bold text-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5 text-purple-400" />
                Lật
              </button>
            )}
            {activePiece?.placed && (
              <button
                type="button"
                data-testid="tangram-undo"
                disabled={disabled || levelSolved}
                onClick={() => returnPieceToTray(activePiece.id)}
                aria-label="Trả mảnh về khay"
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400/70 active:scale-95 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5 text-amber-300" />
                Bỏ ra
              </button>
            )}
          </div>
          <span className="text-[11px] text-slate-400 truncate">
            {activePiece
              ? `${activePiece.label} (${activePiece.angle}°)`
              : 'Chạm chọn hoặc kéo mảnh vào hình'}
          </span>
        </div>

        {/* Dải vuốt ngang để xoay mảnh liên tục khỏi cần bấm */}
        <div
          role="slider"
          aria-label="Vuốt ngang để xoay mảnh"
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={activePiece?.angle ?? 0}
          data-testid="tangram-rotate-swipe"
          onPointerDown={(e) => {
            if (disabled || levelSolved || !activePiece) return;
            e.preventDefault();
            setSwipeRotate({
              pieceId: activePiece.id,
              startClientX: e.clientX,
              startVisualAngle: visualAngles[activePiece.id] ?? activePiece.angle,
              lastSteps: 0,
            });
          }}
          className={`relative h-9 rounded-xl border overflow-hidden select-none touch-none flex items-center justify-center transition-colors ${
            disabled || levelSolved || !activePiece
              ? 'bg-slate-950/60 border-slate-800/80 opacity-45 cursor-not-allowed'
              : isSwipingRotate
                ? 'bg-cyan-950/45 border-cyan-400/75 cursor-ew-resize shadow-inner'
                : 'bg-slate-900/95 border-slate-700/80 hover:border-cyan-400/50 cursor-ew-resize'
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(148,163,184,0.45) 0 1px, transparent 1px 11px)',
              backgroundPositionX: `${((activePiece ? (visualAngles[activePiece.id] ?? activePiece.angle) : 0) / 45) * 22}px`,
            }}
          />
          <div className="relative z-10 flex items-center gap-2 text-xs font-semibold text-slate-200 pointer-events-none">
            <MoveHorizontal
              className={`w-4 h-4 ${isSwipingRotate ? 'text-cyan-300' : 'text-cyan-400/85'}`}
            />
            <span>
              {activePiece
                ? isSwipingRotate
                  ? `Đang xoay · ${activePiece.angle}°`
                  : 'Vuốt ngang để xoay mảnh'
                : 'Chọn một mảnh để vuốt xoay'}
            </span>
          </div>
        </div>
      </div>

      {/* Khay 7 mảnh gọn 1 hàng / 7 cột trên desktop, 7 ô đều nhau trên mobile */}
      <div
        data-testid="tangram-tray"
        className="w-full max-w-[368px] sm:max-w-[420px] grid grid-cols-7 gap-1.5 rounded-2xl bg-slate-950/85 border border-slate-800/90 p-1.5 sm:p-2"
      >
        {pieces.map((p) => {
          const isSelected = selectedId === p.id;
          const visAngle = visualAngles[p.id] ?? p.angle;

          return (
            <button
              key={p.id}
              type="button"
              data-testid={`tangram-tray-${p.id}`}
              disabled={disabled || levelSolved}
              aria-label={`${p.label}${p.placed ? ', đang trên bảng' : ''}`}
              onPointerDown={(e) => {
                if (disabled || levelSolved) return;
                e.preventDefault();
                setSelectedId(p.id);
                const pos = toSvgCoords(e.clientX, e.clientY, e.pointerType);
                setDrag({
                  pieceId: p.id,
                  x: pos.x,
                  y: pos.y,
                  offsetX: 0,
                  offsetY: 0,
                  pointerType: e.pointerType,
                  fromTray: true,
                  onBoard: false,
                });
              }}
              className={`aspect-square rounded-xl border flex items-center justify-center touch-none cursor-grab active:cursor-grabbing active:scale-[0.94] transition ${
                isSelected
                  ? 'border-cyan-400 ring-2 ring-cyan-400/60 bg-slate-900 scale-[1.03]'
                  : p.placed
                    ? 'opacity-55 border-amber-400/45 bg-slate-900'
                    : 'border-slate-800 bg-slate-900/80 hover:border-slate-600'
              }`}
            >
              <svg viewBox="0 0 100 100" className="w-full h-full p-0.5 pointer-events-none">
                <g transform="translate(50, 50)">
                  <polygon
                    points={polygonPointsAttr(SHAPE_POLYGONS[p.kind])}
                    fill={p.fill}
                    stroke={p.stroke}
                    strokeWidth={2}
                    style={{
                      transform: `rotate(${visAngle}deg) scale(${p.flipped ? -0.72 : 0.72}, 0.72)`,
                      transformOrigin: '0px 0px',
                      transition:
                        swipeRotate?.pieceId === p.id
                          ? 'none'
                          : 'transform 165ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                </g>
              </svg>
            </button>
          );
        })}
      </div>

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Xuất sắc! Đã ghép xong tất cả {totalLevels} mẫu Tangram!
        </div>
      )}
    </div>
  );
}
