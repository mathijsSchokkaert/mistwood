import { CARD_TYPES, HAND_SIZE, TERRAIN_SKILL } from './cards'
import { canOpenWith, waysToOpen } from './barrierPlan'
import { tokenPrice } from './discoveries'
import { distance, neighbours } from './hex'
import { activeCard, movementInUse, movementOf } from './movement'
import { shuffle } from './random'
import { emptyTurn } from './setup'
import type { Action, CardId, CardTypeId, GameState, HexId, PlayedCard, Player, PlayerId, Terrain, TurnState } from './types'

/**
 * The partly used cards and tokens that would lose their last points if this action is done. Only
 * another movement card does that: a token lets them carry on afterwards, and a card that was
 * played but not used at all goes back to the hand.
 */
export function pointsLostBy(state: GameState, action: Action): PlayedCard[] {
  if (action.type !== 'playCard' || CARD_TYPES[state.cards[action.card]].isToken) return []
  if (movementOf(state, { card: action.card, use: action.use }) === null) return []
  return movementInUse(state).filter((played) => !isUnused(state, played))
}

/** One card has to pay the whole cost, with the skill the terrain asks for. */
function whyUnaffordable(state: GameState, terrain: Terrain, cost: number): string | null {
  const active = activeCard(state)
  const skill = TERRAIN_SKILL[terrain]
  if (active?.skills.includes(skill) && active.left >= (active.ignoresCost ? 1 : cost)) return null
  return `You need one card with ${cost} ${skill} left for this ${terrain}`
}

/** The reserve is open while a pile on the market is sold out. */
export const isReserveOpen = (state: GameState) => Object.values(state.market).includes(0)

function whyUnavailable(state: GameState, type: CardTypeId): string | null {
  if (state.market[type] === undefined && state.reserve[type] === undefined) return 'That card is not for sale'
  return state.market[type] || state.reserve[type] ? null : 'That card is sold out'
}

/** Barriers still standing between two hexes. */
export function barriersBetween(state: GameState, a: HexId, b: HexId): number[] {
  const from = Math.min(state.hexes[a].section, state.hexes[b].section)
  const to = Math.max(state.hexes[a].section, state.hexes[b].section)
  const standing: number[] = []
  for (let i = from; i < to; i++) {
    if (state.barriers[i].clearedBy === null) standing.push(i)
  }
  return standing
}

/** Closed barriers that the current player stands next to. */
export function barriersBeside(state: GameState): number[] {
  const { position } = state.players[state.currentPlayer]
  return [...new Set(neighbours(position).flatMap((id) => (Object.hasOwn(state.hexes, id) ? barriersBetween(state, position, id) : [])))]
}

/** Cards discarded this turn that have not paid for anything yet. */
const unspentDiscards = (turn: TurnState) => turn.played.filter(({ use, left }) => use === 'discard' && left > 0)

function whyNotRemovable({ turn, cards }: GameState, player: Player, card: CardId): string | null {
  if (turn.removals === 0) return 'You need a card that lets you remove cards'
  // Without this, a player could be left with too few cards to ever move or buy again.
  const played = turn.played.filter(({ use }) => use !== 'remove').map((p) => p.card)
  const lasting = [...player.deck, ...player.hand, ...player.discard, ...played].filter(
    (id) => CARD_TYPES[cards[id]].singleUse === undefined,
  )
  const isTooFew = lasting.includes(card) && lasting.length <= HAND_SIZE
  return isTooFew ? `You must keep at least ${HAND_SIZE} lasting cards` : null
}

