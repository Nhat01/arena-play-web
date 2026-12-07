import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Gamepad2,
  Link2,
  Lock,
  Play,
  RotateCcw,
  Square,
  Trophy,
  Unlock,
  XCircle,
} from 'lucide-react';
import type { AdminSnapshot } from '../../types/game';
import { PhaseBadge } from '../StatusBadge';
import { RoundTimer } from '../ServerClock';
import type { ConfirmFn, RunAction } from './types';
import { COUNTDOWN_PRESETS } from './utils';

interface RoomControlPanelProps {
  snapshot: AdminSnapshot;
  countdownSec: number;
  onCountdownSecChange: (value: number) => void;
  runAction: RunAction;
  confirm: ConfirmFn;
  copiedCode: 'code' | 'link' | null;
  onCopy: (kind: 'code' | 'link') => void;
  onPlayAsHost: (code: string) => void;
  onExportCsv: () => void;
}

export function RoomControlPanel({
  snapshot,
  countdownSec,
  onCountdownSecChange,
  runAction,
  confirm,
  copiedCode,
  onCopy,
  onPlayAsHost,
  onExportCsv,
}: RoomControlPanelProps) {
  const hasNextRound = snapshot.roundIndex + 1 < snapshot.rounds.length;
  const suspiciousTotal = (snapshot.counts.suspicious ?? 0) + (snapshot.counts.blocked ?? 0);

  return (
    <section
      aria-label={`Điều khiển phòng ${snapshot.name}`}
      className="glass-card rounded-3xl overflow-hidden"
    >
      {/* Zone 1: Room Identity & Quick Utilities */}
      <div className="p-5 flex flex-wrap xl:flex-nowrap items-start justify-between gap-4 border-b border-white/8">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onCopy('code')}
              title="Nhấn để copy mã phòng"
              className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 border border-indigo-400/35 text-cyan-300 font-mono text-base font-extrabold tracking-widest tabular-nums cursor-pointer transition"
            >
              <span>{snapshot.code}</span>
              {copiedCode === 'code' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>

            <div className="shrink-0 whitespace-nowrap">
              <PhaseBadge phase={snapshot.phase} />
            </div>

            {snapshot.locked && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 whitespace-nowrap">
                <Lock className="w-3.5 h-3.5" />
                <span>Đã khóa</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 min-w-0">
            <h2 className="text-xl font-extrabold text-white tracking-tight truncate max-w-full">
              {snapshot.name}
            </h2>
            <span className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
              {snapshot.rounds.length} vòng thi
              {snapshot.roundIndex >= 0
                ? ` · Đang ở vòng ${Math.min(snapshot.rounds.length, snapshot.roundIndex + 1)}`
                : ' · Chưa bắt đầu'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto xl:shrink-0">
          <button
            type="button"
            onClick={() => onCopy('link')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            {copiedCode === 'link' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Link2 className="w-3.5 h-3.5 text-cyan-400" />
            )}
            <span>{copiedCode === 'link' ? 'Đã copy link' : 'Link mời'}</span>
          </button>

          <button
            type="button"
            onClick={() => onPlayAsHost(snapshot.code)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-xs font-bold text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Vào chơi</span>
          </button>

          <button
            type="button"
            onClick={() =>
              runAction(
                'admin:lock',
                { locked: !snapshot.locked },
                snapshot.locked ? 'Đã mở khóa phòng' : 'Đã khóa phòng',
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            {snapshot.locked ? (
              <Unlock className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>{snapshot.locked ? 'Mở khóa' : 'Khóa phòng'}</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất CSV</span>
          </button>
        </div>
      </div>

      {/* Zone 2: Tournament Roadmap + Live Match Action Controls */}
      <div className="p-5 space-y-4 border-b border-white/8">
        {snapshot.rounds.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
            <span className="text-slate-500 font-medium mr-1">Lộ trình:</span>
            {snapshot.rounds.map((r, i) => {
              const isCurrent = i === snapshot.roundIndex;
              const isPast = i < snapshot.roundIndex;
              return (
                <div key={i} className="inline-flex items-center gap-2">
                  {i > 0 && <span className="text-slate-700" aria-hidden="true">→</span>}
                  <span
                    className={`font-medium tabular-nums ${
                      isCurrent
                        ? 'text-cyan-300 font-bold'
                        : isPast
                          ? 'text-slate-500 line-through'
                          : 'text-slate-300'
                    }`}
                  >
                    {i + 1}. {r.label || r.game}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {snapshot.current && (snapshot.phase === 'countdown' || snapshot.phase === 'playing') && (
          <div className="rounded-2xl bg-slate-900/80 border border-white/8 p-3.5 space-y-1.5">
            <div className="text-xs text-slate-400">
              Vòng {snapshot.roundIndex + 1}/{snapshot.rounds.length}:{' '}
              <strong className="text-white">{snapshot.current.label}</strong>
            </div>
            <RoundTimer
              startAt={
                snapshot.phase === 'countdown' ? snapshot.serverNow : snapshot.current.startAt
              }
              endAt={
                snapshot.phase === 'countdown' ? snapshot.current.startAt : snapshot.current.endAt
              }
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Primary Match Flow Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {(snapshot.phase === 'lobby' || snapshot.phase === 'result') && (
              <>
                {hasNextRound && (
                  <>
                    <div className="inline-flex items-center gap-1.5 bg-slate-900/90 border border-white/10 rounded-xl p-1 text-xs">
                      <span className="text-slate-400 pl-2 pr-1">Đếm ngược</span>
                      {COUNTDOWN_PRESETS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => onCountdownSecChange(sec)}
                          className={`px-2 py-1 rounded-lg font-mono font-bold tabular-nums cursor-pointer transition ${
                            countdownSec === sec
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                      <input
                        type="number"
                        aria-label="Số giây đếm ngược"
                        min={1}
                        max={60}
                        value={countdownSec}
                        onChange={(e) => onCountdownSecChange(Number(e.target.value))}
                        className="w-11 bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-white font-mono text-center tabular-nums"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        runAction('admin:startNext', { countdownSec }, 'Bắt đầu vòng tiếp theo!')
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {snapshot.phase === 'lobby'
                          ? 'Bắt đầu Vòng 1'
                          : `Bắt đầu Vòng ${snapshot.roundIndex + 2}`}
                      </span>
                    </button>
                  </>
                )}

                {snapshot.phase === 'result' && (
                  <button
                    type="button"
                    onClick={() => runAction('admin:finish', {}, 'Đã chốt kết quả chung cuộc!')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                      hasNextRound
                        ? 'bg-fuchsia-600/85 hover:bg-fuchsia-500'
                        : 'bg-fuchsia-600 hover:bg-fuchsia-500'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Chốt Chung Cuộc</span>
                  </button>
                )}
              </>
            )}

            {snapshot.phase === 'countdown' && (
              <button
                type="button"
                onClick={() => runAction('admin:cancel', {}, 'Đã hủy đếm ngược')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Hủy đếm ngược</span>
              </button>
            )}

            {snapshot.phase === 'playing' && (
              <button
                type="button"
                onClick={() => runAction('admin:endRound', {}, 'Đã kết thúc vòng')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Kết thúc vòng ngay</span>
              </button>
            )}

            {snapshot.phase === 'final' && (
              <p className="text-xs text-slate-300 font-medium">
                Giải đấu đã kết thúc. Bạn có thể xuất CSV hoặc reset phòng để tổ chức lượt mới.
              </p>
            )}
          </div>

          {/* Separated Destructive / Reset Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const ok = await confirm({
                  title: 'Reset điểm & vòng?',
                  description:
                    'Điểm, lịch sử vòng và bảng xếp hạng sẽ bị xoá. Người chơi vẫn ở lại phòng và quay về sảnh chờ.',
                  confirmLabel: 'Reset (giữ người)',
                  tone: 'warning',
                });
                if (ok) {
                  runAction('admin:reset', { kickAll: false }, 'Đã reset phòng về sảnh chờ');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset (giữ người)</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                const ok = await confirm({
                  title: 'Reset phòng & kick toàn bộ?',
                  description:
                    'Tất cả người chơi sẽ bị đưa ra khỏi phòng, điểm và lịch sử vòng bị xoá sạch. Hành động này không thể hoàn tác.',
                  confirmLabel: 'Reset & kick hết',
                  tone: 'danger',
                });
                if (ok) {
                  runAction('admin:reset', { kickAll: true }, 'Đã reset & kick toàn bộ');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition"
            >
              <span>Reset & Kick hết</span>
            </button>
          </div>
        </div>
      </div>

      {/* Zone 3: Hairline-Divided Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/8 bg-slate-950/35">
        <div className="px-4 py-3 text-center">
          <div className="text-[11px] text-slate-400">Tổng người</div>
          <div className="font-mono text-lg font-extrabold text-white tabular-nums mt-0.5">
            {snapshot.counts.total}
          </div>
        </div>
        <div className="px-4 py-3 text-center">
          <div className="text-[11px] text-slate-400">Đang online</div>
          <div className="font-mono text-lg font-extrabold text-cyan-300 tabular-nums mt-0.5">
            {snapshot.counts.connected}
          </div>
        </div>
        <div className="px-4 py-3 text-center">
          <div className="text-[11px] text-slate-400">Còn thi đấu</div>
          <div className="font-mono text-lg font-extrabold text-emerald-300 tabular-nums mt-0.5">
            {snapshot.counts.active}
          </div>
        </div>
        <div className="px-4 py-3 text-center">
          <div className="text-[11px] text-slate-400">Bị loại</div>
          <div className="font-mono text-lg font-extrabold text-rose-300 tabular-nums mt-0.5">
            {snapshot.counts.eliminated}
          </div>
        </div>
        <div className="px-4 py-3 text-center col-span-2 sm:col-span-1">
          <div className="text-[11px] text-slate-400">Đã nộp vòng</div>
          <div className="font-mono text-lg font-extrabold text-indigo-300 tabular-nums mt-0.5">
            {snapshot.counts.finished}
          </div>
        </div>
      </div>

      {suspiciousTotal > 0 && (
        <div className="px-5 py-2 bg-rose-500/10 border-t border-rose-500/25 flex items-center gap-2 text-xs text-rose-200">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>
            Có <strong className="font-mono tabular-nums">{suspiciousTotal}</strong> cảnh báo/chặn gian lận trong phòng — kiểm tra ở tab Người chơi.
          </span>
        </div>
      )}
    </section>
  );
}
