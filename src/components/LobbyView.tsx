import { Copy, Check, Clock, Layers, Lock, ShieldAlert, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import type { PlayerRoomState } from '../types/game';

export function LobbyView({ state }: { state: PlayerRoomState }) {
  const [copiedMode, setCopiedMode] = useState<'code' | 'link' | null>(null);

  function copyRoomCode() {
    navigator.clipboard?.writeText(state.room.code).then(() => {
      setCopiedMode('code');
      setTimeout(() => setCopiedMode(null), 1800);
    });
  }

  function copyInviteLink() {
    const url = `${window.location.origin}/?code=${encodeURIComponent(state.room.code)}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopiedMode('link');
      setTimeout(() => setCopiedMode(null), 1800);
    });
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6 animate-pop">
      {/* Room Hero Card */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              Đang chờ Host bắt đầu
            </span>
            {state.locked && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                <Lock className="w-3 h-3" /> Phòng đang khóa
              </span>
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">{state.room.name}</h2>
          <p className="text-sm text-slate-400">
            Xin chào <span className="text-white font-semibold">{state.me.name}</span>! Hãy giữ kết nối ổn định, giải đấu sẽ bắt đầu ngay khi Host kích hoạt vòng 1.
          </p>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
          <div className="text-center sm:text-right">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Mã phòng</div>
            <div className="font-mono text-2xl font-extrabold tracking-widest text-indigo-300">{state.room.code}</div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={copyRoomCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/35 text-xs font-semibold text-indigo-200 transition cursor-pointer"
            >
              {copiedMode === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedMode === 'code' ? 'Đã copy mã' : 'Copy mã phòng'}
            </button>
            <button
              type="button"
              onClick={copyInviteLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition cursor-pointer"
            >
              {copiedMode === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedMode === 'link' ? 'Đã chép link' : 'Link mời'}
            </button>
          </div>
        </div>
      </div>

      {/* Live Counter */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="glass-panel rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Người chơi trong sảnh</div>
            <div className="text-2xl font-extrabold font-mono text-white">{state.playersCount}</div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Tổng số vòng thi</div>
            <div className="text-2xl font-extrabold font-mono text-white">{state.plan.length}</div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Trạng thái của bạn</div>
            <div className="text-base font-bold text-emerald-300">Sẵn sàng thi đấu</div>
          </div>
        </div>
      </div>

      {/* Tournament Plan */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white">Lộ trình các vòng thi</h3>
          <span className="text-xs text-slate-400">Host có thể điều chỉnh trước khi bắt đầu</span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {state.plan.map((r, i) => {
            const quotaLabel = r.keep
              ? `Giữ ${r.keep} người`
              : r.keepPercent
                ? `Giữ ${r.keepPercent}%`
                : r.passMode === 'completion'
                  ? 'Hoàn thành là qua'
                  : 'Không loại (tính điểm)';
            return (
              <div key={i} className="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-indigo-300 bg-indigo-500/15 px-2 py-0.5 rounded-md">
                    Vòng {i + 1}
                  </span>
                  <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                    <Clock className="w-3 h-3" /> {r.durationSec}s
                  </span>
                </div>
                <div className="font-bold text-white text-sm">{r.label}</div>
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <ShieldAlert className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>
                    {r.passMode === 'completion' ? 'Hoàn thành · ' : 'Xếp hạng · '}
                    {quotaLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
