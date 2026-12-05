import { useState } from 'react';
import { Award, CheckCircle2, Clock, Eye, Trophy, Users, XCircle } from 'lucide-react';
import type { RoundResult } from '../types/game';
import { formatEndReason } from '../lib/errors';
import { PlayerStatusBadge } from './StatusBadge';
import { formatDurationMs } from './ServerClock';

export function ResultView({ result, myName }: { result: RoundResult; myName: string }) {
  const [tab, setTab] = useState<'round' | 'total'>('round');
  const m = result.me;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6 animate-pop">
      {/* Personal Outcome + Round Summary Hero */}
      <div
        className={`glass-card rounded-3xl p-6 sm:p-8 border space-y-6 ${
          !m.participated
            ? 'border-purple-500/30'
            : m.passed
              ? 'border-emerald-500/40 bg-emerald-950/15'
              : 'border-rose-500/40 bg-rose-950/15'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                !m.participated
                  ? 'bg-purple-500/20 text-purple-300'
                  : m.passed
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {!m.participated ? (
                <Eye className="w-7 h-7" />
              ) : m.passed ? (
                <CheckCircle2 className="w-7 h-7" />
              ) : (
                <XCircle className="w-7 h-7" />
              )}
            </div>

            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Vòng {result.roundIndex + 1}/{result.totalRounds} · {result.label} ({formatEndReason(result.reason)})
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                {!m.participated
                  ? 'Bạn theo dõi vòng này'
                  : m.passed
                    ? `Hạng #${m.rank} — Chúc mừng! Bạn đã qua vòng`
                    : `Hạng #${m.rank} — Rất tiếc! Bạn đã bị loại`}
              </h2>
              <p className="text-sm text-slate-300">
                {m.participated && (
                  <>
                    Thời gian vòng: <strong className="text-emerald-300">{formatDurationMs(m.timeMs)}</strong>
                    {' · '}
                  </>
                )}
                Tổng thời gian: <strong className="text-cyan-300">{formatDurationMs(m.totalTimeMs)}</strong>
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 px-5 py-3 text-center shrink-0">
            <div className="text-[11px] text-slate-400 uppercase tracking-wider">Trạng thái của bạn</div>
            <div
              className={`text-base font-extrabold mt-0.5 ${
                !m.participated ? 'text-purple-300' : m.passed ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {!m.participated ? 'Khán giả' : m.passed ? 'Đã qua vòng' : 'Bị loại'}
            </div>
            {m.participated && (
              <div className="text-xs font-mono text-cyan-300 mt-0.5">Hạng #{m.rank}/{result.participants}</div>
            )}
          </div>
        </div>

        {/* Thong ke chi tiet cua vong */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center pt-2 border-t border-white/10">
          <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">Số người thi vòng</div>
            <div className="font-mono text-lg font-extrabold text-white">{result.participants}</div>
          </div>
          <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">Đã hoàn thành</div>
            <div className="font-mono text-lg font-extrabold text-cyan-300">{result.stats.completed}</div>
          </div>
          <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">Đang thi</div>
            <div className="font-mono text-lg font-extrabold text-amber-300">{result.stats.playing}</div>
          </div>
          <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">Đã qua vòng</div>
            <div className="font-mono text-lg font-extrabold text-emerald-300">{result.stats.passed}</div>
          </div>
          <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">Bị loại</div>
            <div className="font-mono text-lg font-extrabold text-rose-300">{result.eliminated}</div>
          </div>
        </div>
      </div>

      {/* Leaderboards Tabs (Xep hang theo thoi gian, khong hien diem) */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('round')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                tab === 'round' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" /> Xếp hạng Vòng {result.roundIndex + 1}
            </button>
            <button
              type="button"
              onClick={() => setTab('total')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                tab === 'total' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" /> Tổng thời gian giải
            </button>
          </div>
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Còn sống: <strong className="text-emerald-300 font-mono">{result.stats.activeTotal}</strong> · Bị loại:{' '}
            <strong className="text-rose-300 font-mono">{result.stats.eliminatedTotal}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <th className="py-2.5 px-3">Hạng</th>
                <th className="py-2.5 px-3">Người chơi</th>
                {tab === 'round' ? (
                  <>
                    <th className="py-2.5 px-3">Trạng thái</th>
                    <th className="py-2.5 px-3 text-right">Thời gian vòng</th>
                  </>
                ) : (
                  <>
                    <th className="py-2.5 px-3">Trạng thái</th>
                    <th className="py-2.5 px-3 text-right">Tổng thời gian</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {tab === 'round'
                ? result.top.map((r) => (
                    <tr key={r.rank} className={r.name === myName ? 'bg-indigo-500/15' : ''}>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-300">#{r.rank}</td>
                      <td className="py-2.5 px-3 font-semibold text-white">{r.name}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            r.completed
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {r.completed ? 'Hoàn thành' : 'Chưa xong'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-300">
                        <span className="inline-flex items-center gap-1 justify-end">
                          <Clock className="w-3.5 h-3.5 opacity-70" />
                          {formatDurationMs(r.timeMs)}
                        </span>
                      </td>
                    </tr>
                  ))
                : result.totalTop.map((r) => (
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
