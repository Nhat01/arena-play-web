/** Định dạng thời lượng: 90 → 1p30s, 120 → 2p. */
export function formatDurationLabel(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m === 0) return `${rem}s`;
  if (rem === 0) return `${m}p`;
  return `${m}p${String(rem).padStart(2, '0')}s`;
}
