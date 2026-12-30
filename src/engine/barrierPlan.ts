import { CARD_TYPES, TERRAIN_SKILL } from './cards'
import { movementInUse, movementOf } from './movement'
import type { CardId, GameState, Skill } from './types'

/** Something that can help to open a barrier: a card in the hand, a token, or what a played card has left. */
interface Source {
  card: CardId
  skills: Skill[]
  points: number
  /** How much of a pity it is to use this up. */
  waste: number
}

export interface Way {
  cards: CardId[]
  /** Points on these cards that the barrier doesn't need. They are lost. */
  lost: number
}

function sourcesOf(state: GameState): Source[] {
  const player = state.players[state.currentPlayer]
  const unplayed = [...player.hand, ...player.tokens].flatMap((card): Source[] => {
    const { skill, isToken } = CARD_TYPES[state.cards[card]]
    // Prefer weak cards with a single skill, and save tokens for when nothing else will do.
    return skill?.kind === 'move' ? [{ card, skills: skill.skills, points: skill.points, waste: skill.points + skill.skills.length / 4 + (isToken ? 10 : 0) }] : []
  })
  const inUse = movementInUse(state)
  const played = state.turn.played.flatMap((p): Source[] => {
    const skill = movementOf(state, p)
    // A card that was played but not used at all can still go back to the hand, so it counts too.
    if (skill === null || p.left === 0 || (p.left < skill.points && !inUse.includes(p))) return []
    // What is left on it is gone after this turn anyway, so it goes before an equal card in the hand.
    return [{ card: p.card, skills: p.skill ? [p.skill] : skill.skills, points: p.left, waste: p.left - 0.5 }]
  })
  return [...played, ...unplayed]
}

/** Every way to give each part of a barrier a source that breaks it, as an index per part. */
function divide(state: GameState, barrier: number, sources: Source[]): number[][] {
  const needs = state.barriers[barrier].parts.map((terrain) => TERRAIN_SKILL[terrain])
  const found: number[][] = []
  // Try every source for every part; with at most 3 parts that is quick.
  function assign(choice: number[]): void {
    if (choice.length === needs.length) {
      found.push(choice)
      return
    }
    const need = needs[choice.length]
    sources.forEach(({ skills, points }, i) => {
      // One card can break several parts, but only with one skill.
      const others = needs.filter((_, n) => choice[n] === i)
      if (skills.includes(need) && others.length < points && others.every((skill) => skill === need)) assign([...choice, i])
    })
  }
  assign([])
  return found
}

/** Whether exactly these cards of the current player open a barrier, each of them breaking something. */
export function canOpenWith(state: GameState, barrier: number, cards: CardId[]): boolean {
  const sources = sourcesOf(state).filter(({ card }) => cards.includes(card))
  return sources.length === cards.length && divide(state, barrier, sources).some((choice) => new Set(choice).size === cards.length)
}

/**
 * The different ways in which the current player can open a barrier now, the least wasteful first.
 * Leaves out ways with a card too many, and swapping a card for another of the same kind.
 */
export function waysToOpen(state: GameState, barrier: number): Way[] {
  const sources = sourcesOf(state)
  const sets = new Map(divide(state, barrier, sources).map((choice) => {
    const used = [...new Set(choice)].sort((a, b) => a - b)
    return [used.join(), used]
  }))
  const all = [...sets.values()]
  const needed = all.filter((set) => !all.some((other) => other.length < set.length && other.every((i) => set.includes(i))))

  const different = new Map<string, Source[]>()
  for (const set of needed) {
    const used = set.map((i) => sources[i])
    const kind = used.map(({ card, points }) => `${state.cards[card]} ${points}`).sort().join()
    if (!different.has(kind)) different.set(kind, used)
  }
  const sum = (used: Source[], key: 'waste' | 'points') => used.reduce((total, source) => total + source[key], 0)
  return [...different.values()]
    .sort((a, b) => sum(a, 'waste') - sum(b, 'waste'))
    .map((used) => ({ cards: used.map(({ card }) => card), lost: sum(used, 'points') - state.barriers[barrier].parts.length }))
}
