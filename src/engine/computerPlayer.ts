import { CARD_TYPES, STARTING_DECK, TERRAIN_SKILL } from './cards'
import { planBarrier } from './barrierPlan'
import { tokenPrice } from './discoveries'
import { activeCard, barriersBetween, isReserveOpen, whyIllegal } from './engine'
import { neighbours } from './hex'
import type { Action, Barrier, CardId, CardTypeId, GameState, Hex, HexId, Player, Skill, Terrain } from './types'

// The computer plays fair: it never looks at the terrain under the mist, the order of its deck
// or the other players' cards. It has no memory either; it looks afresh before every action.

export type Level = 'easy' | 'normal' | 'hard'

interface Style {
  /** It buys a card if that saves this many more card draws than its price. */
  margin: number
  /** Whether it stops to pick up tokens. */
  takesTokens: boolean
  /** Whether it plays the card that gets furthest, or just the first one that helps. */
  playsBestCard: boolean
}

/** All levels follow the same rules and know the same things; the lower ones choose worse. */
export const STYLES: Record<Level, Style> = {
  easy: { margin: 40, takesTokens: false, playsBestCard: false },
  normal: { margin: 8, takesTokens: false, playsBestCard: true },
  hard: { margin: 3, takesTokens: true, playsBestCard: true },
}

const TERRAINS: Terrain[] = ['meadow', 'cliff', 'marsh']
const BUYABLE = (Object.keys(CARD_TYPES) as CardTypeId[]).filter((type) => CARD_TYPES[type].price !== null)
/**
 * Extra effort for a hex where another explorer stands: often worth a way around, never impossible.
 * Without it, two computers that meet head-on would wait for each other forever.
 */
const OCCUPIED_EFFORT = 10
/** How much effort a detour to a discovery is worth. */
const DISCOVERY_VALUE = 1
const MIN_EFFORT = 0.5
/** Closer to the goal than this, a token would come too late to earn back its price. */
const TOO_LATE_FOR_TOKENS = 5
/**
 * The effort of something this deck can never pay for. Not Infinity, or it would see no difference
 * between cards when it is stuck, for example after a one-use card took it somewhere closed off.
 */
const IMPOSSIBLE_EFFORT = 200
/** A card that can be used once is worth this fraction of one that keeps coming back. */
const SINGLE_USE_VALUE = 0.3
/**
 * A Guide helps on every terrain, but only for one of them at a time, so counting it fully for each
 * makes it look too good. This value won most games against the others tried.
 */
const GUIDE_VALUE = 0.5
/** How far ahead it looks when deciding which cards to keep for next turn, and how many it keeps. */
const LOOK_AHEAD = 3
const MAX_KEPT = 3

/** What remains of a card's points after paying this cost, or null if it can't pay. */
function pay(type: CardTypeId, terrain: Terrain, cost: number, left: number): number | null {
  const { skill } = CARD_TYPES[type]
  if (skill?.kind !== 'move' || !skill.skills.includes(TERRAIN_SKILL[terrain])) return null
  const price = skill.ignoresCost ? 1 : cost
  return left >= price ? left - price : null
}

const movementPoints = (type: CardTypeId) => {
  const { skill } = CARD_TYPES[type]
  return skill?.kind === 'move' ? skill.points : 0
}

const skillsOf = (type: CardTypeId): Skill[] => {
  const { skill } = CARD_TYPES[type]
  return skill?.kind === 'move' ? skill.skills : []
}

/** How many times a fresh card can pay this cost. */
function timesPayable(type: CardTypeId, terrain: Terrain, cost: number): number {
  let times = 0
  for (let left = pay(type, terrain, cost, movementPoints(type)); left !== null; left = pay(type, terrain, cost, left)) times++
  return times
}

type Effort = (obstacle: { terrain: Terrain; cost: number }) => number

/**
 * How many cards this deck has to draw, on average, to get past an obstacle. A card counts for
 * every time it could pay the full cost, because one card must pay it all.
 */
function effortWith(deck: CardTypeId[]): Effort {
  const value = (type: CardTypeId) => (type === 'guide' ? GUIDE_VALUE : CARD_TYPES[type].singleUse === 'skill' ? SINGLE_USE_VALUE : 1)
  // Cards that draw others make the deck effectively smaller.
  const drawn = deck.reduce((sum, type) => {
    const { skill } = CARD_TYPES[type]
    return skill?.kind === 'draw' ? sum + skill.cards * value(type) : sum
  }, 0)
  const size = Math.max(1, deck.length - drawn)
  const table = {} as Record<Terrain, number[]>
  for (const terrain of TERRAINS) {
    table[terrain] = [0, 1, 2, 3].map((cost) =>
      cost === 0 ? 0 : Math.min(IMPOSSIBLE_EFFORT, size / deck.reduce((sum, type) => sum + timesPayable(type, terrain, cost) * value(type), 0)),
    )
  }
  return ({ terrain, cost }) => table[terrain][cost]
}

