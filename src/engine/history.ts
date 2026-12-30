import { CARD_TYPES } from './cards'
import type { Level } from './computerPlayer'
import { applyAction } from './engine'
import { createSeededGame } from './seededGame'
import type { Action, CardTypeId, GameState, HexId } from './types'

/** Who plays, in turn order. A null level is a person. */
export interface Seat {
  name: string
  level: Level | null
}

/**
 * A whole game as its seed and what everyone did. The engine is deterministic, so playing the
 * actions again gives exactly the same game. That makes this enough to save, and to look back.
 */
export interface GameRecord {
  seed: string
  seats: Seat[]
  actions: Action[]
}

export const startOf = ({ seats, seed }: GameRecord): GameState => createSeededGame(seats.map((seat) => seat.name), seed)

/** Plays a record again. Throws if it doesn't fit the rules, for example because they changed since. */
export const replay = (record: GameRecord): GameState => record.actions.reduce(applyAction, startOf(record))

export interface Journey {
  bought: CardTypeId[]
  tokensUsed: CardTypeId[]
  barriers: number
  turns: number
}

export interface Story {
  /** In turn order. */
  journeys: Journey[]
  /** Where everyone stood at the start, and after each move in the game. */
  positions: HexId[][]
}

/** What happened in a game, for the end screen. */
export function tellStory(record: GameRecord): Story {
  let state = startOf(record)
  const journeys = state.players.map((): Journey => ({ bought: [], tokensUsed: [], barriers: 0, turns: 0 }))
  const positions = [state.players.map((p) => p.position)]
  for (const action of record.actions) {
    const journey = journeys[state.currentPlayer]
    const { removed } = state
    state = applyAction(state, action)
    if (action.type === 'move') positions.push(state.players.map((p) => p.position))
    if (action.type === 'buy' || action.type === 'takeCard') journey.bought.push(action.cardType)
    if (action.type === 'endTurn') {
      journey.turns++
      // Tokens leave the game when they are used, at the end of the turn.
      const types = state.removed.slice(removed.length).map((id) => state.cards[id])
      journey.tokensUsed.push(...types.filter((type) => CARD_TYPES[type].isToken))
    }
  }
  journeys.forEach((journey, i) => (journey.barriers = state.barriers.filter((b) => b.clearedBy === state.players[i].id).length))
  return { journeys, positions }
}
