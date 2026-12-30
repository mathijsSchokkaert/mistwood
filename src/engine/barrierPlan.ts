import { CARD_TYPES, TERRAIN_SKILL } from './cards'
import { activeCard } from './engine'
import type { CardId, GameState } from './types'

export interface BreakStep {
  part: number
  /** The card that breaks it: the one in use, or one that must be played first. */
  card: CardId
}

/**
 * Which cards the current player can use to break everything that is left of a barrier this turn,
 * wasting as little as possible. Null if their cards can't. The steps are in the order to
 * take them: the strongest card last, because what it has left can still be used to move.
 */
export function planBarrier(state: GameState, barrier: number): BreakStep[] | null {
  const player = state.players[state.currentPlayer]
  const active = activeCard(state)
  const unplayed = [...player.hand, ...player.tokens].flatMap((card) => {
    const { skill, isToken } = CARD_TYPES[state.cards[card]]
    // Prefer weak cards with a single skill, and save tokens for when nothing else will do.
    return skill?.kind === 'move' ? [{ card, skills: skill.skills, points: skill.points, waste: skill.points + skill.skills.length / 4 + (isToken ? 10 : 0) }] : []
  })
  // The card in use comes first, because playing another one ends it.
  const { parts: allParts } = state.barriers[barrier]
  const sources = active && active.left > 0 ? [{ card: active.card, skills: active.skills, points: active.left, waste: 0 }, ...unplayed] : unplayed
  const parts = allParts.flatMap(({ terrain, isBroken }, part) => (isBroken ? [] : [{ part, skill: TERRAIN_SKILL[terrain] }]))

  let best: { choice: number[]; waste: number } | null = null
  // Try every card for every part; with at most 3 parts that is quick.
  function assign(choice: number[]): void {
    if (choice.length === parts.length) {
      const waste = [...new Set(choice)].reduce((sum, i) => sum + sources[i].waste, 0)
      if (best === null || waste < best.waste) best = { choice, waste }
      return
    }
    const { skill } = parts[choice.length]
    sources.forEach(({ skills, points }, i) => {
      // One card can break several parts, but only with one skill.
      const others = parts.filter((_, n) => choice[n] === i)
      if (skills.includes(skill) && others.length < points && others.every((part) => part.skill === skill)) assign([...choice, i])
    })
  }
  assign([])
  const found = best as { choice: number[] } | null
  if (found === null) return null
  return found.choice
    .map((source, i) => ({ source, part: parts[i].part }))
    .sort((a, b) => sources[a.source].waste - sources[b.source].waste || a.source - b.source)
    .map(({ source, part }) => ({ part, card: sources[source].card }))
}
