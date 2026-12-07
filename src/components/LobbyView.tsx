import {
  Check,
  Clock,
  Copy,
  Link2,
  Lock,
  Megaphone,
  Search,
  Trophy,
  Users,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { PlayerRoomState } from '../types/game';
import {
  buildInviteUrl,
  filterPlayers,
  formatDurationCompact,
  formatPinDigits,
  formatQuotaLabel,
  getCapacityPercent,
  getDefaultRoundDescription,
} from '../utils/lobby';
import { PlayerAvatar } from './PlayerAvatar';
import { RoundIcon } from './RoundIcon';

interface LobbyViewProps {
  state: PlayerRoomState;
  connected: boolean;
}

export function LobbyView({ state, connected }: LobbyViewProps) {
  const [copiedMode, setCopiedMode] = useState<'code' | 'link' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoundIndex, setSelectedRoundIndex] = useState(0);

  const compactPin = useMemo(() => formatPinDigits(state.room.code), [state.room.code]);
  const playersList = state.players ?? [];
  const hasRoster = playersList.length > 0;
  const isMeConnected = connected && state.me.connected !== false;

  const { meMatch, visible: visiblePlayers, totalMatched } = useMemo(
    () => filterPlayers(playersList, state.me.name, searchQuery, state.me.playerId, 60),
    [playersList, state.me.name, state.me.playerId, searchQuery],
  );

  const renderedCount = hasRoster ? visiblePlayers.length + (meMatch ? 1 : 0) : 1;
  const totalRosterCount = searchQuery.trim() ? totalMatched : state.playersCount;
  const maxPlayers = state.room.maxPlayers;
  const capacityPct = getCapacityPercent(state.playersCount, maxPlayers);
  const totalDurationSec = useMemo(
    () => state.plan.reduce((acc, item) => acc + (item.durationSec || 0), 0),
    [state.plan],
  );

  async function copyRoomCode() {
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(state.room.code);
      setCopiedMode('code');
      window.setTimeout(() => setCopiedMode((prev) => (prev === 'code' ? null : prev)), 1800);
    } catch {
      setCopiedMode(null);
    }
  }

  async function copyInviteLink() {
    if (!navigator.clipboard) return;
    const url = buildInviteUrl(window.location.origin, state.room.code);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedMode('link');
      window.setTimeout(() => setCopiedMode((prev) => (prev === 'link' ? null : prev)), 1800);
    } catch {
      setCopiedMode(null);
    }
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-4 animate-pop">
      {/* Top Arena PIN & Player Status Header */}
      <section
        aria-label="Thông tin phòng đấu"
        className="glass-card rounded-3xl px-5 sm:px-7 py-5 relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-500/8 via-cyan-500/5 to-indigo-500/10"
        />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-emerald-400/40 bg-slate-900/90 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
              <PlayerAvatar
                name={state.me.name}
                src={state.me.avatarUrl}
                className="w-full h-full"
                textClassName="text-xl sm:text-2xl"
              />
            </div>

            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                MÃ PIN ĐẤU TRƯỜNG
              </div>

              <div className="flex items-center gap-2.5 mt-1">
                <span
                  data-testid="room-pin"
                  className="font-mono text-3xl sm:text-[34px] leading-none font-extrabold tracking-[0.06em] text-emerald-300 tabular-nums"
                >
                  {compactPin}
                </span>
                <button
                  type="button"
                  onClick={copyRoomCode}
                  aria-label="Sao chép nhanh mã phòng"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer"
                >
                  {copiedMode === 'code' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <span className="inline-flex items-center px-3 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-xs font-semibold text-emerald-200">
                  Bạn: <span className="text-white font-bold ml-1">{state.me.name}</span>
                </span>
                <span
                  className={`inline-flex items-center px-3 py-0.5 rounded-lg border text-xs font-semibold ${
                    isMeConnected
                      ? 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200'
                      : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                  }`}
                >
                  {isMeConnected ? 'Đã kết nối · Sẵn sàng' : 'Mất kết nối'}
                </span>
                {state.locked && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-xs font-semibold text-amber-200">
                    <Lock className="w-3 h-3" /> Phòng đang khóa
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="shrink-0 border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
            <div className="sm:text-right min-w-[140px]">
              <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400">
                NGƯỜI CHƠI ĐÃ VÀO
              </div>
              <div
                data-testid="players-counter"
                className="font-mono tabular-nums text-2xl sm:text-[30px] leading-none font-extrabold text-cyan-300 mt-1"
              >
                {typeof maxPlayers === 'number' ? (
                  <>
                    <span>{state.playersCount}</span>
                    <span className="text-slate-500 font-semibold text-lg sm:text-xl mx-1">/</span>
                    <span className="text-slate-300 text-xl sm:text-2xl">{maxPlayers}</span>
                  </>
                ) : (
                  state.playersCount
                )}
              </div>
              {capacityPct !== null && (
                <div className="mt-2 hidden sm:block">
                  <div className="h-1.5 w-36 rounded-full bg-slate-800 overflow-hidden ml-auto">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
                      style={{ width: `${capacityPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Invite Banner */}
      <section
        aria-label="Mời bạn bè"
        className="glass-panel rounded-2xl px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 border border-white/10 bg-gradient-to-r from-indigo-500/10 via-slate-900/70 to-slate-900/70"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white">Mời bạn bè cùng thi đấu</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Chia sẻ mã PIN hoặc link trực tiếp để mời bạn bè vào chung phòng
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={copyRoomCode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 border border-white/10 hover:border-indigo-400/40 text-xs font-semibold text-slate-100 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedMode === 'code' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-indigo-300" />
            )}
            <span>{copiedMode === 'code' ? 'Đã sao chép PIN' : 'Sao chép PIN'}</span>
          </button>

          <button
            type="button"
            onClick={copyInviteLink}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 border border-indigo-400/50 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap shrink-0 shadow-lg shadow-indigo-500/20"
          >
            {copiedMode === 'link' ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>{copiedMode === 'link' ? 'Đã sao chép Link' : 'Sao chép Link'}</span>
          </button>
        </div>
      </section>

      {/* Main 2-Column Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Participants Roster */}
        <section
          aria-label="Danh sách người đã tham gia"
          className="lg:col-span-5 glass-card rounded-3xl p-5 sm:p-6 flex flex-col"
        >
          <div className="flex items-center justify-between gap-2.5 flex-wrap">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-300 shrink-0" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                NGƯỜI ĐÃ THAM GIA
              </h3>
            </div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-xs font-bold text-cyan-200 tabular-nums">
              {state.playersCount} thí sinh
            </span>
          </div>

          <div className="flex items-center gap-3 mt-3.5 flex-wrap sm:flex-nowrap">
            <div className="relative w-full sm:w-[230px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Tìm tên thí sinh"
                placeholder="Tìm tên thí sinh..."
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/85 pl-8 pr-8 py-1.5 text-xs font-medium text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              data-testid="roster-viewing-count"
              className="ml-auto text-right text-xs font-medium text-slate-400 tabular-nums whitespace-nowrap"
            >
              Đang xem {renderedCount} / {totalRosterCount}
            </div>
          </div>

          <div className="mt-4 flex-1 max-h-[465px] overflow-y-auto pr-1.5 pb-2 space-y-2.5">
            {hasRoster && renderedCount === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-4 py-8 text-center">
                <p className="text-xs font-medium text-slate-400">
                  Không tìm thấy thí sinh nào khớp với “{searchQuery}”.
                </p>
              </div>
            ) : (
              <>
                {meMatch && (
                  <div className="flex items-center justify-between gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-500/18 to-cyan-500/10 border border-emerald-400/45 px-3 py-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-xl border border-emerald-400/40 bg-slate-900 flex items-center justify-center overflow-hidden shrink-0">
                        <PlayerAvatar
                          name={state.me.name}
                          src={state.me.avatarUrl}
                          className="w-full h-full"
                          textClassName="text-[11px]"
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {state.me.name} <span className="text-emerald-300 font-semibold">(Bạn)</span>
                        </div>
                        <div className="text-[11px] text-emerald-200/80">Vị trí của bạn trong sảnh</div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-[11px] font-semibold text-emerald-200 shrink-0">
                      <Check className="w-3 h-3" strokeWidth={2.75} /> Sẵn sàng
                    </span>
                  </div>
                )}

                {visiblePlayers.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {visiblePlayers.map((player) => (
                      <div
                        key={player.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/75 border border-slate-800 hover:border-slate-600/80 px-2.5 py-1.5 transition-colors min-w-0"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PlayerAvatar
                            name={player.name}
                            src={player.avatarUrl}
                            className="w-6 h-6 rounded-lg border border-white/10 shrink-0"
                            textClassName="text-[10px]"
                          />
                          <span className="text-xs font-semibold text-slate-100 truncate">
                            {player.name}
                          </span>
                          {player.isHost && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-[10px] font-bold text-amber-200 shrink-0">
                              Host
                            </span>
                          )}
                        </div>

                        {player.connected !== false ? (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300 shrink-0"
                            title="Đang trực tuyến"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 shrink-0"
                            title="Mất kết nối"
                          >
                            <WifiOff className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!hasRoster && (
                  <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-4 py-4 text-xs text-slate-400">
                    Đang tải danh sách người chơi...
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* Right Column: Tournament Details & Progression Ladder */}
        <section
          aria-label="Thông tin đấu trường và các vòng thi"
          className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-6 flex flex-col"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold uppercase tracking-tight text-white">
                {state.room.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                {`Xin chào ${state.me.name}! Hãy giữ kết nối ổn định, giải đấu sẽ bắt đầu ngay khi Host kích hoạt vòng 1.`}
              </p>
            </div>

            <span className="shrink-0 inline-flex items-center px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-xs font-extrabold uppercase text-amber-200 tabular-nums whitespace-nowrap">
              {state.plan.length} VÒNG
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3.5 pb-3.5 border-b border-white/10">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/12 border border-cyan-400/30 text-xs font-semibold text-cyan-200">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              Xếp hạng: {state.room.rankingRule ?? 'Tổng điểm toàn giải'}
            </span>

            {typeof maxPlayers === 'number' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-400/30 text-xs font-semibold text-indigo-200 tabular-nums">
                <Users className="w-3.5 h-3.5 text-indigo-300" />
                Tối đa {maxPlayers}
              </span>
            )}

            {state.locked && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-xs font-semibold text-amber-200">
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                Phòng đang khóa
              </span>
            )}
          </div>

          {/* Connected Vertical Progression Timeline */}
          <div className="mt-4 space-y-2.5 flex-1">
            {state.plan.map((round, index) => {
              const isSelected = selectedRoundIndex === index;
              const isLast = index === state.plan.length - 1;
              const quotaLabel = formatQuotaLabel(round);
              const modeBadge = round.passMode === 'completion' ? 'Hoàn thành' : 'Xếp hạng';
              const description = getDefaultRoundDescription(round);

              return (
                <div key={`${round.game}-${round.label}-${index}`} className="relative flex items-stretch gap-3">
                  {/* Step indicator + connector rail */}
                  <div className="hidden sm:flex flex-col items-center pt-3.5 w-6 shrink-0" aria-hidden="true">
                    <div
                      className={`w-6 h-6 rounded-full text-[11px] font-mono font-extrabold flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                          : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {index + 1}
                    </div>
                    {!isLast && <div className="w-px flex-1 bg-slate-800 mt-1.5" />}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedRoundIndex(index)}
                    aria-pressed={isSelected}
                    className={`flex-1 text-left rounded-2xl px-4 py-3 flex items-center justify-between gap-3.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'border border-cyan-400/55 bg-gradient-to-r from-cyan-500/12 via-indigo-500/10 to-slate-900/85 shadow-lg shadow-cyan-950/30'
                        : 'border border-slate-800 hover:border-slate-600/80 bg-slate-900/65 hover:bg-slate-900/90'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <RoundIcon game={round.game} label={round.label} index={index} />

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white">
                            Vòng {index + 1}: {round.label}
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-400/30 text-[11px] font-semibold text-indigo-200 whitespace-nowrap">
                            {modeBadge}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{description}</p>
                        {isSelected && (
                          <div className="flex items-center gap-3 mt-1.5 text-[11px] text-cyan-200/90 font-medium">
                            <span>Thể thức: {round.passMode === 'completion' ? 'Hoàn thành' : 'Xếp hạng'}</span>
                            <span aria-hidden="true">·</span>
                            <span>Thời lượng: {formatDurationCompact(round.durationSec)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-bold text-emerald-300 whitespace-nowrap tabular-nums">
                        {quotaLabel}
                      </span>
                      <span className="text-[11px] font-mono font-medium text-slate-400 tabular-nums">
                        {round.durationSec}s
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Summary Footer */}
          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-300" />
              Tổng thời gian dự kiến: <strong className="text-slate-200 font-semibold">{formatDurationCompact(totalDurationSec)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
              <Trophy className="w-3.5 h-3.5" />
              Đang chờ Host kích hoạt vòng 1
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
