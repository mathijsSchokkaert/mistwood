import { expect, test } from 'vitest'
import { CARD_TYPES, HAND_SIZE, STARTING_DECK, STARTING_MARKET } from './cards'

test('starting decks contain only cards that cannot be bought', () => {
  expect(STARTING_DECK).toHaveLength(8)
  for (const id of STARTING_DECK) expect(CARD_TYPES[id].price).toBeNull()
})

test('a full starting hand can afford every card on the starting market', () => {
  const poorestHand = STARTING_DECK.map((id) => CARD_TYPES[id].supplies)
    .sort((a, b) => a - b)
    .slice(0, HAND_SIZE)
    .reduce((a, b) => a + b, 0)
  for (const id of STARTING_MARKET) expect(CARD_TYPES[id].price).toBeLessThanOrEqual(poorestHand)
})
