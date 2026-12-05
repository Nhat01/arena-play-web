export const PIKACHU_NAMES = [
  'Pokémon 1', 'Pokémon 2', 'Pokémon 3', 'Pokémon 4', 'Pokémon 5', 'Pokémon 6',
  'Pokémon 7', 'Pokémon 8', 'Pokémon 9', 'Pokémon 10', 'Pokémon 11', 'Pokémon 12',
  'Pokémon 13', 'Pokémon 14', 'Pokémon 15', 'Pokémon 16', 'Pokémon 17', 'Pokémon 18',
  'Pokémon 19', 'Pokémon 20', 'Pokémon 21', 'Pokémon 22', 'Pokémon 23', 'Pokémon 24',
  'Pokémon 25', 'Pokémon 26', 'Pokémon 27', 'Pokémon 28', 'Pokémon 29', 'Pokémon 30',
  'Pokémon 31', 'Pokémon 32', 'Pokémon 33', 'Pokémon 34', 'Pokémon 35', 'Pokémon 36',
];

/** Cat dung frame tu pieces-sprite.png (36 khung ngang, moi khung 40x50 = ti le 4:5). */
export function PikachuSprite({ kind }: { kind: number }) {
  const idx = ((kind - 1) % 36 + 36) % 36;
  const posX = (idx / 35) * 100;
  return (
    <div
      role="img"
      aria-label={PIKACHU_NAMES[idx]}
      className="w-full h-full rounded-[4px] sm:rounded-[6px] select-none pointer-events-none brightness-[0.88] contrast-[1.03] saturate-[0.92]"
      style={{
        backgroundImage: 'url("/pokemon/pieces-sprite.png")',
        backgroundSize: '3600% 100%',
        backgroundPosition: `${posX}% 0%`,
        backgroundRepeat: 'no-repeat',
      }}
    />
  );
}
