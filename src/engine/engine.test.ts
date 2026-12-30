import { describe, expect, test } from 'vitest'
import { planBarrier } from './barrierPlan'
import { activeCard, applyAction, legalActions, whyIllegal } from './engine'
import { distance, neighbours } from './hex'
import { parseMap } from './maps'
import { createGame } from './setup'
import { TEST_MAP } from './testMap'
import type { Action, CardTypeId, GameState, HexId, Skill, Terrain, TurnState } from './types'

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

/** The state with a movement card already played that has this many points left. */
function withPoints(skill: Skill, left: number, state = newGame()): GameState {
  const type = { trek: 'pathfinder', climb: 'mountaineer', wade: 'ferryman' } as const
  const played = [{ card: 'active', use: 'skill' as const, left }]
  return freeze({ ...state, cards: { ...state.cards, active: type[skill] }, turn: { ...state.turn, played } })
}

function withTurn(turn: Partial<TurnState>, state = newGame()): GameState {
  return freeze({ ...state, turn: { ...state.turn, ...turn } })
}

const run = (state: GameState, ...actions: Action[]) => actions.reduce((s, action) => applyAction(freeze(s), action), state)

describe('setup', () => {
  test('deals 4 cards, stocks 3 of each buyable card and hides distant hexes', () => {
    const state = newGame()
    for (const p of state.players) expect([p.hand.length, p.deck.length]).toEqual([4, 4])
    expect(state.market).toEqual({ pathfinder: 3, mountaineer: 3, ferryman: 3, guide: 3, quartermaster: 3, lanternBearer: 3 })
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
    expect(activeCard(state)).toMatchObject({ skills: ['climb'], left: 3 })
    expect(whyIllegal(state, { type: 'playCard', card: 'h0', use: 'skill' })).toMatch('not in your hand')
  })

  test('Lantern Bearer reveals hexes within 3', () => {
    const state = run(withHand('lanternBearer'), { type: 'playCard', card: 'h0', use: 'skill' })
    expect(state.hexes['3,0'].revealed).toBe(true)
    expect(state.hexes['4,0'].revealed).toBe(false)
  })
})

describe('taking cards back', () => {
  const play = (card: string, use: 'skill' | 'supplies'): Action => ({ type: 'playCard', card, use })

  test('undoes a played card completely, for either use', () => {
    const start = withHand('mountaineer')
    for (const use of ['skill', 'supplies'] as const) {
      expect(run(start, play('h0', use), { type: 'takeBack', card: 'h0' })).toEqual(start)
    }
  })

  test('is impossible once any of its points are used, so nobody can peek under the mist', () => {
    const back: Action = { type: 'takeBack', card: 'h0' }
    const moved = run(withHand('pathfinder'), play('h0', 'skill'), { type: 'move', to: '1,0' })
    expect(whyIllegal(moved, back)).toMatch('already used')

    const beside = structuredClone(withHand('pathfinder'))
    beside.players[0].position = '2,0'
    expect(whyIllegal(run(beside, play('h0', 'skill'), { type: 'breakBarrier', barrier: 0, part: 0 }), back)).toMatch('already used')

    const bought = run(withHand('quartermaster', 'porter'), play('h0', 'supplies'), play('h1', 'supplies'), { type: 'buy', cardType: 'ferryman' })
    expect(whyIllegal(bought, back)).toMatch('already used')
    expect(whyIllegal(bought, { type: 'takeBack', card: 'h1' })).toBeNull() // its supply wasn't needed
  })

  test('is impossible for lifted mist and for cards you did not play', () => {
    const lifted = run(withHand('lanternBearer', 'porter'), play('h0', 'skill'))
    expect(whyIllegal(lifted, { type: 'takeBack', card: 'h0' })).toMatch('mist')
    expect(whyIllegal(lifted, { type: 'takeBack', card: 'h1' })).toMatch('not played')
  })
})

