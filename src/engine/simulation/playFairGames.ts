import { expect } from 'vitest'
import { chooseAction } from '../computerPlayer'
import { applyAction } from '../engine'
import { createSeededGame } from '../seededGame'
import type { GameState, HexId } from '../types'

/** The same position with everything the computer isn't allowed to know changed. */
function scrambleSecrets(state: GameState): GameState {
  const copy = structuredClone(state)
  for (const id of Object.keys(copy.hexes) as HexId[]) {
    if (!copy.hexes[id].revealed) {
      Object.assign(copy.hexes[id], { terrain: 'cliff', cost: 3, discovery: { token: 'compass', claimedBy: null } })
    }
  }
  for (const barrier of copy.barriers) {
    if (!barrier.revealed) barrier.parts = [{ terrain: 'cliff', isBroken: false }]
  }
  copy.players.forEach((player, i) => {
    if (i === copy.currentPlayer) player.deck.reverse()
    else [player.hand, player.deck] = [player.deck, player.hand]
  })
  return copy
}

/** Plays computer-only games, checking that hidden information never changes a decision. */
export function playFairGames(first: number, last: number): void {
  for (let i = first; i <= last; i++) {
    let state = createSeededGame(['A', 'B', 'C', 'D'].slice(0, 2 + (i % 3)), `fair ${i}`)
    for (let step = 0; step < 3000 && state.winner === null; step++) {
      const action = chooseAction(state)
      if (step % 10 === 0) expect(chooseAction(scrambleSecrets(state)), `game ${i}, step ${step}`).toEqual(action)
      state = applyAction(state, action) // throws if the action is illegal
    }
    expect(state.winner, `game ${i}`).not.toBeNull()
  }
}
