import type { CardType, CardTypeId } from './types'

export const HAND_SIZE = 4

// First-guess numbers, to be tuned by playtesting.
export const CARD_TYPES: Record<CardTypeId, CardType> = {
  porter: { name: 'Porter', skill: { kind: 'move', skill: 'trek', points: 1 }, supplies: 1, price: null },
  climber: { name: 'Climber', skill: { kind: 'move', skill: 'climb', points: 1 }, supplies: 1, price: null },
  wader: { name: 'Wader', skill: { kind: 'move', skill: 'wade', points: 1 }, supplies: 1, price: null },
  mountaineer: { name: 'Mountaineer', skill: { kind: 'move', skill: 'climb', points: 3 }, supplies: 1, price: 3 },
  ferryman: { name: 'Ferryman', skill: { kind: 'move', skill: 'wade', points: 3 }, supplies: 1, price: 3 },
  quartermaster: { name: 'Quartermaster', skill: { kind: 'move', skill: 'trek', points: 1 }, supplies: 3, price: 4 },
  lanternBearer: { name: 'Lantern Bearer', skill: { kind: 'reveal', range: 3 }, supplies: 2, price: 2 },
}

export const STARTING_DECK: readonly CardTypeId[] = [
  'porter', 'porter', 'porter', 'porter',
  'climber', 'climber',
  'wader', 'wader',
]

/** Copies of each buyable card in the market. */
export const MARKET_COPIES = 3
