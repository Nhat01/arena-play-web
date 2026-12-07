import { useState } from 'react';
import { getAvatarColorClass, getInitialChar } from '../utils/lobby';

interface PlayerAvatarProps {
  name: string;
  src?: string | null;
  className?: string;
  textClassName?: string;
}

/**
 * Ảnh đại diện người chơi. Tự quay về chữ cái đầu nếu không có URL
 * hoặc URL bị lỗi (ví dụ ảnh Google hết hạn).
 */
export function PlayerAvatar({ name, src, className = '', textClassName = '' }: PlayerAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && src !== failedSrc) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
        className={`${className} object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${className} ${getAvatarColorClass(name)} flex items-center justify-center font-extrabold ${textClassName}`}
    >
      {getInitialChar(name)}
    </span>
  );
}
