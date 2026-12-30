import { describe, expect, test } from 'vitest'
import { CARD_TYPES } from './cards'
import { applyAction, legalActions, whyIllegal } from './engine'
import { activeCard } from './movement'
import { createGame } from './setup'
import { TEST_MAP } from './testMap'
import type { Action, CardTypeId, CardUse, GameState } from './types'

/** A game with these cards in hand (h0, h1, ...) and these in the draw pile (d0, d1, ...). */
function gameWith(hand: CardTypeId[], deck: CardTypeId[] = [], changes: Partial<GameState> = {}): GameState {
  const state = { ...createGame(TEST_MAP, ['Ada', 'Ben'], 1), ...changes }
  const add = (types: CardTypeId[], prefix: string) => types.map((type, i) => ((state.cards[prefix + i] = type), prefix + i))
  Object.assign(state.players[0], { hand: add(hand, 'h'), deck: add(deck, 'd'), discard: [] })
  return state
}
const run = (state: GameState, ...actions: Action[]) => actions.reduce(applyAction, state)
const play = (card: string, use: CardUse = 'skill'): Action => ({ type: 'playCard', card, use })
const back = (card: string): Action => ({ type: 'takeBack', card })
const me = (state: GameState) => state.players[0]

describe('market and reserve', () => {
  const buyVeteran: Action = { type: 'buy', cardType: 'veteran' }

  test('starts with 6 piles, and the reserve stays closed while all of them have cards', () => {
    const state = run(gameWith(['merchant']), play('h0', 'supplies'))
    expect(Object.keys(state.market)).toHaveLength(6)
    expect(Object.keys(state.reserve)).toHaveLength(12)
    expect(whyIllegal(state, buyVeteran)).toMatch('sells out')
  })

  test('a sold-out pile opens the reserve; the bought pile takes its place and closes it again', () => {
    const start = gameWith(['supplyCrate'])
    start.market.guide = 0
    const bought = run(start, play('h0', 'supplies'), buyVeteran)
    expect(bought.market.veteran).toBe(2)
    expect(bought.market.guide).toBeUndefined()
    expect(bought.reserve.veteran).toBeUndefined()
    expect(whyIllegal(run(bought, { type: 'endTurn' }), { type: 'buy', cardType: 'balloon' })).toMatch('sells out')
  })
})

