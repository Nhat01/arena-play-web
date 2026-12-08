import { Droplets, Sparkles } from 'lucide-react';
import { PipeSvg } from './PipeSvg';
import type { PipeLevel, PipeTile } from './types';

interface PipeBoardProps {
  level: PipeLevel;
  tiles: PipeTile[][];
  wet: Set<string>;
  wetDist: Map<string, number>;
  connected: boolean;
  wonAll: boolean;
  levelIdx: number;
  disabled: boolean;
  onRotate: (r: number, c: number) => void;
}

/** Bàn ống nước gồm van nguồn, lưới ống xoay đàn hồi và bể chứa dâng nước. */
export function PipeBoard({
  level,
  tiles,
  wet,
  wetDist,
  connected,
  wonAll,
  levelIdx,
  disabled,
  onRotate,
}: PipeBoardProps) {
  return (
    <div className="relative w-full max-w-[490px] flex items-stretch gap-1 sm:gap-1.5">
      {/* Left Source Valve Column */}
      <div
        className="w-7 sm:w-10 self-stretch py-2 grid gap-1 shrink-0"
        style={{
          gridTemplateRows: `repeat(${level.size}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: level.size }, (_, r) => (
          <div key={r} className="flex items-center justify-end">
            {r === level.sourceRow && (
              <div className="w-full h-8 sm:h-9 rounded-l-xl bg-gradient-to-r from-cyan-600 to-cyan-400 border border-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.75)] flex items-center justify-center relative">
                <Droplets className="w-4 h-4 text-slate-950 animate-pulse" />
                <span className="absolute -right-1 w-2 h-5 bg-cyan-300 rounded-r-sm" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Pipe Grid */}
      <div className="relative flex-1 aspect-square rounded-3xl p-2 bg-gradient-to-b from-[#131d33] to-[#090f1d] border-2 border-slate-700/80 shadow-[0_24px_55px_rgba(0,0,0,0.65)] overflow-hidden">
        <div
          className="w-full h-full grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${level.size}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${level.size}, minmax(0, 1fr))`,
          }}
        >
          {tiles.map((row, r) =>
            row.map((tile, c) => {
              const key = `${r},${c}`;
              const isWet = wet.has(key);
              const dist = wetDist.get(key) ?? 0;
              const isBlocked = tile.baseMask === 0;
              const isSourceCell = r === level.sourceRow && c === 0;
              const isSinkCell = r === level.sinkRow && c === level.size - 1;

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={disabled || connected || isBlocked}
                  onPointerDown={(e) => {
                    if (disabled || connected || isBlocked) return;
                    e.preventDefault();
                    onRotate(r, c);
                  }}
                  style={isWet ? { transitionDelay: `${Math.min(dist * 18, 160)}ms` } : undefined}
                  aria-label={`Ô ống (${r + 1}, ${c + 1})`}
                  className={`relative rounded-xl overflow-hidden transition-colors duration-150 touch-manipulation ${
                    isBlocked
                      ? 'bg-slate-900/90 border border-slate-800 cursor-default'
                      : connected && isWet
                        ? 'bg-emerald-950/65 border border-emerald-400/75 cursor-default shadow-[inset_0_0_16px_rgba(52,211,153,0.35)]'
                        : isWet
                          ? 'bg-cyan-950/60 border border-cyan-400/60 cursor-pointer shadow-[inset_0_0_14px_rgba(34,211,238,0.28)]'
                          : isSourceCell
                            ? 'bg-slate-800/90 hover:bg-slate-800 border-2 border-cyan-500/60 cursor-pointer'
                            : isSinkCell
                              ? 'bg-slate-800/90 hover:bg-slate-800 border-2 border-emerald-500/60 cursor-pointer'
                              : 'bg-slate-800/75 hover:bg-slate-800 border border-slate-700/70 cursor-pointer active:scale-95'
                  }`}
                >
                  <div
                    className="w-full h-full transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                    style={{ transform: `rotate(${tile.rotSteps * 90}deg)` }}
                  >
                    <PipeSvg
                      baseMask={tile.baseMask}
                      isWet={isWet}
                      connected={connected}
                      isSource={isSourceCell}
                      isSink={isSinkCell}
                    />
                  </div>
                  {isSourceCell && (
                    <span
                      className={`absolute top-0.5 left-0.5 px-1 rounded bg-cyan-500/25 text-[8px] font-extrabold text-cyan-200 pointer-events-none ${
                        level.size >= 6 ? 'hidden sm:inline' : ''
                      }`}
                    >
                      VÀO →
                    </span>
                  )}
                  {isSinkCell && (
                    <span
                      className={`absolute bottom-0.5 right-0.5 px-1 rounded bg-emerald-500/25 text-[8px] font-extrabold text-emerald-200 pointer-events-none ${
                        level.size >= 6 ? 'hidden sm:inline' : ''
                      }`}
                    >
                      → RA
                    </span>
                  )}
                </button>
              );
            }),
          )}
        </div>

        {connected && !wonAll && (
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center pointer-events-none animate-pop z-20">
            <div className="px-4 py-2 rounded-2xl bg-cyan-400 text-slate-950 font-extrabold text-sm shadow-2xl flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Thông mạch nước màn {levelIdx + 1}!
            </div>
          </div>
        )}
      </div>

      {/* Right Sink Tank Column */}
      <div
        className="w-7 sm:w-10 self-stretch py-2 grid gap-1 shrink-0"
        style={{
          gridTemplateRows: `repeat(${level.size}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: level.size }, (_, r) => (
          <div key={r} className="flex items-center justify-start">
            {r === level.sinkRow && (
              <div
                className={`w-full h-8 sm:h-9 rounded-r-xl border transition-all duration-300 flex items-center justify-center relative overflow-hidden ${
                  connected
                    ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 border-emerald-200 shadow-[0_0_20px_rgba(52,211,153,0.85)]'
                    : 'bg-slate-800 border-emerald-500/60'
                }`}
              >
                <span
                  className={`absolute -left-1 w-2 h-5 rounded-l-sm ${
                    connected ? 'bg-cyan-400' : 'bg-slate-600'
                  }`}
                />
                <Droplets
                  className={`w-4 h-4 relative z-10 ${connected ? 'text-slate-950 animate-bounce' : 'text-emerald-400'}`}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
