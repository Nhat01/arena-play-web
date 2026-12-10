import type { ComponentType } from 'react';
import { TapFastGame } from './TapFastGame';
import { JigsawGame } from './JigsawGame';
import { PikachuGame } from './PikachuGame';
import { TetrisGame } from './TetrisGame';
import { WaterSortGame } from './WaterSortGame';
import { MinesweeperGame } from './MinesweeperGame';
import { SudokuGame } from './SudokuGame';
import { MathBlitzGame } from './MathBlitzGame';
import { SokobanGame } from './SokobanGame';
import { UnblockMeGame } from './UnblockMeGame';
import { ColumnsGame } from './ColumnsGame';
import { ConnectDotsGame } from './ConnectDotsGame';
import { FlowFreeGame } from './FlowFreeGame';
import { MemoryMatchGame } from './MemoryMatchGame';
import { ColorLinesGame } from './ColorLinesGame';
import { TripleTileGame } from './TripleTileGame';
import { NutsBoltsGame } from './NutsBoltsGame';
import { SpotDiffGame } from './SpotDiffGame';
import { BubbleShooterGame } from './BubbleShooterGame';
import { PipeConnectGame } from './PipeConnectGame';
import { BlockBlastGame } from './BlockBlastGame';
import { Game2048Game } from './Game2048Game';
import { SlidingPuzzleGame } from './SlidingPuzzleGame';
import { SchulteGame } from './SchulteGame';
import { OddOneOutGame } from './OddOneOutGame';
import { ChimpTestGame } from './ChimpTestGame';
import { TangramGame } from './TangramGame';
import { GenericGame } from './GenericGame';

/**
 * Mỗi game có kiểu config riêng, nên registry dùng props đã xóa kiểu chi tiết.
 * GameStage truyền config thô từ server và các callback chung.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type GameComponent = ComponentType<any>;

/** Ánh xạ id game từ server sang component giao diện tương ứng. */
export const GAME_COMPONENTS: Record<string, GameComponent> = {
  tapfast: TapFastGame,
  jigsaw: JigsawGame,
  pikachu: PikachuGame,
  tetris: TetrisGame,
  watersort: WaterSortGame,
  minesweeper: MinesweeperGame,
  sudoku: SudokuGame,
  mathblitz: MathBlitzGame,
  sokoban: SokobanGame,
  unblockme: UnblockMeGame,
  columns: ColumnsGame,
  connectdots: ConnectDotsGame,
  flowfree: FlowFreeGame,
  memorymatch: MemoryMatchGame,
  colorlines: ColorLinesGame,
  tripletile: TripleTileGame,
  nutsbolts: NutsBoltsGame,
  spotdiff: SpotDiffGame,
  bubbleshooter: BubbleShooterGame,
  pipeconnect: PipeConnectGame,
  blockblast: BlockBlastGame,
  game2048: Game2048Game,
  slidingpuzzle: SlidingPuzzleGame,
  schulte: SchulteGame,
  oddoneout: OddOneOutGame,
  chimptest: ChimpTestGame,
  tangram: TangramGame,
  generic: GenericGame,
};
