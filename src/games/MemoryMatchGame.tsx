import { useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';

interface MemoryMatchConfig {
  seed: number;
  pairs: number;
}

interface Props {
  config: MemoryMatchConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

const CARD_ICONS = [
  '🦊', '🐼', '🦁', '🐸', '🐙', '🦄', '🐳', '🦉', '🐝', '🦋',
  '🍎', '🍉', '🍒', '🍇', '🍋', '💎', '🚀', '⚡', '🔥', '🌟',
  '🎯', '🎮', '🎵', '👑', '🌈', '❄️', '🍀', '🍄', '⚽', '🏆',
];

/** So cot hop ly de bang the gan vuong, tranh hang cuoi qua le. */
function columnsFor(pairs: number): number {
  if (pairs <= 6) return 4;
  if (pairs <= 10) return 5;
  if (pairs <= 15) return 6;
  if (pairs <= 20) return 8;
  return 10;
}

export function MemoryMatchGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const pairs = Math.max(6, Math.min(30, Math.floor(Number(config.pairs) || 14)));

  // Cung seed => cung bo bai cho moi nguoi choi trong phong.
  const deck = useMemo(() => {
    const rng = createRng(config.seed);
    const cards: number[] = [];
    for (let i = 0; i < pairs; i++) cards.push(i, i);
    return rng.shuffle(cards);
  }, [config.seed, pairs]);

  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(() => new Set());
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);

  const finishedRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);

  // Doi van / doi bo bai thi reset toan bo trang thai.
  useEffect(() => {
    setFlipped([]);
    setMatched(new Set());
    setLocked(false);
    setMoves(0);
    finishedRef.current = false;
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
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
    if (disabled || locked || matched.has(idx) || flipped.includes(idx)) return;

    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length < 2) return;

    const [a, b] = next;
    setMoves((m) => m + 1);

    if (deck[a] === deck[b]) {
      setMatched((prev) => new Set([...prev, a, b]));
      setFlipped([]);
      return;
    }

    setLocked(true);
    timeoutRef.current = window.setTimeout(() => {
      setFlipped([]);
      setLocked(false);
      timeoutRef.current = null;
    }, 700);
  }

  const cols = columnsFor(pairs);
  const done = matchedPairs === pairs;
  const mistakes = Math.max(0, moves - matchedPairs);

  return (
    <div className="flex flex-col items-center gap-3.5 p-2 sm:p-5 select-none">
      {/* Thanh thong tin */}
      <div className="w-full max-w-[640px] flex flex-wrap items-center justify-between gap-2 text-xs rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 shadow-lg">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 font-semibold text-slate-200">
            Cặp:{' '}
            <strong className="font-mono text-emerald-300">
              {matchedPairs}/{pairs}
            </strong>
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-slate-300">
            Lượt: {moves}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-rose-300">
            Sai: {mistakes}
          </span>
        </div>
        <span className="font-mono text-cyan-300 font-bold">Điểm: {matchedPairs}</span>
      </div>

      {/* Bang the */}
      <div
        className="grid gap-1.5 sm:gap-2 w-full max-w-[640px]"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {deck.map((cardKind, idx) => {
          const isOpen = flipped.includes(idx) || matched.has(idx);
          const isDone = matched.has(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled || isDone}
              onClick={() => handleFlip(idx)}
              aria-label={isOpen ? `Thẻ ${CARD_ICONS[cardKind % CARD_ICONS.length]}` : 'Thẻ chưa lật'}
              className={`aspect-square rounded-xl sm:rounded-2xl border flex items-center justify-center text-2xl sm:text-3xl transition-all duration-200 cursor-pointer ${
                isDone
                  ? 'bg-emerald-500/20 border-emerald-400/50 scale-95 opacity-80'
                  : isOpen
                    ? 'bg-indigo-500/25 border-indigo-400 shadow-[0_0_18px_rgba(99,102,241,0.35)]'
                    : 'bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700/80 hover:border-cyan-400/60 hover:from-slate-700'
              }`}
            >
              {isOpen ? (
                <span>{CARD_ICONS[cardKind % CARD_ICONS.length]}</span>
              ) : (
                <HelpCircle className="w-5 h-5 sm:w-6 sm:h-6 text-slate-600" />
              )}
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-400 text-center max-w-md">
        Lật 2 thẻ mỗi lượt. Ghép đúng cặp hình giống nhau để ghi điểm; ghép hết toàn bộ cặp để hoàn thành.
      </p>

      {done && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Hoàn thành tất cả {pairs} cặp hình!
        </div>
      )}
    </div>
  );
}
