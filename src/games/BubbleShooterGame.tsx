import { BubbleCanvas } from './bubbleshooter/BubbleCanvas';
import { BubbleHud } from './bubbleshooter/BubbleHud';
import { useBubbleShooter } from './bubbleshooter/useBubbleShooter';
import type { BubbleShooterGameProps } from './bubbleshooter/types';

export function BubbleShooterGame(props: BubbleShooterGameProps) {
  const {
    canvasRef,
    score,
    shotsLeftToDrop,
    gameOver,
    scorePop,
    updateAimFromClient,
    fireBullet,
    pct,
    nextPal,
  } = useBubbleShooter(props);

  const targetScore = props.config.targetScore ?? null;

  return (
    <div data-testid="bubbleshooter-game" className="flex flex-col items-center gap-3 p-2 sm:p-4 select-none">
      <BubbleHud
        score={score}
        targetScore={targetScore}
        pct={pct}
        shotsLeftToDrop={shotsLeftToDrop}
        nextPal={nextPal}
      />

      <BubbleCanvas
        canvasRef={canvasRef}
        score={score}
        gameOver={gameOver}
        scorePop={scorePop}
        updateAimFromClient={updateAimFromClient}
        fireBullet={fireBullet}
      />

      <p className="text-[11px] text-slate-400 text-center">
        Chạm hoặc kéo trên bảng để ngắm tia laser (có bật tường), nhả tay để bắn bóng! Nổ cụm 3+ bóng cùng màu và rớt bóng treo để ăn combo.
      </p>
    </div>
  );
}
