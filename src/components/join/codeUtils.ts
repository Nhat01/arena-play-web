export function toSixDigits(raw: string): string[] {
  const clean = raw.replace(/\D/g, '').slice(0, 6);
  return Array.from({ length: 6 }, (_, i) => clean[i] ?? '');
}
