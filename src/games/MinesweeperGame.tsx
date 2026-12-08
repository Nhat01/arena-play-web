import { Bomb } from 'lucide-react';
import { MinesweeperBoard } from './minesweeper/MinesweeperBoard';
import { MinesweeperControls } from './minesweeper/MinesweeperControls';
import { useMinesweeper } from './minesweeper/useMinesweeper';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import type { MinesweeperGameProps } from './minesweeper/types';

export function MinesweeperGame(props: MinesweeperGameProps) {
  const { rows, cols, mines } = props.config;
  const { disabled } = props;
  const game = useMinesweeper(props);

  useGameHotkeys({
    KeyR: game.resetBoard,
    KeyF: () => game.setFlagMode((v) => !v),
  });

  return (
    <div
      data-testid="minesweeper-game"
      className="flex flex-col items-center gap-3 p-2.5 sm:p-5 select-none"
    >
      {/* Thanh trạng thái gọn gàng không lạm dụng pill */}
      <div className="w-full max-w-[540px] flex items-center justify-between gap-2 text-xs">
        <div className="text-slate-300 font-semibold">
          Đã mở:{' '}
          <strong className="font-mono tabular-nums text-emerald-300">
            {game.safeOpened}/{props.config.safeCells}
          </strong>
        </div>
        <div className="font-mono tabular-nums text-rose-300 font-bold flex items-center gap-1.5">
          <Bomb className="w-3.5 h-3.5" />
          <span>Còn {Math.max(0, mines - game.flagCount)} mìn</span>
        </div>
      </div>

      <MinesweeperBoard
        rows={rows}
        cols={cols}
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
