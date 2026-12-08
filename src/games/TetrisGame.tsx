import { DesktopLeftHud, DesktopRightHud, MobileHud, TargetProgress } from './tetris/TetrisHud';
import { MobileControls } from './tetris/TetrisControls';
import { TetrisBoard } from './tetris/TetrisBoard';
import { useTetrisGame } from './tetris/useTetrisGame';
import type { TetrisGameProps } from './tetris/types';

export function TetrisGame({ config, disabled, onScoreChange, onFinish }: TetrisGameProps) {
  const { cols = 10, rows = 20, targetLines = null } = config;
  const { hud, act, canvasRef, submitValue } = useTetrisGame({
    config,
    disabled,
    onScoreChange,
    onFinish,
  });

  return (
    <div data-testid="tetris-game" className="flex flex-col items-center gap-3 p-2 sm:p-5 select-none">
      <TargetProgress hud={hud} targetLines={targetLines} />

      <MobileHud hud={hud} targetLines={targetLines} onHold={() => act('hold')} />

      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
        <DesktopLeftHud hud={hud} targetLines={targetLines} />

        <TetrisBoard
          canvasRef={canvasRef}
          cols={cols}
          rows={rows}
          hud={hud}
          disabled={disabled}
          onAction={act}
        />

        <DesktopRightHud
          hud={hud}
          disabled={disabled}
          onSubmitEarly={() => onFinish({ score: submitValue(hud.score, hud.lines), lines: hud.lines })}
        />
      </div>

      <MobileControls onAction={act} />
      <div className="hidden sm:block text-[11px] text-slate-500">
        Điều khiển: ← → Di chuyển · ↑ / X Xoay · ↓ Rơi nhanh · Space Thả cứng · C Giữ gạch
      </div>
    </div>
  );
}
