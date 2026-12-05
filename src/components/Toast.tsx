import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

type Listener = (items: ToastItem[]) => void;

let nextId = 1;
let items: ToastItem[] = [];
const listeners = new Set<Listener>();

function emit() {
  for (const fn of listeners) fn(items);
}

function push(kind: ToastKind, message: string, durationMs = 3500) {
  const id = nextId++;
  items = [...items.slice(-4), { id, kind, message }];
  emit();
  window.setTimeout(() => {
    dismissToast(id);
  }, durationMs);
}

export function dismissToast(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  success: (msg: string, ms?: number) => push('success', msg, ms),
  error: (msg: string, ms?: number) => push('error', msg, ms ?? 4500),
  info: (msg: string, ms?: number) => push('info', msg, ms),
};

export function ToastContainer() {
  const [list, setList] = useState<ToastItem[]>(items);

  useEffect(() => {
    listeners.add(setList);
    return () => {
      listeners.delete(setList);
    };
  }, []);

  if (list.length === 0) return null;

  return (
    <div className="fixed top-16 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {list.map((t) => {
        const style =
          t.kind === 'success'
            ? 'bg-emerald-950/95 border-emerald-500/45 text-emerald-100'
            : t.kind === 'error'
              ? 'bg-rose-950/95 border-rose-500/45 text-rose-100'
              : 'bg-slate-900/95 border-cyan-500/45 text-slate-100';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-xl flex items-start gap-2.5 text-xs sm:text-sm animate-pop ${style}`}
          >
            {t.kind === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : t.kind === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            )}
            <span className="flex-1 font-medium leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-white cursor-pointer shrink-0"
              aria-label="Đóng thông báo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
