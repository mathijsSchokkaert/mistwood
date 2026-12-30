// The whole game as plain, JSON-serialisable data: no classes, Maps or Sets.
// Rules live in functions that take a GameState and return a new one.

export type Skill = 'trek' | 'climb' | 'wade'
export type Terrain = 'meadow' | 'cliff' | 'marsh'

export type PlayerId = string
/** One physical card. Two Porters share a CardTypeId but have different CardIds. */
export type CardId = string
/** Axial hex coordinates, "q,r". */
export type HexId = `${number},${number}`

/** Tokens found on the map. They work like cards, but are kept apart from the deck. */
export type TokenId = 'boots' | 'rope' | 'raft' | 'coinPurse' | 'compass' | 'fieldNotes'

export type CardTypeId =
  | TokenId
  | 'porter'
  | 'climber'
  | 'wader'
  | 'pathfinder'
  | 'mountaineer'
  | 'ferryman'
  | 'quartermaster'
  | 'lanternBearer'
  | 'guide'
  | 'trailmaster'
  | 'veteran'
  | 'wayfinder'
  | 'brushCutter'
  | 'balloon'
  | 'merchant'
  | 'supplyCrate'
  | 'mapmaker'
  | 'starChart'
  | 'naturalist'
  | 'campJournal'
  | 'messengerBird'

export type CardSkill =
  /** Moves with one of these skills: the first use of the card picks which, for all its points. `ignoresCost`: one point pays any cost. */
  | { kind: 'move'; skills: Skill[]; points: number; ignoresCost?: true }
  | { kind: 'reveal'; range: number }
  /** Draws cards, and allows up to this many cards to be removed this turn. */
  | { kind: 'draw'; cards: number; remove: number }
  /** Any card from the market or reserve, for free. */
  | { kind: 'freeCard' }

export interface CardType {
  name: string
  /** Null if the card only gives supplies. */
  skill: CardSkill | null
  supplies: number
  /** null: a starting card that can't be bought. */
  price: number | null
  /** Playing it this way removes it from the game. */
  singleUse?: CardUse
  /** Tokens can only be played for their one use, and playing one doesn't end the card in use. */
  isToken?: true
}

/** One token, for the first explorer who stands here and pays for it with cards. */
export interface Discovery {
  token: TokenId
  claimedBy: PlayerId | null
}

export interface Hex {
  /** Nobody can enter fire, whatever card they play. */
  terrain: Terrain | 'fire'
  cost: 1 | 2 | 3
  /** False while covered by mist. Revealing is permanent and for everyone. */
  revealed: boolean
  isGoal: boolean
  /** Map section, counting from 0. Barrier n stands between sections n and n + 1. */
  section: number
  /** Hidden by the mist, like the terrain. */
  discovery?: Discovery
}

/** One thing to overcome in a barrier. It takes 1 point of the skill for this terrain. */
export interface BarrierPart {
  terrain: Terrain
  /** Only for the rest of the turn, unless the whole barrier is opened. */
  isBroken: boolean
}

/** Closes off the next section until all its parts are broken, which opens it for everyone. */
export interface Barrier {
  /** One to three. Several cards can break them, but all in the same turn. */
  parts: BarrierPart[]
  /** False while the mist hides what it takes. An explorer beside it, or a lantern, reveals it. */
  revealed: boolean
  /** Whoever opened it keeps it; barriers break ties at the end. */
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
  /** Found on the map and not used yet. Everyone can see them. */
  tokens: CardId[]
}

/**
 * The ways to play a card. `discard` puts it on the discard pile instead of keeping it for the next
 * turn, and can pay for a discovery. `remove` takes it out of the game.
 */
export type CardUse = 'skill' | 'supplies' | 'discard' | 'remove'

export interface PlayedCard {
  card: CardId
  use: CardUse
  /**
   * Movement or supplies from this card that are still unspent. Only the latest movement card can
   * move. A discarded card has 1 left until it pays for a discovery.
   */
  left: number
  /** The skill a movement card is used for, once it has paid for something. */
  skill?: Skill
}

/** Reset at the end of each turn, which is why unused points vanish. */
export interface TurnState {
  supplies: number
  /** Played this turn; these go to the discard pile when it ends. */
  played: PlayedCard[]
  hasBought: boolean
  /** Cards that may still be removed, and taken for free, thanks to cards played this turn. */
  removals: number
  freeCards: number
}

export interface GameState {
  hexes: Record<HexId, Hex>
  barriers: Barrier[]
  /** The name of each map section. */
  places: string[]
  /** Sections that somebody has entered, in order of discovery. */
  visited: number[]
  /** In turn order. */
  players: Player[]
  currentPlayer: number
  turn: TurnState
  /** Which type each physical card is. */
  cards: Record<CardId, CardTypeId>
  /** Copies left in each pile on the market. A sold-out pile stays, at 0, until another replaces it. */
  market: Partial<Record<CardTypeId, number>>
  /** Piles that can only be bought from while a market pile is sold out. */
  reserve: Partial<Record<CardTypeId, number>>
  /** Cards that have left the game. */
  removed: CardId[]
  /** Random state is part of the game, so shuffles can be replayed exactly. */
  rngState: number
  winner: PlayerId | null
}

export type Action =
  | { type: 'playCard'; card: CardId; use: CardUse }
  | { type: 'takeBack'; card: CardId }
  | { type: 'move'; to: HexId }
  | { type: 'breakBarrier'; barrier: number; part: number }
  | { type: 'claim' }
  | { type: 'buy'; cardType: CardTypeId }
  | { type: 'takeCard'; cardType: CardTypeId }
  | { type: 'endTurn' }
