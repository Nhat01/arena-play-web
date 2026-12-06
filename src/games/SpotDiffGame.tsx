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
    <div className="flex flex-col items-center gap-2.5 sm:gap-3 p-2 sm:p-4 select-none">
      <SpotHud
        folderName={folderName}
        levelIdx={levelIdx}
        totalLevels={totalLevels}
        foundCount={foundIndices.length}
        targetInLevel={targetInLevel}
        mistakes={mistakes}
        maxMistakes={maxMistakes}
      />

      {/* Dual Real 3D Scenes */}
      <div className="relative w-full grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3">
        <SpotPanel
          current={current}
          modified={false}
          foundIndices={foundIndices}
          wrongPing={wrongPing}
          onTap={handleSvgTap}
        />
        <SpotPanel
          current={current}
          modified
          foundIndices={foundIndices}
          wrongPing={wrongPing}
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

      <p className="text-[11px] text-slate-400 text-center">
        So sánh hai bức ảnh 3D rồi chạm thẳng vào các chi tiết khác nhau (trên Ảnh A hoặc Ảnh B đều được). Tối đa sai {maxMistakes} lần!
      </p>
    </div>
  );
}
