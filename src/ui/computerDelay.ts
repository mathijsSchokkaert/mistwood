import type { Action } from '../engine/types'

/** Pause before each kind of computer action, so people can follow what it does. */
export const COMPUTER_DELAY_MS: Record<Action['type'], number> = {
  playCard: 750,
  takeBack: 750,
  move: 700,
  breakBarrier: 900,
  claim: 900,
  buy: 900,
  takeCard: 900,
  endTurn: 1100,
}