/** Why an action is illegal, or null if it is legal. */
export function whyIllegal(state: GameState, action: Action): string | null {
  if (state.winner !== null) return 'The game is over'
  const player = state.players[state.currentPlayer]
  const { turn } = state

  switch (action.type) {
    case 'playCard':
      if (player.tokens.includes(action.card)) {
        return action.use === CARD_TYPES[state.cards[action.card]].singleUse ? null : 'A token has only one use'
      }
      if (!player.hand.includes(action.card)) return 'That card is not in your hand'
      if (action.use === 'skill' && CARD_TYPES[state.cards[action.card]].skill === null) return 'That card only gives supplies'
      return action.use === 'remove' ? whyNotRemovable(state, player, action.card) : null

    case 'takeCard':
      return turn.freeCards === 0 ? 'There is no free card to take' : whyUnavailable(state, action.cardType)

    case 'takeBack': {
      const played = turn.played.find(({ card }) => card === action.card)
      if (!played) return 'You have not played that card'
      const { skill, supplies } = CARD_TYPES[state.cards[action.card]]
      // Undoing a move would let players peek under the mist for free, so a used card is final.
      const isUsed = 'You already used this card'
      if (played.use === 'barrier') return isUsed
      if (played.use === 'discard') return played.left > 0 ? null : isUsed
      if (played.use === 'remove') return null
      if (played.use === 'supplies') return played.left === supplies ? null : isUsed
      if (skill?.kind === 'move') return played.left === skill.points ? null : isUsed
      if (skill?.kind === 'reveal') return 'Lifted mist cannot be undone'
      if (skill?.kind === 'draw') return 'Drawn cards cannot be put back'
      if (skill?.kind === 'freeCard' && turn.freeCards === 0) return 'You already took a card with it'
      return null
    }

    case 'move': {
      if (!Object.hasOwn(state.hexes, action.to)) return 'That hex is not on the map'
      if (distance(player.position, action.to) !== 1) return 'You can only move to a neighbouring hex'
      if (state.hexes[player.position].isGoal) return 'You have already arrived'
      const hex = state.hexes[action.to]
      if (hex.terrain === 'fire') return 'Nobody can enter the fire'
      // There is room for everyone at the goal, so nobody can be shut out in the last round.
      if (!hex.isGoal && state.players.some((p) => p.position === action.to)) return 'Another explorer is there'
      if (barriersBetween(state, player.position, action.to).length > 0) return 'A barrier is in the way: break it first'
      return whyUnaffordable(state, hex.terrain, hex.cost)
    }

    case 'breakBarrier': {
      const barrier = state.barriers[action.barrier]
      if (!barrier) return 'There is no such barrier'
      if (barrier.clearedBy !== null) return 'That barrier is already open'
      if (!barriersBeside(state).includes(action.barrier)) return 'You must stand next to the barrier'
      return canOpenWith(state, action.barrier, action.cards) ? null : 'These cards do not open the barrier'
    }

    case 'claim': {
      const { discovery } = state.hexes[player.position]
      if (!discovery) return 'There is nothing to find here'
      if (discovery.claimedBy !== null) return 'There is nothing left here'
      const missing = tokenPrice(discovery.token) - unspentDiscards(turn).length
      return missing > 0 ? `Discard ${missing} ${missing === 1 ? 'card' : 'cards'} first` : null
    }

    case 'buy': {
      const { price } = CARD_TYPES[action.cardType]
      if (price === null) return 'That card is not for sale'
      if (turn.hasBought) return 'You can only buy one card per turn'
      const unavailable = whyUnavailable(state, action.cardType)
      if (unavailable !== null) return unavailable
      if (state.market[action.cardType] === undefined && !isReserveOpen(state)) return 'The reserve opens when a market pile sells out'
      return turn.supplies >= price ? null : `You need ${price} supplies`
    }

    case 'endTurn':
      return null
  }
}

/** Whether a card was played for something but none of it was used; it then returns to the hand. */
export function isUnused(state: GameState, { card, use }: Pick<PlayedCard, 'card' | 'use'>): boolean {
  return (use === 'skill' || use === 'supplies') && whyIllegal(state, { type: 'takeBack', card }) === null
}

/** Every legal action that moves the game on, so without taking cards back. */
export function legalActions(state: GameState): Action[] {
  const player = state.players[state.currentPlayer]
  const candidates: Action[] = [
    ...player.hand.flatMap((card): Action[] => [
      { type: 'playCard', card, use: 'skill' },
      { type: 'playCard', card, use: 'supplies' },
      { type: 'playCard', card, use: 'discard' },
      { type: 'playCard', card, use: 'remove' },
    ]),
    ...player.tokens.map((card): Action => ({ type: 'playCard', card, use: CARD_TYPES[state.cards[card]].singleUse! })),
    ...neighbours(player.position).map((to): Action => ({ type: 'move', to })),
    ...barriersBeside(state).flatMap((barrier) => waysToOpen(state, barrier).map(({ cards }): Action => ({ type: 'breakBarrier', barrier, cards }))),
    ...(Object.keys({ ...state.market, ...state.reserve }) as CardTypeId[]).flatMap((cardType): Action[] => [
      { type: 'buy', cardType },
      { type: 'takeCard', cardType },
    ]),
    { type: 'claim' },
    { type: 'endTurn' },
  ]
  return candidates.filter((action) => whyIllegal(state, action) === null)
}

