import { Sparkles } from 'lucide-react';
import type { RefObject } from 'react';
import { H, W } from './board';

interface BubbleCanvasProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  score: number;
  gameOver: 'won' | 'lost' | null;
  scorePop: string | null;
  updateAimFromClient: (clientX: number, clientY: number) => void;
  fireBullet: () => void;
}

/** Sân đấu canvas và các lớp phủ điểm/chiến thắng/thua (không dùng backdrop-filter trên Canvas2D). */
export function BubbleCanvas({
  canvasRef,
  score,
  gameOver,
  scorePop,
  updateAimFromClient,
  fireBullet,
}: BubbleCanvasProps) {
  return (
    <div className="relative w-auto max-w-[min(94vw,390px)] max-h-[66dvh] aspect-[360/520] mx-auto rounded-3xl overflow-hidden border-2 border-slate-700/80 shadow-[0_24px_60px_rgba(0,0,0,0.7)] bg-[#070d1f] flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onPointerDown={(e) => {
          e.preventDefault();
          updateAimFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'mouse') {
            updateAimFromClient(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          updateAimFromClient(e.clientX, e.clientY);
          fireBullet();
        }}
        className="w-full h-full block touch-none cursor-crosshair"
      />

      {scorePop && (
        <div className="absolute top-4 left-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-fuchsia-400 text-slate-950 font-mono font-extrabold text-sm tabular-nums shadow-lg pointer-events-none animate-float-badge">
          {scorePop}
        </div>
      )}

      {gameOver && (
        <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-4 text-center animate-pop">
          {gameOver === 'won' ? (
            <>
              <Sparkles className="w-10 h-10 text-emerald-400 mb-2" />
              <div className="text-xl font-extrabold text-emerald-300">Chiến thắng!</div>
              <div className="text-xs text-slate-300 mt-1 tabular-nums">Đạt {score} điểm</div>
            </>
          ) : (
            <>
              <div className="text-xl font-extrabold text-rose-400">Tràn vạch đỏ!</div>
              <div className="text-xs text-slate-300 mt-1 tabular-nums">Điểm của bạn: {score}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