/** Parts it expects in a barrier it cannot see yet. */
const EXPECTED_PARTS = 2

const isKnownFire = (hex: Hex) => hex.revealed && hex.terrain === 'fire'

/** Estimates the effort from every hex to the goal for a given deck. */
type RouteFinder = (effort: Effort) => Record<HexId, number>

/**
 * Prepares the map once, as numbered hexes in arrays, so that comparing many possible purchases
 * stays fast. The result works backwards from the goal.
 */
function createRouteFinder(state: GameState): RouteFinder {
  const ids = Object.keys(state.hexes) as HexId[]
  const index = new Map(ids.map((id, i) => [id, i]))
  const occupied = new Set(state.players.filter((_, i) => i !== state.currentPlayer).map((p) => p.position))
  for (const id of occupied) if (state.hexes[id].isGoal) occupied.delete(id) // everyone fits there
  const hexes = ids.map((id) => state.hexes[id])
  // From each hex: the hexes one step further from the goal, and the barriers in between.
  const links = ids.map((id) =>
    neighbours(id).flatMap((from) => {
      const i = index.get(from)
      if (i === undefined || isKnownFire(hexes[i])) return []
      const isBorder = hexes[i].section !== state.hexes[id].section
      return [{ from: i, barriers: isBorder ? barriersBetween(state, from, id).map((b) => state.barriers[b]) : [] }]
    }),
  )

  return (effort) => {
    // Under the mist, expect a mix of easy hexes with some detours.
    const mist =
      1.3 *
      (0.5 * effort({ terrain: 'meadow', cost: 1 }) +
        0.25 * effort({ terrain: 'cliff', cost: 1 }) +
        0.25 * effort({ terrain: 'marsh', cost: 1 }))
    const cost = (hex: Hex) => (!hex.revealed ? mist : hex.terrain === 'fire' ? Infinity : effort({ terrain: hex.terrain, cost: hex.cost }))
    const effortFor = ({ parts, revealed }: Barrier) =>
      revealed
        ? parts.reduce((sum, { terrain, isBroken }) => (isBroken ? sum : sum + effort({ terrain, cost: 1 })), 0)
        : (EXPECTED_PARTS / TERRAINS.length) * TERRAINS.reduce((sum, terrain) => sum + effort({ terrain, cost: 1 }), 0)
    const bonus = (hex: Hex) => (hex.revealed && hex.discovery?.claimedBy === null ? DISCOVERY_VALUE : 0)
    const enter = hexes.map((hex, i) => Math.max(MIN_EFFORT, cost(hex) - bonus(hex)) + (occupied.has(ids[i]) ? OCCUPIED_EFFORT : 0))
    const totals = hexes.map((hex) => (hex.isGoal ? 0 : Infinity))
    const queue = totals.flatMap((total, i) => (total === 0 ? [i] : []))
    const isQueued = hexes.map((hex) => hex.isGoal)
    for (let next = 0; next < queue.length; next++) {
      const hex = queue[next]
      isQueued[hex] = false
      for (const { from, barriers } of links[hex]) {
        let total = totals[hex] + enter[hex]
        for (const barrier of barriers) total += effortFor(barrier)
        if (total >= totals[from]) continue
        totals[from] = total
        if (!isQueued[from]) queue.push(from)
        isQueued[from] = true
      }
    }
    return Object.fromEntries(ids.flatMap((id, i) => (totals[i] < Infinity ? [[id, totals[i]]] : [])))
  }
}

interface Plan {
  /** How much closer to the goal this gets, in effort. */
  progress: number
  /** The first action of the plan. */
  action: Action | null
}

/** The furthest one card can bring the player, over hexes that are visible and free. */
function planWithCard(state: GameState, player: Player, type: CardTypeId, left: number, skills: Skill[], costs: Record<HexId, number>): Plan {
  // A card with several skills is used for only one of them, so compare them.
  return skills
    .map((skill) => planWithSkill(state, player, type, left, skill, costs))
    .reduce((best, plan) => (plan.progress > best.progress ? plan : best), { progress: 0, action: null })
}

