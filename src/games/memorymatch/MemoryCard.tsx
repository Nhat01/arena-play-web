import { memo, type CSSProperties } from 'react';
import { CardArt } from './CardArt';
import type { CardProps } from './types';

/**
 * Mỗi thẻ là một component memo: khi lật 1 thẻ chỉ thẻ đó (và thẻ liên quan) render lại,
 * không render lại cả bảng → thao tác mượt hơn với lưới lớn.
 */
export const MemoryCard = memo(function MemoryCard({
  idx,
  cardKind,
  icon,
  dealSeq,
  dealDelayMs,
  isOpen,
  isDone,
  isWrong,
  isFresh,
  disabled,
  onFlip,
}: CardProps) {
  return (
    <button
      key={`deal-${dealSeq}`}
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
      style={{ '--deal-delay': `${dealDelayMs}ms` } as CSSProperties}
      aria-label={isOpen ? `Thẻ ${icon}` : 'Thẻ chưa lật'}
      className={`mem-scene animate-mem-deal aspect-square rounded-xl sm:rounded-2xl cursor-pointer disabled:cursor-default focus:outline-none relative ${
        isWrong ? 'mem-shake' : ''
      } ${isFresh ? 'mem-matched-pop' : ''}`}
    >
      <div className={`mem-card-inner ${isOpen ? 'is-flipped' : ''}`}>
        {/* Mặt sau (chưa lật) */}
        <div className="mem-face mem-back-pattern rounded-xl sm:rounded-2xl bg-gradient-to-br from-slate-800/95 to-slate-950 border border-slate-700/80 hover:border-cyan-400/70 hover:from-slate-700/90 flex items-center justify-center transition-colors shadow-md">
          <svg
            viewBox="0 0 32 32"
            className="w-[38%] h-[38%] text-cyan-400/35 pointer-events-none"
            aria-hidden="true"
          >
            <polygon points="16,3 29,16 16,29 3,16" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="16" cy="16" r="4" fill="currentColor" opacity="0.6" />
          </svg>
        </div>

        {/* Mặt trước (đã lật) */}
        <div
          className={`mem-face mem-face-front rounded-xl sm:rounded-2xl border flex items-center justify-center ${
            isWrong
              ? 'bg-rose-500/20 border-rose-400 shadow-[0_0_16px_rgba(244,63,94,0.35)]'
              : isDone
                ? 'bg-emerald-500/18 border-emerald-400/65 opacity-90'
                : 'bg-indigo-500/25 border-indigo-400 shadow-[0_0_18px_rgba(99,102,241,0.35)]'
          }`}
        >
          <CardArt kind={cardKind} />
        </div>
      </div>

      {isFresh && (
        <span
          aria-hidden="true"
          className="mem-spark-ring pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl border-2 border-emerald-300"
        />
      )}
    </button>
  );
});
