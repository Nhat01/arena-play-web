import { useEffect, useRef } from 'react';

type HotkeyHandler = () => void;

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/**
 * Gắn phím tắt cho một game.
 *
 * Khóa dùng `KeyboardEvent.code` (vd: 'KeyR', 'Escape', 'Space', 'Digit1') và cũng
 * chấp nhận `KeyboardEvent.key` để dễ viết các phím đặc biệt. Hook tự bỏ qua khi:
 * - người chơi đang gõ trong input/textarea/select/contentEditable,
 * - phím được giữ lặp lại (tránh reset liên tục),
 * - có phím modifier (Ctrl/Alt/Meta),
 * - sự kiện đã được handler khác xử lý.
 */
export function useGameHotkeys(
  hotkeys: Record<string, HotkeyHandler>,
  enabled = true,
): void {
  const handlersRef = useRef(hotkeys);
  handlersRef.current = hotkeys;

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (isTypingTarget(event.target)) return;

      const handler = handlersRef.current[event.code] ?? handlersRef.current[event.key];
      if (!handler) return;

      event.preventDefault();
      handler();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
