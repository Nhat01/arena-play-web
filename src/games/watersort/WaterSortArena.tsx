import type { RefObject } from 'react';
import { isSolvedTube } from './logic';
import { PourStream } from './PourStream';
import { WaterTube } from './WaterTube';
import type { PourAnim, Tube } from './types';

interface WaterSortArenaProps {
  arenaRef: RefObject<HTMLDivElement | null>;
  tubeRefs: { current: Array<HTMLButtonElement | null> };
  tubes: Tube[];
  selectedIdx: number | null;
  pourAnim: PourAnim | null;
  tubeCapacity: number;
  tubeHeight: number;
  disabled: boolean;
  canPour: (fromIdx: number, toIdx: number, cur: Tube[]) => boolean;
  onTubeClick: (idx: number) => void;
}

/** Khu vực chứa các ống nghiệm và hiệu ứng rót nước. */
export function WaterSortArena({
  arenaRef,
  tubeRefs,
  tubes,
  selectedIdx,
  pourAnim,
  tubeCapacity,
  tubeHeight,
  disabled,
  canPour,
  onTubeClick,
}: WaterSortArenaProps) {
  return (
    <div
      ref={arenaRef}
      className="relative flex flex-wrap items-end justify-center gap-3.5 sm:gap-7 max-w-[720px] pt-14 sm:pt-16 pb-4 px-2 sm:px-4"
    >
      <PourStream pourAnim={pourAnim} />

      {tubes.map((tube, idx) => {
        const isPourSrc = pourAnim?.fromIdx === idx;
        const isPourDst = pourAnim?.toIdx === idx;
        const isSel = selectedIdx === idx;
        const isSolved = isSolvedTube(tube, tubeCapacity);
        const isValidTarget = selectedIdx !== null && selectedIdx !== idx && canPour(selectedIdx, idx, tubes);

        // Giai đoạn 'move': ống nguồn còn đang bay tới nên giữ mực nước cũ.
        // Từ 'pour' trở đi mới hiển thị mực nước sau khi rót cho cả ống nguồn lẫn ống đích.
        const showPouredLevels =
          pourAnim !== null && pourAnim.stage !== 'move' && (isPourSrc || isPourDst);
        const displayedTube = showPouredLevels ? pourAnim.nextTubes[idx] ?? tube : tube;

        const transformStyle =
          isPourSrc && pourAnim
            ? `translate(${pourAnim.dx}px, ${pourAnim.dy}px) rotate(${pourAnim.tiltDeg}deg)`
            : isSel
              ? 'translateY(-14px)'
              : undefined;

        return (
          <WaterTube
            key={idx}
            tubeRef={(el) => {
              tubeRefs.current[idx] = el;
            }}
            isPourSrc={isPourSrc}
            isSel={isSel}
            isSolved={isSolved}
            isValidTarget={isValidTarget}
            displayedTube={displayedTube}
            transformStyle={transformStyle}
            tubeCapacity={tubeCapacity}
            tubeHeight={tubeHeight}
            disabled={disabled}
            onClick={() => onTubeClick(idx)}
          />
        );
      })}
    </div>
  );
}
