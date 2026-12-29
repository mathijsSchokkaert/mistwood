// The whole game as plain, JSON-serialisable data: no classes, Maps or Sets.
// Rules live in functions that take a GameState and return a new one.

export type Skill = 'trek' | 'climb' | 'wade'
export type Terrain = 'meadow' | 'cliff' | 'marsh'

export type PlayerId = string
/** One physical card. Two Porters share a CardTypeId but have different CardIds. */
export type CardId = string
/** Axial hex coordinates, "q,r". */
export type HexId = `${number},${number}`

export type CardTypeId =
  | 'porter'
  | 'climber'
  | 'wader'
  | 'mountaineer'
  | 'ferryman'
  | 'quartermaster'
  | 'lanternBearer'

export type CardSkill =
  | { kind: 'move'; skill: Skill; points: number }
  | { kind: 'reveal'; range: number }

export interface CardType {
  name: string
  skill: CardSkill
  supplies: number
  /** null: a starting card that can't be bought. */
  price: number | null
}

export interface Hex {
  terrain: Terrain
  cost: 1 | 2 | 3
  /** False while covered by mist. Revealing is permanent and for everyone. */
  revealed: boolean
  isGoal: boolean
  /** Map section, counting from 0. Barrier n stands between sections n and n + 1. */
  section: number
}

/** Closes off the next section until someone pays to clear it, which opens it for everyone. */
export interface Barrier {
  terrain: Terrain
  cost: 1 | 2 | 3
  /** Whoever cleared it keeps it; barriers break ties at the end. */
  clearedBy: PlayerId | null
}

export interface Player {
  id: PlayerId
  name: string
  position: HexId
  /** Index 0 is the top of the deck. */
  deck: CardId[]
  hand: CardId[]
  discard: CardId[]
}

/** Reset at the end of each turn, which is why unused points vanish. */
export interface TurnState {
  movement: Record<Skill, number>
  supplies: number
  hasBought: boolean
  /** Played this turn; these go to the discard pile when it ends. */
  played: CardId[]
}

export interface GameState {
  hexes: Record<HexId, Hex>
  barriers: Barrier[]
  /** In turn order. */
  players: Player[]
  currentPlayer: number
  turn: TurnState
  /** Which type each physical card is. */
  cards: Record<CardId, CardTypeId>
  /** Copies left to buy. */
  market: Partial<Record<CardTypeId, number>>
  /** Random state is part of the game, so shuffles can be replayed exactly. */
  rngState: number
  winner: PlayerId | null
}

export type Action =
  | { type: 'playCard'; card: CardId; use: 'skill' | 'supplies' }
  | { type: 'move'; to: HexId }
  | { type: 'clearBarrier'; barrier: number }
  | { type: 'buy'; cardType: CardTypeId }
  | { type: 'endTurn' }
