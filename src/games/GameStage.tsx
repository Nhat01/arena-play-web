import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react';
import type { MeRealtime, MeView, PublicRound, RoundLeaderboard } from '../types/game';
import { socketClient } from '../lib/socket';
import { formatServerError } from '../lib/errors';
import { toast } from '../components/Toast';
import { RoundTimer } from '../components/ServerClock';
import { LeaderboardPanel } from '../components/LeaderboardPanel';
import { SpectatorView } from '../components/SpectatorView';
import { GAME_COMPONENTS } from './gameRegistry';

interface Props {
  round: PublicRound;
  roundIndex: number;
  totalRounds: number;
  me: MeView;
  meLive: MeRealtime | null;
  leaderboard: RoundLeaderboard | null;
  onFinishedLocal: () => void;
}

const assetDataUrlCache = new Map<string, Promise<string | false>>();
let screenshotModule: Promise<typeof import('modern-screenshot')> | null = null;
const loadScreenshot = () => (screenshotModule ??= import('modern-screenshot'));
const MAX_FRAME_BYTES = 60 * 1024;

function canvasToFrame(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<{ buffer: ArrayBuffer; size: number } | null> {
  return new Promise((resolve) => {
    const fromBlob = (blob: Blob | null) => {
      if (!blob) {
        resolve(null);
        return;
      }
      blob
        .arrayBuffer()
        .then((buffer) => resolve({ buffer, size: buffer.byteLength }))
        .catch(() => resolve(null));
    };
    canvas.toBlob((blob) => {
      // WebP nho hon JPEG dang ke; neu trinh duyet khong ho tro thi quay ve JPEG.
      if (blob && blob.type === 'image/webp') {
        fromBlob(blob);
        return;
      }
      canvas.toBlob(fromBlob, 'image/jpeg', quality);
    }, 'image/webp', quality);
  });
}

async function encodeFrame(canvas: HTMLCanvasElement) {
  let frame = await canvasToFrame(canvas, 0.62);
  if (frame && frame.size > 42_000) frame = await canvasToFrame(canvas, 0.45);
  if (frame && frame.size > 52_000) frame = await canvasToFrame(canvas, 0.32);
  return frame && frame.size <= MAX_FRAME_BYTES ? frame : null;
}

function frameHash(buffer: ArrayBuffer): number {
  const bytes = new Uint8Array(buffer);
  let hash = 2166136261;
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const CAPTURE_STYLE_PROPERTIES = [
  'box-sizing',
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'z-index',
  'width',
  'height',
  'min-width',
  'min-height',
  'max-width',
  'max-height',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'overflow',
  'overflow-x',
  'overflow-y',
  'flex-direction',
  'flex-wrap',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'align-items',
  'justify-content',
  'gap',
  'row-gap',
  'column-gap',
  'grid-template-columns',
  'grid-template-rows',
  'grid-column',
  'grid-row',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-radius',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'background-color',
  'background-image',
  'background-size',
  'background-position',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'text-align',
  'white-space',
  'letter-spacing',
  'aspect-ratio',
  'place-items',
  'justify-items',
  'align-content',
  'align-self',
  'justify-self',
  'opacity',
  'visibility',
  'transform',
  'object-fit',
  'fill',
  'stroke',
  'stroke-width',
  'clip-path',
];

function fetchCachedGameAsset(url: string): Promise<string | false> {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
    return Promise.resolve(false);
  }
  const existing = assetDataUrlCache.get(url);
  if (existing) return existing;

  const task = (async (): Promise<string | false> => {
    try {
      const parsed = new URL(url, window.location.origin);
      if (parsed.origin !== window.location.origin) {
        return false;
      }
      const res = await fetch(parsed.href, { cache: 'force-cache' });
      if (!res.ok) return false;
      const blob = await res.blob();
      return await new Promise<string | false>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : false);
        reader.onerror = () => resolve(false);
        reader.readAsDataURL(blob);
      });
    } catch {
      return false;
    }
  })();

  assetDataUrlCache.set(url, task);
  return task;
}

