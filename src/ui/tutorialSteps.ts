import { activeCard } from '../engine/engine'
import type { GameRecord } from '../engine/history'
import type { GameState } from '../engine/types'

/** A map where every first step lifts mist, and three cards are left to buy something with. */
export const TUTORIAL: GameRecord = {
  seed: 'new boots',
  seats: [
    { name: 'Explorer', level: null },
    { name: 'Rival', level: 'easy' },
  ],
  actions: [],
}

/** The parts of the screen a step can point at. */
export type Spot = 'hand' | 'board' | 'market' | 'barriers' | 'end'

export interface TutorialStep {
  title: string
  text: string
  spot?: Spot
  /** When the player has done what the step asks. Steps without this have a Next button. */
  isDone?: (state: GameState, start: GameState) => boolean
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Welcome to Mistwood',
    text: 'Be the first to reach the observatory, marked with stars at the far end of the map. Mist hides the way. Let’s play one turn together.',
  },
  {
    title: 'Play a card',
    text: 'Each card works in one of two ways: its skill moves you, or it gives supplies to buy with. Click “1 Trek” on a Porter.',
    spot: 'hand',
    isDone: (state) => activeCard(state) !== null,
  },
  {
    title: 'Move',
    text: 'Trek is for meadows, Climb for cliffs and Wade for water. The number on a tile is its cost, and one card has to pay all of it. Click a glowing tile.',
    spot: 'board',
    isDone: (state, start) => state.players[0].position !== start.players[0].position,
  },
  {
    title: 'You lifted the mist',
    text: 'Stepping next to misty tiles reveals them for everyone. Move your mouse over a card to see every tile you could reach with it.',
    spot: 'board',
  },
  {
    title: 'Buy a better card',
    text: 'Now click “1 supply” on your other three cards, then buy a Pathfinder. You can buy one card each turn. It goes to your discard pile and turns up later.',
    spot: 'market',
    isDone: (state) => state.turn.hasBought,
  },
  {
    title: 'The reserve',
    text: 'More cards wait in the reserve. It opens when a market pile sells out, and the pile you buy from then fills the empty spot.',
    spot: 'market',
  },
  {
    title: 'Barriers',
    text: 'Wooden walls divide the map. Stand beside one to see what it takes, then break all its parts in one turn. After that it is open for everyone.',
    spot: 'barriers',
  },
  {
    title: 'Tokens and fire',
    text: 'Some tiles hold a token: stand there and discard a card to take it, then use it once, whenever you like. Nobody can enter fire, so go around it.',
    spot: 'board',
  },
  {
    title: 'End your turn',
    text: 'Cards you did not use stay in your hand, and you draw back up to 4. Discard cards you don’t need. Click End turn.',
    spot: 'end',
    isDone: (state) => state.currentPlayer !== 0,
  },
  {
    title: 'That’s all you need',
    text: 'Your rival is an easy computer player. Finish this race, or start a new game whenever you like. Good luck!',
  },
]
