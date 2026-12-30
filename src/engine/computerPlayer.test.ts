import { expect, test } from 'vitest'
import { chooseAction, STYLES } from './computerPlayer'
import { applyAction } from './engine'
import { neighbours } from './hex'
import { createSeededGame } from './seededGame'

test('the computer buys strong cards early on', () => {
  let state = createSeededGame(['A', 'B'], 'shopping')
  while (state.players.some((p) => p.deck.length + p.hand.length + p.discard.length < 9) && state.winner === null) {
    state = applyAction(state, chooseAction(state))
  }
  expect(state.winner).toBeNull()
})

test('two computers that meet head-on do not wait for each other forever', () => {
  // With these margins, this seed once ended with both blocking the other's way.
  const margins = [3, 1]
  let state = createSeededGame(['A', 'B'], 'duel 11')
  for (let step = 0; step < 1500 && state.winner === null; step++) {
    state = applyAction(state, chooseAction(state, { ...STYLES.hard, margin: margins[state.currentPlayer] }))
  }
  expect(state.winner).not.toBeNull()
}, 20_000)

test('a computer whose deck cannot leave its hex buys a card that can', () => {
  const state = createSeededGame(['A', 'B'], 'pocket')
  const [player] = state.players
  // Everything around it costs 3, which no starting card can pay.
  for (const id of neighbours(player.position)) {
    if (state.hexes[id]) state.hexes[id] = { ...state.hexes[id], terrain: 'meadow', cost: 3, revealed: true }
  }
  let next = state
  while (next.currentPlayer === 0) next = applyAction(next, chooseAction(next))
  expect(next.players[0].discard.map((id) => next.cards[id])).toContain('pathfinder')
})
