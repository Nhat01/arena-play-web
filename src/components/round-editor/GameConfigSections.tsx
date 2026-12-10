import type { ConfigSectionProps } from './types';
import {
  BlockBlastSection,
  BubbleShooterSection,
  ColorLinesSection,
  ColumnsSection,
  TetrisSection,
  TripleTileSection,
} from './sections/ArcadeSections';
import {
  JigsawSection,
  MinesweeperSection,
  PikachuSection,
  SudokuSection,
  WaterSortSection,
} from './sections/GridPuzzleSections';
import {
  ConnectDotsSection,
  FlowFreeSection,
  NutsBoltsSection,
  PipeConnectSection,
  SokobanUnblockSection,
} from './sections/MazeSections';
import {
  ChimpTestSection,
  Game2048Section,
  GenericSection,
  MathBlitzSection,
  MemoryMatchSection,
  OddOneOutSection,
  SchulteSection,
  SlidingPuzzleSection,
  SpotDiffSection,
  TangramSection,
  TapFastSection,
} from './sections/MiscSections';

/** Chọn khối cấu hình tương ứng với trò chơi của vòng đang sửa. */
export function GameConfigSections(props: ConfigSectionProps) {
  switch (props.draft.game) {
    case 'jigsaw':
      return <JigsawSection {...props} />;
    case 'pikachu':
      return <PikachuSection {...props} />;
    case 'tetris':
      return <TetrisSection {...props} />;
    case 'watersort':
      return <WaterSortSection {...props} />;
    case 'minesweeper':
      return <MinesweeperSection {...props} />;
    case 'sudoku':
      return <SudokuSection {...props} />;
    case 'sokoban':
    case 'unblockme':
      return <SokobanUnblockSection {...props} />;
    case 'columns':
      return <ColumnsSection {...props} />;
    case 'connectdots':
      return <ConnectDotsSection {...props} />;
    case 'flowfree':
      return <FlowFreeSection {...props} />;
    case 'memorymatch':
      return <MemoryMatchSection {...props} />;
    case 'colorlines':
      return <ColorLinesSection {...props} />;
    case 'tripletile':
      return <TripleTileSection {...props} />;
    case 'nutsbolts':
      return <NutsBoltsSection {...props} />;
    case 'spotdiff':
      return <SpotDiffSection {...props} />;
    case 'bubbleshooter':
      return <BubbleShooterSection {...props} />;
    case 'pipeconnect':
      return <PipeConnectSection {...props} />;
    case 'blockblast':
      return <BlockBlastSection {...props} />;
    case 'game2048':
      return <Game2048Section {...props} />;
    case 'slidingpuzzle':
      return <SlidingPuzzleSection {...props} />;
    case 'schulte':
      return <SchulteSection {...props} />;
    case 'oddoneout':
      return <OddOneOutSection {...props} />;
    case 'chimptest':
      return <ChimpTestSection {...props} />;
    case 'tangram':
      return <TangramSection {...props} />;
    case 'mathblitz':
      return <MathBlitzSection {...props} />;
    case 'tapfast':
      return <TapFastSection {...props} />;
    case 'generic':
      return <GenericSection {...props} />;
    default:
      return null;
  }
}
