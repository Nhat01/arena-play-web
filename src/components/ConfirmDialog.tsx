import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, HelpCircle, ShieldAlert, X } from 'lucide-react';

export type ConfirmTone = 'danger' | 'warning' | 'default';

export interface ConfirmOptions {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
}

interface ConfirmDialogProps extends ConfirmOptions {
  onConfirm: () => void;
  onCancel: () => void;
}

const TONES: Record<
  ConfirmTone,
  {
    icon: ReactNode;
    ring: string;
    iconWrap: string;
    confirmBtn: string;
  }
> = {
  danger: {
    icon: <ShieldAlert className="w-6 h-6" />,
    ring: 'border-rose-500/40',
    iconWrap: 'bg-rose-500/15 border-rose-400/40 text-rose-300',
    confirmBtn: 'bg-rose-600 hover:bg-rose-500 text-white',
  },
  warning: {
    icon: <AlertTriangle className="w-6 h-6" />,
    ring: 'border-amber-500/40',
    iconWrap: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
    confirmBtn: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
  },
  default: {
    icon: <HelpCircle className="w-6 h-6" />,
    ring: 'border-indigo-500/40',
    iconWrap: 'bg-indigo-500/15 border-indigo-400/40 text-indigo-300',
    confirmBtn: 'bg-indigo-600 hover:bg-indigo-500 text-white',
  },
};

function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  tone = 'default',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const style = TONES[tone] ?? TONES.default;

  // Giữ callback trong ref để effect chỉ chạy 1 lần, tránh cướp focus mỗi khi
  // component cha re-render (dashboard cập nhật snapshot liên tục).
  const onConfirmRef = useRef(onConfirm);
  const onCancelRef = useRef(onCancel);
  onConfirmRef.current = onConfirm;
  onCancelRef.current = onCancel;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancelRef.current();
      } else if (e.key === 'Enter' && tone !== 'danger') {
        e.preventDefault();
        onConfirmRef.current();
      }
    };
    window.addEventListener('keydown', onKey);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Thao tác nguy hiểm mặc định focus "Hủy" để tránh bấm nhầm.
    (tone === 'danger' ? cancelRef : confirmRef).current?.focus();

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [tone]);

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={`relative w-full max-w-md rounded-3xl border ${style.ring} bg-gradient-to-b from-[#111a2e] to-[#0b1120] p-5 sm:p-6 shadow-2xl animate-pop`}
      >
        <button
          type="button"
          onClick={onCancel}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          aria-label="Đóng"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-8">
          <div
            className={`shrink-0 w-11 h-11 rounded-2xl border flex items-center justify-center ${style.iconWrap}`}
          >
            {style.icon}
          </div>
          <div className="min-w-0 space-y-1.5">
            <h2 id={titleId} className="text-base sm:text-lg font-extrabold text-white leading-snug">
              {title}
            </h2>
            {description && (
              <div id={descId} className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {description}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-200 transition cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${style.confirmBtn}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Hộp thoại xác nhận dạng promise, luôn render ở giữa màn hình qua portal
 * (không bị lệch khi tổ tiên có transform/animation).
 *
 * const { confirm, confirmDialog } = useConfirm();
 * if (await confirm({ title: '...', tone: 'danger' })) { ... }
 */
export function useConfirm() {
  const [state, setState] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => {
    // Nếu đang có hộp thoại khác, coi như người dùng hủy hộp thoại cũ.
    resolverRef.current?.(false);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setState(options);
    });
  }, []);

  const close = useCallback((value: boolean) => {
    resolverRef.current?.(value);
    resolverRef.current = null;
    setState(null);
  }, []);

  const confirmDialog = state ? (
    <ConfirmDialog
      {...state}
      onConfirm={() => close(true)}
      onCancel={() => close(false)}
    />
  ) : null;

  return { confirm, confirmDialog };
}
