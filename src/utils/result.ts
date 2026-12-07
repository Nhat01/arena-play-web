import type { RoundResult } from '../types/game';

export function formatSecondsPrecise(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return '—';
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatRoundQuotaBadge(result: Pick<RoundResult, 'quota' | 'passMode'>): string {
  if (typeof result.quota === 'number' && result.quota > 0) {
    return `Top ${result.quota}`;
  }
  return result.passMode === 'completion' ? 'Hoàn thành' : 'Xếp hạng';
}

export interface SplitRoundTopResult {
  completed: RoundResult['top'];
  unfinished: RoundResult['top'];
}

export function splitRoundTopEntries(top: RoundResult['top']): SplitRoundTopResult {
  const completed: RoundResult['top'] = [];
  const unfinished: RoundResult['top'] = [];
  for (const entry of top) {
    if (entry.completed === false) {
      unfinished.push(entry);
    } else {
      completed.push(entry);
    }
  }
  return { completed, unfinished };
}

export type ResultOutcomeTone = 'passed' | 'eliminated' | 'spectating';

export interface ResultHeroMeta {
  tone: ResultOutcomeTone;
  badge: string;
  headline: string;
}

export function getResultHeroMeta(result: RoundResult): ResultHeroMeta {
  const roundNum = result.roundIndex + 1;
  const m = result.me;

  if (!m.participated) {
    return {
      tone: 'spectating',
      badge: `KHÁN GIẢ · VÒNG ${roundNum}`,
      headline: `THEO DÕI VÒNG ${roundNum}`,
    };
  }

  if (m.passed) {
    return {
      tone: 'passed',
      badge: `QUA VÒNG ${roundNum}`,
      headline: `HẠNG #${m.rank ?? '—'} – AN TOÀN!`,
    };
  }

  return {
    tone: 'eliminated',
    badge: `BỊ LOẠI · VÒNG ${roundNum}`,
    headline: `HẠNG #${m.rank ?? '—'} – BỊ LOẠI!`,
  };
}

export interface ResultStatTile {
  id: string;
  label: string;
  value: number;
  tone: 'emerald' | 'cyan' | 'rose' | 'amber';
}

export function buildResultStatTiles(result: RoundResult): ResultStatTile[] {
  return [
    {
      id: 'completed',
      label: 'Hoàn thành',
      value: result.stats.completed,
      tone: 'emerald',
    },
    {
      id: 'passed',
      label: 'Qua vòng',
      value: result.stats.passed,
      tone: 'cyan',
    },
    {
      id: 'eliminated',
      label: 'Bị loại',
      value: result.eliminated,
      tone: 'rose',
    },
    {
      id: 'activeTotal',
      label: 'Còn lại',
      value: result.stats.activeTotal,
      tone: 'amber',
    },
  ];
}
