import { CARD_TYPES, HAND_SIZE } from './cards'
import { distance, neighbours } from './hex'
import { shuffle } from './random'
import { emptyTurn } from './setup'
import type { Action, CardTypeId, GameState, HexId, Player, PlayerId, Skill, Terrain, TurnState } from './types'

/** A hex or a barrier: something that costs movement. */
type Obstacle = { terrain: Terrain; cost: number }

/** Skills that can pay for each terrain, in the order they are spent. */
function payingSkills(terrain: Terrain, movement: Record<Skill, number>): Skill[] {
  switch (terrain) {
    case 'cliff':
      return ['climb']
    case 'marsh':
      return ['wade']
    case 'meadow':
      // Trek is useless elsewhere, so spend it first, then the larger pool.
      return movement.climb >= movement.wade ? ['trek', 'climb', 'wade'] : ['trek', 'wade', 'climb']
  }
}

function whyUnaffordable({ terrain, cost }: Obstacle, { movement }: TurnState): string | null {
  const points = payingSkills(terrain, movement).reduce((sum, skill) => sum + movement[skill], 0)
  return points >= cost ? null : `You need ${cost} movement for this ${terrain}`
}

/** Barriers still standing between two hexes. */
function barriersBetween(state: GameState, a: HexId, b: HexId): number[] {
  const from = Math.min(state.hexes[a].section, state.hexes[b].section)
  const to = Math.max(state.hexes[a].section, state.hexes[b].section)
  const standing: number[] = []
  for (let i = from; i < to; i++) {
    if (state.barriers[i].clearedBy === null) standing.push(i)
  }
  return standing
}

/** Why an action is illegal, or null if it is legal. */
export function whyIllegal(state: GameState, action: Action): string | null {
  if (state.winner !== null) return 'The game is over'
  const player = state.players[state.currentPlayer]
  const { turn } = state

  switch (action.type) {
    case 'playCard':
      return player.hand.includes(action.card) ? null : 'That card is not in your hand'

    case 'move': {
      if (!Object.hasOwn(state.hexes, action.to)) return 'That hex is not on the map'
      if (distance(player.position, action.to) !== 1) return 'You can only move to a neighbouring hex'
      if (state.hexes[player.position].isGoal) return 'You have already arrived'
      const hex = state.hexes[action.to]
      // There is room for everyone at the goal, so nobody can be shut out in the last round.
      if (!hex.isGoal && state.players.some((p) => p.position === action.to)) return 'Another explorer is there'
      if (barriersBetween(state, player.position, action.to).length > 0) return 'A barrier is in the way'
      return whyUnaffordable(hex, turn)
    }

    case 'clearBarrier': {
      const barrier = state.barriers[action.barrier]
      if (!barrier) return 'There is no such barrier'
      if (barrier.clearedBy !== null) return 'That barrier is already cleared'
      const isBesideIt = neighbours(player.position).some(
        (id) => Object.hasOwn(state.hexes, id) && barriersBetween(state, player.position, id).includes(action.barrier),
      )
      return isBesideIt ? whyUnaffordable(barrier, turn) : 'You must stand next to the barrier'
    }

    case 'buy': {
      const { price } = CARD_TYPES[action.cardType]
      if (price === null) return 'That card is not for sale'
      if (turn.hasBought) return 'You can only buy one card per turn'
      if (!state.market[action.cardType]) return 'That card is sold out'
      return turn.supplies >= price ? null : `You need ${price} supplies`
    }

    case 'endTurn':
      return null
  }
}

/** Every legal action. The interface can highlight these; a computer opponent can pick from them. */
export function legalActions(state: GameState): Action[] {
  const player = state.players[state.currentPlayer]
  const candidates: Action[] = [
    ...player.hand.flatMap((card): Action[] => [
      { type: 'playCard', card, use: 'skill' },
      { type: 'playCard', card, use: 'supplies' },
    ]),
    ...neighbours(player.position).map((to): Action => ({ type: 'move', to })),
    ...state.barriers.map((_, barrier): Action => ({ type: 'clearBarrier', barrier })),
    ...(Object.keys(state.market) as CardTypeId[]).map((cardType): Action => ({ type: 'buy', cardType })),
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
      turn.played.push(action.card)
      if (action.use === 'supplies') turn.supplies += card.supplies
      else if (card.skill.kind === 'move') turn.movement[card.skill.skill] += card.skill.points
      else reveal(next, player.position, card.skill.range)
      break
    }

    case 'move': {
      const hex = next.hexes[action.to]
      pay(hex, turn)
      player.position = action.to
      reveal(next, action.to, 1)
      break
    }

    case 'clearBarrier': {
      const barrier = next.barriers[action.barrier]
      pay(barrier, turn)
      barrier.clearedBy = player.id
      break
    }

    case 'buy': {
      const stock = next.market[action.cardType] ?? 0
      const card = `${action.cardType}-${stock}` // stock only falls, so this is unique
      next.cards[card] = action.cardType
      next.market[action.cardType] = stock - 1
      turn.supplies -= CARD_TYPES[action.cardType].price ?? 0
      turn.hasBought = true
      player.discard.push(card)
      break
    }

    case 'endTurn':
      player.discard.push(...turn.played)
      drawUpToHandSize(next, player)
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
    players: state.players.map((p) => ({ ...p, deck: [...p.deck], hand: [...p.hand], discard: [...p.discard] })),
    turn: { ...state.turn, movement: { ...state.turn.movement }, played: [...state.turn.played] },
    cards: { ...state.cards },
    market: { ...state.market },
  }
}

// These helpers change the private copy made by applyAction.

function pay({ terrain, cost }: Obstacle, turn: TurnState): void {
  for (const skill of payingSkills(terrain, turn.movement)) {
    const paid = Math.min(cost, turn.movement[skill])
    turn.movement[skill] -= paid
    cost -= paid
  }
}

function reveal(draft: GameState, from: HexId, range: number): void {
  for (const id of Object.keys(draft.hexes) as HexId[]) {
    const hex = draft.hexes[id]
    if (!hex.revealed && distance(from, id) <= range) draft.hexes[id] = { ...hex, revealed: true }
  }
}

function drawUpToHandSize(draft: GameState, player: Player): void {
  while (player.hand.length < HAND_SIZE) {
    if (player.deck.length === 0) {
      if (player.discard.length === 0) return
      ;[player.deck, draft.rngState] = shuffle(player.discard, draft.rngState)
      player.discard = []
    }
    player.hand.push(player.deck.shift()!)
  }
}
