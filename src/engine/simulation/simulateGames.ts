import { expect } from 'vitest'
import { applyAction, legalActions, whyIllegal } from '../engine'
import { nextRandom } from '../random'
import { createGame } from '../setup'
import { TEST_MAP } from '../testMap'
import type { Action } from '../types'

/** The test map with some tokens to find. */
const hexes = { ...TEST_MAP.hexes }
for (const [id, token] of [['1,1', 'coinPurse'], ['3,1', 'fieldNotes'], ['4,1', 'compass']] as const) {
  hexes[id] = { ...hexes[id], discovery: { token, claimedBy: null } }
}
const map = { ...TEST_MAP, hexes }

/** Plays whole games with random legal actions, checking after each one that nothing broke. */
export function simulateGames(firstSeed: number, lastSeed: number): void {
  for (let seed = firstSeed; seed <= lastSeed; seed++) {
    let state = createGame(map, ['A', 'B', 'C', 'D'].slice(0, 2 + (seed % 3)), seed)
    let rng = seed
    for (let step = 0; step < 20_000 && state.winner === null; step++) {
      // Now and then take a card back, if that's allowed.
      const [chance, afterChance] = nextRandom(rng)
      rng = afterChance
      const { played } = state.turn
      const lastPlayed = chance < 0.05 ? played[Math.floor(chance * 20 * played.length)] : undefined
      const takeBack: Action | null = lastPlayed ? { type: 'takeBack', card: lastPlayed.card } : null
      const undo = takeBack !== null && whyIllegal(state, takeBack) === null
      const actions = undo ? [takeBack] : legalActions(state)
      const [value, next] = nextRandom(rng)
      rng = next
      state = applyAction(state, actions[Math.floor(value * actions.length)])

      const held = [...state.turn.played.map(({ card }) => card), ...state.removed, ...state.players.flatMap((p) => [...p.deck, ...p.hand, ...p.discard, ...p.tokens])]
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
