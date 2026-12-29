import { describe, expect, test } from 'vitest'
import { applyAction, legalActions, whyIllegal } from './engine'
import { distance, neighbours } from './hex'
import { parseMap, TEST_MAP } from './maps'
import { createGame } from './setup'
import type { Action, CardTypeId, GameState, HexId, TurnState } from './types'

const newGame = (seed = 1) => createGame(TEST_MAP, ['Ada', 'Ben'], seed)

/** Fails loudly if the engine ever changes its input. */
function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}

/** A game with exactly these cards in the first player's hand, named h0, h1, ... */
function withHand(...types: CardTypeId[]): GameState {
  const state = newGame()
  state.players[0].hand = types.map((type, i) => {
    state.cards[`h${i}`] = type
    return `h${i}`
  })
  return freeze(state)
}

function withTurn(turn: Partial<TurnState>, state = newGame()): GameState {
  return freeze({ ...state, turn: { ...state.turn, ...turn } })
}

const run = (state: GameState, ...actions: Action[]) => actions.reduce((s, action) => applyAction(freeze(s), action), state)

describe('setup', () => {
  test('deals 4 cards, stocks 3 of each buyable card and hides distant hexes', () => {
    const state = newGame()
    for (const p of state.players) expect([p.hand.length, p.deck.length]).toEqual([4, 4])
    expect(state.market).toEqual({ mountaineer: 3, ferryman: 3, quartermaster: 3, lanternBearer: 3 })
    expect(state.hexes['1,0'].revealed).toBe(true)
    expect(state.hexes['4,0'].revealed).toBe(false)
  })

  test('the same seed gives the same game; another seed does not', () => {
    expect(newGame(7)).toEqual(newGame(7))
    expect(newGame(7).players).not.toEqual(newGame(8).players)
  })

  test('rejects bad player counts and bad maps', () => {
    expect(() => createGame(TEST_MAP, ['Solo'], 1)).toThrow('2-4')
    expect(() => parseMap(['m1 x9'], [])).toThrow('x9')
    expect(() => parseMap(['m1'], ['5,5'])).toThrow('not on the map')
  })
})

test('hex distance agrees with neighbours', () => {
  for (const n of neighbours('2,3')) expect(distance('2,3', n)).toBe(1)
  expect(distance('0,0', '2,-1')).toBe(2)
  expect(distance('0,0', '2,2')).toBe(4)
})

describe('playing cards', () => {
  test('gives skill or supplies, never both, and only once', () => {
    const start = withHand('quartermaster', 'mountaineer')
    const state = run(start, { type: 'playCard', card: 'h0', use: 'supplies' }, { type: 'playCard', card: 'h1', use: 'skill' })
    expect(state.turn.supplies).toBe(3)
    expect(state.turn.movement).toEqual({ trek: 0, climb: 3, wade: 0 })
    expect(whyIllegal(state, { type: 'playCard', card: 'h0', use: 'skill' })).toMatch('not in your hand')
  })

  test('Lantern Bearer reveals hexes within 3', () => {
    const state = run(withHand('lanternBearer'), { type: 'playCard', card: 'h0', use: 'skill' })
    expect(state.hexes['3,0'].revealed).toBe(true)
    expect(state.hexes['4,0'].revealed).toBe(false)
  })
})

describe('moving', () => {
  const at = (position: GameState['players'][0]['position']) => {
    const state = newGame()
    state.players[0].position = position
    return state
  }

  test('combines points, pays the cost and lifts nearby mist', () => {
    const start = withHand('porter', 'porter')
    const state = run(
      start,
      { type: 'playCard', card: 'h0', use: 'skill' },
      { type: 'playCard', card: 'h1', use: 'skill' },
      { type: 'move', to: '1,0' },
    )
    expect(state.players[0].position).toBe('1,0')
    expect(state.turn.movement.trek).toBe(1)
    expect(state.hexes['2,0'].revealed).toBe(true)
  })

  test('cliffs need climb and marshes need wade', () => {
    const all = { trek: 9, climb: 0, wade: 0 }
    expect(whyIllegal(withTurn({ movement: all }, at('1,0')), { type: 'move', to: '2,0' })).toMatch('cliff')
    expect(whyIllegal(withTurn({ movement: all }, at('1,1')), { type: 'move', to: '1,2' })).toMatch('marsh')
    const climber = withTurn({ movement: { trek: 0, climb: 1, wade: 0 } }, at('1,0'))
    expect(whyIllegal(climber, { type: 'move', to: '2,0' })).toBeNull()
  })

  test('meadow takes any skill, trek first', () => {
    const start = withTurn({ movement: { trek: 1, climb: 0, wade: 2 } }, at('1,1'))
    expect(run(start, { type: 'move', to: '2,1' }).turn.movement).toEqual({ trek: 0, climb: 0, wade: 1 })
  })

  test('is blocked by other explorers, distance and the map edge', () => {
    const state = withTurn({ movement: { trek: 9, climb: 9, wade: 9 } })
    expect(whyIllegal(state, { type: 'move', to: '0,1' })).toMatch('Another explorer')
    expect(whyIllegal(state, { type: 'move', to: '2,0' })).toMatch('neighbouring')
    expect(whyIllegal(state, { type: 'move', to: '-1,0' })).toMatch('not on the map')
  })
})

