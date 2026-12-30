import { CARD_TYPES, TERRAIN_SKILL } from './cards'
import { activeCard, barriersBetween } from './engine'
import { neighbours } from './hex'
import type { CardId, GameState, HexId } from './types'

/**
 * Every hex the current player could get to with this one card, over tiles everyone can see. That
 * includes going through a barrier if the card can open it alone. Empty if it isn't a movement card.
 */
export function reachWith(state: GameState, card: CardId): Set<HexId> {
  const reached = new Set<HexId>()
  const { skill } = CARD_TYPES[state.cards[card]]
  const { position } = state.players[state.currentPlayer]
  if (skill?.kind !== 'move' || state.hexes[position].isGoal) return reached

  const active = activeCard(state)
  const isActive = active?.card === card
  const isPlayed = state.turn.played.some((played) => played.card === card)
  if (isPlayed && !isActive) return reached // its points are lost

  // A card is used for one skill only, so follow each of them separately.
  for (const chosen of isActive ? active.skills : skill.skills) {
    const mostLeft = new Map<HexId, number>()
    const visit = (here: HexId, left: number) => {
      if ((mostLeft.get(here) ?? -1) >= left) return
      mostLeft.set(here, left)
      if (here !== position) reached.add(here)
      if (state.hexes[here].isGoal) return
      for (const to of neighbours(here)) {
        const hex = state.hexes[to]
        if (!hex?.revealed || hex.terrain === 'fire' || TERRAIN_SKILL[hex.terrain] !== chosen) continue
        if (!hex.isGoal && state.players.some((p) => p.position === to)) continue
        const barriers = barriersBetween(state, here, to).map((i) => state.barriers[i])
        const parts = barriers.flatMap((barrier) => barrier.parts).filter((part) => !part.isBroken)
        if (barriers.some((b) => !b.revealed) || parts.some(({ terrain }) => TERRAIN_SKILL[terrain] !== chosen)) continue
        const after = left - (skill.ignoresCost ? 1 : hex.cost) - parts.length
        if (after >= 0) visit(to, after)
      }
    }
    visit(position, isActive ? active.left : skill.points)
  }
  return reached
}
