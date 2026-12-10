import type { LobbyPlayer, RoundPlanItem } from '../types/game';

export function formatPinDigits(code: string): string {
  const cleaned = code.trim();
  return cleaned || '—';
}

export function formatQuotaLabel(round: RoundPlanItem): string {
  if (typeof round.keep === 'number' && round.keep > 0) {
    return `Top ${round.keep}`;
  }
  if (typeof round.keepPercent === 'number' && round.keepPercent > 0) {
    return `Giữ ${round.keepPercent}%`;
  }
  return round.passMode === 'completion' ? 'Hoàn thành' : 'Tính điểm';
}

export function formatDurationCompact(seconds: number): string {
  if (seconds <= 0) return '0s';
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  if (mins === 0) return `${rem}s`;
  if (rem === 0) return `${mins} phút`;
  return `${mins}p ${rem}s`;
}

export function getCapacityPercent(count: number, maxPlayers?: number): number | null {
  if (typeof maxPlayers !== 'number' || maxPlayers <= 0) return null;
  return Math.min(100, Math.max(0, Math.round((count / maxPlayers) * 100)));
}

const GAME_DESCRIPTIONS: Record<string, string> = {
  bubbleshooter: 'Bắn bóng cùng màu để dọn sạch bàn chơi nhanh nhất.',
  blockblast: 'Kéo đặt 3 mảnh khối vào lưới 8×8 để ăn hàng/cột và tích Combo.',
  chimptest: 'Ghi nhớ nhanh vị trí dãy số 1 → N trước khi úp thẻ khi bấm số 1.',
  colorlines: 'Di chuyển bóng màu để tạo hàng từ 5 viên trở lên và ghi điểm.',
  columns: 'Hoán đổi viên ngọc để tạo chuỗi từ 3 viên cùng màu.',
  connectdots: 'Nối các điểm cùng màu bằng đường không cắt nhau.',
  flowfree: 'Nối các cặp màu với nhau và lấp kín toàn bộ bàn chơi.',
  game2048: 'Gộp các ô số giống nhau để đạt mốc mục tiêu hoặc điểm cao nhất.',
  generic: 'Hoàn thành thử thách của vòng thi trong thời gian quy định.',
  jigsaw: 'Ghép các mảnh theo khớp nối cạnh để hoàn thiện bức ảnh.',
  mathblitz: 'Giải nhanh các phép tính để ghi điểm trong thời gian ngắn.',
  memorymatch: 'Lật các cặp hình giống nhau bằng trí nhớ của bạn.',
  minesweeper: 'Mở các ô an toàn và đánh dấu mìn mà không kích nổ.',
  nutsbolts: 'Tháo ốc và xếp các thanh gỗ đúng vị trí.',
  oddoneout: 'Tìm ô khác biệt hoặc chọn đúng màu mực Stroop với tốc độ phản xạ cao.',
  pikachu: 'Nối các cặp thú giống nhau bằng đường đi hợp lệ.',
  pipeconnect: 'Xoay các đoạn ống để tạo đường dẫn nước liên tục.',
  schulte: 'Chạm các số theo thứ tự tăng dần 1 → N² nhanh nhất để rèn thị giác ngoại vi.',
  slidingpuzzle: 'Trượt các ô số về đúng thứ tự từ 1 đến hết nhanh nhất.',
  sokoban: 'Đẩy các thùng gỗ vào đúng vị trí mục tiêu.',
  spotdiff: 'Tìm ra các điểm khác biệt giữa hai bức ảnh.',
  sudoku: 'Điền số 1–9 vào lưới 9×9 theo đúng quy luật.',
  tangram: 'Xoay, lật và xếp khớp 7 mảnh đa giác vào khung hình mẫu.',
  tapfast: 'Bấm thật nhanh vào mục tiêu xuất hiện trên màn hình.',
  tetris: 'Xếp gạch xóa đủ số hàng mục tiêu nhanh nhất.',
  tripletile: 'Chọn 3 ô cùng loại để dọn sạch bàn chơi.',
  unblockme: 'Trượt các khối chắn đường để đưa Khối Đỏ thoát ra cửa.',
  watersort: 'Rót phân loại chất lỏng để mỗi ống chỉ chứa 1 màu đồng nhất.',
};

export function getDefaultRoundDescription(round: RoundPlanItem): string {
  if (round.description) return round.description;
  const known = GAME_DESCRIPTIONS[round.game];
  if (known) return known;
  const key = `${round.game} ${round.label}`.toLowerCase();
  if (key.includes('jigsaw') || key.includes('ghép') || key.includes('tranh')) {
    return GAME_DESCRIPTIONS.jigsaw;
  }
  if (key.includes('water') || key.includes('rót') || key.includes('nước')) {
    return GAME_DESCRIPTIONS.watersort;
  }
  if (key.includes('tetris') || key.includes('gạch') || key.includes('xếp')) {
    return GAME_DESCRIPTIONS.tetris;
  }
  if (key.includes('unblock') || key.includes('slide') || key.includes('mở đường')) {
    return GAME_DESCRIPTIONS.unblockme;
  }
  return round.passMode === 'completion'
    ? 'Hoàn thành thử thách trong thời gian quy định để đi tiếp.'
    : 'Đạt thứ hạng cao nhất trong thời gian quy định để đi tiếp.';
}

export function buildInviteUrl(origin: string, code: string): string {
  const safeOrigin = origin.replace(/\/+$/, '');
  return `${safeOrigin}/?code=${encodeURIComponent(code.trim())}`;
}

function normalizeVietnamese(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export interface FilteredPlayersResult {
  meMatch: boolean;
  visible: LobbyPlayer[];
  totalMatched: number;
}

export function filterPlayers(
  players: LobbyPlayer[],
  meName: string,
  query: string,
  meId?: string,
  maxVisible = 60,
): FilteredPlayersResult {
  const normQuery = normalizeVietnamese(query);
  const normMe = normalizeVietnamese(meName);

  const isMe = (player: LobbyPlayer) =>
    (meId && player.id === meId) || (!meId && normalizeVietnamese(player.name) === normMe);

  const others = players.filter((p) => !isMe(p));
  const meMatch = !normQuery || normMe.includes(normQuery);

  const matchedOthers = normQuery
    ? others.filter((p) => normalizeVietnamese(p.name).includes(normQuery))
    : others;

  const cap = Math.max(0, maxVisible - (meMatch ? 1 : 0));
  return {
    meMatch,
    visible: matchedOthers.slice(0, cap),
    totalMatched: matchedOthers.length + (meMatch ? 1 : 0),
  };
}

const AVATAR_COLORS = [
  'bg-sky-600 text-white',
  'bg-indigo-600 text-white',
  'bg-emerald-600 text-white',
  'bg-amber-500 text-slate-950',
  'bg-rose-600 text-white',
  'bg-violet-600 text-white',
  'bg-teal-600 text-white',
];

export function getAvatarColorClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function getInitialChar(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
}