function planWithSkill(state: GameState, player: Player, type: CardTypeId, left: number, skill: Skill, costs: Record<HexId, number>): Plan {
  let best: Plan = { progress: 0, action: null }
  const payAs = (terrain: Terrain, cost: number, points: number) => (TERRAIN_SKILL[terrain] === skill ? pay(type, terrain, cost, points) : null)
  /** The most points left on arrival at each hex so far; arriving with fewer is pointless. */
  const visited = new Map<HexId, number>()

  function explore(here: HexId, pointsLeft: number, first: Action | null, cleared: number[]) {
    if ((visited.get(here) ?? -1) >= pointsLeft) return
    visited.set(here, pointsLeft)
    const progress = costs[player.position] - costs[here]
    if (progress > best.progress + 1e-9) best = { progress, action: first }
    if (state.hexes[here].isGoal) return
    for (const to of neighbours(here)) {
      if (!Object.hasOwn(state.hexes, to)) continue
      const hex = state.hexes[to]
      if (!hex.revealed || hex.terrain === 'fire' || costs[to] === undefined) continue
      if (!hex.isGoal && state.players.some((p) => p.position === to)) continue

      let remaining: number | null = pointsLeft
      let next: Action = { type: 'move', to }
      const [barrier] = barriersBetween(state, here, to).filter((b) => !cleared.includes(b))
      if (barrier !== undefined) {
        // What a hidden barrier takes only shows once the player stands beside it.
        const { parts, revealed } = state.barriers[barrier]
        if (!revealed) continue
        // All of it has to break this turn. If that takes several cards, chooseAction handles it.
        const left = parts.filter((part) => !part.isBroken)
        for (const { terrain } of left) remaining = remaining === null ? null : payAs(terrain, 1, remaining)
        if (remaining === null) continue
        next = { type: 'breakBarrier', barrier, part: parts.indexOf(left[0]) }
        // Opening it is progress in itself, even if another card has to make the move.
        const gain = costs[player.position] - costs[here] + left.length
        if (costs[to] < costs[here] && gain > best.progress) best = { progress: gain, action: first ?? next }
      }
      remaining = payAs(hex.terrain, hex.cost, remaining)
      if (remaining === null) continue
      explore(to, remaining, first ?? next, barrier === undefined ? cleared : [...cleared, barrier])
    }
  }

  explore(player.position, left, null, [])
  return best
}

/** Cards that will help on the next few hexes of the best route. */
function cardsToKeep(state: GameState, player: Player, costs: Record<HexId, number>): CardId[] {
  const kept: CardId[] = []
  let here = player.position
  for (let i = 0; i < LOOK_AHEAD && kept.length < MAX_KEPT; i++) {
    const [to] = neighbours(here)
      .filter((id) => costs[id] !== undefined && costs[id] < costs[here])
      .sort((a, b) => costs[a] - costs[b])
    if (to === undefined || !state.hexes[to].revealed) break
    const parts = barriersBetween(state, here, to).flatMap((b) => (state.barriers[b].revealed ? state.barriers[b].parts : []))
    const ahead = [...parts.filter((part) => !part.isBroken).map(({ terrain }) => ({ terrain, cost: 1 })), state.hexes[to]]
    for (const { terrain, cost } of ahead) {
      if (terrain === 'fire') continue
      const card = player.hand.find((id) => !kept.includes(id) && timesPayable(state.cards[id], terrain, cost) > 0)
      if (card !== undefined && kept.length < MAX_KEPT) kept.push(card)
    }
    here = to
  }
  return kept
}

