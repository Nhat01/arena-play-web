import { useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, Eye, Flame, Trophy, Users, XCircle } from 'lucide-react';
import type { RoundResult } from '../types/game';
import { formatEndReason } from '../lib/errors';
import {
  buildResultStatTiles,
  formatRoundQuotaBadge,
  formatSecondsPrecise,
  getResultHeroMeta,
  splitRoundTopEntries,
} from '../utils/result';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerStatusBadge } from './StatusBadge';

interface ResultViewProps {
  result: RoundResult;
  myName: string;
}

const TILE_VALUE_CLASSES: Record<'emerald' | 'cyan' | 'rose' | 'amber', string> = {
  emerald: 'text-emerald-400',
  cyan: 'text-cyan-400',
  rose: 'text-rose-400',
  amber: 'text-amber-400',
};

function renderRankIndicator(rank: number) {
  if (rank === 1) {
    return (
      <span
        aria-label="Hạng 1"
        className="w-7 h-7 rounded-lg bg-amber-400/20 border border-amber-300/45 text-amber-200 font-mono text-xs font-extrabold inline-flex items-center justify-center shrink-0"
      >
        #1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span
        aria-label="Hạng 2"
        className="w-7 h-7 rounded-lg bg-slate-300/15 border border-slate-300/35 text-slate-200 font-mono text-xs font-extrabold inline-flex items-center justify-center shrink-0"
      >
        #2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span
        aria-label="Hạng 3"
        className="w-7 h-7 rounded-lg bg-orange-400/15 border border-orange-400/35 text-orange-200 font-mono text-xs font-extrabold inline-flex items-center justify-center shrink-0"
      >
        #3
      </span>
    );
  }
  return (
    <span className="w-7 text-center font-mono text-xs font-bold text-slate-400 tabular-nums shrink-0">
      #{rank}
    </span>
  );
}

