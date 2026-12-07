import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import { toast } from '../components/Toast';
import { PikachuBoard } from './pikachu/PikachuBoard';
import {
  applyGravity,
  findAnyPair,
  findConnectPath,
  shuffleRemaining,
} from './pikachu/connect';
import type { Beam, PikachuGameProps, Point } from './pikachu/types';

export { GRAVITY_LABELS } from './pikachu/types';
export type { GravityMode } from './pikachu/types';

export function PikachuGame({ config, disabled, onScoreChange, onFinish }: PikachuGameProps) {
  const { seed, rows, cols, kinds, totalPairs, gravity = 'none' } = config;

  const initialGrid = useMemo(() => {
    const rng = createRng(seed);
    const vals: number[] = [];
    for (let i = 0; i < totalPairs; i++) {
      const kind = (i % kinds) + 1;
      vals.push(kind, kind);
    }
    const shuffled = rng.shuffle(vals);
    const grid = Array.from({ length: rows + 2 }, () => Array(cols + 2).fill(0));
    let k = 0;
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        grid[r][c] = shuffled[k++];
      }
    }
    return findAnyPair(grid) ? grid : shuffleRemaining(grid, seed + 999);
  }, [seed, rows, cols, kinds, totalPairs]);

  const [grid, setGrid] = useState<number[][]>(initialGrid);
  const [selected, setSelected] = useState<Point | null>(null);
  const [matchedPairs, setMatchedPairs] = useState(0);
  // Không khóa thao tác khi tia nối hiển thị: lưu danh sách các tia đang fade
  const [beams, setBeams] = useState<Beam[]>([]);
  const beamIdRef = useRef(1);

  useEffect(() => {
    setGrid(initialGrid);
    setSelected(null);
    setMatchedPairs(0);
    setBeams([]);
  }, [initialGrid]);

  useEffect(() => {
    onScoreChange(matchedPairs, matchedPairs / totalPairs);
    if (matchedPairs >= totalPairs && !disabled) {
      onFinish({ score: totalPairs });
    }
  }, [matchedPairs, totalPairs, disabled, onScoreChange, onFinish]);

  useGameHotkeys({
    Escape: () => setSelected(null),
  });

  function handleCellPress(r: number, c: number) {
    if (disabled || grid[r][c] === 0) return;

    if (!selected) {
      setSelected({ r, c });
      return;
    }
    if (selected.r === r && selected.c === c) {
      setSelected(null);
      return;
    }

    const path = findConnectPath(grid, selected, { r, c });
    if (!path) {
      setSelected({ r, c });
      return;
    }

    const a = selected;
    const b = { r, c };
    setSelected(null);

    const id = beamIdRef.current++;
    setBeams((prev) => [...prev.slice(-4), { id, path }]);
    setTimeout(() => {
      setBeams((prev) => prev.filter((item) => item.id !== id));
    }, 170);

    // Cập nhật bảng ngay lập tức (0ms độ trễ), áp dụng trọng lực và tự động đảo nếu hết nước đi
    let nextGrid = grid.map((row) => row.slice());
    nextGrid[a.r][a.c] = 0;
    nextGrid[b.r][b.c] = 0;
    if (gravity !== 'none') {
      nextGrid = applyGravity(nextGrid, gravity, rows, cols);
    }
    const remainingPairs = totalPairs - (matchedPairs + 1);
    if (remainingPairs > 0 && !findAnyPair(nextGrid)) {
      nextGrid = shuffleRemaining(nextGrid, seed + matchedPairs * 77 + 13);
      toast.info('Hết cặp nối — tự động đảo bảng!');
    }
    setGrid(nextGrid);
    setMatchedPairs((m) => m + 1);
  }

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-4 select-none">
      {/* Toolbar gọn: chỉ hiển thị tiến độ */}
      <div className="w-full max-w-[780px] flex items-center justify-between gap-2 text-xs">
        <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold">
          Đã nối:{' '}
          <strong className="font-mono text-emerald-300">
            {matchedPairs}/{totalPairs}
          </strong>{' '}
          cặp ({Math.round((matchedPairs / totalPairs) * 100)}%)
        </span>
      </div>

      <PikachuBoard
        grid={grid}
        rows={rows}
        cols={cols}
        selected={selected}
        beams={beams}
        disabled={disabled}
        onCellPress={handleCellPress}
      />

      {matchedPairs >= totalPairs && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Xuất sắc! Đã nối hết toàn bộ bảng!
        </div>
      )}
    </div>
  );
}
