import { CARD_TYPES, HAND_SIZE, MARKET_COPIES, STARTING_DECK, STARTING_MARKET } from './cards'
import { distance } from './hex'
import type { GameMap } from './maps'
import { shuffle } from './random'
import type { CardId, CardTypeId, GameState, HexId, Player, TurnState } from './types'

export function emptyTurn(): TurnState {
  return { supplies: 0, played: [], hasBought: false, removals: 0, freeCards: 0 }
}

export function createGame(map: GameMap, playerNames: string[], seed: number): GameState {
  if (playerNames.length < 2 || playerNames.length > 4) throw new Error('Mistwood needs 2-4 players')
  if (map.starts.length < playerNames.length) throw new Error('This map has too few starting hexes')

  let rngState = seed | 0
  const cards: Record<CardId, CardTypeId> = {}

  const players = playerNames.map((name, i): Player => {
    const id = `p${i + 1}`
    const ids = STARTING_DECK.map((type, n) => {
      const card = `${id}-${n + 1}`
      cards[card] = type
      return card
    })
    const [deck, next] = shuffle(ids, rngState)
    rngState = next
    return {
      id,
      name,
      position: map.starts[i],
      hand: deck.slice(0, HAND_SIZE),
      deck: deck.slice(HAND_SIZE),
      discard: [],
      tokens: [],
    }
  })

  const market: GameState['market'] = {}
  const reserve: GameState['reserve'] = {}
  for (const type of Object.keys(CARD_TYPES) as CardTypeId[]) {
    if (STARTING_MARKET.includes(type)) market[type] = MARKET_COPIES
    else if (CARD_TYPES[type].price !== null) reserve[type] = MARKET_COPIES
  }

  // Players begin able to see the hexes around them; the rest is mist.
  const hexes: GameState['hexes'] = {}
  for (const id of Object.keys(map.hexes) as HexId[]) {
    hexes[id] = { ...map.hexes[id], revealed: players.some((p) => distance(p.position, id) <= 1) }
  }

  const barriers = map.barriers.map((terrains) => ({
    parts: terrains.map((terrain) => ({ terrain, isBroken: false })),
    revealed: false,
    clearedBy: null,
  }))

  return {
    hexes,
    barriers,
    places: [...map.places],
    visited: [0],
    players,
    currentPlayer: 0,
    turn: emptyTurn(),
    cards,
    market,
    reserve,
    removed: [],
    rngState,
    winner: null,
  }
}
