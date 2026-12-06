import { Gamepad2, ShieldCheck, Sparkles } from 'lucide-react';

/** Cột giới thiệu bên trái của trang tham gia. */
export function JoinHero() {
  return (
    <div className="lg:col-span-6 space-y-6">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-semibold">
        <Sparkles className="w-3.5 h-3.5" />
        Đấu trường WebSocket Realtime · 200+ người/phòng
      </div>

      <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
        Thi đấu nhiều vòng.{' '}
        <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
          Tranh tài trực tiếp.
        </span>
      </h1>

      <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
        Đăng nhập tài khoản một lần để tham gia bất kỳ phòng thi đấu nào. Thử thách qua từng vòng Ghép hình, Nối thú
        Pikachu, Xếp gạch Tetris, Water Sort, Dò mìn, Sudoku và Tính nhẩm siêu tốc.
      </p>

      <div className="grid grid-cols-2 gap-3 pt-2">
        <div className="glass-panel rounded-2xl p-4 space-y-1">
          <div className="text-cyan-400 font-bold text-sm flex items-center gap-1.5">
            <Gamepad2 className="w-4 h-4" /> 8+ Mini-Game
          </div>
          <p className="text-xs text-slate-400">Tối ưu mượt mà cho cả PC lẫn điện thoại di động.</p>
        </div>
        <div className="glass-panel rounded-2xl p-4 space-y-1">
          <div className="text-emerald-400 font-bold text-sm flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Lưu phiên tự động
          </div>
          <p className="text-xs text-slate-400">Đăng nhập một lần, vào lại phòng tức thì kể cả khi F5.</p>
        </div>
      </div>
    </div>
  );
}
