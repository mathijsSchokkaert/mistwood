import { expect, test } from 'vitest'
import { applyAction, whyIllegal } from './engine'
import { neighbours } from './hex'
import { reachWith } from './reach'
import { createSeededGame } from './seededGame'
import type { Action, CardTypeId, GameState, HexId } from './types'

function position(game: GameState, type: CardTypeId): GameState {
  const state = structuredClone(game)
  for (const id of Object.keys(state.hexes) as HexId[]) state.hexes[id] = { ...state.hexes[id], revealed: true }
  state.barriers.forEach((barrier) => (barrier.revealed = true))
  state.players[0].hand = ['x']
  state.cards.x = type
  // Start beside the first barrier, where there is most to see.
  const spot = (Object.keys(state.hexes) as HexId[]).find(
    (id) => state.hexes[id].section === 0 && state.hexes[id].terrain !== 'fire' && neighbours(id).some((n) => state.hexes[n]?.section === 1),
  )!
  state.players[0].position = spot
  return state
}

/** Finds the same hexes the slow way, by trying every legal move. */
function byPlaying(start: GameState): Set<HexId> {
  const reached = new Set<HexId>()
  const seen = new Set<string>()
  const waiting = [applyAction(start, { type: 'playCard', card: 'x', use: 'skill' })]
  for (const state of waiting) {
    const steps: Action[] = [
      ...neighbours(state.players[0].position).map((to): Action => ({ type: 'move', to })),
      ...state.barriers.flatMap(({ parts }, barrier) => parts.map((_, part): Action => ({ type: 'breakBarrier', barrier, part }))),
    ]
    for (const action of steps) {
      if (whyIllegal(state, action) !== null) continue
      const next = applyAction(state, action)
      const key = JSON.stringify([next.players[0].position, next.turn.played, next.barriers])
      if (seen.has(key)) continue
      seen.add(key)
      waiting.push(next)
      if (next.players[0].position !== start.players[0].position) reached.add(next.players[0].position)
    }
  }
  return reached
}

test('the preview shows exactly the hexes that legal moves can reach', () => {
  let total = 0
  const games = Array.from({ length: 12 }, (_, i) => createSeededGame(['A', 'B'], `reach ${i}`))
  for (const type of ['porter', 'pathfinder', 'mountaineer', 'ferryman', 'veteran', 'wayfinder', 'balloon'] as const) {
    for (const [i, game] of games.entries()) {
      const state = position(game, type)
      const reach = reachWith(state, 'x')
      expect([...reach].toSorted(), `${type} on map ${i}`).toEqual([...byPlaying(state)].toSorted())
      total += reach.size
    }
  }
  expect(total).toBeGreaterThan(100)
})

test('a card that does not move reaches nothing', () => {
  expect(reachWith(position(createSeededGame(['A', 'B'], 'reach'), 'lanternBearer'), 'x').size).toBe(0)
})