/** Picks the computer's next action; call it again until its turn ends. */
export function chooseAction(state: GameState, { margin, takesTokens, playsBestCard }: Style = STYLES.hard): Action {
  const player = state.players[state.currentPlayer]
  const { turn } = state
  if (state.hexes[player.position].isGoal) return { type: 'endTurn' }

  const types = [...player.deck, ...player.hand, ...player.discard, ...turn.played.filter(({ card, use }) => use !== 'remove' && !CARD_TYPES[state.cards[card]].isToken).map(({ card }) => card)].map((id) => state.cards[id])
  const findRoutes = createRouteFinder(state)
  const costs = findRoutes(effortWith(types))

  const costWith = (deck: CardTypeId[]) => findRoutes(effortWith(deck))[player.position] ?? Infinity

  // More cards mean more choice, so draw before deciding anything else.
  const drawing = [...player.tokens, ...player.hand].find((card) => CARD_TYPES[state.cards[card]].skill?.kind === 'draw')
  if (drawing !== undefined) return { type: 'playCard', card: drawing, use: 'skill' }

  // Open a barrier on the way if these cards can do it this turn. Nothing may interrupt that.
  const beyond = neighbours(player.position).filter((id) => costs[id] < costs[player.position])
  for (const barrier of new Set(beyond.flatMap((id) => barriersBetween(state, player.position, id)))) {
    const step = planBarrier(state, barrier)?.[0]
    if (step === undefined) continue
    if (step.card === activeCard(state)?.card) return { type: 'breakBarrier', barrier, part: step.part }
    return { type: 'playCard', card: step.card, use: 'skill' }
  }

  const gainOf = (type: CardTypeId) => costs[player.position] - costWith([...types, type])
  const isWeak = (id: CardId) => STARTING_DECK.includes(state.cards[id])

  // A free card has no price, so take whichever helps most.
  const [free] = BUYABLE.filter((cardType) => whyIllegal(state, { type: 'takeCard', cardType }) === null)
    .map((type) => ({ type, gain: gainOf(type) }))
    .sort((a, b) => b.gain - a.gain)
  if (free !== undefined && free.gain > 0) return { type: 'takeCard', cardType: free.type }

  /** The best card to buy with this many supplies, if one is worth it. */
  const bestPurchase = (supplies: number) =>
    BUYABLE.filter((type) => {
      const isOnOffer = state.market[type] || (state.reserve[type] && isReserveOpen(state))
      return isOnOffer && supplies >= CARD_TYPES[type].price!
    })
      .map((type) => ({ type, gain: gainOf(type) - CARD_TYPES[type].price! }))
      .filter(({ gain }) => gain >= margin)
      .sort((a, b) => b.gain - a.gain)
      .at(0)
  const weak = player.hand.filter(isWeak)
  const supplies = weak.reduce((sum, id) => sum + CARD_TYPES[state.cards[id]].supplies, turn.supplies)
  // A Coin Purse only helps to buy, so it is spent before any card.
  const purse = player.tokens.find((id) => CARD_TYPES[state.cards[id]].supplies > 0)
  const purseSupplies = purse === undefined ? 0 : CARD_TYPES[state.cards[purse]].supplies

  // Pay for a token here with the least useful cards.
  const { discovery } = state.hexes[player.position]
  if (takesTokens && discovery?.claimedBy === null && costs[player.position] > TOO_LATE_FOR_TOKENS) {
    if (whyIllegal(state, { type: 'claim' }) === null) return { type: 'claim' }
    const paid = turn.played.filter(({ use, left }) => use === 'discard' && left > 0).length
    if (player.hand.length >= tokenPrice(discovery.token) - paid) {
      const useful = cardsToKeep(state, player, costs)
      const value = (id: CardId) => (useful.includes(id) ? 2 : 0) + (isWeak(id) ? 0 : 1)
      const [card] = player.hand.toSorted((a, b) => value(a) - value(b))
      return { type: 'playCard', card, use: 'discard' }
    }
  }

  // Finish the card in use first.
  const active = activeCard(state)
  if (active !== null && active.left > 0) {
    const { action } = planWithCard(state, player, state.cards[active.card], active.left, active.skills, costs)
    if (action !== null) return action
  }

  // Invest weak cards in a strong one if the rest of the journey gets that much shorter.
  const purchase = turn.hasBought ? undefined : bestPurchase(supplies + purseSupplies)
  if (purchase !== undefined) {
    const buy: Action = { type: 'buy', cardType: purchase.type }
    return whyIllegal(state, buy) === null ? buy : { type: 'playCard', card: purse ?? weak[0], use: 'supplies' }
  }

  // Play the card that gets furthest; if several do, the one that wastes least.
  const bestPlay = (cards: CardId[]) =>
    cards
    .flatMap((card) => {
      const size = movementPoints(state.cards[card])
      return size === 0 ? [] : [{ card, size, ...planWithCard(state, player, state.cards[card], size, skillsOf(state.cards[card]), costs) }]
    })
    .filter(({ action }) => action !== null)
    .sort((a, b) => (playsBestCard ? b.progress - a.progress || a.size - b.size : 0))
    .at(0)
  // Tokens can wait, so they only help out when no card gets any further.
  const play = bestPlay(player.hand) ?? bestPlay(player.tokens)
  if (play !== undefined) return { type: 'playCard', card: play.card, use: 'skill' }

  // Stuck for this turn: keep what helps soon, and cycle the rest to draw new cards.
  const kept = cardsToKeep(state, player, costs)
  const spare = player.hand.filter((card) => !kept.includes(card))
  // Better still, get rid of a weak card for good if the deck improves without it.
  const [removal] = spare
    .filter((card) => isWeak(card) && whyIllegal(state, { type: 'playCard', card, use: 'remove' }) === null)
    .map((card) => ({ card, cost: costWith(types.toSpliced(types.indexOf(state.cards[card]), 1)) }))
    .sort((a, b) => a.cost - b.cost)
  if (removal !== undefined && removal.cost < costs[player.position]) return { type: 'playCard', card: removal.card, use: 'remove' }
  return spare.length === 0 ? { type: 'endTurn' } : { type: 'playCard', card: spare[0], use: 'discard' }
}
