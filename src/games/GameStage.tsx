import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, ShieldCheck, AlertCircle } from 'lucide-react';
import type { MeRealtime, MeView, PublicRound, RoundLeaderboard } from '../types/game';
import { socketClient } from '../lib/socket';
import { formatServerError } from '../lib/errors';
import { RoundTimer } from '../components/ServerClock';
import { LeaderboardPanel } from '../components/LeaderboardPanel';
import { TapFastGame } from './TapFastGame';
import { JigsawGame } from './JigsawGame';
import { PikachuGame } from './PikachuGame';
import { TetrisGame } from './TetrisGame';
import { WaterSortGame } from './WaterSortGame';
import { MinesweeperGame } from './MinesweeperGame';
import { SudokuGame } from './SudokuGame';
import { MathBlitzGame } from './MathBlitzGame';
import { SokobanGame } from './SokobanGame';
import { UnblockMeGame } from './UnblockMeGame';
import { ColumnsGame } from './ColumnsGame';
import { ConnectDotsGame } from './ConnectDotsGame';
import { FlowFreeGame } from './FlowFreeGame';
import { MemoryMatchGame } from './MemoryMatchGame';
import { ColorLinesGame } from './ColorLinesGame';
import { TripleTileGame } from './TripleTileGame';
import { NutsBoltsGame } from './NutsBoltsGame';
import { SpotDiffGame } from './SpotDiffGame';
import { BubbleShooterGame } from './BubbleShooterGame';
import { PipeConnectGame } from './PipeConnectGame';
import { GenericGame } from './GenericGame';

interface Props {
  round: PublicRound;
  roundIndex: number;
  totalRounds: number;
  me: MeView;
  meLive: MeRealtime | null;
  leaderboard: RoundLeaderboard | null;
  onFinishedLocal: () => void;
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

  const lastProgressSentAt = useRef(0);
  const latestScoreRef = useRef(0);
  const latestProgressRef = useRef(0);
  const latestLinesRef = useRef<number | undefined>(undefined);
  const finishedRef = useRef(me.finished);

  useEffect(() => {
    setLocalFinished(me.finished);
    finishedRef.current = me.finished;
    if (me.finished) setSubmittedScore(me.roundScore);
  }, [me.finished, me.roundScore, round.index]);

  const sendProgress = useCallback(
    (score: number, progress: number, extra?: { lines?: number }) => {
      latestScoreRef.current = score;
      latestProgressRef.current = progress;
      if (extra?.lines !== undefined) latestLinesRef.current = extra.lines;
      if (finishedRef.current || !me.participating) return;

      const now = Date.now();
      // Bao dam >= 380ms giua cac lan gui de khong bi server bo qua (minProgressMs=300)
      if (now - lastProgressSentAt.current < 380) return;
      lastProgressSentAt.current = now;
      socketClient.socket?.emit('player:progress', {
        score,
        progress,
        ...(extra?.lines !== undefined ? { lines: extra.lines } : {}),
      });
    },
    [me.participating],
  );

  // Gui nhip tim progress moi 800ms neu co diem moi chua gui
  useEffect(() => {
    if (!me.participating || localFinished) return;
    const id = setInterval(() => {
      const now = Date.now();
      if (now - lastProgressSentAt.current >= 800 && latestScoreRef.current > 0) {
        lastProgressSentAt.current = now;
        socketClient.socket?.emit('player:progress', {
          score: latestScoreRef.current,
          progress: latestProgressRef.current,
          ...(latestLinesRef.current !== undefined ? { lines: latestLinesRef.current } : {}),
        });
      }
    }, 800);
    return () => clearInterval(id);
  }, [me.participating, localFinished]);

  const handleFinish = useCallback(
    async (payload: { score: number; lines?: number; failed?: boolean }) => {
      if (finishedRef.current || !me.participating) return;
      finishedRef.current = true;
      setLocalFinished(true);
      setSubmitError(null);
      const res = await socketClient.emitAck<{ ok: boolean; error?: string; score?: number }>('player:finish', payload);
      if (!res.ok) {
        if (res.error !== 'already_finished') {
          setSubmitError(formatServerError(res.error));
        }
      } else {
        setSubmittedScore(res.score ?? payload.score);
      }
      onFinishedLocal();
    },
    [me.participating, onFinishedLocal],
  );

  // Tu dong nop bai ngay khi het gio theo dong ho server
  useEffect(() => {
    if (!me.participating || localFinished) return;
    const check = () => {
      if (finishedRef.current) return;
      if (socketClient.serverNow() >= round.endAt - 200) {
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
      return (
        <div className="py-16 px-6 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-purple-500/15 border border-purple-500/30 text-purple-300 flex items-center justify-center mx-auto">
            <Eye className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-bold text-white">Chế độ Khán giả</h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {me.status === 'eliminated'
              ? 'Bạn đã bị loại ở vòng trước. Hãy theo dõi diễn biến bảng xếp hạng trực tiếp bên cạnh!'
              : 'Bạn vào phòng khi vòng đang diễn ra. Bạn sẽ chính thức thi đấu từ vòng tiếp theo.'}
          </p>
        </div>
      );
    }

    const cfg = round.config as Record<string, unknown>;
    const roundKey = `${round.index}-${round.startAt}-${String(cfg.seed ?? '')}`;
    switch (round.game) {
      case 'tapfast':
        return <TapFastGame key={roundKey} disabled={disabled} onScoreChange={sendProgress} onFinish={handleFinish} />;
      case 'jigsaw':
        return (
          <JigsawGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof JigsawGame>[0]['config']}
            startAt={round.startAt}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'pikachu':
        return (
          <PikachuGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof PikachuGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'tetris':
        return (
          <TetrisGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof TetrisGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'watersort':
        return (
          <WaterSortGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof WaterSortGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'minesweeper':
        return (
          <MinesweeperGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof MinesweeperGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'sudoku':
        return (
          <SudokuGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof SudokuGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'mathblitz':
        return (
          <MathBlitzGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof MathBlitzGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'sokoban':
        return (
          <SokobanGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof SokobanGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'unblockme':
        return (
          <UnblockMeGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof UnblockMeGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'columns':
        return (
          <ColumnsGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof ColumnsGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'connectdots':
        return (
          <ConnectDotsGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof ConnectDotsGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'flowfree':
        return (
          <FlowFreeGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof FlowFreeGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'memorymatch':
        return (
          <MemoryMatchGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof MemoryMatchGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'colorlines':
        return (
          <ColorLinesGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof ColorLinesGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'tripletile':
        return (
          <TripleTileGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof TripleTileGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'nutsbolts':
        return (
          <NutsBoltsGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof NutsBoltsGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'spotdiff':
        return (
          <SpotDiffGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof SpotDiffGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'bubbleshooter':
        return (
          <BubbleShooterGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof BubbleShooterGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'pipeconnect':
        return (
          <PipeConnectGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof PipeConnectGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      case 'generic':
        return (
          <GenericGame
            key={roundKey}
            config={cfg as unknown as Parameters<typeof GenericGame>[0]['config']}
            disabled={disabled}
            onScoreChange={sendProgress}
            onFinish={handleFinish}
          />
        );
      default:
        return <div className="p-8 text-center text-slate-400">Plugin game "{round.game}" chưa có giao diện.</div>;
    }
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
      {/* Compact Mobile Round + Timer Bar (an tren Desktop vi da nam ben phai) */}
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
        <div className="lg:col-span-9">
          <div className="glass-card rounded-2xl sm:rounded-3xl overflow-hidden relative min-h-[380px] sm:min-h-[500px] game-surface">
            {renderGame()}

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