describe('barriers', () => {
  const rich = { trek: 9, climb: 9, wade: 9 }
  const beside = () => {
    const state = newGame()
    state.players[0].position = '2,0'
    return withTurn({ movement: rich }, state)
  }

  test('block the way until cleared, then open for everyone', () => {
    const start = beside()
    expect(whyIllegal(start, { type: 'move', to: '3,0' })).toMatch('barrier is in the way')
    const state = run(start, { type: 'clearBarrier', barrier: 0 })
    expect(state.barriers[0].clearedBy).toBe('p1')
    expect(state.turn.movement.trek).toBe(7)
    expect(whyIllegal(state, { type: 'move', to: '3,0' })).toBeNull()
    expect(whyIllegal(state, { type: 'clearBarrier', barrier: 0 })).toMatch('already cleared')
  })

  test('need you beside them with enough movement', () => {
    expect(whyIllegal(beside(), { type: 'clearBarrier', barrier: 1 })).toMatch('next to')
    expect(whyIllegal(withTurn({ movement: { trek: 1, climb: 0, wade: 0 } }, beside()), { type: 'clearBarrier', barrier: 0 })).toMatch('2 movement')
    expect(whyIllegal(beside(), { type: 'clearBarrier', barrier: 9 })).toMatch('no such')
  })

  test('must match the map rows', () => {
    expect(() => parseMap(['m1 | m1'], [])).toThrow('needs 0 barriers')
  })
})

describe('winning', () => {
  /** Three players at the given hexes; owners[n] is who cleared barrier n. */
  function ending(positions: HexId[], owners: string[], currentPlayer = 2): GameState {
    const state = createGame(TEST_MAP, ['Ada', 'Ben', 'Cas'], 1)
    positions.forEach((position, i) => (state.players[i].position = position))
    state.barriers.push({ terrain: 'cliff', cost: 1, clearedBy: null })
    owners.forEach((owner, i) => (state.barriers[i].clearedBy = owner))
    return { ...state, currentPlayer }
  }
  const winner = (state: GameState) => run(state, { type: 'endTurn' }).winner

  test('waits for the end of the round', () => {
    const start = withTurn({ movement: { trek: 1, climb: 0, wade: 0 } }, ending(['6,1', '0,1', '0,2'], [], 0))
    const arrived = run(start, { type: 'move', to: '7,1' })
    expect(whyIllegal(arrived, { type: 'move', to: '7,0' })).toMatch('already arrived')
    const lastTurn = run(arrived, { type: 'endTurn' }, { type: 'endTurn' })
    expect(lastTurn.winner).toBeNull()
    const over = run(lastTurn, { type: 'endTurn' })
    expect(over.winner).toBe('p1')
    expect(legalActions(over)).toEqual([])
  })

  test('explorers can share the goal', () => {
    const state = withTurn({ movement: { trek: 1, climb: 0, wade: 0 } }, ending(['7,1', '0,1', '6,1'], []))
    expect(whyIllegal(state, { type: 'move', to: '7,1' })).toBeNull()
  })

  test('breaks ties by barrier count, then furthest barrier, then arrival', () => {
    expect(winner(ending(['7,0', '7,1', '0,2'], ['p2', 'p2', 'p1']))).toBe('p2')
    expect(winner(ending(['7,0', '7,1', '0,2'], ['p1', 'p2']))).toBe('p2')
    expect(winner(ending(['7,0', '7,1', '0,2'], ['p3', 'p3', 'p3']))).toBe('p1')
  })

  test('barriers do not help explorers who have not arrived', () => {
    expect(winner(ending(['0,0', '0,1', '7,2'], ['p1', 'p1', 'p2']))).toBe('p3')
    expect(winner(ending(['0,0', '0,1', '0,2'], ['p1', 'p1', 'p1']))).toBeNull()
  })
})

describe('buying', () => {
  test('puts the card in the discard pile, once per turn', () => {
    const state = run(withTurn({ supplies: 9 }), { type: 'buy', cardType: 'ferryman' })
    expect(state.players[0].discard.map((id) => state.cards[id])).toEqual(['ferryman'])
    expect(state.market.ferryman).toBe(2)
    expect(state.turn.supplies).toBe(6)
    expect(whyIllegal(state, { type: 'buy', cardType: 'ferryman' })).toMatch('one card per turn')
  })

  test('needs supplies, stock and a card that is for sale', () => {
    expect(whyIllegal(withTurn({ supplies: 2 }), { type: 'buy', cardType: 'ferryman' })).toMatch('3 supplies')
    const soldOut = withTurn({ supplies: 9 }, { ...newGame(), market: { ferryman: 0 } })
    expect(whyIllegal(soldOut, { type: 'buy', cardType: 'ferryman' })).toMatch('sold out')
    expect(whyIllegal(withTurn({ supplies: 9 }), { type: 'buy', cardType: 'porter' })).toMatch('not for sale')
  })
})

describe('ending a turn', () => {
  test('keeps unplayed cards, draws back up to 4 and drops unused points', () => {
    const start = freeze(newGame())
    const [played, ...kept] = start.players[0].hand
    const state = run(start, { type: 'playCard', card: played, use: 'skill' }, { type: 'endTurn' })
    expect(state.players[0].hand).toEqual([...kept, start.players[0].deck[0]])
    expect(state.players[0].discard).toEqual([played])
    expect(state.turn).toEqual(start.turn)
    expect(state.currentPlayer).toBe(1)
  })

  test('keeping all 4 cards draws nothing', () => {
    const start = freeze(newGame())
    expect(run(start, { type: 'endTurn' }).players[0]).toEqual(start.players[0])
  })

  test('reshuffles the discard pile when the deck runs out', () => {
    const state = newGame()
    const p = state.players[0]
    p.discard = p.deck.splice(1)
    const [played, last] = [p.hand.splice(0, 3), p.deck[0]]
    state.turn.played = played
    const after = run(freeze(state), { type: 'endTurn' }).players[0]
    expect(after.hand).toHaveLength(4)
    expect(after.hand).toContain(last)
    expect(after.deck).toHaveLength(4)
    expect(after.discard).toEqual([])
  })
})
