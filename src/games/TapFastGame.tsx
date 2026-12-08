import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Flame, Send, Zap } from 'lucide-react';
import { getTapHeatTier, isTapMilestone } from './tier1Logic';

interface Props {
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

interface FloatingTap {
  id: number;
  x: number;
  y: number;
  label: string;
  milestone: boolean;
}

export function TapFastGame({ disabled, onScoreChange, onFinish }: Props) {
  const [taps, setTaps] = useState(0);
  const [ripples, setRipples] = useState<Array<{ id: number; milestone: boolean }>>([]);
  const [floaters, setFloaters] = useState<FloatingTap[]>([]);
  const [cps, setCps] = useState(0);
  const [milestoneBanner, setMilestoneBanner] = useState<number | null>(null);

  const startRef = useRef(Date.now());
  const tapsRef = useRef(0);
  const seqRef = useRef(0);
  const recentTapsRef = useRef<number[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const milestoneTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = setInterval(() => {
      const cutoff = Date.now() - 1000;
      recentTapsRef.current = recentTapsRef.current.filter((t) => t >= cutoff);
      setCps(recentTapsRef.current.length);
    }, 150);
    return () => {
      clearInterval(id);
      if (milestoneTimerRef.current) window.clearTimeout(milestoneTimerRef.current);
    };
  }, []);

