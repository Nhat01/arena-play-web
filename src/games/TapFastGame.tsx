import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Send, Zap } from 'lucide-react';

interface Props {
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export function TapFastGame({ disabled, onScoreChange, onFinish }: Props) {
  const [taps, setTaps] = useState(0);
  const [ripples, setRipples] = useState<number[]>([]);
  const [cps, setCps] = useState(0);
  const startRef = useRef(Date.now());
  const tapsRef = useRef(0);
  const recentTapsRef = useRef<number[]>([]);

  useEffect(() => {
    const id = setInterval(() => {
      const cutoff = Date.now() - 1000;
      recentTapsRef.current = recentTapsRef.current.filter((t) => t >= cutoff);
      setCps(recentTapsRef.current.length);
    }, 150);
    return () => clearInterval(id);
  }, []);

  const registerTap = useCallback(() => {
    if (disabled) return;
    const now = Date.now();
    // Giu nhip hop le voi nguong server (~14 lan/giay)
    const elapsedSec = Math.max(0.2, (now - startRef.current) / 1000);
    const maxSafe = Math.floor(elapsedSec * 13) + 2;
    if (tapsRef.current >= maxSafe) return;

    const next = tapsRef.current + 1;
    tapsRef.current = next;
    recentTapsRef.current.push(now);
    setTaps(next);
    setRipples((prev) => [...prev.slice(-4), now]);
    onScoreChange(next, Math.min(1, next / 150));
  }, [disabled, onScoreChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        registerTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [registerTap]);

  return (
    <div className="flex flex-col items-center justify-center py-8 px-4 space-y-8 select-none">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
          <Flame className="w-3.5 h-3.5" /> Tốc độ hiện tại: <span className="font-mono">{cps}</span> lần/giây
        </div>
        <div className="font-mono text-6xl sm:text-7xl font-extrabold tracking-tight text-white">{taps}</div>
        <div className="text-xs text-slate-400">Nhấn nút bên dưới hoặc gõ phím Space liên tục!</div>
      </div>

      <div className="relative flex items-center justify-center">
        {ripples.map((id) => (
          <span
            key={id}
            className="absolute inset-0 rounded-full border-2 border-cyan-400/50 animate-ping pointer-events-none"
          />
        ))}
        <button
          type="button"
          disabled={disabled}
          onPointerDown={(e) => {
            e.preventDefault();
            registerTap();
          }}
          className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-gradient-to-br from-indigo-500 via-cyan-500 to-emerald-400 p-1 shadow-[0_0_60px_rgba(34,211,238,0.35)] active:scale-95 transition-transform cursor-pointer touch-manipulation disabled:opacity-50"
        >
          <div className="w-full h-full rounded-full bg-slate-950/85 hover:bg-slate-950/70 flex flex-col items-center justify-center gap-2 transition">
            <Zap className="w-12 h-12 text-cyan-300" />
            <span className="text-xl font-extrabold tracking-wider text-white">BẤM!</span>
            <span className="text-[11px] font-mono text-slate-400">[SPACE]</span>
          </div>
        </button>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onFinish({ score: taps })}
        className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
      >
        <Send className="w-3.5 h-3.5" /> Nộp kết quả sớm ({taps} điểm)
      </button>
    </div>
  );
}