export function GameStage({
  round,
  roundIndex,
  totalRounds,
  me,
  meLive,
  leaderboard,
  onFinishedLocal,
}: Props) {
  const [localFinished, setLocalFinished] = useState(me.finished);
  const [submittedScore, setSubmittedScore] = useState<number | null>(me.finished ? me.roundScore : null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [watcherCount, setWatcherCount] = useState(() => socketClient.spectateDemandWatchers);

  const lastProgressSentAt = useRef(0);
  const latestScoreRef = useRef(0);
  const latestProgressRef = useRef(0);
  const latestLinesRef = useRef<number | undefined>(undefined);
  const hasPendingProgressRef = useRef(false);
  const finishedRef = useRef(me.finished);
  const submittingRef = useRef(false);
  const boardCaptureRef = useRef<HTMLDivElement>(null);
  const capturingFrameRef = useRef(false);
  const lastFrameHashRef = useRef(0);
  const lastFrameSizeRef = useRef(0);

  useEffect(() => {
    latestScoreRef.current = me.finished ? me.roundScore : 0;
    latestProgressRef.current = 0;
    latestLinesRef.current = undefined;
    hasPendingProgressRef.current = false;
    lastProgressSentAt.current = 0;
  }, [round.index, round.startAt, me.finished, me.roundScore]);

  useEffect(() => {
    setLocalFinished(me.finished);
    finishedRef.current = me.finished;
    if (me.finished) setSubmittedScore(me.roundScore);
  }, [me.finished, me.roundScore, round.index]);

  // Nhan yeu cau stream man hinh khi co khan gia dang theo doi minh
  useEffect(() => {
    if (me.canStreamLive !== true) return;
    setWatcherCount(socketClient.spectateDemandWatchers);
    const socket = socketClient.socket;
    if (!socket) return;
    const onDemand = (payload: { active?: boolean; watchers?: number }) => {
      setWatcherCount(payload?.active ? Math.max(1, Number(payload.watchers) || 1) : 0);
    };
    socket.on('spectate:demand', onDemand);
    return () => {
      socket.off('spectate:demand', onDemand);
    };
  }, [round.index, me.canStreamLive]);

  // Chi chup & gui man hinh khi co khan gia. Toi uu bang thong:
  // - chi gui khi khung hinh thay doi (game dung yen thi khong ton gi)
  // - WebP + frame nhi phan (khong base64), giam do phan giai/chat luong theo so nguoi xem
  // - FPS thap (khoang 1 hinh/giay) va tam dung khi tab bi an
  useEffect(() => {
    if (me.canStreamLive !== true || !me.participating || localFinished || watcherCount <= 0) return;
    let cancelled = false;
    // Cang nhieu khan gia cang giam nhe de tiet kiem bang thong server.
    const intervalMs = watcherCount >= 8 ? 1800 : watcherCount >= 3 ? 1300 : 1000;
    const scale = watcherCount >= 8 ? 0.4 : watcherCount >= 3 ? 0.46 : 0.55;
    lastFrameHashRef.current = 0;
    lastFrameSizeRef.current = 0;

    const captureAndSend = async () => {
      if (cancelled || finishedRef.current || capturingFrameRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const el = boardCaptureRef.current;
      if (!el) return;
      capturingFrameRef.current = true;
      try {
        const { domToCanvas } = await loadScreenshot();
        const canvas = await domToCanvas(el, {
          scale,
          backgroundColor: '#0b101c',
          font: false,
          fetchFn: fetchCachedGameAsset,
          includeStyleProperties: CAPTURE_STYLE_PROPERTIES,
          features: {
            fixSvgXmlDecode: false,
            copyScrollbar: false,
          },
          timeout: 2500,
        });
        const frame = await encodeFrame(canvas);
        if (!frame) return;
        const hash = frameHash(frame.buffer);
        if (hash === lastFrameHashRef.current && frame.size === lastFrameSizeRef.current) {
          return;
        }
        if (cancelled || finishedRef.current) return;
        lastFrameHashRef.current = hash;
        lastFrameSizeRef.current = frame.size;
        socketClient.socket?.emit('player:frame', { image: frame.buffer, ts: Date.now() });
      } catch {
        // Bo qua neu frame dang render do hoac trinh duyet tam ban
      } finally {
        capturingFrameRef.current = false;
      }
    };

    void captureAndSend();
    const id = setInterval(() => {
      void captureAndSend();
    }, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [me.canStreamLive, me.participating, localFinished, watcherCount, round.index]);

  const sendProgress = useCallback(
    (score: number, progress: number, extra?: { lines?: number }) => {
      latestScoreRef.current = score;
      latestProgressRef.current = progress;
      if (extra?.lines !== undefined) latestLinesRef.current = extra.lines;
      if (finishedRef.current || !me.participating) return;

      const now = Date.now();
      // Bảo đảm >= 380ms giữa các lần gửi để không bị server bỏ qua (minProgressMs=300)
      if (now - lastProgressSentAt.current < 380) {
        hasPendingProgressRef.current = true;
        return;
      }
      hasPendingProgressRef.current = false;
      lastProgressSentAt.current = now;
      socketClient.socket?.emit('player:progress', {
        score,
        progress,
        ...(extra?.lines !== undefined ? { lines: extra.lines } : {}),
      });
    },
    [me.participating],
  );

  // Gửi nốt progress bị throttle (kể cả khi score = 0 nhưng progress > 0)
  useEffect(() => {
    if (!me.participating || localFinished) return;
    const id = setInterval(() => {
      const now = Date.now();
      if (hasPendingProgressRef.current && now - lastProgressSentAt.current >= 400) {
        hasPendingProgressRef.current = false;
        lastProgressSentAt.current = now;
        socketClient.socket?.emit('player:progress', {
          score: latestScoreRef.current,
          progress: latestProgressRef.current,
          ...(latestLinesRef.current !== undefined ? { lines: latestLinesRef.current } : {}),
        });
      }
    }, 450);
    return () => clearInterval(id);
  }, [me.participating, localFinished]);

  const handleFinish = useCallback(
    async (payload: { score: number; lines?: number; failed?: boolean }) => {
      if (finishedRef.current || submittingRef.current || !me.participating) return;
      submittingRef.current = true;
      setSubmitError(null);
      const res = await socketClient.emitAck<{ ok: boolean; error?: string; score?: number }>('player:finish', payload);
      submittingRef.current = false;
      if (res.ok || res.error === 'already_finished') {
        finishedRef.current = true;
        setLocalFinished(true);
        setSubmittedScore(res.ok ? (res.score ?? payload.score) : payload.score);
        onFinishedLocal();
        return;
      }
      // Server từ chối (điểm bất thường/hết giờ...): không đánh dấu đã nộp để
      // người chơi không bị kẹt ở overlay "Đã nộp bài" trong khi vòng vẫn chạy.
      const message = formatServerError(res.error);
      setSubmitError(message);
      toast.error(message);
    },
    [me.participating, onFinishedLocal],
  );

  // Tự động nộp bài ngay khi hết giờ theo đồng hồ server
  useEffect(() => {
    if (!me.participating || localFinished) return;
    let lastAttemptAt = 0;
    const check = () => {
      if (finishedRef.current) return;
      if (socketClient.serverNow() >= round.endAt - 200) {
        // Giãn cách giữa các lần thử để không spam server/toast nếu bị từ chối.
        const now = Date.now();
        if (now - lastAttemptAt < 1500) return;
        lastAttemptAt = now;
        handleFinish({
          score: latestScoreRef.current,
          ...(latestLinesRef.current !== undefined ? { lines: latestLinesRef.current } : {}),
        });
      }
    };
    const id = setInterval(check, 200);
    return () => clearInterval(id);
  }, [me.participating, localFinished, round.endAt, handleFinish]);

  const disabled = !me.participating || localFinished;
  const status = meLive?.status ?? me.roundStatus;

  const renderGame = () => {
    if (!me.participating) {
      return <SpectatorView round={round} me={me} leaderboard={leaderboard} />;
    }

    const cfg = round.config as Record<string, unknown>;
    const roundKey = `${round.index}-${round.startAt}-${String(cfg.seed ?? '')}`;
    const GameComponent = GAME_COMPONENTS[round.game];

    if (!GameComponent) {
      return <div className="p-8 text-center text-slate-400">Plugin game "{round.game}" chưa có giao diện.</div>;
    }

    return (
      <MotionConfig reducedMotion="user">
        <GameComponent
          key={roundKey}
          config={cfg}
          startAt={round.startAt}
          disabled={disabled}
          onScoreChange={sendProgress}
          onFinish={handleFinish}
        />
      </MotionConfig>
    );
  };

  const roundRuleLabel =
    round.passMode === 'completion'
      ? round.quota
        ? `Top ${round.quota} xong sớm nhất`
        : 'Hoàn thành để qua vòng'
      : round.quota
        ? `Lấy Top ${round.quota} điểm cao`
        : 'Tích lũy điểm';

  return (
    <div className="max-w-[1440px] mx-auto px-2 sm:px-5 pt-8 sm:pt-10 pb-6 space-y-3">
      {/* Compact Mobile Round + Timer Bar (ẩn trên Desktop vì đã nằm bên phải) */}
      <div className="lg:hidden glass-card rounded-2xl px-3 py-2 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
              Vòng {roundIndex + 1}/{totalRounds}
            </span>
            {me.participating && (
              <span className="font-mono text-[11px] font-bold text-cyan-300 shrink-0">
                {meLive?.rank ?? me.rank ? `#${meLive?.rank ?? me.rank}` : '—'}/
                {meLive?.count ?? leaderboard?.count ?? round.participants}
              </span>
            )}
          </div>
          <div className="text-xs font-bold text-white truncate mt-0.5">{round.label}</div>
        </div>
        <div className="w-32 sm:w-44 shrink-0">
          <RoundTimer startAt={round.startAt} endAt={round.endAt} compact />
        </div>
      </div>

      {/* Main Focused 2-column Layout: Rộng tối đa khung game (9/12), thông tin phụ gọn bên phải (3/12) */}
      <div className="grid lg:grid-cols-12 gap-3 sm:gap-4 items-start">
        <div className="lg:col-span-9 min-w-0">
          <div className="glass-card rounded-2xl sm:rounded-3xl overflow-hidden relative min-h-[380px] sm:min-h-[500px] game-surface">
            {me.participating ? (
              <div ref={boardCaptureRef} className="w-full min-w-0 h-full">
                {renderGame()}
              </div>
            ) : (
              renderGame()
            )}

            {/* Submitted Overlay */}
            {localFinished && me.participating && (
              <div className="absolute inset-0 z-30 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6 animate-pop">
                <div className="glass-card rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-4 border-emerald-500/30">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center mx-auto">
                    {status === 'qualified' ? <ShieldCheck className="w-8 h-8" /> : <CheckCircle2 className="w-8 h-8" />}
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-extrabold text-white">
                      {status === 'qualified' ? 'Đã giữ suất đi tiếp!' : 'Đã nộp bài thi!'}
                    </h3>
                    <p className="text-sm text-slate-400">
                      Điểm vòng của bạn:{' '}
                      <strong className="font-mono text-cyan-300 text-base">
                        {submittedScore ?? meLive?.score ?? me.roundScore}
                      </strong>
                    </p>
                  </div>

                  {submitError && (
                    <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-2.5 text-xs text-rose-200 flex items-center gap-2 justify-center">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {submitError}
                    </div>
                  )}

                  <p className="text-xs text-slate-400">
                    Đang chờ các thí sinh khác hoàn thành hoặc hết thời gian vòng...
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Secondary Sidebar (Compact Round Header + Timer + Leaderboard) */}
        <div className="lg:col-span-3 space-y-3">
          <div className="hidden lg:block glass-card rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Vòng {roundIndex + 1}/{totalRounds}
              </span>
              <span className="text-[11px] text-slate-400 truncate">{roundRuleLabel}</span>
            </div>
            <h2 className="text-sm font-extrabold text-white leading-snug">{round.label}</h2>
            <RoundTimer startAt={round.startAt} endAt={round.endAt} compact />
          </div>

          <LeaderboardPanel round={round} me={me} meLive={meLive} leaderboard={leaderboard} />
        </div>
      </div>
    </div>
  );
}