  const registerTap = useCallback(
    (clientX?: number, clientY?: number) => {
      if (disabled) return;
      const now = Date.now();
      // Giu nhip hop le voi nguong server (~14 lan/giay)
      const elapsedSec = Math.max(0.2, (now - startRef.current) / 1000);
      const maxSafe = Math.floor(elapsedSec * 13) + 2;
      if (tapsRef.current >= maxSafe) return;

      const next = tapsRef.current + 1;
      tapsRef.current = next;
      recentTapsRef.current.push(now);
      const milestone = isTapMilestone(next);
      const id = ++seqRef.current;

      let fx = 0;
      let fy = -16;
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect && clientX !== undefined && clientY !== undefined) {
        fx = clientX - (rect.left + rect.width / 2);
        fy = clientY - (rect.top + rect.height / 2);
      } else {
        const angle = (id * 2.39996) % (Math.PI * 2);
        const radius = 34 + (id % 3) * 14;
        fx = Math.cos(angle) * radius;
        fy = Math.sin(angle) * radius - 14;
      }

      setTaps(next);
      setRipples((prev) => [...prev.slice(-4), { id, milestone }]);
      setFloaters((prev) => [
        ...prev.slice(-7),
        { id, x: fx, y: fy, label: milestone ? `MỐC ${next}!` : '+1', milestone },
      ]);

      if (milestone) {
        setMilestoneBanner(next);
        if (milestoneTimerRef.current) window.clearTimeout(milestoneTimerRef.current);
        milestoneTimerRef.current = window.setTimeout(() => setMilestoneBanner(null), 900);
      }

      onScoreChange(next, Math.min(1, next / 150));
    },
    [disabled, onScoreChange],
  );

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

  const tier = getTapHeatTier(cps);
  const ringRadius = 114;
  const ringCirc = 2 * Math.PI * ringRadius;
  const milestoneStep = taps === 0 ? 0 : taps % 25 === 0 ? 25 : taps % 25;
  const ringOffset = ringCirc * (1 - milestoneStep / 25);

  return (
    <div
      data-testid="tapfast-game"
      className="flex flex-col items-center justify-center py-6 sm:py-8 px-4 space-y-6 select-none"
    >
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-400">
          <Flame className={`w-3.5 h-3.5 ${tier.trackClass}`} />
          <span>
            Nhịp: <strong className={tier.trackClass}>{tier.label}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-200">{cps} lần/giây</span>
        </div>

        <div className="relative inline-flex items-baseline justify-center">
          <motion.div
            key={milestoneBanner ?? 'idle'}
            initial={milestoneBanner ? { scale: 1.18 } : false}
            animate={{ scale: 1 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="font-mono tabular-nums text-6xl sm:text-7xl font-extrabold tracking-tight text-white"
          >
            {taps}
          </motion.div>
          <AnimatePresence>
            {milestoneBanner && (
              <motion.span
                initial={{ opacity: 0, y: 8, scale: 0.85 }}
                animate={{ opacity: 1, y: -14, scale: 1 }}
                exit={{ opacity: 0, y: -26 }}
                transition={{ duration: 0.22 }}
                className="ml-2 font-mono text-xs font-extrabold text-amber-300"
              >
                MỐC {milestoneBanner}!
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <p className="text-xs text-slate-400">Chạm liên tục vào lõi phản ứng hoặc gõ phím Space</p>
      </div>

      {/* Lõi phản ứng + vòng tiến độ mốc 25 lần + sóng xung kích */}
      <div
        ref={stageRef}
        className="relative flex items-center justify-center w-60 h-60 sm:w-64 sm:h-64"
      >
        <svg
          viewBox="0 0 260 260"
          className="absolute inset-0 w-full h-full pointer-events-none -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="130"
            cy="130"
            r={ringRadius}
            fill="none"
            stroke="rgba(148,163,184,0.14)"
            strokeWidth="7"
          />
          <circle
            cx="130"
            cy="130"
            r={ringRadius}
            fill="none"
            stroke={tier.accentHex}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={ringCirc}
            strokeDashoffset={ringOffset}
            style={{
              transition: 'stroke-dashoffset 120ms ease-out, stroke 240ms ease',
            }}
          />
          {/* Vạch chia nhịp 25 bước */}
          {Array.from({ length: 25 }, (_, i) => {
            const ang = (i / 25) * Math.PI * 2;
            const x1 = 130 + Math.cos(ang) * 102;
            const y1 = 130 + Math.sin(ang) * 102;
            const x2 = 130 + Math.cos(ang) * 106;
            const y2 = 130 + Math.sin(ang) * 106;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={i < milestoneStep ? tier.accentHex : 'rgba(148,163,184,0.22)'}
                strokeWidth="1.5"
              />
            );
          })}
        </svg>

        <AnimatePresence>
          {ripples.map((r) => (
            <motion.span
              key={r.id}
              initial={{ scale: 0.78, opacity: 0.75 }}
              animate={{ scale: r.milestone ? 1.55 : 1.32, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              onAnimationComplete={() =>
                setRipples((prev) => prev.filter((item) => item.id !== r.id))
              }
              style={{ borderColor: r.milestone ? '#fbbf24' : tier.accentHex }}
              className="absolute inset-4 rounded-full border-2 pointer-events-none"
            />
          ))}
        </AnimatePresence>

        <motion.button
          type="button"
          disabled={disabled}
          aria-label="Nút bấm tăng điểm"
          whileHover={disabled ? undefined : { scale: 1.02 }}
          whileTap={disabled ? undefined : { scale: 0.92 }}
          transition={{ duration: 0.08 }}
          onPointerDown={(e) => {
            e.preventDefault();
            registerTap(e.clientX, e.clientY);
          }}
          style={{
            boxShadow: `0 0 ${18 + tier.level * 12}px ${tier.glowRgba}, inset 0 1px 0 rgba(255,255,255,0.22)`,
            borderColor: tier.accentHex,
          }}
          className="relative w-44 h-44 sm:w-48 sm:h-48 rounded-full border-2 bg-slate-950/90 hover:bg-slate-900/95 flex flex-col items-center justify-center gap-1.5 cursor-pointer touch-manipulation disabled:opacity-50"
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center border border-white/10 bg-slate-900/90"
            style={{ color: tier.accentHex }}
          >
            <Zap className="w-7 h-7" />
          </div>
          <span className="text-xl font-extrabold tracking-wider text-white">BẤM!</span>
          <span className="text-[11px] font-mono text-slate-400">[SPACE]</span>
        </motion.button>

        {/* Hiệu ứng số bay lên tại vị trí chạm */}
        <AnimatePresence>
          {floaters.map((f) => (
            <motion.span
              key={f.id}
              initial={{ opacity: 0.95, x: f.x, y: f.y, scale: f.milestone ? 1.15 : 0.95 }}
              animate={{ opacity: 0, x: f.x, y: f.y - 54, scale: f.milestone ? 1.3 : 1.05 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              onAnimationComplete={() =>
                setFloaters((prev) => prev.filter((item) => item.id !== f.id))
              }
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none font-mono font-extrabold z-20 ${
                f.milestone ? 'text-base text-amber-300' : 'text-sm text-cyan-200'
              }`}
            >
              {f.label}
            </motion.span>
          ))}
        </AnimatePresence>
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
