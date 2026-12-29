import { expect } from 'vitest'
import { applyAction, legalActions } from '../engine'
import { TEST_MAP } from '../maps'
import { nextRandom } from '../random'
import { createGame } from '../setup'

/** Plays whole games with random legal actions, checking after each one that nothing broke. */
export function simulateGames(firstSeed: number, lastSeed: number): void {
  for (let seed = firstSeed; seed <= lastSeed; seed++) {
    let state = createGame(TEST_MAP, ['A', 'B', 'C', 'D'].slice(0, 2 + (seed % 3)), seed)
    let rng = seed
    for (let step = 0; step < 5000 && state.winner === null; step++) {
      const actions = legalActions(state)
      const [value, next] = nextRandom(rng)
      rng = next
      state = applyAction(state, actions[Math.floor(value * actions.length)])

      const held = [...state.turn.played, ...state.players.flatMap((p) => [...p.deck, ...p.hand, ...p.discard])]
      if (new Set(held).size !== held.length || held.length !== Object.keys(state.cards).length) {
        throw new Error(`Seed ${seed}, step ${step}: a card was lost or duplicated`)
      }
      const onTheWay = state.players.map((p) => p.position).filter((id) => !state.hexes[id].isGoal)
      if (new Set(onTheWay).size !== onTheWay.length) {
        throw new Error(`Seed ${seed}, step ${step}: two explorers share a hex`)
      }
    }
    expect(state.winner, `seed ${seed} never finished`).not.toBeNull()
    expect(JSON.parse(JSON.stringify(state))).toEqual(state)
  }
}
