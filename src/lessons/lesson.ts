import { waysToOpen } from '../engine/barrierPlan'
import { CARD_TYPES } from '../engine/cards'
import { applyAction, barriersBeside, whyIllegal } from '../engine/engine'
import { parseMap } from '../engine/maps'
import { createGame } from '../engine/setup'
import type { Action, CardId, CardTypeId, CardUse, Discovery, GameState, HexId, Terrain, TokenId } from '../engine/types'

/** Something a step asks for: an action, but with a kind of card, so that any Porter will do. */
export type Ask =
  | { type: 'play'; card: CardTypeId; use: CardUse }
  | { type: 'break'; cards: CardTypeId[] }
  | Exclude<Action, { type: 'playCard' | 'takeBack' | 'breakBarrier' }>

/** The parts of the screen a step can point at. */
export type Spot = 'hand' | 'map' | 'market' | 'barriers' | 'tokens' | 'end'

export interface Step {
  title: string
  text: string
  /** What the player has to do, in this order. A step without this is only for reading. */
  asks?: Ask[]
  isAnyOrder?: boolean
  /** The rival does what is asked, while the player watches. */
  isRival?: boolean
  spot?: Spot
  /** Tiles to mark on the map. */
  points?: HexId[]
  /** Shows the reserve instead of the market. */
  showsReserve?: boolean
}

export interface Lesson {
  title: string
  start: GameState
  steps: Step[]
}

export interface Progress {
  state: GameState
  step: number
  /** What the current step still asks for. */
  asks: Ask[]
}

const startStep = (lesson: Lesson, state: GameState, step: number): Progress => ({ state, step, asks: lesson.steps[step].asks ?? [] })

export const startLesson = (lesson: Lesson): Progress => startStep(lesson, lesson.start, 0)

export const isLastStep = (lesson: Lesson, { step }: Progress) => step === lesson.steps.length - 1

/** Goes on from a step that is only for reading. */
export const nextStep = (lesson: Lesson, { state, step }: Progress): Progress => startStep(lesson, state, step + 1)

const allowed = (lesson: Lesson, { step, asks }: Progress) => (lesson.steps[step].isAnyOrder ? asks : asks.slice(0, 1))

const sameKinds = (state: GameState, cards: CardId[], types: CardTypeId[]) =>
  cards.map((card) => state.cards[card]).sort().join() === types.toSorted().join()

function isAsked(state: GameState, ask: Ask, action: Action): boolean {
  if (ask.type === 'play') return action.type === 'playCard' && action.use === ask.use && state.cards[action.card] === ask.card
  if (ask.type === 'break') return action.type === 'breakBarrier' && sameKinds(state, action.cards, ask.cards)
  // The fields can be in a different order, so compare them one by one.
  return Object.entries(ask).every(([key, value]) => action[key as keyof Action] === value)
}

/** Why an action can't be done now, or null if it is exactly what the lesson asks for. */
export function whyNotNow(lesson: Lesson, progress: Progress, action: Action): string | null {
  if (allowed(lesson, progress).some((ask) => isAsked(progress.state, ask, action))) return whyIllegal(progress.state, action)
  return progress.asks.length > 0 ? 'Not now: click the part that glows' : 'Read the explanation and click Next first'
}

/** Does what the lesson asks for, and goes to the next step once everything is done. */
export function act(lesson: Lesson, progress: Progress, action: Action): Progress {
  const problem = whyNotNow(lesson, progress, action)
  if (problem !== null) throw new Error(problem)
  const done = allowed(lesson, progress).findIndex((ask) => isAsked(progress.state, ask, action))
  const state = applyAction(progress.state, action)
  const asks = progress.asks.filter((_, i) => i !== done)
  return asks.length > 0 ? { ...progress, state, asks } : startStep(lesson, state, progress.step + 1)
}

/** The action that does what is asked first, or null if this step is only for reading. */
export function askedAction({ state, asks }: Progress): Action | null {
  if (asks.length === 0) return null
  const [ask] = asks
  if (ask.type === 'break') {
    const [barrier] = barriersBeside(state)
    const way = waysToOpen(state, barrier).find(({ cards }) => sameKinds(state, cards, ask.cards))
    if (way === undefined) throw new Error(`${ask.cards.join()} can't open this barrier`)
    return { type: 'breakBarrier', barrier, cards: way.cards }
  }
  if (ask.type !== 'play') return ask
  const { hand, tokens } = state.players[state.currentPlayer]
  const card = [...hand, ...tokens].find((id) => state.cards[id] === ask.card)
  if (card === undefined) throw new Error(`There is no ${CARD_TYPES[ask.card].name} to play`)
  return { type: 'playCard', card, use: ask.use }
}

export const play = (card: CardTypeId, use: CardUse = 'skill'): Ask => ({ type: 'play', card, use })
/** Breaks the barrier the player stands beside, with these kinds of cards. */
export const breakWith = (...cards: CardTypeId[]): Ask => ({ type: 'break', cards })
export const move = (to: HexId): Ask => ({ type: 'move', to })

interface Scene {
  /** See `parseMap`. */
  rows: string[]
  barriers?: Terrain[][]
  /** Where the player and the rival stand. */
  at: HexId
  rivalAt: HexId
  hand: CardTypeId[]
  /** In the order they will be drawn. */
  deck?: CardTypeId[]
  token?: { at: HexId; type: TokenId }
  /** The piles on the market, if they differ from the usual ones. */
  market?: CardTypeId[]
  /** Whether tiles far from the explorers start hidden. */
  hasMist?: boolean
  /** Decides how cards are shuffled later on. */
  shuffle?: number
}

const PLENTY: CardTypeId[] = ['porter', 'climber', 'wader', 'porter']

/** Sets up a made-up moment in a game. */
export function scene({ rows, barriers = [], at, rivalAt, hand, deck = PLENTY, token, market, hasMist = false, shuffle = 1 }: Scene): GameState {
  const map = parseMap(rows, [at, rivalAt], barriers)
  map.places = ['Practice Grounds', ...barriers.map(() => 'Far Side')]
  if (token) {
    const discovery: Discovery = { token: token.type, claimedBy: null }
    map.hexes[token.at] = { ...map.hexes[token.at], discovery }
  }
  const state = createGame(map, ['Explorer', 'Rival'], 1)
  state.rngState = shuffle
  const [explorer, rival] = state.players

  const rivalCards = [...rival.hand, ...rival.deck]
  state.cards = Object.fromEntries(rivalCards.map((id) => [id, 'porter' as const]))
  const deal = (types: CardTypeId[], place: string): CardId[] =>
    types.map((type, i) => {
      const id = `${place}-${i}`
      state.cards[id] = type
      return id
    })
  explorer.hand = deal(hand, 'hand')
  explorer.deck = deal(deck, 'deck')

  if (market) {
    const piles = { ...state.market, ...state.reserve }
    const split = (isOnMarket: boolean) =>
      Object.fromEntries(Object.entries(piles).filter(([type]) => market.includes(type as CardTypeId) === isOnMarket))
    state.market = split(true)
    state.reserve = split(false)
  }
  if (!hasMist) {
    for (const id of Object.keys(state.hexes) as HexId[]) state.hexes[id] = { ...state.hexes[id], revealed: true }
    for (const barrier of state.barriers) barrier.revealed = true
  }
  return state
}