describe('moving', () => {
  const at = (position: GameState['players'][0]['position']) => {
    const state = newGame()
    state.players[0].position = position
    return state
  }

  test('spends one card over several hexes and lifts nearby mist', () => {
    const state = run(withHand('pathfinder'), { type: 'playCard', card: 'h0', use: 'skill' }, { type: 'move', to: '1,0' })
    expect(state.players[0].position).toBe('1,0')
    expect(activeCard(state)?.left).toBe(2)
    expect(state.hexes['2,0'].revealed).toBe(true)
  })

  test('each terrain needs its own skill', () => {
    const cases: [Skill, HexId, HexId][] = [['trek', '1,0', '0,0'], ['climb', '1,0', '2,0'], ['wade', '1,1', '0,2']]
    for (const [needed, from, to] of cases) {
      for (const skill of ['trek', 'climb', 'wade'] as const) {
        const reason = whyIllegal(withPoints(skill, 3, at(from)), { type: 'move', to })
        if (skill === needed) expect(reason).toBeNull()
        else expect(reason).toMatch(needed)
      }
    }
  })

  test('cards cannot be combined: two Porters do not get into a 2', () => {
    const base = structuredClone(withHand('porter', 'porter', 'pathfinder'))
    base.players[0].position = '1,1'
    const start = freeze(base)
    const porters = run(start, { type: 'playCard', card: 'h0', use: 'skill' }, { type: 'playCard', card: 'h1', use: 'skill' })
    expect(whyIllegal(porters, { type: 'move', to: '2,1' })).toMatch('one card with 2 trek')
    const pathfinder = run(start, { type: 'playCard', card: 'h2', use: 'skill' })
    expect(whyIllegal(pathfinder, { type: 'move', to: '2,1' })).toBeNull()
  })

  test('playing another movement card ends the previous one; taking it back revives it', () => {
    const play = (card: string): Action => ({ type: 'playCard', card, use: 'skill' })
    const first = run(withHand('pathfinder', 'climber'), play('h0'), { type: 'move', to: '1,0' })
    const second = run(first, play('h1'))
    expect(activeCard(second)).toMatchObject({ card: 'h1', left: 1 })
    expect(whyIllegal(second, { type: 'move', to: '0,0' })).toMatch('trek')
    expect(activeCard(run(second, { type: 'takeBack', card: 'h1' }))).toMatchObject({ card: 'h0', left: 2 })
  })

  test('the icons on a card mean "or": its first use picks the skill for all its points', () => {
    const base = structuredClone(withHand('veteran'))
    base.players[0].position = '1,0'
    const start = run(base, { type: 'playCard', card: 'h0', use: 'skill' })
    expect(whyIllegal(start, { type: 'move', to: '2,0' })).toBeNull()
    const climbed = run(start, { type: 'move', to: '2,0' })
    expect(activeCard(climbed)).toMatchObject({ skills: ['climb'], left: 1 })
    expect(whyIllegal(climbed, { type: 'move', to: '1,0' })).toMatch('trek')
  })

  test('is blocked by other explorers, distance and the map edge', () => {
    const state = withPoints('trek', 9)
    expect(whyIllegal(state, { type: 'move', to: '0,1' })).toMatch('Another explorer')
    expect(whyIllegal(state, { type: 'move', to: '2,0' })).toMatch('neighbouring')
    expect(whyIllegal(state, { type: 'move', to: '-1,0' })).toMatch('not on the map')
  })
})