export function ResultView({ result, myName }: ResultViewProps) {
  const [tab, setTab] = useState<'round' | 'total'>('round');
  const m = result.me;

  const hero = useMemo(() => getResultHeroMeta(result), [result]);
  const statTiles = useMemo(() => buildResultStatTiles(result), [result]);
  const { completed, unfinished } = useMemo(() => splitRoundTopEntries(result.top), [result.top]);
  const quotaLabel = useMemo(() => formatRoundQuotaBadge(result), [result]);

  const topHasMe = useMemo(() => result.top.some((entry) => entry.name === myName), [result.top, myName]);
  const totalTopHasMe = useMemo(
    () => result.totalTop.some((entry) => entry.name === myName),
    [result.totalTop, myName],
  );

  const heroToneClasses =
    hero.tone === 'passed'
      ? 'border-emerald-400/35 shadow-emerald-950/30'
      : hero.tone === 'eliminated'
        ? 'border-rose-400/35 shadow-rose-950/30'
        : 'border-indigo-400/35 shadow-indigo-950/30';

  const heroGlowClasses =
    hero.tone === 'passed'
      ? 'from-emerald-500/14 via-cyan-500/6 to-transparent'
      : hero.tone === 'eliminated'
        ? 'from-rose-500/14 via-amber-500/5 to-transparent'
        : 'from-indigo-500/14 via-purple-500/6 to-transparent';

  const heroBadgeClasses =
    hero.tone === 'passed'
      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
      : hero.tone === 'eliminated'
        ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
        : 'bg-purple-500/20 border-purple-400/50 text-purple-200';

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-4 animate-pop">
      {/* Centered Hero Outcome Card */}
      <section
        aria-label="Kết quả của bạn"
        className={`glass-card rounded-3xl px-5 sm:px-8 py-6 sm:py-7 text-center relative overflow-hidden border ${heroToneClasses}`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${heroGlowClasses}`}
        />

        <div className="relative flex flex-col items-center space-y-2.5">
          <span
            data-testid="result-hero-badge"
            className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-xs font-extrabold uppercase tracking-wider ${heroBadgeClasses}`}
          >
            {hero.tone === 'passed' ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : hero.tone === 'eliminated' ? (
              <XCircle className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            <span>{hero.badge}</span>
          </span>

          <h1
            data-testid="result-hero-headline"
            className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white uppercase tabular-nums"
          >
            {hero.headline}
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
            {m.participated ? (
              <>
                Thời gian vòng:{' '}
                <strong className="font-mono text-emerald-300 tabular-nums">
                  {formatSecondsPrecise(m.timeMs)}
                </strong>
                <span className="mx-2 text-slate-500">·</span>
                Tổng thời gian:{' '}
                <strong className="font-mono text-cyan-300 tabular-nums">
                  {formatSecondsPrecise(m.totalTimeMs)}
                </strong>
                <span className="mx-2 text-slate-500 hidden sm:inline">·</span>
                <span className="block sm:inline text-slate-400 mt-0.5 sm:mt-0">
                  {m.passed
                    ? 'Đang chờ Host bắt đầu vòng tiếp theo...'
                    : 'Cảm ơn bạn đã tham gia thử thách!'}
                </span>
              </>
            ) : (
              <>
                Bạn đang theo dõi vòng thi này với tư cách khán giả.{' '}
                <span className="text-slate-400">
                  Tổng thời gian tích lũy:{' '}
                  <strong className="font-mono text-cyan-300">{formatSecondsPrecise(m.totalTimeMs)}</strong>
                </span>
              </>
            )}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-semibold text-slate-400">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-slate-900/80 border border-white/10 text-slate-200">
              Vòng {result.roundIndex + 1}/{result.totalRounds} · {result.label}
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-slate-900/80 border border-white/10">
              {formatEndReason(result.reason)}
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-slate-900/80 border border-white/10 tabular-nums">
              {result.participants} thí sinh thi vòng
            </span>
          </div>
        </div>
      </section>

      {/* Main Stats + Ranked Leaderboard Card */}
      <section
        aria-label="Bảng thống kê và xếp hạng"
        className="glass-card rounded-3xl p-5 sm:p-6 space-y-4"
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-white">
              {tab === 'round'
                ? unfinished.length > 0
                  ? `TOP ${completed.length} & ĐANG ĐUA (${unfinished.length})`
                  : `TOP ${result.top.length} VÒNG ${result.roundIndex + 1}`
                : 'BẢNG XẾP HẠNG TỔNG GIẢI'}
            </h2>

            <div className="inline-flex rounded-xl bg-slate-900/90 p-1 border border-white/10">
              <button
                type="button"
                onClick={() => setTab('round')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  tab === 'round'
                    ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Vòng {result.roundIndex + 1}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('total')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  tab === 'total'
                    ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Tổng giải</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-xs font-extrabold text-cyan-200 tabular-nums">
              {quotaLabel}
            </span>
          </div>
        </div>

        {/* 4 Summary Stat Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          {statTiles.map((tile) => (
            <div
              key={tile.id}
              data-testid={`stat-tile-${tile.id}`}
              className="rounded-2xl bg-slate-900/75 border border-white/8 px-3.5 py-2.5"
            >
              <div className="text-[11px] font-semibold text-slate-400">{tile.label}</div>
              <div
                className={`font-mono text-xl sm:text-2xl font-extrabold tabular-nums mt-0.5 ${
                  TILE_VALUE_CLASSES[tile.tone]
                }`}
              >
                {tile.value}
              </div>
            </div>
          ))}
        </div>

        {/* Ranked Card Rows */}
        {tab === 'round' ? (
          <div className="space-y-2">
            {completed.length === 0 && unfinished.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-4 py-8 text-center text-xs text-slate-400">
                Chưa có dữ liệu xếp hạng cho vòng này.
              </div>
            ) : (
              <>
                {completed.map((entry) => {
                  const isMe = entry.name === myName;
                  const isTopThree = entry.rank <= 3;

                  return (
                    <div
                      key={`${entry.rank}-${entry.name}`}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                        isMe
                          ? 'bg-gradient-to-r from-cyan-500/18 to-emerald-500/12 border-cyan-400/55 ring-1 ring-cyan-400/30'
                          : isTopThree
                            ? 'bg-gradient-to-r from-emerald-500/14 via-emerald-500/8 to-slate-900/60 border-emerald-500/30'
                            : 'bg-emerald-500/[0.06] border-emerald-500/18 hover:border-emerald-400/35'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderRankIndicator(entry.rank)}
                        <PlayerAvatar
                          name={entry.name}
                          src={entry.avatarUrl}
                          className="w-7 h-7 rounded-full border border-white/15 shrink-0"
                          textClassName="text-[11px]"
                        />
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs sm:text-sm font-bold text-white truncate">
                            {entry.name}
                          </span>
                          {isMe && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/35 text-[10px] font-bold text-cyan-200 shrink-0">
                              Bạn
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 font-mono text-xs sm:text-sm tabular-nums shrink-0">
                        <span className="font-bold text-emerald-300">
                          {formatSecondsPrecise(entry.timeMs)}
                        </span>
                        <span className="text-slate-500 hidden sm:inline" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-300 font-semibold hidden sm:inline">
                          Tổng {formatSecondsPrecise(entry.totalTimeMs)}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {unfinished.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <div className="rounded-xl border border-dashed border-cyan-400/35 bg-cyan-500/[0.08] px-3.5 py-2 text-xs font-bold text-cyan-300 flex items-center gap-2">
                      <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Đang bám đuổi / Chưa hoàn thành ({unfinished.length})</span>
                    </div>

                    {unfinished.map((entry) => {
                      const isMe = entry.name === myName;
                      const pct =
                        typeof entry.progress === 'number'
                          ? Math.min(100, Math.max(0, entry.progress))
                          : null;

                      return (
                        <div
                          key={`unfinished-${entry.rank}-${entry.name}`}
                          className={`relative overflow-hidden flex items-center justify-between gap-3 rounded-xl border border-dashed px-3.5 py-2.5 ${
                            isMe
                              ? 'border-cyan-400/60 bg-cyan-500/12'
                              : 'border-cyan-500/30 bg-slate-900/65'
                          }`}
                        >
                          {pct !== null && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 bg-cyan-500/12 transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          )}

                          <div className="relative flex items-center gap-2.5 min-w-0">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-bold text-cyan-200 shrink-0">
                              Chưa xong
                            </span>
                            <PlayerAvatar
                              name={entry.name}
                              src={entry.avatarUrl}
                              className="w-6 h-6 rounded-full border border-white/15 shrink-0"
                              textClassName="text-[10px]"
                            />
                            <span className="text-xs sm:text-sm font-semibold text-slate-200 truncate">
                              {entry.name}
                              {isMe ? ' (Bạn)' : ''}
                            </span>
                          </div>

                          <div className="relative font-mono text-xs sm:text-sm font-bold text-cyan-300 tabular-nums shrink-0">
                            {pct !== null ? `${pct}%` : formatSecondsPrecise(entry.timeMs)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {m.participated && !topHasMe && (
                  <div className="pt-2 space-y-2">
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                      <Clock className="w-3.5 h-3.5 text-cyan-300" />
                      <span>Vị trí của bạn trong vòng này</span>
                    </div>

                    <div
                      data-testid="result-pinned-me"
                      className={`flex items-center justify-between gap-3 rounded-xl border border-dashed px-3.5 py-2.5 ${
                        m.passed
                          ? 'border-emerald-400/45 bg-emerald-500/[0.08]'
                          : 'border-rose-400/45 bg-rose-500/[0.08]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs font-extrabold text-white tabular-nums shrink-0">
                          #{m.rank ?? '—'}
                        </span>
                        <PlayerAvatar
                          name={myName}
                          className="w-7 h-7 rounded-full border border-white/20 shrink-0"
                          textClassName="text-[11px]"
                        />
                        <span className="text-xs sm:text-sm font-bold text-white truncate">
                          {myName} <span className="text-cyan-300 font-semibold">(Bạn)</span>
                        </span>
                        <PlayerStatusBadge status={m.passed ? 'passed' : 'eliminated'} />
                      </div>

                      <div className="flex items-center gap-1.5 font-mono text-xs sm:text-sm tabular-nums shrink-0">
                        <span className={m.passed ? 'font-bold text-emerald-300' : 'font-bold text-rose-300'}>
                          {formatSecondsPrecise(m.timeMs)}
                        </span>
                        <span className="text-slate-500 hidden sm:inline" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-300 font-semibold hidden sm:inline">
                          Tổng {formatSecondsPrecise(m.totalTimeMs)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {result.totalTop.map((entry) => {
              const isMe = entry.name === myName;
              return (
                <div
                  key={`total-${entry.rank}-${entry.name}`}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                    isMe
                      ? 'bg-gradient-to-r from-cyan-500/18 to-indigo-500/12 border-cyan-400/55 ring-1 ring-cyan-400/30'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderRankIndicator(entry.rank)}
                    <PlayerAvatar
                      name={entry.name}
                      src={entry.avatarUrl}
                      className="w-7 h-7 rounded-full border border-white/15 shrink-0"
                      textClassName="text-[11px]"
                    />
                    <span className="text-xs sm:text-sm font-bold text-white truncate">
                      {entry.name}
                      {isMe ? ' (Bạn)' : ''}
                    </span>
                    <PlayerStatusBadge status={entry.status} />
                  </div>

                  <div className="font-mono text-xs sm:text-sm font-bold text-cyan-300 tabular-nums shrink-0">
                    Tổng {formatSecondsPrecise(entry.totalTimeMs)}
                  </div>
                </div>
              );
            })}

            {!totalTopHasMe && (
              <div className="pt-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-cyan-400/40 bg-cyan-500/[0.08] px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-extrabold text-cyan-200 tabular-nums shrink-0">
                      #{m.totalRank}
                    </span>
                    <PlayerAvatar
                      name={myName}
                      className="w-7 h-7 rounded-full border border-white/20 shrink-0"
                      textClassName="text-[11px]"
                    />
                    <span className="text-xs sm:text-sm font-bold text-white truncate">
                      {myName} <span className="text-cyan-300 font-semibold">(Bạn)</span>
                    </span>
                    <PlayerStatusBadge status={m.status} />
                  </div>
                  <div className="font-mono text-xs sm:text-sm font-bold text-cyan-300 tabular-nums shrink-0">
                    Tổng {formatSecondsPrecise(m.totalTimeMs)}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-cyan-300" />
            Toàn giải: <strong className="text-emerald-300 font-mono">{result.stats.activeTotal}</strong> còn sống ·{' '}
            <strong className="text-rose-300 font-mono">{result.stats.eliminatedTotal}</strong> bị loại
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
            <Trophy className="w-3.5 h-3.5 text-amber-300" />
            Xếp hạng theo thời gian hoàn thành
          </span>
        </div>
      </section>
    </div>
  );
}
