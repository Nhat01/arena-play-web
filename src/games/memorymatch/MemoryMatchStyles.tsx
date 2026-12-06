/** CSS riêng cho hiệu ứng lật thẻ 3D và nhịp nháy khi ghép đúng. */
export function MemoryMatchStyles() {
  return (
    <style>{`
      .mem-scene {
        perspective: 900px;
        container-type: inline-size;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }
      .mem-card-inner {
        position: relative;
        width: 100%;
        height: 100%;
        transform-style: preserve-3d;
        transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        will-change: transform;
      }
      .mem-card-inner.is-flipped {
        transform: rotateY(180deg);
      }
      .mem-face {
        position: absolute;
        inset: 0;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
      }
      .mem-face-front {
        transform: rotateY(180deg);
      }
      /* Biểu tượng tự co giãn theo kích thước ô */
      .mem-icon {
        font-size: 1.75rem;
        font-size: clamp(1.25rem, 52cqw, 3.5rem);
        line-height: 1;
      }
      .mem-back-icon {
        width: 1.5rem;
        height: 1.5rem;
        width: clamp(1rem, 30cqw, 2rem);
        height: clamp(1rem, 30cqw, 2rem);
      }
      @keyframes memShake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px) rotate(-1.5deg); }
        75% { transform: translateX(5px) rotate(1.5deg); }
      }
      @keyframes memMatchPulse {
        0% { transform: scale(1); }
        45% { transform: scale(1.08); }
        100% { transform: scale(0.96); }
      }
      .mem-shake {
        animation: memShake 0.34s ease-in-out;
      }
      .mem-matched-pop {
        animation: memMatchPulse 0.42s ease-out forwards;
      }
    `}</style>
  );
}
