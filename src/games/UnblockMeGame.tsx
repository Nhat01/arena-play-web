import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { parseBlocks, selectLevels } from './unblock/levels';
import { UnblockBoard } from './unblock/UnblockBoard';
import { UnblockToolbar } from './unblock/UnblockToolbar';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import type { BlockItem, UnblockDrag, UnblockMeGameProps } from './unblock/types';

export function UnblockMeGame({ config, disabled, onScoreChange, onFinish }: UnblockMeGameProps) {
  const { seed, levels: totalLevels, difficulty = 'medium' } = config;

  const selectedLevels = useMemo(
    () => selectLevels(seed, totalLevels, difficulty),
    [seed, totalLevels, difficulty],
  );

  const [levelIdx, setLevelIdx] = useState(0);
  const [blocks, setBlocks] = useState<BlockItem[]>(() => parseBlocks(selectedLevels[0]));
  const [moves, setMoves] = useState(0);

  const boardRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<UnblockDrag | null>(null);

  useEffect(() => {
    setLevelIdx(0);
    setBlocks(parseBlocks(selectedLevels[0]));
    setMoves(0);
    setDrag(null);
  }, [selectedLevels]);

  const targetBlock = blocks[0];
  const levelSolved = targetBlock?.isTarget && targetBlock.c === 4;
  const clearedCount = levelIdx + (levelSolved ? 1 : 0);
  const wonAll = clearedCount >= totalLevels && levelSolved;

  const restartLevel = useCallback(() => {
    if (disabled || levelSolved) return;
    setBlocks(parseBlocks(selectedLevels[levelIdx]));
    setMoves(0);
  }, [disabled, levelSolved, selectedLevels, levelIdx]);

  useGameHotkeys({ KeyR: restartLevel });

  useEffect(() => {
    const partial = targetBlock ? targetBlock.c / 4 : 0;
    const prog = Math.min(1, (levelIdx + partial) / Math.max(1, totalLevels));
    onScoreChange(Math.min(totalLevels, clearedCount), prog);
    if (wonAll && !disabled) {
      onFinish({ score: totalLevels });
    }
  }, [clearedCount, levelIdx, targetBlock, totalLevels, wonAll, disabled, onScoreChange, onFinish]);

  useEffect(() => {
    if (!levelSolved || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      const nextIdx = levelIdx + 1;
      setLevelIdx(nextIdx);
      setBlocks(parseBlocks(selectedLevels[nextIdx]));
      setMoves(0);
      setDrag(null);
    }, 460);
    return () => clearTimeout(id);
  }, [levelSolved, levelIdx, totalLevels, selectedLevels]);

  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      const b = blocks[drag.idx];
      const clientCoord = b.dir === 'h' ? e.clientX : e.clientY;
      const deltaCells = (clientCoord - drag.startClient) / drag.cellPx;
      const clamped = Math.max(drag.min, Math.min(drag.max, drag.startPos + deltaCells));
      setDrag((prev) => (prev ? { ...prev, curPos: clamped } : null));
    };
    const onUp = () => {
      const snapped = Math.round(drag.curPos);
      if (snapped !== drag.startPos) {
        setBlocks((prev) =>
          prev.map((b, i) =>
            i === drag.idx ? (b.dir === 'h' ? { ...b, c: snapped } : { ...b, r: snapped }) : b,
          ),
        );
        setMoves((m) => m + 1);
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
  }, [drag, blocks]);

  return (
    <div data-testid="unblockme-game" className="flex flex-col items-center gap-4 p-3 sm:p-5 select-none">
      <UnblockToolbar
        levelIdx={levelIdx}
        totalLevels={totalLevels}
        moves={moves}
        disabled={disabled}
        levelSolved={!!levelSolved}
        onRestart={restartLevel}
      />

      <UnblockBoard
        boardRef={boardRef}
        blocks={blocks}
        drag={drag}
        disabled={disabled}
        levelSolved={!!levelSolved}
        onDragStart={setDrag}
      />

      <p className="text-[11px] text-slate-400 text-center">
        Kéo trượt các khối gỗ ngang/dọc để mở đường cho khối màu đỏ thoát ra cửa mũi tên bên phải.
      </p>

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Đã giải thoát toàn bộ màn Unblock Me!
        </div>
      )}
    </div>
  );
}
