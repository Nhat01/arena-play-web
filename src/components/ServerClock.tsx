import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { socketClient } from '../lib/socket';

export function useServerRemaining(targetMs: number | null | undefined) {
  const [remMs, setRemMs] = useState<number>(() => (targetMs ? Math.max(0, targetMs - socketClient.serverNow()) : 0));

  useEffect(() => {
    if (!targetMs) {
      setRemMs(0);
      return;
    }
    const update = () => setRemMs(Math.max(0, targetMs - socketClient.serverNow()));
    update();
    const id = setInterval(update, 100);
    return () => clearInterval(id);
  }, [targetMs]);

  return remMs;
}

export function formatMmSs(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDurationMs(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return '—';
  const totalSec = ms === 0 ? 0 : Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m === 0) return `${s} giây`;
  return `${m} phút ${s} giây`;
}

export function formatDurationCompact(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return '—';
  const totalSec = ms === 0 ? 0 : Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m === 0) return `${s}s`;
  return `${m}p ${String(s).padStart(2, '0')}s`;
}

export function RoundTimer({
  startAt,
  endAt,
  compact = false,
}: {
  startAt: number;
  endAt: number;
  compact?: boolean;
}) {
  const remMs = useServerRemaining(endAt);
  const totalMs = Math.max(1000, endAt - startAt);
  const pct = Math.min(100, Math.max(0, (remMs / totalMs) * 100));
  const urgent = remMs > 0 && remMs <= 10000;

  if (compact) {
    return (
      <div className="flex flex-col gap-1 w-full">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
            <Clock className="w-3 h-3 text-cyan-400" />
            Thời gian
          </span>
          <span
            className={`font-mono text-base sm:text-lg font-extrabold tracking-tight ${
              urgent ? 'text-rose-400 animate-urgent' : 'text-white'
            }`}
          >
            {formatMmSs(remMs)}
          </span>
        </div>
        <div className="h-1 w-full rounded-full bg-slate-800/90 overflow-hidden">
          <div
            className={`h-full transition-all duration-150 rounded-full ${
              urgent ? 'bg-gradient-to-r from-rose-500 to-amber-500' : 'bg-gradient-to-r from-indigo-500 to-cyan-400'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-cyan-400" />
          Thời gian còn lại
        </span>
        <span
          className={`font-mono text-xl font-extrabold tracking-tight ${
            urgent ? 'text-rose-400 animate-urgent' : 'text-white'
          }`}
        >
          {formatMmSs(remMs)}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
        <div
          className={`h-full transition-all duration-150 rounded-full ${
            urgent ? 'bg-gradient-to-r from-rose-500 to-amber-500' : 'bg-gradient-to-r from-indigo-500 to-cyan-400'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
