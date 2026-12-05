import { useEffect, useMemo, useState } from 'react';
import { HelpCircle, Send, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';

interface GenericConfig {
  seed: number;
  client: string;
  title?: string;
  maxScorePerSec: number;
  maxScore: number;
  completeScore: number | null;
  params?: Record<string, unknown>;
}

interface Props {
  config: GenericConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

const CARD_ICONS = [
  '🦊', '🐼', '🦁', '🐸', '🐙', '🦄', '🐳', '🦉', '🐝', '🦋',
  '🍎', '🍉', '🍒', '🍇', '🍋', '💎', '🚀', '⚡', '🔥', '🌟',
  '🎯', '🎮', '🎵', '👑', '🌈', '❄️', '🍀', '🍄', '⚽', '🏆',
];

function MemoryMatchGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const pairsRaw = Number(config.params?.pairs ?? 12);
  const pairs = Math.max(4, Math.min(30, Number.isFinite(pairsRaw) ? Math.floor(pairsRaw) : 12));
  const targetScore = config.completeScore ?? pairs * 10;

  const deck = useMemo(() => {
    const rng = createRng(config.seed);
    const cards: number[] = [];
    for (let i = 0; i < pairs; i++) {
      cards.push(i, i);
    }
    return rng.shuffle(cards);
  }, [config.seed, pairs]);

  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [locked, setLocked] = useState(false);

  const matchedPairsCount = matched.size / 2;
  const currentScore =
    matchedPairsCount === pairs
      ? targetScore
      : Math.min(config.maxScore, Math.round((matchedPairsCount / pairs) * targetScore));

  useEffect(() => {
    onScoreChange(currentScore, matchedPairsCount / pairs);
    if (matchedPairsCount === pairs && !disabled) {
      onFinish({ score: currentScore });
    }
  }, [currentScore, matchedPairsCount, pairs, disabled, onScoreChange, onFinish]);

  function handleFlip(idx: number) {
    if (disabled || locked || matched.has(idx) || flipped.includes(idx)) return;
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const [a, b] = nextFlipped;
      if (deck[a] === deck[b]) {
        setMatched((prev) => new Set([...prev, a, b]));
        setFlipped([]);
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 650);
      }
    }
  }

  const cols = pairs <= 6 ? 4 : pairs <= 12 ? 6 : pairs <= 20 ? 8 : 10;

  return (
    <div className="flex flex-col items-center gap-4 p-3 sm:p-5 select-none">
      <div className="flex items-center justify-between w-full max-w-[600px] text-xs">
        <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold">
          {config.title || 'Lật hình trí nhớ'} ·{' '}
          <strong className="font-mono text-emerald-300">
            {matchedPairsCount}/{pairs}
          </strong>{' '}
          cặp
        </span>
        <span className="font-mono text-cyan-300 font-bold">Điểm: {currentScore}</span>
      </div>

      <div
        className="grid gap-2 w-full max-w-[600px]"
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
              className={`aspect-square rounded-xl border text-2xl sm:text-3xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
                isDone
                  ? 'bg-emerald-500/20 border-emerald-400/50 scale-95'
                  : isOpen
                    ? 'bg-indigo-500/25 border-indigo-400'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700/80'
              }`}
            >
              {isOpen ? (
                <span>{CARD_ICONS[cardKind % CARD_ICONS.length]}</span>
              ) : (
                <HelpCircle className="w-5 h-5 text-slate-600" />
              )}
            </button>
          );
        })}
      </div>

      {matchedPairsCount === pairs && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold">
          <Sparkles className="w-4 h-4" /> Hoàn thành tất cả các cặp hình!
        </div>
      )}
    </div>
  );
}

export function GenericGame(props: Props) {
  if (props.config.client === 'memory-match') {
    return <MemoryMatchGame {...props} />;
  }

  const [score, setScore] = useState(0);
  const { config, disabled, onScoreChange, onFinish } = props;

  return (
    <div className="p-6 text-center space-y-5 max-w-md mx-auto">
      <div className="space-y-1">
        <div className="text-xs font-mono text-indigo-300 uppercase">Custom Client: {config.client}</div>
        <h3 className="text-xl font-bold text-white">{config.title || 'Trò chơi tùy chỉnh'}</h3>
      </div>

      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 text-left text-xs font-mono text-slate-300 overflow-x-auto">
        {JSON.stringify(config.params ?? {}, null, 2)}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            const next = Math.min(config.maxScore, score + 1);
            setScore(next);
            onScoreChange(next, config.completeScore ? Math.min(1, next / config.completeScore) : 0.5);
          }}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm cursor-pointer disabled:opacity-50"
        >
          +1 Điểm ({score})
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onFinish({ score })}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" /> Nộp bài
        </button>
      </div>
    </div>
  );
}
