import { expect, test } from 'vitest'
import { chooseAction, STYLES } from './computerPlayer'
import { applyAction } from './engine'
import { replay, startOf, tellStory, type GameRecord } from './history'

test('a record replays to exactly the same game, and tells what happened', () => {
  const record: GameRecord = { seed: 'story', seats: [{ name: 'A', level: 'hard' }, { name: 'B', level: 'easy' }], actions: [] }
  let state = startOf(record)
  while (state.winner === null) {
    const action = chooseAction(state, STYLES[record.seats[state.currentPlayer].level!])
    record.actions.push(action)
    state = applyAction(state, action)
  }
  expect(replay(JSON.parse(JSON.stringify(record)))).toEqual(state)

  const { journeys, positions } = tellStory(record)
  expect(positions.at(-1)).toEqual(state.players.map((p) => p.position))
  expect(positions).toHaveLength(1 + record.actions.filter((a) => a.type === 'move').length)
  expect(journeys.flatMap((j) => j.bought)).toHaveLength(record.actions.filter((a) => a.type === 'buy' || a.type === 'takeCard').length)
  expect(journeys[0].turns).toBe(journeys[1].turns)
  const usedUp = state.removed.filter((id) => ['boots', 'rope', 'raft', 'coinPurse', 'compass', 'fieldNotes'].includes(state.cards[id]))
  expect(journeys.flatMap((j) => j.tokensUsed)).toHaveLength(usedUp.length)
})
