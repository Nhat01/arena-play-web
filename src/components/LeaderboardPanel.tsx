import { Award, CheckCircle2, Clock, Flame, ShieldCheck, Users } from 'lucide-react';
import type { MeRealtime, MeView, PublicRound, RoundLeaderboard } from '../types/game';
import { PlayerStatusBadge } from './StatusBadge';
import { formatDurationCompact } from './ServerClock';

interface Props {
  round: PublicRound;
  me: MeView;
  meLive: MeRealtime | null;
  leaderboard: RoundLeaderboard | null;
}

export function LeaderboardPanel({ round, me, meLive, leaderboard }: Props) {
  const rank = meLive?.rank ?? me.rank;
  const score = meLive?.score ?? me.roundScore;
  const progress = meLive?.progress ?? me.progress ?? 0;
  const count = meLive?.count ?? leaderboard?.count ?? round.participants;
  const totalTimeMs = meLive?.totalTimeMs ?? me.totalTimeMs ?? 0;
  const status = meLive?.status ?? me.roundStatus;
  const inQuota = meLive?.inQuota;
  const stats = leaderboard?.stats;

  return (
    <div className="space-y-4">
      {/* My Live Standing */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Vị trí của bạn</span>
          <PlayerStatusBadge status={status} />
        </div>

        {me.participating ? (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
                <div className="text-[11px] text-slate-400">Hạng vòng</div>
                <div className="font-mono text-lg font-extrabold text-cyan-300">
                  {rank ? `#${rank}` : '—'}
                  <span className="text-xs text-slate-500 font-normal">/{count}</span>
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
                <div className="text-[11px] text-slate-400">Tiến độ</div>
                <div className="font-mono text-lg font-extrabold text-white">
                  {progress}%
                  <span className="block text-[10px] text-slate-400 font-normal">{score} đ</span>
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
                <div className="text-[11px] text-slate-400">Tổng thời gian</div>
                <div className="font-mono text-sm font-extrabold text-indigo-300 mt-1">
                  {totalTimeMs > 0 ? formatDurationCompact(totalTimeMs) : '0s'}
                </div>
              </div>
            </div>

            {status === 'qualified' && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/35 px-3 py-2 text-xs font-semibold text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Bạn đã hoàn thành và giữ suất vào vòng sau!
              </div>
            )}

            {status !== 'qualified' && inQuota !== null && inQuota !== undefined && round.quota && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-2 border ${
                  inQuota
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                <Flame className="w-4 h-4 shrink-0" />
                {inQuota
                  ? `Đang nằm trong Top ${round.quota} an toàn!`
                  : `Đang ngoài Top ${round.quota} — cần bứt tốc!`}
              </div>
            )}
          </>
        ) : (
          <div className="text-xs text-slate-400">Bạn đang theo dõi vòng thi với tư cách khán giả.</div>
        )}
      </div>

      {/* Room Live Stats */}
      {stats && (
        <div className="glass-panel rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-400" /> Tình hình phòng
            </span>
            <span className="font-mono text-slate-300">
              {stats.completed}/{stats.participants} hoàn thành
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-slate-900/70 px-2.5 py-1.5 flex justify-between">
              <span className="text-slate-400">Đang thi</span>
              <span className="font-mono font-bold text-cyan-300">{stats.playing}</span>
            </div>
            <div className="rounded-lg bg-slate-900/70 px-2.5 py-1.5 flex justify-between">
              <span className="text-slate-400">Đã nộp</span>
              <span className="font-mono font-bold text-indigo-300">{stats.finished}</span>
            </div>
            {stats.passMode === 'completion' && (
              <div className="rounded-lg bg-slate-900/70 px-2.5 py-1.5 flex justify-between">
                <span className="text-slate-400">Giữ suất</span>
                <span className="font-mono font-bold text-emerald-300">
                  {stats.qualified}
                  {stats.quota ? `/${stats.quota}` : ''}
                </span>
              </div>
            )}
            {stats.slotsLeft !== null && (
              <div className="rounded-lg bg-slate-900/70 px-2.5 py-1.5 flex justify-between">
                <span className="text-slate-400">Suất còn</span>
                <span className="font-mono font-bold text-amber-300">{stats.slotsLeft}</span>
              </div>
            )}
            {stats.outsideQuota !== null && (
              <div className="rounded-lg bg-slate-900/70 px-2.5 py-1.5 flex justify-between">
                <span className="text-slate-400">Ngoài top</span>
                <span className="font-mono font-bold text-rose-300">{stats.outsideQuota}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Top 20 */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-400" /> Bảng xếp hạng trực tiếp
          </h3>
          {leaderboard && (
            <span className="text-[11px] font-mono text-slate-500">
              {leaderboard.finishedCount}/{leaderboard.count} nộp
            </span>
          )}
        </div>

        <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
          {!leaderboard?.top.length ? (
            <div className="text-xs text-slate-500 text-center py-6">Đang cập nhật bảng xếp hạng...</div>
          ) : (
            leaderboard.top.map((row) => {
              const isMe = row.name === me.name;
              const isCut = round.quota != null && row.rank <= round.quota;
              return (
                <div
                  key={`${row.rank}-${row.name}`}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs border transition ${
                    isMe
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                      : 'bg-slate-900/60 border-slate-800/80 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`font-mono font-bold w-6 text-center shrink-0 ${
                        row.rank === 1
                          ? 'text-amber-300'
                          : row.rank === 2
                            ? 'text-slate-200'
                            : row.rank === 3
                              ? 'text-amber-600'
                              : isCut
                                ? 'text-emerald-400'
                                : 'text-slate-500'
                      }`}
                    >
                      #{row.rank}
                    </span>
                    <span className="truncate font-semibold">{row.name}</span>
                    {row.status === 'qualified' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {row.timeMs != null ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-300 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                        <Clock className="w-3 h-3" /> {formatDurationCompact(row.timeMs)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                        {row.score > 0 && (
                          <span className="text-slate-400 font-semibold">{row.score}đ</span>
                        )}
                        <span className="font-bold text-cyan-300">{row.progress ?? 0}%</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