/** The rules: returns the next state and never changes the one passed in. Throws if illegal. */
export function applyAction(state: GameState, action: Action): GameState {
  const problem = whyIllegal(state, action)
  if (problem !== null) throw new Error(problem)

  // Work on a private copy, so the helpers below can use ordinary assignments.
  const next = copyState(state)
  const player = next.players[next.currentPlayer]
  const { turn } = next

  switch (action.type) {
    case 'playCard': {
      const card = CARD_TYPES[next.cards[action.card]]
      player.hand = player.hand.filter((id) => id !== action.card)
      player.tokens = player.tokens.filter((id) => id !== action.card)
      const played: PlayedCard = { card: action.card, use: action.use, left: 0 }
      turn.played.push(played)
      if (action.use === 'supplies') {
        played.left = card.supplies
        turn.supplies += card.supplies
      } else if (action.use === 'discard') {
        played.left = 1 // it moves to the discard pile with the other played cards when the turn ends
      } else if (action.use === 'remove') {
        turn.removals-- // it leaves the game when the turn ends, so it can still be taken back
      } else if (card.skill?.kind === 'move') {
        played.left = card.skill.points
      } else if (card.skill?.kind === 'reveal') {
        reveal(next, player.position, card.skill.range)
      } else if (card.skill?.kind === 'draw') {
        drawCards(next, player, card.skill.cards)
        turn.removals += card.skill.remove
      } else if (card.skill?.kind === 'freeCard') {
        turn.freeCards++
      }
      break
    }

    case 'takeCard':
      player.discard.push(takeFromPile(next, action.cardType))
      turn.freeCards--
      break

    case 'takeBack':
      takeBack(next, player, action.card)
      break

    case 'move': {
      const hex = next.hexes[action.to]
      payMovement(next, hex.terrain as Terrain, hex.cost)
      player.position = action.to
      reveal(next, action.to, 1)
      if (!next.visited.includes(hex.section)) next.visited.push(hex.section)
      break
    }

    case 'breakBarrier': {
      // Whatever these cards have left is lost, but a card that isn't among them can still move on.
      for (const card of action.cards) {
        const played = turn.played.find((p) => p.card === card)
        if (played) played.left = 0
        else turn.played.push({ card, use: 'barrier', left: 0 })
      }
      player.hand = player.hand.filter((id) => !action.cards.includes(id))
      player.tokens = player.tokens.filter((id) => !action.cards.includes(id))
      next.barriers[action.barrier].clearedBy = player.id
      break
    }

    case 'claim': {
      const hex = next.hexes[player.position]
      const { token } = hex.discovery!
      for (const card of unspentDiscards(turn).slice(0, tokenPrice(token))) card.left = 0
      next.hexes[player.position] = { ...hex, discovery: { token, claimedBy: player.id } }
      player.tokens.push(addCard(next, token))
      break
    }

    case 'buy': {
      // A pile from the reserve takes the place of one that sold out.
      if (next.market[action.cardType] === undefined) {
        const replaced = (Object.keys(next.market) as CardTypeId[]).find((type) => next.market[type] === 0)!
        delete next.market[replaced]
        next.market[action.cardType] = next.reserve[action.cardType]
        delete next.reserve[action.cardType]
      }
      const card = takeFromPile(next, action.cardType)
      paySupplies(turn, CARD_TYPES[action.cardType].price ?? 0)
      turn.hasBought = true
      player.discard.push(card)
      break
    }

    case 'endTurn':
      // Cards that were played but never used go back to the hand, so nothing is lost by accident.
      for (const { card, use } of [...turn.played]) {
        if (isUnused(next, { card, use })) takeBack(next, player, card)
      }
      for (const { card, use } of turn.played) {
        const isUsedUp = use === 'remove' || CARD_TYPES[next.cards[card]].singleUse === (use === 'barrier' ? 'skill' : use)
        ;(isUsedUp ? next.removed : player.discard).push(card)
      }
      drawCards(next, player, HAND_SIZE - player.hand.length)
      next.turn = emptyTurn()
      next.currentPlayer = (next.currentPlayer + 1) % next.players.length
      // Back at the first player: the round is over, so everyone has had equal turns.
      if (next.currentPlayer === 0) next.winner = decideWinner(next)
      break
  }
  return next
}

