import { memo } from 'react';
import { HelpCircle } from 'lucide-react';
import type { CardProps } from './types';

/**
 * Mỗi thẻ là một component memo: khi lật 1 thẻ chỉ thẻ đó (và thẻ liên quan) render lại,
 * không render lại cả bảng → thao tác mượt hơn với lưới lớn.
 */
export const MemoryCard = memo(function MemoryCard({
  idx,
  icon,
  isOpen,
  isDone,
  isWrong,
  isFresh,
  disabled,
  onFlip,
}: CardProps) {
  return (
    <button
      type="button"
      disabled={disabled || isDone}
      // pointerdown phản hồi ngay khi chạm (không chờ nhả tay như click)
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        onFlip(idx);
      }}
      // click với detail === 0 là bàn phím (Enter/Space); chuột/cảm ứng đã xử lý ở pointerdown
      onClick={(e) => {
        if (e.detail === 0) onFlip(idx);
      }}
      aria-label={isOpen ? `Thẻ ${icon}` : 'Thẻ chưa lật'}
      className={`mem-scene aspect-square rounded-xl sm:rounded-2xl cursor-pointer disabled:cursor-default focus:outline-none ${
        isWrong ? 'mem-shake' : ''
      } ${isFresh ? 'mem-matched-pop' : ''}`}
    >
      <div className={`mem-card-inner ${isOpen ? 'is-flipped' : ''}`}>
        {/* Mặt sau (chưa lật) */}
        <div className="mem-face rounded-xl sm:rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/80 hover:border-cyan-400/60 hover:from-slate-700 flex items-center justify-center transition-colors">
          <HelpCircle className="mem-back-icon text-slate-500" />
        </div>

        {/* Mặt trước (đã lật) */}
        <div
          className={`mem-face mem-face-front rounded-xl sm:rounded-2xl border flex items-center justify-center ${
            isWrong
              ? 'bg-rose-500/20 border-rose-400 shadow-[0_0_16px_rgba(244,63,94,0.35)]'
              : isDone
                ? 'bg-emerald-500/20 border-emerald-400/60 opacity-85'
                : 'bg-indigo-500/25 border-indigo-400 shadow-[0_0_18px_rgba(99,102,241,0.35)]'
          }`}
        >
          <span className="mem-icon">{icon}</span>
        </div>
      </div>
    </button>
  );
});