describe('barriers', () => {
  const beside = () => {
    const state = newGame()
    state.players[0].position = '2,0'
    return withPoints('trek', 3, state)
  }

  const breakPart = (barrier: number, part = 0): Action => ({ type: 'breakBarrier', barrier, part })

  test('block the way until broken, then open for everyone', () => {
    const start = beside()
    expect(whyIllegal(start, { type: 'move', to: '3,0' })).toMatch('barrier is in the way')
    const state = run(start, breakPart(0))
    expect(state.barriers[0].clearedBy).toBe('p1')
    expect(activeCard(state)?.left).toBe(2)
    expect(whyIllegal(state, { type: 'move', to: '3,0' })).toBeNull()
    expect(whyIllegal(state, breakPart(0))).toMatch('already broken')
  })

  test('need you beside them with a card of the right skill', () => {
    expect(whyIllegal(beside(), breakPart(1))).toMatch('next to')
    expect(whyIllegal(withPoints('wade', 3, beside()), breakPart(0))).toMatch('card with trek')
    expect(whyIllegal(beside(), breakPart(9))).toMatch('no such')
    expect(whyIllegal(beside(), breakPart(0, 5))).toMatch('no such')
  })

  const withParts = (state: GameState, ...terrains: Terrain[]) => {
    const copy = structuredClone(state)
    copy.players[0].position = '2,0'
    copy.barriers[0].parts = terrains.map((terrain) => ({ terrain, isBroken: false }))
    return copy
  }
  const play = (card: string): Action => ({ type: 'playCard', card, use: 'skill' })

  test('with several parts can be opened with several cards', () => {
    const start = withParts(withHand('porter', 'climber'), 'meadow', 'cliff')
    const half = run(start, play('h0'), breakPart(0, 0))
    expect(whyIllegal(half, { type: 'move', to: '3,0' })).toMatch('barrier')
    expect(run(half, play('h1'), breakPart(0, 1)).barriers[0].clearedBy).toBe('p1')
  })

  test('close again if they are not opened in one turn, and the cards are spent', () => {
    const start = withParts(withHand('porter', 'climber'), 'meadow', 'marsh')
    const after = run(start, play('h0'), breakPart(0, 0), { type: 'endTurn' })
    expect(after.barriers[0]).toMatchObject({ parts: [{ isBroken: false }, { isBroken: false }], clearedBy: null })
    expect(after.players[0].discard).toEqual(['h0'])
  })

  test('the plan to open one uses the weakest cards that will do, or says it is impossible', () => {
    const hand = withHand('pathfinder', 'porter', 'guide', 'wader')
    expect(planBarrier(withParts(hand, 'marsh', 'meadow'), 0)?.map((step) => step.card).toSorted()).toEqual(['h1', 'h3'])
    // The strongest card goes last, so what it has left can still move.
    expect(planBarrier(withParts(hand, 'meadow', 'meadow', 'cliff'), 0)?.map((step) => step.card)).toEqual(['h2', 'h0', 'h0'])
    expect(planBarrier(withParts(hand, 'cliff', 'cliff'), 0)).toBeNull()
    // The card in use goes first, with the points it has left.
    expect(planBarrier(run(withParts(hand, 'meadow', 'meadow', 'meadow'), play('h0'), breakPart(0, 0)), 0)?.map((step) => step.card)).toEqual(['h0', 'h0'])
  })

  test('one strong card can break several parts of the same kind', () => {
    const done = run(withParts(withHand('pathfinder'), 'meadow', 'meadow'), play('h0'), breakPart(0, 0), breakPart(0, 1))
    expect(done.barriers[0].clearedBy).toBe('p1')
    expect(activeCard(done)?.left).toBe(1)
  })

  test('a Veteran picks one skill, so alone it cannot break parts of two kinds', () => {
    const start = withParts(withHand('veteran', 'climber'), 'meadow', 'cliff')
    const half = run(start, play('h0'), breakPart(0, 0))
    expect(activeCard(half)).toMatchObject({ skills: ['trek'], left: 1 })
    expect(whyIllegal(half, breakPart(0, 1))).toMatch('card with climb')
    expect(run(half, play('h1'), breakPart(0, 1)).barriers[0].clearedBy).toBe('p1')
    expect(planBarrier(withParts(withHand('veteran'), 'meadow', 'cliff'), 0)).toBeNull()
    expect(planBarrier(withParts(withHand('veteran'), 'cliff', 'cliff'), 0)).toHaveLength(2)
    // Never switching back and forth, because playing a card ends the one before it.
    const steps = planBarrier(withParts(withHand('veteran', 'veteran'), 'meadow', 'cliff', 'meadow'), 0)!.map((step) => step.card)
    expect(steps).toEqual(steps.toSorted())
  })

  test('hide what they take until an explorer stands beside them', () => {
    const start = structuredClone(withHand('pathfinder', 'porter'))
    expect(start.barriers.map((b) => b.revealed)).toEqual([false, false])
    const near = run(start, { type: 'playCard', card: 'h0', use: 'skill' }, { type: 'move', to: '1,0' })
    expect(near.barriers[0].revealed).toBe(false)
    const next = structuredClone(near)
    next.players[0].position = '1,1'
    const arrived = run(withPoints('trek', 2, next), { type: 'move', to: '2,1' })
    expect(arrived.barriers.map((b) => b.revealed)).toEqual([true, false])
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
    state.barriers.push({ parts: [{ terrain: 'cliff', isBroken: false }], revealed: false, clearedBy: null })
    owners.forEach((owner, i) => (state.barriers[i].clearedBy = owner))
    return { ...state, currentPlayer }
  }
  const winner = (state: GameState) => run(state, { type: 'endTurn' }).winner

  test('waits for the end of the round', () => {
    const start = withPoints('trek', 1, ending(['6,1', '0,1', '-1,2'], [], 0))
    const arrived = run(start, { type: 'move', to: '7,1' })
    expect(whyIllegal(arrived, { type: 'move', to: '7,0' })).toMatch('already arrived')
    const lastTurn = run(arrived, { type: 'endTurn' }, { type: 'endTurn' })
    expect(lastTurn.winner).toBeNull()
    const over = run(lastTurn, { type: 'endTurn' })
    expect(over.winner).toBe('p1')
    expect(legalActions(over)).toEqual([])
  })

  test('explorers can share the goal', () => {
    const state = withPoints('trek', 1, ending(['7,1', '0,1', '6,1'], []))
    expect(whyIllegal(state, { type: 'move', to: '7,1' })).toBeNull()
  })

  test('breaks ties by barrier count, then furthest barrier, then arrival', () => {
    expect(winner(ending(['7,0', '7,1', '-1,2'], ['p2', 'p2', 'p1']))).toBe('p2')
    expect(winner(ending(['7,0', '7,1', '-1,2'], ['p1', 'p2']))).toBe('p2')
    expect(winner(ending(['7,0', '7,1', '-1,2'], ['p3', 'p3', 'p3']))).toBe('p1')
  })

  test('barriers do not help explorers who have not arrived', () => {
    expect(winner(ending(['0,0', '0,1', '6,2'], ['p1', 'p1', 'p2']))).toBe('p3')
    expect(winner(ending(['0,0', '0,1', '-1,2'], ['p1', 'p1', 'p1']))).toBeNull()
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
    const start = withHand('pathfinder', 'porter', 'climber', 'wader')
    const state = run(start, { type: 'playCard', card: 'h0', use: 'skill' }, { type: 'move', to: '1,0' }, { type: 'endTurn' })
    expect(state.players[0].hand).toEqual(['h1', 'h2', 'h3', start.players[0].deck[0]])
    expect(state.players[0].discard).toEqual(['h0'])
    expect(state.turn).toEqual(start.turn)
    expect(state.currentPlayer).toBe(1)
  })

  test('cards that were played but not used stay in hand', () => {
    const start = withHand('pathfinder', 'climber', 'quartermaster', 'wader')
    const state = run(
      start,
      { type: 'playCard', card: 'h0', use: 'skill' },
      { type: 'playCard', card: 'h1', use: 'skill' },
      { type: 'playCard', card: 'h2', use: 'supplies' },
      { type: 'endTurn' },
    )
    expect(state.players[0].hand.toSorted()).toEqual(['h0', 'h1', 'h2', 'h3'])
    expect(state.players[0].discard).toEqual([])
  })

  test('a discarded card gives nothing, can be cancelled, and is replaced next turn', () => {
    const start = freeze(newGame())
    const [card, ...kept] = start.players[0].hand
    const discarded = run(start, { type: 'playCard', card, use: 'discard' })
    expect(activeCard(discarded)).toBeNull()
    expect(discarded.turn.supplies).toBe(0)
    expect(run(discarded, { type: 'takeBack', card }).players[0].hand.toSorted()).toEqual(start.players[0].hand.toSorted())

    const next = run(discarded, { type: 'endTurn' }).players[0]
    expect(next.discard).toEqual([card])
    expect(next.hand).toEqual([...kept, start.players[0].deck[0]])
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
    state.turn.played = played.map((card) => ({ card, use: 'skill', left: 0 }))
    const after = run(freeze(state), { type: 'endTurn' }).players[0]
    expect(after.hand).toHaveLength(4)
    expect(after.hand).toContain(last)
    expect(after.deck).toHaveLength(4)
    expect(after.discard).toEqual([])
  })
})