/**
 * The winner among those at the goal, or null if nobody has arrived. Ties go to whoever has the
 * most barriers, then the furthest barrier. If none of them has a barrier, the first to arrive
 * wins, which is turn order because they all arrived in the same round.
 */
function decideWinner(state: GameState): PlayerId | null {
  const arrived = state.players
    .filter((p) => state.hexes[p.position].isGoal)
    .map(({ id }) => ({ id, barriers: state.barriers.flatMap((b, i) => (b.clearedBy === id ? [i] : [])) }))
  arrived.sort((a, b) => b.barriers.length - a.barriers.length || (b.barriers.at(-1) ?? -1) - (a.barriers.at(-1) ?? -1))
  return arrived[0]?.id ?? null
}

/**
 * Copies everything applyAction may change. The hex objects themselves are shared with
 * the old state, so they must be replaced, never edited. That's much cheaper than a deep copy.
 */
function copyState(state: GameState): GameState {
  return {
    ...state,
    hexes: { ...state.hexes },
    barriers: state.barriers.map((barrier) => ({ ...barrier })),
    visited: [...state.visited],
    players: state.players.map((p) => ({ ...p, deck: [...p.deck], hand: [...p.hand], discard: [...p.discard], tokens: [...p.tokens] })),
    turn: { ...state.turn, played: state.turn.played.map((p) => ({ ...p })) },
    cards: { ...state.cards },
    market: { ...state.market },
    reserve: { ...state.reserve },
    removed: [...state.removed],
  }
}

// These helpers change the private copy made by applyAction.

/** Spends supplies, from cards in the order they were played. */
function paySupplies(turn: TurnState, price: number): void {
  turn.supplies -= price
  for (const played of turn.played.filter((p) => p.use === 'supplies')) {
    const paid = Math.min(price, played.left)
    played.left -= paid
    price -= paid
  }
}

/** Spends movement from the active card, which settles the skill it is used for. */
function payMovement(draft: GameState, terrain: Terrain, cost: number): void {
  const { card, ignoresCost } = activeCard(draft)!
  const played = draft.turn.played.find((p) => p.card === card)!
  played.left -= ignoresCost ? 1 : cost
  played.skill = TERRAIN_SKILL[terrain]
}

/** Takes the top card off a pile on the market or in reserve. */
function takeFromPile(draft: GameState, type: CardTypeId): CardId {
  const piles = draft.market[type] === undefined ? draft.reserve : draft.market
  piles[type] = piles[type]! - 1
  return addCard(draft, type)
}

/** Adds a new physical card of this type to the game. */
function addCard(draft: GameState, type: CardTypeId): CardId {
  let number = 1
  while (Object.hasOwn(draft.cards, `${type}-${number}`)) number++
  draft.cards[`${type}-${number}`] = type
  return `${type}-${number}`
}

/** Returns an unused card to the hand. */
function takeBack({ turn, cards }: GameState, player: Player, card: CardId): void {
  const [played] = turn.played.splice(turn.played.findIndex((p) => p.card === card), 1)
  if (played.use === 'supplies') turn.supplies -= played.left
  else if (played.use === 'remove') turn.removals++
  else if (played.use === 'skill' && CARD_TYPES[cards[card]].skill?.kind === 'freeCard') turn.freeCards--
  ;(CARD_TYPES[cards[card]].isToken ? player.tokens : player.hand).push(card)
}

function reveal(draft: GameState, from: HexId, range: number): void {
  for (const id of Object.keys(draft.hexes) as HexId[]) {
    const hex = draft.hexes[id]
    if (hex.revealed || distance(from, id) > range) continue
    draft.hexes[id] = { ...hex, revealed: true }
    // Seeing a hex beyond a barrier means seeing the barrier too.
    if (hex.section > 0) draft.barriers[hex.section - 1].revealed = true
  }
}

function drawCards(draft: GameState, player: Player, count: number): void {
  for (let i = 0; i < count; i++) {
    if (player.deck.length === 0) {
      if (player.discard.length === 0) return
      ;[player.deck, draft.rngState] = shuffle(player.discard, draft.rngState)
      player.discard = []
    }
    player.hand.push(player.deck.shift()!)
  }
}
