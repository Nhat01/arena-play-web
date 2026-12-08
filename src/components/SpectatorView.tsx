import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  MonitorPlay,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { LeaderboardEntry, MeView, PublicRound, RoundLeaderboard, SpectatorFrame } from '../types/game';
import { socketClient } from '../lib/socket';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerStatusBadge } from './StatusBadge';
import { formatDurationCompact } from './ServerClock';

interface Props {
  round: PublicRound;
  me: MeView;
  leaderboard: RoundLeaderboard | null;
}

type SpectatorFilter = 'all' | 'playing' | 'done';

const FRAME_STALE_MS = 9000;
const ROSTER_REFRESH_MS = 20000;

/** Chế độ khán giả: người đã bị loại (hoặc vào giữa giải) theo dõi các thí sinh còn lại. */
export function SpectatorView({ round, me, leaderboard }: Props) {
  const top = leaderboard?.top ?? [];
  const stats = leaderboard?.stats;
  const [roster, setRoster] = useState<LeaderboardEntry[] | null>(null);
  const [watchedKey, setWatchedKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SpectatorFilter>('all');
  const [liveScreenEnabled, setLiveScreenEnabled] = useState(true);
  const [liveFrameUrl, setLiveFrameUrl] = useState<string | null>(null);
  const [frameStale, setFrameStale] = useState(false);
  const [frameSeq, setFrameSeq] = useState(0);
  const [connectSeq, setConnectSeq] = useState(0);
  // Màn hình trực tiếp chỉ dành cho admin (máy chiếu); học sinh bị loại xem bảng điểm.
  const [liveDenied, setLiveDenied] = useState(false);
  // Tạm tắt toàn bộ live: server gửi liveEnabled=false và canWatchLive=false.
  const liveFeatureEnabled = me.liveEnabled === true;
  const canWatchLive = liveFeatureEnabled && me.canWatchLive === true;
  const liveAllowed = canWatchLive && !liveDenied;

  // `top` chỉ có Top N nhưng cập nhật điểm rất nhanh; roster đầy đủ để chọn mọi thí sinh.
  const rows = useMemo(() => {
    if (!roster?.length) return top;
    const topByKey = new Map(top.map((row) => [row.id ?? row.name, row]));
    const seen = new Set<string>();
    const merged = roster.map((row) => {
      const key = row.id ?? row.name;
      seen.add(key);
      return topByKey.get(key) ?? row;
    });
    for (const row of top) {
      const key = row.id ?? row.name;
      if (!seen.has(key)) merged.push(row);
    }
    return merged;
  }, [top, roster]);

  const watchedIndex = useMemo(() => {
    if (!rows.length) return -1;
    if (!watchedKey) return 0;
    const idx = rows.findIndex((row) => (row.id ?? row.name) === watchedKey);
    return idx >= 0 ? idx : 0;
  }, [rows, watchedKey]);

  const watched = watchedIndex >= 0 ? rows[watchedIndex] ?? null : null;
  const watchedId = watched?.id ?? null;
  const watchedFinished = !!watched?.finished;
  const watchedKeyResolved = watched ? (watched.id ?? watched.name) : null;
  const isPinned =
    !!watchedKey && rows.some((row) => (row.id ?? row.name) === watchedKey);

  const watchedIdRef = useRef<string | null>(null);
  watchedIdRef.current = watchedId;
  const frameUrlRef = useRef<string | null>(null);

  const clearFrameUrl = () => {
    if (frameUrlRef.current) {
      URL.revokeObjectURL(frameUrlRef.current);
      frameUrlRef.current = null;
    }
    setLiveFrameUrl(null);
  };

  useEffect(() => {
    const socket = socketClient.socket;
    if (!socket) return;
    const onFrame = (frame: SpectatorFrame) => {
      if (!frame?.playerId || frame.playerId !== watchedIdRef.current) return;
      if (typeof frame.image === 'string') {
        if (frameUrlRef.current) {
          URL.revokeObjectURL(frameUrlRef.current);
          frameUrlRef.current = null;
        }
        setLiveFrameUrl(frame.image);
      } else {
        const blob = new Blob([frame.image], { type: frame.mime ?? 'image/webp' });
        const url = URL.createObjectURL(blob);
        if (frameUrlRef.current) URL.revokeObjectURL(frameUrlRef.current);
        frameUrlRef.current = url;
        setLiveFrameUrl(url);
      }
      setFrameSeq((n) => n + 1);
    };
    // Socket.IO ket noi lai se tao socket phia server moi -> phai dang ky xem lai.
    const onConnect = () => setConnectSeq((n) => n + 1);
    socket.on('spectator:frame', onFrame);
    socket.on('connect', onConnect);
    return () => {
      socket.off('spectator:frame', onFrame);
      socket.off('connect', onConnect);
      if (frameUrlRef.current) {
        URL.revokeObjectURL(frameUrlRef.current);
        frameUrlRef.current = null;
      }
    };
  }, []);

  // Danh sách đầy đủ mọi thí sinh trong vòng (không chỉ Top N), làm mới định kỳ.
  useEffect(() => {
    let cancelled = false;
    let retryId = 0;
    let attempt = 0;
    const fetchRoster = async () => {
      const res = await socketClient.emitAck<{ ok: boolean; players?: LeaderboardEntry[] }>(
        'spectate:list',
      );
      if (cancelled) return;
      if (res?.ok && Array.isArray(res.players)) {
        attempt = 0;
        setRoster(res.players);
        return;
      }
      if (attempt < 6) {
        attempt += 1;
        retryId = window.setTimeout(fetchRoster, 700);
      }
    };
    void fetchRoster();
    const id = window.setInterval(() => void fetchRoster(), ROSTER_REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(retryId);
      window.clearInterval(id);
    };
  }, [round.index, connectSeq]);

  useEffect(() => {
    clearFrameUrl();
    setFrameStale(false);
    if (!liveFeatureEnabled) return;
    const socket = socketClient.socket;
    if (!socket) return;

    const targetId = !liveAllowed || !liveScreenEnabled || !watchedId || watchedFinished ? null : watchedId;
    let cancelled = false;
    let retryId = 0;
    let attempt = 0;

    const send = () => {
      if (cancelled) return;
      socket.emit(
        'spectate:watch',
        { targetPlayerId: targetId },
        (res?: { ok?: boolean; error?: string }) => {
          // Ngay sau khi ket noi lai, player:join co the chua xong -> thu lai.
          if (cancelled || !targetId || res?.ok !== false) return;
          if (res.error === 'admin_only' || res.error === 'live_disabled') {
            setLiveDenied(true);
            return;
          }
          if (res.error === 'not_in_room' && attempt < 8) {
            attempt += 1;
            retryId = window.setTimeout(send, 600);
          }
        },
      );
    };
    send();

    return () => {
      cancelled = true;
      window.clearTimeout(retryId);
    };
  }, [liveFeatureEnabled, liveAllowed, liveScreenEnabled, watchedId, watchedFinished, round.index, connectSeq]);

  // Cho phép thử lại sau khi đổi vòng hoặc kết nối lại (ví dụ admin vừa đăng nhập).
  useEffect(() => {
    setLiveDenied(false);
  }, [round.index, connectSeq]);

  // Nếu quá lâu không có khung hình mới thì báo rõ thay vì "Đang tải..." vô hạn.
  useEffect(() => {
    setFrameStale(false);
    if (!liveAllowed || !liveScreenEnabled || !watchedId || watchedFinished) return;
    const id = window.setTimeout(() => setFrameStale(true), FRAME_STALE_MS);
    return () => window.clearTimeout(id);
  }, [liveAllowed, liveScreenEnabled, watchedId, watchedFinished, round.index, connectSeq, frameSeq]);

  useEffect(() => {
    return () => {
      socketClient.socket?.emit('spectate:watch', { targetPlayerId: null });
    };
  }, []);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (q && !row.name.toLowerCase().includes(q)) return false;
      if (statusFilter === 'playing') return row.status === 'playing';
      if (statusFilter === 'done') return row.finished || row.status === 'qualified' || row.status === 'finished';
      return true;
    });
  }, [rows, searchQuery, statusFilter]);

  function stepWatched(delta: number) {
    if (!rows.length) return;
    const base = watchedIndex >= 0 ? watchedIndex : 0;
    const nextIdx = (base + delta + rows.length) % rows.length;
    const next = rows[nextIdx];
    setWatchedKey(next ? next.id ?? next.name : null);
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
                ? 'Bạn đã bị loại — tiếp tục theo dõi điểm và tiến độ các thí sinh còn lại.'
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

            <div className="flex items-center gap-1.5 flex-wrap">
              {liveFeatureEnabled && watchedId && liveAllowed && (
                <button
                  type="button"
                  onClick={() => setLiveScreenEnabled((prev) => !prev)}
                  aria-pressed={liveScreenEnabled}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition ${
                    liveScreenEnabled
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25'
                      : 'bg-slate-900/80 border-white/10 text-slate-300 hover:bg-slate-800'
                  }`}
                  title={liveScreenEnabled ? 'Chuyển sang chỉ xem điểm & tiến độ' : 'Bật xem màn hình thi đấu trực tiếp'}
                >
                  {liveScreenEnabled ? (
                    <>
                      <MonitorPlay className="w-3.5 h-3.5" />
                      <span>Đang xem màn hình</span>
                    </>
                  ) : (
                    <>
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Chỉ xem điểm</span>
                    </>
                  )}
                </button>
              )}
              {isPinned && (
                <button
                  type="button"
                  onClick={() => setWatchedKey(null)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-[11px] font-semibold text-cyan-200 cursor-pointer transition"
                  title="Tự động theo dõi người dẫn đầu"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Theo Top #1</span>
                </button>
              )}
              {rows.length > 1 && (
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

          {liveFeatureEnabled && watchedId && liveAllowed && liveScreenEnabled && (
            <div
              data-testid="spectator-live-screen"
              className="rounded-xl border border-cyan-500/25 bg-slate-950/90 overflow-hidden"
            >
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/8 bg-slate-900/80 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                  <Radio className={`w-3.5 h-3.5 ${watchedFinished ? 'text-slate-400' : 'text-rose-400 animate-pulse'}`} />
                  {watchedFinished
                    ? 'Thí sinh đã hoàn tất bài thi'
                    : liveFrameUrl
                      ? `Màn hình trực tiếp · ${watched.name}`
                      : frameStale
                        ? `Không nhận được khung hình từ ${watched.name}`
                        : `Đang kết nối màn hình của ${watched.name}...`}
                </span>
                {liveFrameUrl && !watchedFinished && (
                  <span className="font-mono text-[10px] text-emerald-300">LIVE</span>
                )}
              </div>

              {watchedFinished ? (
                <div className="py-8 px-4 text-center text-xs text-slate-400">
                  {watched.name} đã nộp bài với <strong className="text-cyan-300 font-mono">{watched.score} đ</strong>. Chọn thí sinh khác đang thi để tiếp tục xem.
                </div>
              ) : frameStale ? (
                <div className="py-10 px-4 text-center text-xs text-slate-400 space-y-1.5">
                  <MonitorPlay className="w-6 h-6 text-amber-400/80 mx-auto" />
                  <div>Không nhận được khung hình trực tiếp.</div>
                  <div className="text-slate-500">
                    Thí sinh có thể đã mất kết nối hoặc tắt thiết bị. Hãy chọn người khác bên dưới.
                  </div>
                </div>
              ) : liveFrameUrl ? (
                <div className="p-2 bg-[#0b101c] flex items-center justify-center">
                  <img
                    src={liveFrameUrl}
                    alt={`Màn hình thi đấu của ${watched.name}`}
                    className="w-full max-h-[360px] object-contain rounded-lg select-none"
                  />
                </div>
              ) : (
                <div className="py-10 px-4 text-center text-xs text-slate-400 space-y-1.5">
                  <MonitorPlay className="w-6 h-6 text-cyan-400/70 mx-auto" />
                  <div>Đang tải khung hình trực tiếp từ thiết bị thí sinh...</div>
                </div>
              )}
            </div>
          )}
          {liveFeatureEnabled && watchedId && !liveAllowed && (
            <div className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-3 py-2.5 text-[11px] text-slate-300 flex items-start gap-2">
              <MonitorPlay className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Màn hình trực tiếp chỉ hiển thị trên thiết bị admin/máy chiếu. Bạn vẫn theo dõi được điểm và tiến độ của thí sinh bên dưới.
              </span>
            </div>
          )}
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
              {filteredRows.length}/{rows.length || leaderboard?.count || 0}
            </span>
          </div>
        </div>

        {rows.length > 0 && (
          <div className="px-3 pt-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Tìm tên thí sinh để theo dõi"
                placeholder="Tìm nhanh thí sinh..."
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
          {rows.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6">Đang cập nhật bảng xếp hạng...</div>
          ) : filteredRows.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6">
              Không có thí sinh phù hợp bộ lọc.
            </div>
          ) : (
            filteredRows.map((row) => {
              const rowKey = row.id ?? row.name;
              const isSelected = watchedKeyResolved === rowKey;
              return (
                <button
                  key={rowKey}
                  type="button"
                  onClick={() => setWatchedKey(rowKey)}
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
