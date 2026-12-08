interface TileArtProps {
  kind: number;
  className?: string;
}

/** Bộ 18 biểu tượng vector sắc nét đồng nhất mọi nền tảng cho Triple Tile. */
export function TileArt({ kind, className = 'w-[72%] h-[72%]' }: TileArtProps) {
  switch (kind % 18) {
    case 0: // Dâu tây
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M17 13c2-4 5-6 7-6s5 2 7 6c-3 2-11 2-14 0z" fill="#16a34a" />
          <path
            d="M24 12c9 0 14 5 13 13-1 8-7 16-13 17-6-1-12-9-13-17-1-8 4-13 13-13z"
            fill="#ef4444"
            stroke="#991b1b"
            strokeWidth="2"
          />
          <circle cx="19" cy="21" r="1.4" fill="#fef08a" />
          <circle cx="29" cy="21" r="1.4" fill="#fef08a" />
          <circle cx="24" cy="26" r="1.4" fill="#fef08a" />
          <circle cx="20" cy="31" r="1.4" fill="#fef08a" />
          <circle cx="28" cy="31" r="1.4" fill="#fef08a" />
        </svg>
      );
    case 1: // Cam
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 11c2-5 7-6 10-4-2 4-6 5-10 4z" fill="#22c55e" />
          <circle cx="24" cy="26" r="14" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
          <path d="M16 19a9 9 0 0 1 6-4" stroke="#fed7aa" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 2: // Chanh vàng
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M11 26c0-7 6-13 13-13h2c7 0 12 6 11 13-1 7-6 12-13 12h-2c-7 0-11-5-11-12z"
            fill="#facc15"
            stroke="#a16207"
            strokeWidth="2"
          />
          <circle cx="10" cy="26" r="2.2" fill="#eab308" />
          <circle cx="38" cy="25" r="2.2" fill="#eab308" />
          <path d="M17 19c4-2 8-2 11 0" stroke="#fef9c3" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 3: // Kiwi
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="15" fill="#78350f" />
          <circle cx="24" cy="24" r="12.5" fill="#84cc16" />
          <circle cx="24" cy="24" r="5" fill="#ecfccb" />
          <g fill="#1e293b">
            <circle cx="24" cy="17" r="1.2" />
            <circle cx="29" cy="19" r="1.2" />
            <circle cx="31" cy="24" r="1.2" />
            <circle cx="29" cy="29" r="1.2" />
            <circle cx="24" cy="31" r="1.2" />
            <circle cx="19" cy="29" r="1.2" />
            <circle cx="17" cy="24" r="1.2" />
            <circle cx="19" cy="19" r="1.2" />
          </g>
        </svg>
      );
    case 4: // Việt quất
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="20" cy="27" r="10" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
          <circle cx="30" cy="22" r="9" fill="#3b82f6" stroke="#1e40af" strokeWidth="2" />
          <path d="M27 14l3 2 3-2" stroke="#1e3a8a" strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="16" cy="24" r="2" fill="#93c5fd" />
        </svg>
      );
    case 5: // Nho tím
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 8v6" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
          <circle cx="18" cy="19" r="5.2" fill="#9333ea" stroke="#581c87" strokeWidth="1.5" />
          <circle cx="30" cy="19" r="5.2" fill="#a855f7" stroke="#581c87" strokeWidth="1.5" />
          <circle cx="24" cy="21" r="5.2" fill="#9333ea" stroke="#581c87" strokeWidth="1.5" />
          <circle cx="19" cy="28" r="5.2" fill="#7e22ce" stroke="#581c87" strokeWidth="1.5" />
          <circle cx="29" cy="28" r="5.2" fill="#9333ea" stroke="#581c87" strokeWidth="1.5" />
          <circle cx="24" cy="35" r="5.2" fill="#7e22ce" stroke="#581c87" strokeWidth="1.5" />
        </svg>
      );
    case 6: // Dưa hấu
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M9 19c0 10 7 18 15 18s15-8 15-18H9z" fill="#16a34a" />
          <path d="M12 19c0 8 5.5 14.5 12 14.5S36 27 36 19H12z" fill="#ef4444" />
          <circle cx="19" cy="24" r="1.3" fill="#0f172a" />
          <circle cx="24" cy="27" r="1.3" fill="#0f172a" />
          <circle cx="29" cy="24" r="1.3" fill="#0f172a" />
        </svg>
      );
    case 7: // Đào hồng
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 12c3-5 8-5 10-2-3 3-7 4-10 2z" fill="#22c55e" />
          <path
            d="M24 15c-6-4-14 0-14 9 0 9 9 15 14 16 5-1 14-7 14-16 0-9-8-13-14-9z"
            fill="#fb7185"
            stroke="#be123c"
            strokeWidth="2"
          />
          <path d="M24 16c-1 6-1 13 0 22" stroke="#fda4af" strokeWidth="2" fill="none" />
        </svg>
      );
    case 8: // Dứa (Thơm)
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M18 16l6-9 6 9-6-2z" fill="#16a34a" />
          <path d="M14 17l5-7 5 6zM34 17l-5-7-5 6z" fill="#22c55e" />
          <rect x="14" y="16" width="20" height="24" rx="10" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          <path d="M17 23l14 10M31 23L17 33" stroke="#b45309" strokeWidth="1.8" opacity="0.6" />
        </svg>
      );
    case 9: // Cherry
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M16 28c1-9 5-15 10-18M32 28c-1-8-4-14-6-18" stroke="#15803d" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <circle cx="16" cy="31" r="7" fill="#e11d48" stroke="#881337" strokeWidth="2" />
          <circle cx="32" cy="31" r="7" fill="#f43f5e" stroke="#881337" strokeWidth="2" />
          <circle cx="13.5" cy="28.5" r="1.8" fill="#fecdd3" />
          <circle cx="29.5" cy="28.5" r="1.8" fill="#fecdd3" />
        </svg>
      );
    case 10: // Dừa
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="14" fill="#78350f" />
          <circle cx="24" cy="24" r="10.5" fill="#f8fafc" />
          <circle cx="24" cy="24" r="6.5" fill="#e2e8f0" />
        </svg>
      );
    case 11: // Bơ
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M24 9c-6 0-12 11-12 20a12 12 0 0 0 24 0c0-9-6-20-12-20z"
            fill="#15803d"
          />
          <path
            d="M24 12c-4.5 0-9.5 9-9.5 17a9.5 9.5 0 0 0 19 0c0-8-5-17-9.5-17z"
            fill="#bef264"
          />
          <circle cx="24" cy="30" r="5.5" fill="#78350f" />
        </svg>
      );
    case 12: // Cà rốt
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M29 11l6-3M32 15l7 1M26 10l-1-5" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M32 16c3 3 3 7 0 10L16 39c-2 2-5-1-3-3l13-16c3-3 3-1 6-4z"
            fill="#f97316"
            stroke="#c2410c"
            strokeWidth="2"
          />
        </svg>
      );
    case 13: // Bắp ngô
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="24" cy="21" rx="8" ry="13" fill="#facc15" stroke="#a16207" strokeWidth="2" />
          <path d="M14 25c2 8 6 14 10 15-4-4-6-9-6-15z" fill="#16a34a" />
          <path d="M34 25c-2 8-6 14-10 15 4-4 6-9 6-15z" fill="#22c55e" />
        </svg>
      );
    case 14: // Nấm đỏ
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="19" y="25" width="10" height="14" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
          <path d="M10 26c0-9 6-15 14-15s14 6 14 15H10z" fill="#ef4444" stroke="#991b1b" strokeWidth="2" />
          <circle cx="19" cy="19" r="2.5" fill="#fff" />
          <circle cx="29" cy="18" r="2" fill="#fff" />
          <circle cx="24" cy="23" r="1.8" fill="#fff" />
        </svg>
      );
    case 15: // Hoa anh đào
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="24"
              cy="14"
              rx="5.5"
              ry="8"
              fill="#f472b6"
              stroke="#db2777"
              strokeWidth="1.5"
              transform={`rotate(${deg} 24 24)`}
            />
          ))}
          <circle cx="24" cy="24" r="4.5" fill="#fde047" />
        </svg>
      );
    case 16: // Kim cương
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <polygon points="15,12 33,12 40,21 24,39 8,21" fill="#06b6d4" stroke="#0e7490" strokeWidth="2" />
          <polygon points="15,12 33,12 29,21 19,21" fill="#67e8f9" />
          <polygon points="19,21 29,21 24,39" fill="#22d3ee" />
        </svg>
      );
    default: // Ngôi sao
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <polygon
            points="24,8 29,18 40,19.5 32,27 34,38 24,32.5 14,38 16,27 8,19.5 19,18"
            fill="#facc15"
            stroke="#b45309"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
