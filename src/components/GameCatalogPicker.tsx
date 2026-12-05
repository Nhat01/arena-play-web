import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock, Gamepad2, Search, Sparkles, X } from 'lucide-react';
import type { GameCatalogItem } from '../types/game';

export type GameCategoryId = 'all' | 'logic' | 'match' | 'arcade' | 'speed';

export interface GameMetaInfo {
  icon: string;
  category: Exclude<GameCategoryId, 'all'>;
  shortDesc: string;
  tags?: string[];
}

export const GAME_CATEGORIES: Array<{ id: GameCategoryId; label: string; icon: string }> = [
  { id: 'all', label: 'Tất cả', icon: '✨' },
  { id: 'logic', label: 'Trí tuệ & Logic', icon: '🧠' },
  { id: 'match', label: 'Tinh mắt & Ghép hình', icon: '🔍' },
  { id: 'arcade', label: 'Arcade & Xếp khối', icon: '🕹️' },
  { id: 'speed', label: 'Tốc độ & Tùy chỉnh', icon: '⚡' },
];

export const GAME_META: Record<string, GameMetaInfo> = {
  pikachu: {
    icon: '⚡',
    category: 'match',
    shortDesc: 'Tìm 2 ô hình giống nhau nối tối đa 3 đoạn thẳng (hỗ trợ hiệu ứng trọng lực).',
    tags: ['Cổ điển', 'Tinh mắt'],
  },
  spotdiff: {
    icon: '🔎',
    category: 'match',
    shortDesc: 'So sánh 2 bức tranh 3D tìm toàn bộ điểm khác nhau trước khi hết lượt bấm nhầm.',
    tags: ['Ảnh 3D', 'Tinh mắt'],
  },
  jigsaw: {
    icon: '🧩',
    category: 'match',
    shortDesc: 'Ghép các mảnh ảnh lộn xộn thành bức tranh hoàn chỉnh nhanh nhất.',
    tags: ['Xếp hình'],
  },
  tripletile: {
    icon: '🀄',
    category: 'match',
    shortDesc: 'Chọn 3 ô giống nhau từ chồng thẻ 3D vào khay 7 ô để dọn sạch bảng.',
    tags: ['Chiến thuật nhẹ', '3D'],
  },
  nutsbolts: {
    icon: '🔩',
    category: 'logic',
    shortDesc: 'Tháo ốc trên các thanh nghiêng chồng chéo để toàn bộ thanh gỗ rơi xuống.',
    tags: ['Vật lý', 'Thử thách'],
  },
  pipeconnect: {
    icon: '🚰',
    category: 'logic',
    shortDesc: 'Xoay các đoạn ống dẫn dòng nước xanh thông mạch từ van VÀO đến bể RA.',
    tags: ['Giải đố'],
  },
  connectdots: {
    icon: '🔵',
    category: 'logic',
    shortDesc: 'Nối các cặp chấm tròn cùng màu sao cho các đường ống không cắt nhau.',
    tags: ['Tư duy'],
  },
  flowfree: {
    icon: '🌈',
    category: 'logic',
    shortDesc: 'Nối các cặp chấm cùng màu lấp đầy lưới; có biến thể lưới vuông, cầu vượt và lục giác.',
    tags: ['Giải đố', 'Biến thể'],
  },
  memorymatch: {
    icon: '🃏',
    category: 'match',
    shortDesc: 'Lật từng cặp thẻ, ghi nhớ vị trí hình và ghép hết các cặp nhanh nhất.',
    tags: ['Trí nhớ', 'Tốc độ'],
  },
  watersort: {
    icon: '🧪',
    category: 'logic',
    shortDesc: 'Rót các lớp nước màu giữa những ống nghiệm để phân loại từng màu riêng biệt.',
    tags: ['Phân loại'],
  },
  unblockme: {
    icon: '🪵',
    category: 'logic',
    shortDesc: 'Kéo trượt các khối gỗ chắn đường để giải thoát khối đỏ ra cửa bên phải.',
    tags: ['Giải đố'],
  },
  sokoban: {
    icon: '📦',
    category: 'logic',
    shortDesc: 'Đẩy tất cả các thùng gỗ vào đúng các vị trí đích màu xanh mà không bị kẹt.',
    tags: ['Kinh điển'],
  },
  sudoku: {
    icon: '🔢',
    category: 'logic',
    shortDesc: 'Điền số 1–9 vào bảng 9×9 không trùng hàng, cột, vùng 3×3 (có giới hạn lần sai).',
    tags: ['Toán logic'],
  },
  minesweeper: {
    icon: '💣',
    category: 'logic',
    shortDesc: 'Mở toàn bộ ô an toàn dựa theo số gợi ý và cắm cờ tránh nổ mìn.',
    tags: ['Suy luận'],
  },
  tetris: {
    icon: '🧱',
    category: 'arcade',
    shortDesc: 'Xếp khối gạch rơi ăn dòng; đạt đủ mục tiêu số dòng nhanh nhất để qua vòng.',
    tags: ['Kinh điển', 'Tốc độ'],
  },
  bubbleshooter: {
    icon: '🫧',
    category: 'arcade',
    shortDesc: 'Ngắm tia laser phản xạ bắn bóng nổ cụm 3+ quả cùng màu và rớt bóng treo.',
    tags: ['Bắn bóng'],
  },
  columns: {
    icon: '💎',
    category: 'arcade',
    shortDesc: 'Xoay thứ tự 3 viên ngọc rơi xuống để ăn hàng ngang, dọc hoặc chéo.',
    tags: ['Combo'],
  },
  colorlines: {
    icon: '🎱',
    category: 'arcade',
    shortDesc: 'Di chuyển bi qua đường trống để xếp 5+ bi cùng màu thẳng hàng ăn điểm.',
    tags: ['Line 98'],
  },
  mathblitz: {
    icon: '➕',
    category: 'speed',
    shortDesc: 'Giải nhanh chuỗi câu hỏi tính nhẩm cộng trừ nhân chia với độ chính xác cao.',
    tags: ['Tính nhanh'],
  },
  tapfast: {
    icon: '👆',
    category: 'speed',
    shortDesc: 'Nhấn liên tục nhanh nhất có thể để đạt điểm tối đa trong thời gian ngắn.',
    tags: ['Phản xạ'],
  },
  generic: {
    icon: '🎮',
    category: 'speed',
    shortDesc: 'Mini-game tùy biến (mặc định Lật hình trí nhớ) cấu hình bằng tham số JSON.',
    tags: ['Tùy biến'],
  },
};

