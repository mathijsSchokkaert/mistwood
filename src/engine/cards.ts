import type { CardSkill, CardType, CardTypeId, Skill, Terrain, TokenId } from './types'

export const HAND_SIZE = 4

/** The skill each terrain needs. */
export const TERRAIN_SKILL: Record<Terrain, Skill> = { meadow: 'trek', cliff: 'climb', marsh: 'wade' }

const ANY: Skill[] = ['trek', 'climb', 'wade']
const move = (skills: Skill[], points: number): CardSkill => ({ kind: 'move', skills, points })
const draw = (cards: number, remove = 0): CardSkill => ({ kind: 'draw', cards, remove })

// Prices are tuned with computer games, so that no card is always the best buy. The order is also the display order.
export const CARD_TYPES: Record<CardTypeId, CardType> = {
  // Starting deck
  porter: { name: 'Porter', skill: move(['trek'], 1), supplies: 1, price: null },
  climber: { name: 'Climber', skill: move(['climb'], 1), supplies: 1, price: null },
  wader: { name: 'Wader', skill: move(['wade'], 1), supplies: 1, price: null },
  // On the market from the start
  pathfinder: { name: 'Pathfinder', skill: move(['trek'], 3), supplies: 1, price: 3 },
  mountaineer: { name: 'Mountaineer', skill: move(['climb'], 3), supplies: 1, price: 3 },
  ferryman: { name: 'Ferryman', skill: move(['wade'], 3), supplies: 1, price: 3 },
  guide: { name: 'Guide', skill: move(ANY, 1), supplies: 1, price: 2 },
  quartermaster: { name: 'Quartermaster', skill: move(['trek'], 1), supplies: 3, price: 4 },
  lanternBearer: { name: 'Lantern Bearer', skill: { kind: 'reveal', range: 3 }, supplies: 2, price: 2, singleUse: 'skill' },
  // In reserve
  trailmaster: { name: 'Trailmaster', skill: move(['trek'], 5), supplies: 1, price: 5 },
  veteran: { name: 'Veteran', skill: move(ANY, 2), supplies: 1, price: 5 },
  wayfinder: { name: 'Wayfinder', skill: { ...move(ANY, 1), ignoresCost: true } as CardSkill, supplies: 1, price: 5 },
  brushCutter: { name: 'Brush Cutter', skill: move(['trek'], 6), supplies: 1, price: 3, singleUse: 'skill' },
  balloon: { name: 'Balloon', skill: move(ANY, 4), supplies: 1, price: 4, singleUse: 'skill' },
  merchant: { name: 'Merchant', skill: move(['trek'], 1), supplies: 4, price: 5 },
  supplyCrate: { name: 'Supply Crate', skill: null, supplies: 5, price: 3, singleUse: 'supplies' },
  mapmaker: { name: 'Mapmaker', skill: draw(2), supplies: 1, price: 5 },
  starChart: { name: 'Star Chart', skill: draw(3), supplies: 1, price: 2, singleUse: 'skill' },
  naturalist: { name: 'Naturalist', skill: draw(1, 1), supplies: 1, price: 4 },
  campJournal: { name: 'Camp Journal', skill: draw(2, 2), supplies: 1, price: 3, singleUse: 'skill' },
  messengerBird: { name: 'Messenger Bird', skill: { kind: 'freeCard' }, supplies: 1, price: 4, singleUse: 'skill' },
  // Tokens, found on the map
  boots: { name: 'Walking Boots', skill: move(['trek'], 2), supplies: 0, price: null, singleUse: 'skill', isToken: true },
  rope: { name: 'Climbing Rope', skill: move(['climb'], 2), supplies: 0, price: null, singleUse: 'skill', isToken: true },
  raft: { name: 'Raft', skill: move(['wade'], 2), supplies: 0, price: null, singleUse: 'skill', isToken: true },
  coinPurse: { name: 'Coin Purse', skill: null, supplies: 3, price: null, singleUse: 'supplies', isToken: true },
  compass: { name: 'Compass', skill: { ...move(ANY, 1), ignoresCost: true } as CardSkill, supplies: 0, price: null, singleUse: 'skill', isToken: true },
  fieldNotes: { name: 'Field Notes', skill: draw(2), supplies: 0, price: null, singleUse: 'skill', isToken: true },
}

export const TOKENS: readonly TokenId[] = ['boots', 'rope', 'raft', 'coinPurse', 'compass', 'fieldNotes']

export const STARTING_DECK: readonly CardTypeId[] = [
  'porter', 'porter', 'porter', 'porter',
  'climber', 'climber',
  'wader', 'wader',
]

/** Piles on the market at the start; every other buyable card waits in reserve. */
export const STARTING_MARKET: readonly CardTypeId[] = [
  'pathfinder', 'mountaineer', 'ferryman', 'guide', 'quartermaster', 'lanternBearer',
]

/** Copies of each buyable card. */
export const MARKET_COPIES = 3
