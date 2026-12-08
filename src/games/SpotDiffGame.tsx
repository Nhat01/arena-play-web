import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Sparkles, XCircle } from 'lucide-react';
import { SpotHud } from './spotdiff/SpotHud';
import { SpotPanel } from './spotdiff/SpotPanel';
import { useSpotDiff } from './spotdiff/useSpotDiff';
import type { SpotDiffGameProps } from './spotdiff/types';

export function SpotDiffGame(props: SpotDiffGameProps) {
  const {
    loadError,
    current,
    levelIdx,
    totalLevels,
    foundIndices,
    mistakes,
    maxMistakes,
    wrongPing,
    gameOver,
    targetInLevel,
    levelCleared,
    handleSvgTap,
  } = useSpotDiff(props);

  const [zoomed, setZoomed] = useState(false);
  const panelARef = useRef<HTMLDivElement | null>(null);
  const panelBRef = useRef<HTMLDivElement | null>(null);
  const syncingRef = useRef(false);

  useEffect(() => {
    setZoomed(false);
    if (panelARef.current) panelARef.current.scrollTo({ left: 0, top: 0 });
    if (panelBRef.current) panelBRef.current.scrollTo({ left: 0, top: 0 });
  }, [levelIdx]);

  const syncFromA = useCallback(() => {
    if (syncingRef.current || !panelARef.current || !panelBRef.current) return;
    syncingRef.current = true;
    panelBRef.current.scrollLeft = panelARef.current.scrollLeft;
    panelBRef.current.scrollTop = panelARef.current.scrollTop;
    requestAnimationFrame(() => {
      syncingRef.current = false;
    });
  }, []);

  const syncFromB = useCallback(() => {
    if (syncingRef.current || !panelARef.current || !panelBRef.current) return;
    syncingRef.current = true;
    panelARef.current.scrollLeft = panelBRef.current.scrollLeft;
    panelARef.current.scrollTop = panelBRef.current.scrollTop;
    requestAnimationFrame(() => {
      syncingRef.current = false;
    });
  }, []);

  if (loadError) {
    return (
      <div className="p-8 text-center text-rose-300 flex flex-col items-center gap-2 text-sm">
        <AlertCircle className="w-8 h-8" />
        <div>Không thể tải bộ ảnh Spot the Difference: {loadError}</div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="p-10 text-center text-slate-300 text-sm">
        Đang tải bộ ảnh 3D Spot the Difference...
      </div>
    );
  }

  const folderName = current.image_a.split('/')[0]?.toUpperCase() || `MÀN ${levelIdx + 1}`;

  return (
    <div data-testid="spotdiff-game" className="flex flex-col items-center gap-1.5 sm:gap-3 p-1.5 sm:p-4 select-none">
      <SpotHud
        folderName={folderName}
        levelIdx={levelIdx}
        totalLevels={totalLevels}
        foundCount={foundIndices.length}
        targetInLevel={targetInLevel}
        mistakes={mistakes}
        maxMistakes={maxMistakes}
        zoomed={zoomed}
        onToggleZoom={() => setZoomed((z) => !z)}
      />

      {/* Dual Real 3D Scenes */}
      <div className="relative w-full grid grid-cols-1 md:grid-cols-2 gap-1.5 sm:gap-3">
        <SpotPanel
          current={current}
          modified={false}
          foundIndices={foundIndices}
          wrongPing={wrongPing}
          zoomed={zoomed}
          scrollRef={panelARef}
          onSyncScroll={syncFromA}
          onTap={handleSvgTap}
        />
        <SpotPanel
          current={current}
          modified
          foundIndices={foundIndices}
          wrongPing={wrongPing}
          zoomed={zoomed}
          scrollRef={panelBRef}
          onSyncScroll={syncFromB}
          onTap={handleSvgTap}
        />

        {levelCleared && !gameOver && (
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] rounded-2xl flex items-center justify-center pointer-events-none animate-pop z-20">
            <div className="px-4 py-2 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-2xl flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Tìm đủ điểm màn {levelIdx + 1}!
            </div>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center p-4 text-center z-30">
            {gameOver === 'won' ? (
              <>
                <Sparkles className="w-10 h-10 text-emerald-400 mb-2" />
                <div className="text-lg font-extrabold text-emerald-300">Mắt đại bàng 3D!</div>
                <div className="text-xs text-slate-300 mt-1">
                  Bạn đã hoàn thành xuất sắc toàn bộ {totalLevels} màn chơi!
                </div>
              </>
            ) : (
              <>
                <XCircle className="w-10 h-10 text-rose-400 mb-2" />
                <div className="text-lg font-extrabold text-rose-300">Hết lượt bấm nhầm!</div>
                <div className="text-xs text-slate-300 mt-1">
                  Qua được {levelIdx}/{totalLevels} màn (tìm thấy {foundIndices.length} điểm ở màn hiện tại).
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <p className="text-[11px] text-slate-400 text-center leading-tight">
        <span className="sm:hidden">Chạm điểm khác nhau trên Ảnh A hoặc B · Sai tối đa {maxMistakes} lần</span>
        <span className="hidden sm:inline">
          So sánh hai bức ảnh 3D rồi chạm thẳng vào các chi tiết khác nhau (trên Ảnh A hoặc Ảnh B đều được). Tối đa sai {maxMistakes} lần!
        </span>
      </p>
    </div>
  );
}
