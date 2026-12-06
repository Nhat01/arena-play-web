import {
  Check,
  Copy,
  Download,
  Lock,
  Play,
  RotateCcw,
  Square,
  Unlock,
  XCircle,
} from 'lucide-react';
import type { AdminSnapshot } from '../../types/game';
import { PhaseBadge } from '../StatusBadge';
import { RoundTimer } from '../ServerClock';
import type { ConfirmFn, RunAction } from './types';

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
  return (
    <div className="glass-card rounded-3xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm font-extrabold px-2.5 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              {snapshot.code}
            </span>
            <PhaseBadge phase={snapshot.phase} />
            {snapshot.locked && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                <Lock className="w-3 h-3" /> Đã khóa
              </span>
            )}
            <button
              type="button"
              onClick={() => onCopy('code')}
              className="text-xs px-2.5 py-0.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/35 text-indigo-200 inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedCode === 'code' ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              {copiedCode === 'code' ? 'Đã copy mã' : 'Copy mã phòng'}
            </button>
            <button
              type="button"
              onClick={() => onCopy('link')}
              className="text-xs px-2.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedCode === 'link' ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              {copiedCode === 'link' ? 'Đã copy link' : 'Link mời'}
            </button>
          </div>
          <h2 className="text-xl font-extrabold text-white">{snapshot.name}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onPlayAsHost(snapshot.code)}
            className="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold cursor-pointer"
          >
            Vào chơi cùng phòng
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
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            {snapshot.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {snapshot.locked ? 'Mở khóa' : 'Khóa phòng'}
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-emerald-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Xuất CSV
          </button>
        </div>
      </div>

      {/* Live Timer when countdown/playing */}
      {snapshot.current && (snapshot.phase === 'countdown' || snapshot.phase === 'playing') && (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
          <div className="text-xs text-slate-400 mb-1.5">
            Vòng {snapshot.roundIndex + 1}/{snapshot.rounds.length}:{' '}
            <strong className="text-white">{snapshot.current.label}</strong>
          </div>
          <RoundTimer
            startAt={snapshot.phase === 'countdown' ? snapshot.serverNow : snapshot.current.startAt}
            endAt={snapshot.phase === 'countdown' ? snapshot.current.startAt : snapshot.current.endAt}
          />
        </div>
      )}

      {/* Phase Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800/80">
        {(snapshot.phase === 'lobby' || snapshot.phase === 'result') && (
          <>
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs">
              <span className="text-slate-400">Đếm ngược:</span>
              <input
                type="number"
                min={1}
                max={60}
                value={countdownSec}
                onChange={(e) => onCountdownSecChange(Number(e.target.value))}
                className="w-12 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
              />
              <span className="text-slate-500">s</span>
            </div>

            {snapshot.roundIndex + 1 < snapshot.rounds.length && (
              <button
                type="button"
                onClick={() => runAction('admin:startNext', { countdownSec }, 'Bắt đầu vòng tiếp theo!')}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                {snapshot.phase === 'lobby'
                  ? 'Bắt đầu Vòng 1'
                  : `Bắt đầu Vòng ${snapshot.roundIndex + 2}`}
              </button>
            )}

            {snapshot.phase === 'result' && (
              <button
                type="button"
                onClick={() => runAction('admin:finish', {}, 'Đã chốt kết quả chung cuộc!')}
                className="px-4 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-bold cursor-pointer"
              >
                Chốt Chung Cuộc
              </button>
            )}
          </>
        )}

        {snapshot.phase === 'countdown' && (
          <button
            type="button"
            onClick={() => runAction('admin:cancel', {}, 'Đã hủy đếm ngược')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5" /> Hủy đếm ngược
          </button>
        )}

        {snapshot.phase === 'playing' && (
          <button
            type="button"
            onClick={() => runAction('admin:endRound', {}, 'Đã kết thúc vòng')}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" /> Kết thúc vòng ngay
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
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
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset (giữ người)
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
            className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer"
          >
            Reset & Kick hết
          </button>
        </div>
      </div>

      {/* Live Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
          <div className="text-[11px] text-slate-400">Tổng người</div>
          <div className="font-mono text-lg font-extrabold text-white">{snapshot.counts.total}</div>
        </div>
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
          <div className="text-[11px] text-slate-400">Đang online</div>
          <div className="font-mono text-lg font-extrabold text-cyan-300">{snapshot.counts.connected}</div>
        </div>
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
          <div className="text-[11px] text-slate-400">Còn thi đấu</div>
          <div className="font-mono text-lg font-extrabold text-emerald-300">{snapshot.counts.active}</div>
        </div>
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
          <div className="text-[11px] text-slate-400">Bị loại</div>
          <div className="font-mono text-lg font-extrabold text-rose-300">{snapshot.counts.eliminated}</div>
        </div>
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
          <div className="text-[11px] text-slate-400">Đã nộp vòng</div>
          <div className="font-mono text-lg font-extrabold text-indigo-300">{snapshot.counts.finished}</div>
        </div>
      </div>
    </div>
  );
}
