import { Clock, Crown, Medal, Sparkles, Trophy, Users } from 'lucide-react';
import type { FinalResult } from '../types/game';
import { PlayerStatusBadge } from './StatusBadge';
import { formatDurationMs } from './ServerClock';

export function FinalView({ finalResult, myName }: { finalResult: FinalResult; myName: string }) {
  const podium = finalResult.top.slice(0, 3);
  const first = podium[0];
  const second = podium[1];
  const third = podium[2];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6 animate-pop">
      <div className="glass-card rounded-3xl p-6 sm:p-10 text-center space-y-6 relative overflow-hidden">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" /> Chung cuộc giải đấu
        </div>

        <h2 className="text-3xl sm:text-4xl font-extrabold text-white">Bảng Vàng Vinh Danh</h2>

        {/* Top 3 Podium (Hien thi theo thoi gian, khong hien diem) */}
        {podium.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end pt-4 max-w-2xl mx-auto">
            {second && (
              <div className="order-2 sm:order-1 rounded-2xl bg-slate-900/80 border border-slate-600/50 p-4 space-y-1.5">
                <Medal className="w-7 h-7 text-slate-300 mx-auto" />
                <div className="text-xs font-mono text-slate-400">HẠNG 2</div>
                <div className="font-bold text-white truncate">{second.name}</div>
                <div className="font-mono text-sm font-bold text-cyan-300 flex items-center justify-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDurationMs(second.totalTimeMs)}
                </div>
              </div>
            )}
            {first && (
              <div className="order-1 sm:order-2 rounded-2xl bg-gradient-to-b from-amber-500/25 to-slate-900/90 border border-amber-400/50 p-6 space-y-2 shadow-[0_0_40px_rgba(245,158,11,0.2)]">
                <Crown className="w-9 h-9 text-amber-300 mx-auto" />
                <div className="text-xs font-mono font-bold text-amber-300">QUÁN QUÂN #1</div>
                <div className="text-lg font-extrabold text-white truncate">{first.name}</div>
                <div className="font-mono text-base font-extrabold text-amber-200 flex items-center justify-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {formatDurationMs(first.totalTimeMs)}
                </div>
              </div>
            )}
            {third && (
              <div className="order-3 rounded-2xl bg-slate-900/80 border border-amber-700/50 p-4 space-y-1.5">
                <Medal className="w-7 h-7 text-amber-600 mx-auto" />
                <div className="text-xs font-mono text-amber-500">HẠNG 3</div>
                <div className="font-bold text-white truncate">{third.name}</div>
                <div className="font-mono text-sm font-bold text-cyan-300 flex items-center justify-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDurationMs(third.totalTimeMs)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* My Final Result */}
        <div className="max-w-lg mx-auto rounded-2xl bg-slate-900/90 border border-indigo-500/30 p-4 flex items-center justify-between gap-4">
          <div className="text-left">
            <div className="text-xs text-slate-400">Thành tích của bạn ({myName})</div>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-mono text-xl font-extrabold text-white">Hạng #{finalResult.me.totalRank}</span>
              <PlayerStatusBadge status={finalResult.me.status} />
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">Tổng thời gian</div>
            <div className="font-mono text-lg font-extrabold text-cyan-300">
              {formatDurationMs(finalResult.me.totalTimeMs)}
            </div>
          </div>
        </div>
      </div>

      {/* Full Final Top */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" /> Bảng xếp hạng chung cuộc
          </h3>
          <div className="text-xs text-slate-400 flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Tổng {finalResult.stats.totalPlayers}
            </span>
            <span className="text-emerald-300">Còn lại: {finalResult.stats.survivors}</span>
            <span className="text-rose-300">Bị loại: {finalResult.stats.eliminated}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <th className="py-2.5 px-3">Hạng</th>
                <th className="py-2.5 px-3">Người chơi</th>
                <th className="py-2.5 px-3">Trạng thái</th>
                <th className="py-2.5 px-3 text-right">Tổng thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {finalResult.top.map((r) => (
                <tr key={r.rank} className={r.name === myName ? 'bg-indigo-500/15' : ''}>
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-300">#{r.rank}</td>
                  <td className="py-2.5 px-3 font-semibold text-white">{r.name}</td>
                  <td className="py-2.5 px-3">
                    <PlayerStatusBadge status={r.status} />
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-cyan-300">
                    {formatDurationMs(r.totalTimeMs)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
