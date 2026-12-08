import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import { toast } from '../components/Toast';
import { PikachuBoard } from './pikachu/PikachuBoard';
import { shouldTransposePikachu } from './pikachu/layout';
import {
  applyGravity,
  findAnyPair,
  findConnectPath,
  shuffleRemaining,
} from './pikachu/connect';
import { GRAVITY_LABELS, type Beam, type PikachuGameProps, type Point, type PoppingTile } from './pikachu/types';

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
  const [mismatchPt, setMismatchPt] = useState<Point | null>(null);
  const [matchedPairs, setMatchedPairs] = useState(0);
  // Không khóa thao tác khi tia nối hiển thị: lưu danh sách các tia & ô đang tan biến
  const [beams, setBeams] = useState<Beam[]>([]);
  const [poppingTiles, setPoppingTiles] = useState<PoppingTile[]>([]);
  const [shuffleNotice, setShuffleNotice] = useState(false);
  const [isMobilePortrait, setIsMobilePortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );
  const beamIdRef = useRef(1);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobilePortrait(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      mq.removeEventListener?.('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  useEffect(() => {
    setGrid(initialGrid);
    setSelected(null);
    setMismatchPt(null);
    setMatchedPairs(0);
    setBeams([]);
    setPoppingTiles([]);
    setShuffleNotice(false);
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
      if (grid[selected.r][selected.c] === grid[r][c]) {
        setMismatchPt({ r, c });
        window.setTimeout(() => {
          setMismatchPt((cur) => (cur?.r === r && cur?.c === c ? null : cur));
        }, 300);
      }
      setSelected({ r, c });
      return;
    }

    const a = selected;
    const b = { r, c };
    const matchedKind = grid[a.r][a.c];
    setSelected(null);

    const id = beamIdRef.current++;
    const popIdA = beamIdRef.current++;
    const popIdB = beamIdRef.current++;

    setBeams((prev) => [...prev.slice(-4), { id, path }]);
    setPoppingTiles((prev) => [
      ...prev.slice(-8),
      { id: popIdA, r: a.r, c: a.c, kind: matchedKind },
      { id: popIdB, r: b.r, c: b.c, kind: matchedKind },
    ]);

    window.setTimeout(() => {
      setBeams((prev) => prev.filter((item) => item.id !== id));
    }, 210);
    window.setTimeout(() => {
      setPoppingTiles((prev) => prev.filter((item) => item.id !== popIdA && item.id !== popIdB));
    }, 210);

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
      setShuffleNotice(true);
      window.setTimeout(() => setShuffleNotice(false), 1100);
    }
    setGrid(nextGrid);
    setMatchedPairs((m) => m + 1);
  }

  const pct = totalPairs > 0 ? Math.round((matchedPairs / totalPairs) * 100) : 0;
  const transpose = shouldTransposePikachu(rows, cols, isMobilePortrait);

  return (
    <div data-testid="pikachu-game" className="flex flex-col items-center gap-2 sm:gap-3 p-1.5 sm:p-4 select-none">
      {/* Toolbar gọn: chỉ hiển thị tiến độ và trọng lực */}
      <div className="w-full max-w-[760px] space-y-1.5 px-0.5 tabular-nums">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="text-slate-300 font-semibold">
              Đã nối:{' '}
              <strong className="font-mono text-sm text-emerald-300">
                {matchedPairs}/{totalPairs}
              </strong>{' '}
              cặp
            </span>
            {gravity !== 'none' && (
              <span className="text-slate-400 hidden sm:inline">· {GRAVITY_LABELS[gravity]}</span>
            )}
          </div>
          <span className="font-mono font-bold text-cyan-300">{pct}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-200 rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <PikachuBoard
        grid={grid}
        rows={rows}
        cols={cols}
        transpose={transpose}
        selected={selected}
        mismatchPt={mismatchPt}
        beams={beams}
        poppingTiles={poppingTiles}
        shuffleNotice={shuffleNotice}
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
