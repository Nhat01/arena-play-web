import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { CARD_ICONS } from './memorymatch/icons';
import { computeMemoryAvailableHeight, GAP, layoutFor } from './memorymatch/layout';
import { MemoryCard } from './memorymatch/MemoryCard';
import { MemoryHud } from './memorymatch/MemoryHud';
import { MemoryMatchStyles } from './memorymatch/MemoryMatchStyles';
import type { MemoryMatchGameProps } from './memorymatch/types';

export function MemoryMatchGame({ config, disabled, onScoreChange, onFinish }: MemoryMatchGameProps) {
  const pairs = Math.max(6, Math.min(30, Math.floor(Number(config.pairs) || 14)));
  // Đo khung chứa để chọn lưới cho thẻ to nhất (xoay màn hình / đổi kích thước sẽ tự chọn lại)
  const wrapRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState({ w: 640, h: 560 });
  useEffect(() => {
    const update = () => {
      const el = wrapRef.current;
      let w = 640;
      if (el) {
        // bề rộng dùng được = bề rộng khung trừ padding hai bên
        const cs = window.getComputedStyle(el);
        w = Math.round(
          el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0),
        );
      }
      // làm tròn chiều cao theo bậc 20px để vừa trọn khung nhìn mobile không cần cuộn
      const h = computeMemoryAvailableHeight(window.innerHeight);
      setAvail((prev) => (Math.abs(prev.w - w) < 2 && prev.h === h ? prev : { w, h }));
    };
    update();
    const ro =
      typeof ResizeObserver !== 'undefined' && wrapRef.current ? new ResizeObserver(update) : null;
    if (ro && wrapRef.current) ro.observe(wrapRef.current);
    window.addEventListener('resize', update);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const { cols, rows, full, cell } = useMemo(
    () => layoutFor(pairs, config.cols, avail),
    [pairs, config.cols, avail],
  );

  const deck = useMemo(() => {
    const rng = createRng(config.seed);
    const cards: number[] = [];
    for (let i = 0; i < pairs; i++) cards.push(i, i);
    return rng.shuffle(cards);
  }, [config.seed, pairs]);

  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(() => new Set());
  const [wrongPair, setWrongPair] = useState<[number, number] | null>(null);
  const [justMatched, setJustMatched] = useState<Set<number>>(() => new Set());
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [dealSeq, setDealSeq] = useState(1);

  const finishedRef = useRef(false);
  const flipTimerRef = useRef<number | null>(null);
  const matchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setFlipped([]);
    setMatched(new Set());
    setWrongPair(null);
    setJustMatched(new Set());
    setLocked(false);
    setMoves(0);
    setStreak(0);
    setDealSeq((s) => s + 1);
    finishedRef.current = false;

    return () => {
      if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
      if (matchTimerRef.current !== null) window.clearTimeout(matchTimerRef.current);
      flipTimerRef.current = null;
      matchTimerRef.current = null;
    };
  }, [deck]);

  const matchedPairs = matched.size / 2;

  useEffect(() => {
    onScoreChange(matchedPairs, matchedPairs / pairs);
  }, [matchedPairs, pairs, onScoreChange]);

  useEffect(() => {
    if (matchedPairs < pairs || disabled || finishedRef.current) return;
    finishedRef.current = true;
    onFinish({ score: pairs });
  }, [matchedPairs, pairs, disabled, onFinish]);

  function handleFlip(idx: number) {
    if (disabled || matched.has(idx)) return;

    let current = flipped;

    if (locked) {
      // Cặp sai vẫn đang hiện. Bấm lại đúng 1 trong 2 thẻ sai thì bỏ qua;
      // bấm thẻ khác thì úp ngay cặp sai và xử lý luôn cú bấm này (không bắt người chơi chờ).
      if (wrongPair && (wrongPair[0] === idx || wrongPair[1] === idx)) return;
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
        flipTimerRef.current = null;
      }
      setWrongPair(null);
      setLocked(false);
      current = [];
    }

    if (current.includes(idx)) return;

    const next = [...current, idx];
    setFlipped(next);
    if (next.length < 2) return;

    const [a, b] = next;
    setMoves((m) => m + 1);

    if (deck[a] === deck[b]) {
      setMatched((prev) => new Set([...prev, a, b]));
      setJustMatched(new Set([a, b]));
      setStreak((s) => s + 1);
      setFlipped([]);

      if (matchTimerRef.current !== null) window.clearTimeout(matchTimerRef.current);
      matchTimerRef.current = window.setTimeout(() => {
        setJustMatched(new Set());
        matchTimerRef.current = null;
      }, 450);
      return;
    }

    setStreak(0);
    setWrongPair([a, b]);
    setLocked(true);

    flipTimerRef.current = window.setTimeout(() => {
      setWrongPair(null);
      setFlipped([]);
      setLocked(false);
      flipTimerRef.current = null;
    }, 620);
  }

  // Callback ổn định để MemoryCard (memo) không render lại mỗi lần state đổi
  const flipRef = useRef(handleFlip);
  flipRef.current = handleFlip;
  const onFlip = useCallback((idx: number) => flipRef.current(idx), []);

  const done = matchedPairs === pairs;
  const mistakes = Math.max(0, moves - matchedPairs);

  // Bề rộng bảng đúng bằng cols thẻ vuông + khoảng cách (thẻ to nhất vừa khung)
  const boardWidth = cols * cell + GAP * (cols - 1);

  return (
    <div
      ref={wrapRef}
      data-testid="memorymatch-game"
      className="w-full flex flex-col items-center gap-2 sm:gap-3.5 p-1.5 sm:p-5 select-none"
    >
      <MemoryMatchStyles />

      <div className="w-full flex flex-col items-center gap-2 sm:gap-3.5" style={{ maxWidth: Math.max(boardWidth, 300) }}>
        <MemoryHud
          matchedPairs={matchedPairs}
          pairs={pairs}
          moves={moves}
          mistakes={mistakes}
          cols={cols}
          rows={rows}
          streak={streak}
        />

        {/* Bảng thẻ: hình chữ nhật cols × rows */}
        <div
          data-testid="memorymatch-board"
          className="grid w-full"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: GAP,
            maxWidth: boardWidth,
          }}
        >
          {deck.map((cardKind, idx) => (
            <MemoryCard
              key={idx}
              idx={idx}
              cardKind={cardKind}
              icon={CARD_ICONS[cardKind % CARD_ICONS.length]}
              dealSeq={dealSeq}
              dealDelayMs={Math.min(idx * 14, 320)}
              isOpen={flipped.includes(idx) || matched.has(idx)}
              isDone={matched.has(idx)}
              isWrong={wrongPair !== null && (wrongPair[0] === idx || wrongPair[1] === idx)}
              isFresh={justMatched.has(idx)}
              disabled={disabled}
              onFlip={onFlip}
            />
          ))}
        </div>

        <p className="text-[11px] text-slate-400 text-center max-w-md leading-tight">
          <span className="sm:hidden">
            Lật 2 thẻ giống nhau để ghép cặp{!full ? ' (hàng cuối khuyết thẻ)' : ''}
          </span>
          <span className="hidden sm:inline">
            Lật 2 thẻ mỗi lượt. Ghép đúng cặp hình giống nhau để ghi điểm; ghép hết toàn bộ cặp để hoàn thành.
            {!full && ' (Số cặp này không tạo được hình chữ nhật đầy đủ nên hàng cuối bị thiếu thẻ.)'}
          </span>
        </p>

        {done && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
            <Sparkles className="w-4 h-4" /> Hoàn thành tất cả {pairs} cặp hình!
          </div>
        )}
      </div>
    </div>
  );
}
