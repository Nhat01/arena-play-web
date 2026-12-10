import type { GameCategoryId, GameMetaInfo } from './types';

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
  blockblast: {
    icon: '🟦',
    category: 'arcade',
    shortDesc: 'Kéo thả 3 mảnh khối vào lưới 8×8 ăn hàng/cột và giữ chuỗi Combo.',
    tags: ['Xếp khối', 'Gây nghiện'],
  },
  game2048: {
    icon: '🟨',
    category: 'logic',
    shortDesc: 'Vuốt gộp các ô số giống nhau chạm mốc 1024/2048 hoặc đua điểm cao nhất.',
    tags: ['Gộp số', 'Chiến thuật'],
  },
  slidingpuzzle: {
    icon: '🔢',
    category: 'logic',
    shortDesc: 'Trượt các ô số về đúng thứ tự 1 → 15 qua nhiều màn tốc độ.',
    tags: ['15-Puzzle', 'Tư duy'],
  },
  schulte: {
    icon: '🎯',
    category: 'speed',
    shortDesc: 'Tìm và chạm các số theo thứ tự tăng dần 1 → N² nhanh nhất để luyện mắt tập trung.',
    tags: ['Tập trung', 'Tốc độ'],
  },
  oddoneout: {
    icon: '👁️',
    category: 'speed',
    shortDesc: 'Kết hợp tìm ô khác biệt màu/biểu tượng và chọn đúng màu mực Stroop tốc độ cao.',
    tags: ['Phản xạ', 'Stroop'],
  },
  chimptest: {
    icon: '🐵',
    category: 'match',
    shortDesc: 'Ghi nhớ nhanh vị trí các số 1 → N trước khi úp thẻ khi bấm số 1.',
    tags: ['Trí nhớ', 'Thử thách'],
  },
  tangram: {
    icon: '🔺',
    category: 'logic',
    shortDesc: 'Xoay, lật và lắp khớp 7 mảnh đa giác Tangram vào bóng hình mẫu.',
    tags: ['Hình học', 'Xếp hình'],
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
