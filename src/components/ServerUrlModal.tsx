import { Server } from 'lucide-react';

interface ServerUrlModalProps {
  serverUrlInput: string;
  onChangeServerUrl: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}

/** Hộp thoại đổi địa chỉ backend server. */
export function ServerUrlModal({
  serverUrlInput,
  onChangeServerUrl,
  onClose,
  onSave,
}: ServerUrlModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-card rounded-3xl p-6 max-w-md w-full space-y-4 animate-pop">
        <div className="flex items-center gap-2 text-base font-bold text-white">
          <Server className="w-5 h-5 text-cyan-400" /> Địa chỉ Backend Server
        </div>
        <p className="text-xs text-slate-400">
          Mặc định kết nối trực tiếp tới máy chủ tích hợp (<code className="text-cyan-300">same-origin</code>) hoặc{' '}
          <code className="text-cyan-300">VITE_SERVER_URL</code>. Bạn có thể đổi sang URL backend khác nếu cần.
        </p>
        <input
          type="url"
          value={serverUrlInput}
          onChange={(e) => onChangeServerUrl(e.target.value)}
          placeholder={typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white font-mono"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer"
          >
            Lưu & kết nối lại
          </button>
        </div>
      </div>
    </div>
  );
}
