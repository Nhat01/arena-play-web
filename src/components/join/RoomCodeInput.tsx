import type {
  ClipboardEvent as ReactClipboardEvent,
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  RefObject,
} from 'react';
import { ArrowRight } from 'lucide-react';

interface RoomCodeInputProps {
  digits: string[];
  boxRefs: RefObject<Array<HTMLInputElement | null>>;
  codeInput: string;
  connected: boolean;
  checking: boolean;
  onSubmit: (e: FormEvent) => void;
  onDigitChange: (idx: number, value: string) => void;
  onDigitKeyDown: (idx: number, e: ReactKeyboardEvent<HTMLInputElement>) => void;
  onPaste: (e: ReactClipboardEvent<HTMLInputElement>) => void;
  onClear: () => void;
}

/** Ô nhập mã phòng 6 chữ số với auto-focus và dán nhanh. */
export function RoomCodeInput({
  digits,
  boxRefs,
  codeInput,
  connected,
  checking,
  onSubmit,
  onDigitChange,
  onDigitKeyDown,
  onPaste,
  onClear,
}: RoomCodeInputProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Nhập mã phòng thi đấu</h2>
        <p className="text-sm text-slate-400 mt-1">Nhập mã phòng gồm 6 chữ số do Host cung cấp.</p>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Mã phòng (6 số)
          </label>
          {codeInput.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Xóa hết
            </button>
          )}
        </div>

        <div className="grid grid-cols-6 gap-2 sm:gap-3">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                boxRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus={idx === 0}
              value={digit}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => onDigitChange(idx, e.target.value)}
              onKeyDown={(e) => onDigitKeyDown(idx, e)}
              onPaste={onPaste}
              aria-label={`Số thứ ${idx + 1} của mã phòng`}
              className={`h-14 sm:h-16 w-full rounded-2xl bg-slate-900/90 border-2 text-center font-mono text-2xl sm:text-3xl font-extrabold text-white outline-none transition ${
                digit
                  ? 'border-indigo-500/80 shadow-[0_0_20px_rgba(99,102,241,0.18)]'
                  : 'border-slate-700/80 focus:border-cyan-400'
              }`}
            />
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={!connected || checking || codeInput.length < 6}
        className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
      >
        {checking ? 'Đang kiểm tra...' : 'Kiểm tra mã phòng'}
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
}
