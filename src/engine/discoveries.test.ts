import { describe, expect, test } from 'vitest'
import { findPath, onlyOnes } from './easyRoute'
import { applyAction, whyIllegal } from './engine'
import { activeCard } from './movement'
import { SECTIONS_PER_GAME } from './sections'
import { createMap } from './seededGame'
import { createGame } from './setup'
import { TEST_MAP } from './testMap'
import type { Action, CardTypeId, GameState, Hex, TokenId } from './types'

/** A game where the first player stands on a tile with this token, with these cards in hand (h0, h1, ...). */
function gameAt(token: TokenId, hand: CardTypeId[]): GameState {
  const state = createGame(TEST_MAP, ['Ada', 'Ben'], 1)
  hand.forEach((type, i) => (state.cards[`h${i}`] = type))
  state.players[0].hand = hand.map((_, i) => `h${i}`)
  state.hexes[state.players[0].position].discovery = { token, claimedBy: null }
  return state
}
const run = (state: GameState, ...actions: Action[]) => actions.reduce(applyAction, state)
const discard = (card: string): Action => ({ type: 'playCard', card, use: 'discard' })
const claim: Action = { type: 'claim' }
const use: Action = { type: 'playCard', card: 'rope-1', use: 'skill' }

describe('discoveries', () => {
  test('cost discarded cards, which are final once they have paid', () => {
    const start = gameAt('compass', ['porter', 'wader', 'climber'])
    expect(whyIllegal(start, claim)).toMatch('Discard 2 cards')
    const one = run(start, discard('h0'))
    expect(whyIllegal(one, claim)).toMatch('Discard 1 card ')
    expect(whyIllegal(one, { type: 'takeBack', card: 'h0' })).toBeNull()
    const claimed = run(one, discard('h1'), claim)
    expect(whyIllegal(claimed, { type: 'takeBack', card: 'h0' })).toMatch('already used')
    expect(run(claimed, { type: 'endTurn' }).players[0].discard).toEqual(expect.arrayContaining(['h0', 'h1']))
  })

  test('give one token, only to the first explorer to claim them', () => {
    const claimed = run(gameAt('fieldNotes', ['porter', 'wader']), discard('h0'), claim)
    expect(claimed.hexes['0,0'].discovery?.claimedBy).toBe('p1')
    expect(claimed.players[0].tokens).toEqual(['fieldNotes-1'])
    expect(whyIllegal(run(claimed, discard('h1')), claim)).toMatch('nothing left')
    expect(whyIllegal(createGame(TEST_MAP, ['Ada', 'Ben'], 1), claim)).toMatch('nothing to find')
  })

  test('a token can wait for a later turn, and leaves the game once used', () => {
    const later = run(gameAt('rope', ['porter']), discard('h0'), claim, { type: 'endTurn' }, { type: 'endTurn' })
    expect(later.players[0].tokens).toEqual(['rope-1'])
    expect(whyIllegal(later, discard('rope-1'))).toMatch('only one use')
    later.players[0].position = '1,0' // beside a cliff of cost 1
    const played = run(later, use)
    expect(run(played, { type: 'takeBack', card: 'rope-1' }).players[0].tokens).toEqual(['rope-1'])
    expect(run(played, { type: 'endTurn' }).players[0].tokens).toEqual(['rope-1'])
    const after = run(played, { type: 'move', to: '2,0' }, { type: 'endTurn' })
    expect(after.players[0].tokens).toEqual([])
    expect(after.removed).toEqual(['rope-1'])
  })

  test('using up a token does not end the card in use', () => {
    const state = gameAt('compass', ['pathfinder'])
    state.cards['compass-1'] = 'compass'
    state.players[0].tokens = ['compass-1']
    const step = run(state, { type: 'playCard', card: 'h0', use: 'skill' }, { type: 'playCard', card: 'compass-1', use: 'skill' }, { type: 'move', to: '1,0' })
    expect(activeCard(step)).toMatchObject({ card: 'h0', left: 3 })
  })

  test('a Coin Purse helps to buy, and Field Notes draw cards', () => {
    const rich = run(gameAt('coinPurse', ['porter']), discard('h0'), claim, { type: 'playCard', card: 'coinPurse-1', use: 'supplies' }, { type: 'buy', cardType: 'pathfinder' })
    expect(rich.players[0].discard).toEqual(['pathfinder-1'])
    const read = run(gameAt('fieldNotes', ['porter']), discard('h0'), claim, { type: 'playCard', card: 'fieldNotes-1', use: 'skill' })
    expect(read.players[0].hand).toHaveLength(2)
  })
})

test('every section has a name of its own and one token on an ordinary hex', () => {
  let onEasyRoute = 0
  for (let i = 0; i < 60; i++) {
    const { hexes, places, starts } = createMap(`seed ${i}`)
    expect(new Set(places).size).toBe(SECTIONS_PER_GAME)
    const found = Object.values(hexes).filter((hex) => hex.discovery) as Hex[]
    expect(found.map((hex) => hex.section).toSorted()).toEqual([0, 1, 2, 3, 4])
    expect(found.every((hex) => hex.cost === 1 && !hex.isGoal && hex.terrain !== 'fire')).toBe(true)
    expect(new Set(found.map((hex) => hex.discovery!.token)).size).toBe(SECTIONS_PER_GAME)
    onEasyRoute += findPath(hexes, starts, onlyOnes)!.filter((id) => hexes[id].discovery).length
  }
  expect(onEasyRoute).toBe(300)
})

test('the first explorer to enter a section discovers it', () => {
  const state = createGame(TEST_MAP, ['Ada', 'Ben'], 1)
  state.players[0].position = '2,1'
  state.cards.h0 = 'veteran'
  state.players[0].hand = ['h0']
  state.barriers[0].clearedBy = 'p1'
  expect(state.visited).toEqual([0])
  expect(run(state, { type: 'playCard', card: 'h0', use: 'skill' }, { type: 'move', to: '3,1' }).visited).toEqual([0, 1])
})
