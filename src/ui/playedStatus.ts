import { whyIllegal } from '../engine/engine'
import { movementInUse, movementOf } from '../engine/movement'
import type { GameState, PlayedCard } from '../engine/types'

/** What a played card looks like: it can still do something, it is spent, or it is on its way out of the hand. */
export type PlayedStatus = 'selected' | 'spent' | 'discarded'

export function playedStatus(state: GameState, played: PlayedCard): PlayedStatus {
  if (played.use === 'discard' || played.use === 'remove') return 'discarded'
  if (whyIllegal(state, { type: 'takeBack', card: played.card }) === null) return 'selected'
  // Movement can also be left on a card that was given up by playing another one.
  const isUsable = movementOf(state, played) === null ? played.left > 0 : movementInUse(state).some(({ card }) => card === played.card)
  return isUsable ? 'selected' : 'spent'
}
