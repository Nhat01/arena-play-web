import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  RotateCcw,
  Search,
  ShieldCheck,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { MeView, PublicRound, RoundLeaderboard } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerStatusBadge } from './StatusBadge';
import { formatDurationCompact } from './ServerClock';

interface Props {
  round: PublicRound;
  me: MeView;
  leaderboard: RoundLeaderboard | null;
}

type SpectatorFilter = 'all' | 'playing' | 'done';

/** Chế độ khán giả: người đã bị loại (hoặc vào giữa giải) theo dõi các thí sinh còn lại. */
export function SpectatorView({ round, me, leaderboard }: Props) {
  const top = leaderboard?.top ?? [];
  const stats = leaderboard?.stats;
  const [watchedName, setWatchedName] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SpectatorFilter>('all');

  const watchedIndex = useMemo(() => {
    if (!top.length) return -1;
    if (!watchedName) return 0;
    const idx = top.findIndex((row) => row.name === watchedName);
    return idx >= 0 ? idx : 0;
  }, [top, watchedName]);

  const watched = watchedIndex >= 0 ? top[watchedIndex] ?? null : null;
  const isPinned = !!watchedName && top.some((row) => row.name === watchedName);

  const filteredTop = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return top.filter((row) => {
      if (q && !row.name.toLowerCase().includes(q)) return false;
      if (statusFilter === 'playing') return row.status === 'playing';
      if (statusFilter === 'done') return row.finished || row.status === 'qualified' || row.status === 'finished';
      return true;
    });
  }, [top, searchQuery, statusFilter]);

  function stepWatched(delta: number) {
    if (!top.length) return;
    const base = watchedIndex >= 0 ? watchedIndex : 0;
    const nextIdx = (base + delta + top.length) % top.length;
    setWatchedName(top[nextIdx]?.name ?? null);
  }

  return (
    <div data-testid="spectator-view" className="p-4 sm:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl bg-purple-500/10 border border-purple-500/30 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-purple-500/20 border border-purple-400/40 text-purple-200 flex items-center justify-center shrink-0">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-extrabold text-white">Chế độ khán giả</h3>
              <PlayerStatusBadge status={me.status === 'eliminated' ? 'eliminated_earlier' : 'spectating'} />
            </div>
            <p className="text-xs text-purple-200/80 mt-0.5">
              {me.status === 'eliminated'
                ? 'Bạn đã bị loại — tiếp tục theo dõi trực tiếp các thí sinh còn lại.'
                : 'Bạn vào giữa giải — theo dõi vòng này và thi đấu từ vòng kế tiếp.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-white/10 text-slate-200">
            {round.label}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-white/10 text-cyan-300 inline-flex items-center gap-1 tabular-nums">
            <Users className="w-3.5 h-3.5" />
            {stats ? `${stats.playing} đang thi` : `${round.participants} thí sinh`}
          </span>
        </div>
      </div>

      {/* Room stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
            <div className="text-[11px] text-slate-400">Đang thi</div>
            <div className="font-mono text-lg font-extrabold text-cyan-300 tabular-nums">{stats.playing}</div>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
            <div className="text-[11px] text-slate-400">Đã nộp</div>
            <div className="font-mono text-lg font-extrabold text-indigo-300 tabular-nums">{stats.finished}</div>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
            <div className="text-[11px] text-slate-400">Hoàn thành</div>
            <div className="font-mono text-lg font-extrabold text-emerald-300 tabular-nums">
              {stats.completed}
              <span className="text-xs text-slate-500 font-normal">/{stats.participants}</span>
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
            <div className="text-[11px] text-slate-400">
              {stats.slotsLeft !== null ? 'Suất còn' : stats.outsideQuota !== null ? 'Ngoài top' : 'Bị loại'}
            </div>
            <div className="font-mono text-lg font-extrabold text-amber-300 tabular-nums">
              {stats.slotsLeft ?? stats.outsideQuota ?? stats.eliminatedTotal}
            </div>
          </div>
        </div>
      )}

      {/* Spotlight: Đang theo dõi */}
      {watched ? (
        <div
          data-testid="spectator-spotlight"
          className="rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-cyan-500/12 via-slate-900/80 to-indigo-500/10 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-wider font-bold text-cyan-200 inline-flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" />
                {isPinned ? 'Đang theo dõi' : 'Đang theo dõi (Tự động Top #1)'}
              </span>
              <PlayerStatusBadge status={watched.status} />
            </div>

            <div className="flex items-center gap-1.5">
              {isPinned && (
                <button
                  type="button"
                  onClick={() => setWatchedName(null)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-[11px] font-semibold text-cyan-200 cursor-pointer transition"
                  title="Tự động theo dõi người dẫn đầu"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Theo Top #1</span>
                </button>
              )}
              {top.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepWatched(-1)}
                    aria-label="Xem người chơi trước"
                    className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-200 cursor-pointer transition"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepWatched(1)}
                    aria-label="Xem người chơi tiếp theo"
                    className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-200 cursor-pointer transition"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xl font-extrabold text-cyan-300 tabular-nums shrink-0">
              #{watched.rank}
            </span>
            <PlayerAvatar
              name={watched.name}
              className="w-9 h-9 rounded-xl border border-cyan-400/35 shrink-0"
              textClassName="text-xs"
            />
            <div className="min-w-0 flex-1">
              <div className="font-bold text-white truncate">{watched.name}</div>
              <div className="text-[11px] text-slate-400">
                {watched.status === 'qualified'
                  ? 'Đã hoàn thành và giữ suất vào vòng sau'
                  : watched.finished
                    ? 'Đã nộp bài thi'
                    : 'Đang thi đấu trực tiếp'}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono text-base font-extrabold text-cyan-200 tabular-nums">
                {watched.score} đ
              </div>
              <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                {watched.progress ?? 0}%
              </div>
            </div>
          </div>

          <div className="h-2.5 rounded-full bg-slate-950/85 overflow-hidden border border-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, watched.progress ?? 0))}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-300">
            <span>Tiến độ hoàn thành: {watched.progress ?? 0}%</span>
            {watched.timeMs != null ? (
              <span className="inline-flex items-center gap-1 font-mono text-emerald-300">
                <Clock className="w-3 h-3" /> {formatDurationCompact(watched.timeMs)}
              </span>
            ) : (
              <span className="text-cyan-300/90">Đang cập nhật theo thời gian thực</span>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center text-xs text-slate-400">
          Đang cập nhật danh sách thí sinh...
        </div>
      )}

      {/* Danh sách thí sinh còn lại */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-400" /> Chọn thí sinh để theo dõi
          </span>

          <div className="flex items-center gap-1.5">
            {(
              [
                ['all', 'Tất cả'],
                ['playing', 'Đang thi'],
                ['done', 'Đã xong'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                  statusFilter === key
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                {label}
              </button>
            ))}
            <span className="font-mono text-[11px] text-slate-400 ml-1 tabular-nums">
              {filteredTop.length}
              {leaderboard ? `/${leaderboard.count}` : ''}
            </span>
          </div>
        </div>

        {top.length > 0 && (
          <div className="px-3 pt-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Tìm tên thí sinh để theo dõi"
                placeholder="Tìm nhanh thí sinh trong Top..."
                className="w-full rounded-xl border border-slate-800 bg-slate-950/70 pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/50"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="max-h-[320px] overflow-y-auto p-2 space-y-1.5">
          {top.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6">Đang cập nhật bảng xếp hạng...</div>
          ) : filteredTop.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6">
              Không có thí sinh phù hợp bộ lọc.
            </div>
          ) : (
            filteredTop.map((row) => {
              const isSelected = watched?.name === row.name;
              return (
                <button
                  key={`${row.rank}-${row.name}`}
                  type="button"
                  onClick={() => setWatchedName(row.name)}
                  aria-pressed={isSelected}
                  className={`w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400/50'
                      : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-800/70'
                  }`}
                >
                  <span
                    className={`font-mono font-bold w-7 text-center shrink-0 tabular-nums ${
                      row.rank === 1
                        ? 'text-amber-300'
                        : row.rank === 2
                          ? 'text-slate-200'
                          : row.rank === 3
                            ? 'text-amber-600'
                            : 'text-slate-400'
                    }`}
                  >
                    #{row.rank}
                  </span>
                  <PlayerAvatar
                    name={row.name}
                    className="w-6 h-6 rounded-lg border border-white/10 shrink-0"
                    textClassName="text-[10px]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-white text-xs">{row.name}</span>
                      <span className="font-mono text-[11px] text-cyan-300 shrink-0 tabular-nums">
                        {row.score} đ
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="h-1.5 flex-1 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-cyan-400 transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.max(0, row.progress ?? 0))}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 w-9 text-right tabular-nums">
                        {row.progress ?? 0}%
                      </span>
                    </div>
                  </div>
                  {row.status === 'qualified' && (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
