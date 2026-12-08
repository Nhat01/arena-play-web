import { getGameMeta } from './game-catalog/meta';

interface RoundIconProps {
  game: string;
  label: string;
  index: number;
}

/**
 * Biểu tượng game trong danh sách vòng ở lobby.
 * Dùng chung GAME_META với bộ chọn game của Admin để ảnh đại diện luôn khớp.
 */
export function RoundIcon({ game }: RoundIconProps) {
  const { icon } = getGameMeta(game);

  return (
    <div
      className="w-11 h-11 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 shadow-inner text-[22px] leading-none select-none"
      aria-hidden="true"
    >
      {icon}
    </div>
  );
}
