import { useEffect, useState } from 'react';
import { Bomb, ZoomIn, ZoomOut } from 'lucide-react';
import { MinesweeperBoard } from './minesweeper/MinesweeperBoard';
import { MinesweeperControls } from './minesweeper/MinesweeperControls';
import { getMinesweeperBoardSizing } from './minesweeper/layout';
import { useMinesweeper } from './minesweeper/useMinesweeper';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import type { MinesweeperGameProps } from './minesweeper/types';

export function MinesweeperGame(props: MinesweeperGameProps) {
  const { rows, cols, mines, seed } = props.config;
  const { disabled } = props;
  const game = useMinesweeper(props);
  const [boardZoomed, setBoardZoomed] = useState(false);

  useEffect(() => {
    setBoardZoomed(false);
  }, [rows, cols, seed]);

  const { canZoom } = getMinesweeperBoardSizing(cols, boardZoomed);

  useGameHotkeys({
    KeyR: game.resetBoard,
    KeyF: () => game.setFlagMode((v) => !v),
  });

  return (
    <div
      data-testid="minesweeper-game"
      className="flex flex-col items-center gap-2 sm:gap-3 p-1.5 sm:p-5 select-none w-full min-w-0"
    >
      {/* Thanh trạng thái gọn gàng không lạm dụng pill */}
      <div className="w-full max-w-[540px] flex items-center justify-between gap-2 text-xs px-0.5">
        <div className="text-slate-300 font-semibold">
          Đã mở:{' '}
          <strong className="font-mono tabular-nums text-emerald-300">
            {game.safeOpened}/{props.config.safeCells}
          </strong>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="font-mono tabular-nums text-rose-300 font-bold flex items-center gap-1.5">
            <Bomb className="w-3.5 h-3.5" />
            <span>Còn {Math.max(0, mines - game.flagCount)} mìn</span>
          </div>

          {canZoom && (
            <button
              type="button"
              data-testid="minesweeper-zoom-btn"
              onClick={() => setBoardZoomed((z) => !z)}
              aria-pressed={boardZoomed}
              aria-label={boardZoomed ? 'Thu gọn vừa màn hình' : 'Phóng to bảng để dễ chạm'}
              className={`sm:hidden inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition ${
                boardZoomed
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              {boardZoomed ? <ZoomOut className="w-3 h-3" /> : <ZoomIn className="w-3 h-3" />}
              <span>{boardZoomed ? 'Vừa màn' : 'Phóng to'}</span>
            </button>
          )}
        </div>
      </div>

      <MinesweeperBoard
        rows={rows}
        cols={cols}
        zoomed={boardZoomed}
        mineGrid={game.mineGrid}
        adjGrid={game.adjGrid}
        revealed={game.revealed}
        flagged={game.flagged}
        exploded={game.exploded}
        starter={game.starter}
        waveDepths={game.waveDepths}
        revealSeq={game.revealSeq}
        chordPreview={game.chordPreview}
        safeOpened={game.safeOpened}
        won={game.won}
        disabled={disabled}
        onPointerDownCell={game.handleCellPointerDown}
        onClearLongPress={game.clearLongPress}
        onCellClick={game.handleCellClick}
        onToggleFlag={game.toggleFlag}
      />

      <MinesweeperControls
        flagMode={game.flagMode}
        won={game.won}
        disabled={disabled}
        onFlagModeChange={game.setFlagMode}
        onReset={game.resetBoard}
      />
    </div>
  );
}
