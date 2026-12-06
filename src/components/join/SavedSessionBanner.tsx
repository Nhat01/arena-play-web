import { RefreshCw } from 'lucide-react';
import type { SavedPlayerSession } from '../../lib/socket';

interface SavedSessionBannerProps {
  savedSession: SavedPlayerSession;
  connected: boolean;
  joining: boolean;
  onResume: () => void;
  onDismiss: () => void;
}

/** Thẻ nhắc vào lại phiên phòng đang lưu. */
export function SavedSessionBanner({ savedSession, connected, joining, onResume, onDismiss }: SavedSessionBannerProps) {
  return (
    <div className="glass-card rounded-2xl p-4 border-emerald-500/30 bg-emerald-950/20 flex items-center justify-between gap-4 animate-pop">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">Phiên phòng đang lưu</div>
        <div className="text-sm text-white font-semibold truncate mt-0.5">
          Phòng <span className="font-mono text-emerald-300">{savedSession.code}</span>
          {savedSession.name ? ` · ${savedSession.name}` : ''}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onDismiss}
          className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
        >
          Bỏ
        </button>
        <button
          type="button"
          disabled={!connected || joining}
          onClick={onResume}
          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${joining ? 'animate-spin' : ''}`} />
          Vào lại ngay
        </button>
      </div>
    </div>
  );
}
