import { formatStatusLabel } from '../lib/errors';
import type { Phase, PlayerRoundStatus } from '../types/game';

const STATUS_STYLES: Record<string, string> = {
  waiting: 'bg-slate-800 text-slate-300 border-slate-700',
  playing: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  finished: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  qualified: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  disconnected: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  passed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  eliminated: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  eliminated_earlier: 'bg-rose-950/60 text-rose-400 border-rose-800/50',
  spectating: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
};

export function PlayerStatusBadge({ status }: { status: PlayerRoundStatus | 'active' | 'eliminated' }) {
  const cls = STATUS_STYLES[status] || STATUS_STYLES.waiting;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cls}`}>
      {formatStatusLabel(status)}
    </span>
  );
}

const PHASE_MAP: Record<Phase, { label: string; cls: string }> = {
  lobby: { label: 'Sảnh chờ', cls: 'bg-slate-700/60 text-slate-200 border-slate-600' },
  countdown: { label: 'Đếm ngược', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  playing: { label: 'Đang thi đấu', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  result: { label: 'Kết quả vòng', cls: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' },
  final: { label: 'Chung cuộc', cls: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40' },
};

export function PhaseBadge({ phase }: { phase: Phase }) {
  const info = PHASE_MAP[phase] ?? PHASE_MAP.lobby;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${info.cls}`}>
      {info.label}
    </span>
  );
}