export function getGameMeta(gameId: string): GameMetaInfo {
  return (
    GAME_META[gameId] ?? {
      icon: '🕹️',
      category: 'arcade',
      shortDesc: 'Mini-game thi đấu trực tiếp giữa các người chơi trong phòng.',
    }
  );
}

/** Bo dau tieng Viet de tim kiem nhanh khong can go dau chinh xac */
function stripAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

interface PickerModalProps {
  open: boolean;
  games: GameCatalogItem[];
  currentGameId: string;
  roundNumber: number;
  onSelect: (gameId: string) => void;
  onClose: () => void;
}

export function GamePickerModal({
  open,
  games,
  currentGameId,
  roundNumber,
  onSelect,
  onClose,
}: PickerModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GameCategoryId>('all');

  const counts = useMemo(() => {
    const map: Record<GameCategoryId, number> = {
      all: games.length,
      logic: 0,
      match: 0,
      arcade: 0,
      speed: 0,
    };
    for (const g of games) {
      const cat = getGameMeta(g.id).category;
      map[cat]++;
    }
    return map;
  }, [games]);

  const filtered = useMemo(() => {
    const q = stripAccents(query.trim());
    return games.filter((g) => {
      const meta = getGameMeta(g.id);
      if (category !== 'all' && meta.category !== category) return false;
      if (!q) return true;
      const haystack = stripAccents(
        `${g.label} ${g.id} ${meta.shortDesc} ${(meta.tags ?? []).join(' ')}`,
      );
      return haystack.includes(q);
    });
  }, [games, query, category]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  // Render qua portal để luôn căn giữa viewport, không bị lệch khi component cha
  // có transform/animation (animate-pop tạo containing block cho position: fixed).
  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-3xl bg-[#0b1120] border border-slate-700/80 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                Chọn trò chơi cho Vòng {roundNumber}
              </h3>
              <p className="text-[11px] text-slate-400">
                Tìm nhanh theo tên, từ khóa hoặc lọc theo thể loại ({games.length} trò chơi)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Category Pills */}
        <div className="px-4 sm:px-6 py-3 space-y-3 border-b border-slate-800/80 bg-slate-900/40">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm game (vd: nối điểm, bắn bóng, tháo ốc, spot, xếp gạch, pikachu...)"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs sm:text-sm text-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GAME_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-indigo-600 border-indigo-400 text-white shadow-md'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                  <span className="font-mono text-[10px] opacity-75">({counts[cat.id]})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Game Cards Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              Không tìm thấy trò chơi nào khớp với "{query}".
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((g) => {
                const meta = getGameMeta(g.id);
                const selected = g.id === currentGameId;
                const dur =
                  typeof g.defaults?.durationSec === 'number' ? g.defaults.durationSec : 180;

                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      onSelect(g.id);
                      onClose();
                    }}
                    className={`text-left rounded-2xl p-3.5 border transition cursor-pointer flex flex-col justify-between gap-2.5 group ${
                      selected
                        ? 'bg-indigo-500/15 border-indigo-400 ring-1 ring-indigo-400/40'
                        : 'bg-slate-900/75 hover:bg-slate-800/80 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-700/80 flex items-center justify-center text-xl shrink-0 shadow-inner group-hover:scale-105 transition-transform">
                            {meta.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="font-extrabold text-sm text-white truncate">
                              {g.label}
                            </div>
                            <div className="font-mono text-[10px] text-slate-400">{g.id}</div>
                          </div>
                        </div>
                        {selected && (
                          <span className="shrink-0 w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-2">
                        {meta.shortDesc}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-800/70">
                      <div className="flex flex-wrap gap-1">
                        {(meta.tags ?? []).slice(0, 2).map((t) => (
                          <span
                            key={t}
                            className="px-1.5 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[10px] text-cyan-300 font-semibold"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
                        <Clock className="w-3 h-3" /> {dur}s
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer tip */}
        <div className="px-4 sm:px-6 py-2.5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Sau khi chọn game, bạn có thể chọn nhanh 5 mức độ khó có sẵn.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