describe('new cards', () => {
  test('a Veteran pays for any terrain, a Wayfinder for any cost', () => {
    const start = gameWith(['veteran', 'wayfinder'])
    me(start).position = '1,0'
    expect(activeCard(run(start, play('h0'), { type: 'move', to: '2,0' }))?.left).toBe(1)

    me(start).position = '0,3' // next to a cliff that costs 3
    expect(start.hexes['1,3']).toMatchObject({ terrain: 'cliff', cost: 3 })
    const crossed = run(start, play('h1'), { type: 'move', to: '1,3' })
    expect(activeCard(crossed)?.left).toBe(0)
  })

  test('nobody can enter fire, not even a Wayfinder', () => {
    const start = gameWith(['wayfinder'])
    start.hexes['1,0'] = { ...start.hexes['1,0'], terrain: 'fire' }
    const state = run(start, play('h0'))
    expect(whyIllegal(state, { type: 'move', to: '1,0' })).toMatch('fire')
    expect(legalActions(state)).not.toContainEqual({ type: 'move', to: '1,0' })
  })

  test('a Lantern Bearer can be used once', () => {
    expect(run(gameWith(['lanternBearer']), play('h0'), { type: 'endTurn' }).removed).toEqual(['h0'])
  })

  test('single-use cards leave the game once used, but not when unused or used the other way', () => {
    const start = gameWith(['balloon', 'supplyCrate'])
    const used = run(
      start,
      play('h0'),
      { type: 'move', to: '1,0' },
      play('h1', 'supplies'),
      { type: 'buy', cardType: 'guide' },
      { type: 'endTurn' },
    )
    expect(used.removed).toEqual(['h0', 'h1'])

    const unused = run(start, play('h0'), play('h1', 'supplies'), { type: 'endTurn' })
    expect(unused.removed).toEqual([])
    expect(me(unused).hand.toSorted()).toEqual(['h0', 'h1'])

    const cards: CardTypeId[] = ['balloon', 'quartermaster', 'porter', 'porter', 'porter']
    const sold = run(gameWith(cards), play('h0', 'supplies'), play('h1', 'supplies'), { type: 'buy', cardType: 'guide' }, { type: 'endTurn' })
    expect(sold.removed).toEqual([])
  })

  test('of two Messenger Birds, only the unused one returns to the hand', () => {
    const state = run(gameWith(['messengerBird', 'messengerBird']), play('h0'), play('h1'), { type: 'takeCard', cardType: 'guide' }, { type: 'endTurn' })
    expect(state.removed).toHaveLength(1)
  })

  test('drawing cards cannot be cancelled', () => {
    const state = run(gameWith(['mapmaker'], ['porter', 'wader', 'climber']), play('h0'))
    expect(me(state).hand).toEqual(['d0', 'd1'])
    expect(whyIllegal(state, back('h0'))).toMatch('Drawn cards')
  })

  const remove = (card: string) => play(card, 'remove')

  test('cards cannot be removed without a special card', () => {
    expect(whyIllegal(gameWith(['porter', 'wader'], ['porter', 'porter', 'porter']), remove('h0'))).toMatch('You need a card')
  })

  test('a Naturalist removes one card for good, which can be cancelled until the turn ends', () => {
    const start = gameWith(['naturalist', 'porter', 'wader'], ['climber', 'porter', 'porter'])
    const state = run(start, play('h0'), remove('h1'))
    expect(whyIllegal(state, remove('h2'))).toMatch('You need a card')
    expect(whyIllegal(run(state, back('h1')), remove('h2'))).toBeNull()

    const after = run(state, { type: 'endTurn' })
    expect(after.removed).toEqual(['h1'])
    expect([...me(after).hand, ...me(after).deck, ...me(after).discard]).not.toContain('h1')
    expect(after.turn.removals).toBe(0)
  })

  test('removing cards never leaves fewer than 4 lasting ones', () => {
    const state = run(gameWith(['campJournal', 'porter', 'balloon'], ['wader', 'climber', 'climber', 'wader']), play('h0'), remove('h1'))
    expect(whyIllegal(state, remove('d0'))).toMatch('at least 4')
    expect(whyIllegal(state, remove('h2'))).toBeNull() // a Balloon would leave anyway
  })

  test('a Messenger Bird fetches a free card, also from the closed reserve', () => {
    const state = run(gameWith(['messengerBird']), play('h0'))
    expect(run(state, back('h0')).turn.freeCards).toBe(0)
    const taken = run(state, { type: 'takeCard', cardType: 'wayfinder' })
    expect(me(taken).discard.map((id) => taken.cards[id])).toEqual(['wayfinder'])
    expect(taken.reserve.wayfinder).toBe(2)
    expect(whyIllegal(taken, back('h0'))).toMatch('already')
    expect(whyIllegal(taken, { type: 'takeCard', cardType: 'guide' })).toMatch('free card')
  })

  test('discarding a single-use card does not use it up', () => {
    const cards: CardTypeId[] = ['balloon', 'supplyCrate', 'messengerBird']
    const start = gameWith(cards)
    const discarded = run(start, ...cards.map((_, i): Action => ({ type: 'playCard', card: `h${i}`, use: 'discard' })))
    expect(run(discarded, back('h2')).turn.freeCards).toBe(0)
    const after = run(discarded, { type: 'endTurn' })
    expect(after.removed).toEqual([])
    expect([...me(after).hand, ...me(after).deck, ...me(after).discard].toSorted()).toEqual(['h0', 'h1', 'h2'])
  })

  test('every card can be played', () => {
    for (const type of Object.keys(CARD_TYPES) as CardTypeId[]) {
      const state = gameWith([type], ['porter'])
      for (const action of legalActions(state)) expect(() => run(state, action, { type: 'endTurn' })).not.toThrow()
    }
  })
})
