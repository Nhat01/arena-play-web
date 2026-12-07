import type { Phase, RoomSummary } from '../../types/game';

export const ROOM_CAPACITY_PRESETS = [30, 100, 200, 300] as const;
export const ROOM_NAME_SUGGESTIONS = ['Giải Nhanh', 'Vòng Loại', 'Chung Kết'] as const;
export const COUNTDOWN_PRESETS = [3, 5, 10] as const;

export function generateRandomRoomPin(randomFn: () => number = Math.random): string {
  const num = Math.floor(100000 + randomFn() * 900000);
  return String(Math.min(999999, Math.max(100000, num)));
}

export function sanitizeRoomCodeInput(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
}

export function formatRoomRoundSummary(
  roundIndex: number,
  totalRounds: number,
  phase: Phase,
): string {
  const safeTotal = Math.max(0, totalRounds);
  if (safeTotal === 0) return 'Chưa có vòng';
  if (phase === 'lobby' && roundIndex < 0) {
    return `Chưa đấu · ${safeTotal} vòng`;
  }
  const current = Math.min(safeTotal, Math.max(1, roundIndex + 1));
  return `Vòng ${current}/${safeTotal}`;
}

export function filterAdminRooms(rooms: RoomSummary[], query: string): RoomSummary[] {
  const q = query.trim().toLowerCase();
  if (!q) return rooms;
  return rooms.filter(
    (r) => r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q),
  );
}
