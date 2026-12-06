import type {
  ClipboardEvent,
  FormEvent,
  KeyboardEvent,
  RefObject,
} from 'react';
import type { SavedRefreshAuth } from '../../lib/socket';
import type { RoomCheckResult } from '../../types/game';
import { RoomCodeInput } from './RoomCodeInput';
import { RoomConfirm } from './RoomConfirm';

interface LoggedInPanelProps {
  refreshAuth: SavedRefreshAuth;
  onLogout: () => void;
  checkedRoom: RoomCheckResult | null;
  digits: string[];
  boxRefs: RefObject<Array<HTMLInputElement | null>>;
  codeInput: string;
  connected: boolean;
  checking: boolean;
  onCheckCode: (e: FormEvent) => void;
  onDigitChange: (idx: number, value: string) => void;
  onDigitKeyDown: (idx: number, e: KeyboardEvent<HTMLInputElement>) => void;
  onPaste: (e: ClipboardEvent<HTMLInputElement>) => void;
  onClearCode: () => void;
  displayName: string;
  onDisplayNameChange: (value: string) => void;
  joining: boolean;
  onChangeCode: () => void;
  onJoin: () => void;
}

/** Khu vực sau khi đã đăng nhập: hồ sơ tài khoản + nhập/xác nhận mã phòng. */
export function LoggedInPanel({
  refreshAuth,
  onLogout,
  checkedRoom,
  digits,
  boxRefs,
  codeInput,
  connected,
  checking,
  onCheckCode,
  onDigitChange,
  onDigitKeyDown,
  onPaste,
  onClearCode,
  displayName,
  onDisplayNameChange,
  joining,
  onChangeCode,
  onJoin,
}: LoggedInPanelProps) {
  return (
    <div className="space-y-5 animate-pop">
      <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            Đã đăng nhập ({refreshAuth.provider === 'google' ? 'Google' : 'Nhanh'})
          </div>
          <div className="text-sm font-bold text-white truncate">{refreshAuth.name}</div>
          {refreshAuth.email && <div className="text-xs text-slate-400 truncate">{refreshAuth.email}</div>}
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900/80 hover:bg-rose-500/20 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-rose-200 cursor-pointer shrink-0"
        >
          Đăng xuất
        </button>
      </div>

      {!checkedRoom ? (
        <RoomCodeInput
          digits={digits}
          boxRefs={boxRefs}
          codeInput={codeInput}
          connected={connected}
          checking={checking}
          onSubmit={onCheckCode}
          onDigitChange={onDigitChange}
          onDigitKeyDown={onDigitKeyDown}
          onPaste={onPaste}
          onClear={onClearCode}
        />
      ) : (
        <RoomConfirm
          room={checkedRoom}
          displayName={displayName}
          connected={connected}
          joining={joining}
          onDisplayNameChange={onDisplayNameChange}
          onChangeCode={onChangeCode}
          onJoin={onJoin}
        />
      )}
    </div>
  );
}
