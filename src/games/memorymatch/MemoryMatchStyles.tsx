/** CSS riêng cho hiệu ứng lật thẻ 3D, họa tiết mặt sau và nhịp nháy khi ghép đúng. */
export function MemoryMatchStyles() {
  return (
    <style>{`
      .mem-scene {
        perspective: 900px;
        container-type: inline-size;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
        transition: transform 110ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      .mem-scene:active:not(:disabled) {
        transform: scale(0.94);
      }
      .mem-card-inner {
        position: relative;
        width: 100%;
        height: 100%;
        transform-style: preserve-3d;
        transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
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
      .mem-back-pattern {
        background-image:
          radial-gradient(circle at 50% 35%, rgba(56, 189, 248, 0.14), transparent 65%),
          repeating-linear-gradient(
            45deg,
            rgba(255, 255, 255, 0.03) 0px,
            rgba(255, 255, 255, 0.03) 2px,
            transparent 2px,
            transparent 8px
          );
      }
      @keyframes memShake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px) rotate(-1.5deg); }
        75% { transform: translateX(5px) rotate(1.5deg); }
      }
      @keyframes memMatchPulse {
        0% { transform: scale(1); }
        45% { transform: scale(1.08); }
        100% { transform: scale(0.97); }
      }
      @keyframes memSparkRing {
        0% { transform: scale(0.75); opacity: 0.95; }
        100% { transform: scale(1.22); opacity: 0; }
      }
      .mem-shake {
        animation: memShake 0.32s ease-in-out;
      }
      .mem-matched-pop {
        animation: memMatchPulse 0.4s ease-out forwards;
      }
      .mem-spark-ring {
        animation: memSparkRing 0.42s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
    `}</style>
  );
}
