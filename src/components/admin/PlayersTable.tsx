import { Ban, Flag, Search, UserCheck } from 'lucide-react';
import type { AdminPlayerRow } from '../../types/game';
import { formatDurationMs } from '../ServerClock';
import { PlayerAvatar } from '../PlayerAvatar';
import { PlayerStatusBadge } from '../StatusBadge';
import type { ConfirmFn, RunAction } from './types';

type PlayerFilter = 'all' | 'active' | 'eliminated' | 'flagged';

interface PlayersTableProps {
  players: AdminPlayerRow[];
  search: string;
  onSearchChange: (value: string) => void;
  filter: PlayerFilter;
  onFilterChange: (value: PlayerFilter) => void;
  runAction: RunAction;
  confirm: ConfirmFn;
}

export function PlayersTable({
  players,
  search,
  onSearchChange,
  filter,
  onFilterChange,
  runAction,
  confirm,
}: PlayersTableProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm tên người chơi..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => onFilterChange(e.target.value as PlayerFilter)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
        >
          <option value="all">Tất cả</option>
          <option value="active">Còn sống</option>
          <option value="eliminated">Bị loại</option>
          <option value="flagged">Có cảnh báo / bị chặn</option>
        </select>
      </div>

      <div className="overflow-x-auto max-h-[440px]">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-950/95">
            <tr className="text-left text-slate-400 uppercase border-b border-slate-800">
              <th className="py-2 px-2">Người chơi</th>
              <th className="py-2 px-2">Trạng thái</th>
              <th className="py-2 px-2">Tiến độ</th>
              <th className="py-2 px-2 text-right">Điểm vòng</th>
              <th className="py-2 px-2 text-right">Tổng TG</th>
              <th className="py-2 px-2 text-right">Tổng</th>
              <th className="py-2 px-2 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {players.map((p) => (
              <tr key={p.id} className="hover:bg-slate-900/50">
                <td className="py-2 px-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        p.connected ? 'bg-emerald-400' : 'bg-slate-600'
                      }`}
                    />
                    <PlayerAvatar
                      name={p.name}
                      src={p.avatarUrl}
                      className="w-6 h-6 rounded-lg border border-white/10 shrink-0"
                      textClassName="text-[10px]"
                    />
                    <span className="font-semibold text-white">{p.name}</span>
                    {p.isHost && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-bold">
                        HOST
                      </span>
                    )}
                    {p.cheatBlocked && (
                      <span
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-600/30 text-rose-200 text-[10px] font-bold"
                        title={`Đã chặn nộp điểm${p.lastFlag ? `: ${p.lastFlag}` : ''}`}
                      >
                        <Ban className="w-2.5 h-2.5" /> ĐÃ CHẶN
                      </span>
                    )}
                    {p.flags > 0 && (
                      <span
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-mono"
                        title={`Cảnh báo trong vòng này${p.lastFlag ? `: ${p.lastFlag}` : ''}${
                          p.flagsTotal ? ` · tổng cả giải: ${p.flagsTotal}` : ''
                        }`}
                      >
                        <Flag className="w-2.5 h-2.5" /> {p.flags}
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2 px-2">
                  <PlayerStatusBadge status={p.roundStatus} />
                </td>
                <td className="py-2 px-2 w-32">
                  <div className="flex items-center gap-1.5">
                    <div className="h-1.5 flex-1 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 rounded-full"
                        style={{ width: `${Math.round(p.progress * 100)}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 w-8 text-right">
                      {Math.round(p.progress * 100)}%
                    </span>
                  </div>
                </td>
                <td className="py-2 px-2 text-right font-mono text-cyan-300">{p.roundScore}</td>
                <td className="py-2 px-2 text-right font-mono text-emerald-300">
                  {formatDurationMs(p.totalTimeMs)}
                </td>
                <td className="py-2 px-2 text-right font-mono font-bold text-indigo-300">{p.total}</td>
                <td className="py-2 px-2 text-right">
                  <div className="inline-flex items-center gap-1">
                    {p.status === 'eliminated' && (
                      <button
                        type="button"
                        onClick={() => runAction('admin:revive', { playerId: p.id }, `Đã hồi sinh ${p.name}`)}
                        className="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 cursor-pointer"
                        title="Hồi sinh cho chơi tiếp"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({
                          title: `Kick ${p.name}?`,
                          description:
                            'Người chơi này sẽ bị ngắt kết nối và không thể vào lại phòng bằng tài khoản hiện tại.',
                          confirmLabel: 'Kick & cấm',
                          tone: 'danger',
                        });
                        if (ok) {
                          runAction('admin:kick', { playerId: p.id }, `Đã kick ${p.name}`);
                        }
                      }}
                      className="px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                      title="Kick & cấm vào lại"
                    >
                      <Ban className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {players.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  Không có người chơi nào khớp bộ lọc.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
