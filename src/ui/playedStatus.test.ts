import { expect, test } from 'vitest'
import { applyAction } from '../engine/engine'
import { hexAt } from '../engine/hex'
import type { Action, CardUse } from '../engine/types'
import { scene } from '../lessons/lesson'
import { playedStatus } from './playedStatus'

const start = scene({
  rows: ['m1 m1 m1 m1', 'm1 m1 m1 m1'],
  at: hexAt(0, 0),
  rivalAt: hexAt(0, 1),
  hand: ['pathfinder', 'porter', 'climber', 'quartermaster'],
})
const play = (i: number, use: CardUse = 'skill'): Action => ({ type: 'playCard', card: `hand-${i}`, use })
const step: Action = { type: 'move', to: hexAt(1, 0) }
const statuses = (...actions: Action[]) => {
  const state = actions.reduce(applyAction, start)
  return state.turn.played.map((played) => playedStatus(state, played))
}

test('a card stays selected while it can still do something', () => {
  expect(statuses(play(0))).toEqual(['selected'])
  expect(statuses(play(0), step)).toEqual(['selected'])
  expect(statuses(play(1), step)).toEqual(['spent'])
  expect(statuses(play(3, 'supplies'), play(1, 'supplies'))).toEqual(['selected', 'selected'])
})

test('a card is spent when its last points are lost', () => {
  expect(statuses(play(0), step, play(2))).toEqual(['spent', 'selected'])
})

test('a discarded card has its own look', () => {
  expect(statuses(play(2, 'discard'))).toEqual(['discarded'])
})
