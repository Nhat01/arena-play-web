import { Eye, Sparkles, Timer, Trophy } from 'lucide-react';
import type { PlayerRoomState } from '../types/game';
import { useServerRemaining } from './ServerClock';

const GAME_HINTS: Record<string, string> = {
  jigsaw: 'Kéo thả hoặc nhấn chọn 2 mảnh ghép để đổi chỗ cho tới khi bức tranh hoàn chỉnh.',
  pikachu: 'Chọn 2 ô giống nhau có đường nối tối đa 3 đoạn thẳng (≤ 2 khúc cua) để ăn cặp.',
  tetris: 'Dùng phím mũi tên (← → ↓ ↑), Space để thả nhanh, C để giữ gạch. Xóa càng nhiều dòng điểm càng cao!',
  tapfast: 'Nhấn liên tục nút bấm hoặc phím Space nhanh nhất có thể trong thời gian cho phép!',
  watersort: 'Chọn ống để rót các lớp màu nước giống nhau vào cùng một ống riêng biệt!',
  minesweeper: 'Mở tất cả các ô không chứa mìn nhanh nhất có thể (bật Cắm cờ để đánh dấu mìn)!',
  sudoku: 'Điền các số 1–9 sao cho mỗi hàng, cột và khối 3×3 không bị trùng số (cẩn thận giới hạn số lần sai)!',
  mathblitz: 'Tính nhẩm và chọn đáp án đúng cho chuỗi phép tính nhanh nhất!',
  sokoban: 'Đẩy tất cả các thùng gỗ vào đúng vị trí chấm xanh bằng phím mũi tên, D-Pad hoặc vuốt!',
  unblockme: 'Kéo trượt các khối gỗ để mở đường đưa khối màu đỏ thoát ra cửa bên phải!',
  columns: 'Xếp cột 3 viên ngọc (đảo thứ tự bằng ↑ hoặc chạm), ăn 3+ viên cùng màu theo hàng ngang/dọc/chéo!',
  connectdots: 'Kéo nối các cặp chấm tròn cùng màu sao cho các đường ống không cắt nhau và phủ kín lưới!',
  flowfree: 'Kéo nối các cặp chấm cùng màu; biến thể cầu cho phép đi trên cầu qua đường khác, biến thể khối lập phương nối qua các mặt khối!',
  memorymatch: 'Lật 2 thẻ mỗi lượt, ghi nhớ vị trí và ghép hết các cặp hình giống nhau nhanh nhất!',
  colorlines: 'Chạm bi rồi chạm ô trống để di chuyển, xếp 5+ bi cùng màu thẳng hàng ngang/dọc/chéo để ghi điểm!',
  tripletile: 'Chọn các ô sáng (không bị che phía trên), gom đủ 3 ô giống nhau vào khay 7 ô để dọn sạch bàn cờ!',
  nutsbolts: 'Chạm ốc vít để vặn ra và chuyển sang lỗ trống; tháo hết ốc giữ để các thanh gỗ rơi xuống!',
  spotdiff: 'So sánh 2 bức ảnh và chạm vào các điểm khác biệt nhanh nhất (tránh bấm nhầm quá giới hạn)!',
  bubbleshooter: 'Kéo ngắm tia laser (có bật tường) và nhả tay để bắn bóng nổ cụm 3+ quả cùng màu!',
  pipeconnect: 'Chạm vào các đoạn ống để xoay 90°, nối liền đường dẫn nước xanh từ van VÀO đến bể RA!',
  blockblast: 'Kéo thả 3 mảnh khối vào lưới 8×8 để lấp đầy hàng hoặc cột; phá nhiều hàng liên tiếp để nhân điểm Combo!',
  game2048: 'Vuốt 4 hướng hoặc bấm phím mũi tên để gộp các ô số giống nhau chạm mốc mục tiêu hoặc ghi điểm cao nhất!',
  slidingpuzzle: 'Chạm vào ô cạnh khoảng trống hoặc vuốt để trượt sắp xếp các số theo đúng thứ tự 1 → 15!',
  schulte: 'Giữ mắt nhìn vào tâm bảng và chạm thật nhanh các số theo thứ tự tăng dần từ 1 đến hết!',
  oddoneout: 'Chạm nhanh ô có màu/biểu tượng khác biệt, hoặc chọn ĐÚNG MÀU MỰC của chữ ở câu hỏi Stroop!',
  chimptest: 'Ghi nhớ nhanh vị trí các số rồi chạm số 1 — các số còn lại sẽ úp mặt xuống để bạn bấm nối tiếp!',
  tangram: 'Kéo thả 7 mảnh đa giác vào khung bóng mẫu; chọn mảnh để Xoay 45° (phím R) hoặc Lật (phím F)!',
  generic: 'Hoàn thành thử thách nhanh nhất và đạt điểm cao nhất có thể.',
};

export function CountdownView({ state }: { state: PlayerRoomState }) {
  const round = state.round;
  const remMs = useServerRemaining(round?.startAt);
  const sec = Math.max(0, Math.ceil(remMs / 1000));

  if (!round) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 animate-pop">
      <div className="glass-card rounded-3xl p-8 sm:p-10 text-center space-y-6 relative overflow-hidden">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
          <Timer className="w-3.5 h-3.5" />
          Vòng {state.roundIndex + 1} / {state.totalRounds} sắp bắt đầu
        </div>

        <div className="space-y-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">{round.label}</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {GAME_HINTS[round.game] || GAME_HINTS.generic}
          </p>
        </div>

        {/* Giant Countdown Ring */}
        <div className="py-4 flex justify-center">
          <div className="w-36 h-36 rounded-full bg-gradient-to-br from-indigo-600/30 to-cyan-500/20 border-2 border-indigo-400/50 shadow-[0_0_50px_rgba(99,102,241,0.3)] flex items-center justify-center">
            <span className="font-mono text-6xl font-extrabold text-white">{sec}</span>
          </div>
        </div>

        {/* Round Rules Pill */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
            Thời lượng: <strong className="text-white font-mono">{round.durationSec}s</strong>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
            Thí sinh vòng này: <strong className="text-cyan-300 font-mono">{round.participants}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            {round.passMode === 'completion'
              ? round.quota
                ? `Top ${round.quota} hoàn thành đầu tiên`
                : 'Hoàn thành bài để qua vòng'
              : round.quota
                ? `Top ${round.quota} điểm cao nhất`
                : 'Không loại, tích lũy điểm'}
          </span>
        </div>

        {!state.me.participating && (
          <div className="rounded-2xl bg-purple-500/10 border border-purple-500/30 p-3.5 text-xs text-purple-200 flex items-center justify-center gap-2">
            <Eye className="w-4 h-4 text-purple-300 shrink-0" />
            {state.me.status === 'eliminated'
              ? 'Bạn đã bị loại ở vòng trước — bạn đang xem vòng này ở chế độ khán giả.'
              : 'Bạn vào phòng giữa giải — bạn sẽ theo dõi vòng này và thi đấu từ vòng kế tiếp.'}
          </div>
        )}

        {state.me.participating && (
          <div className="text-xs text-emerald-300 flex items-center justify-center gap-1.5 font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Chuẩn bị tay sẵn sàng!
          </div>
        )}
      </div>
    </div>
  );
}
