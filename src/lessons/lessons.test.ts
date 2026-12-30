import { describe, expect, test } from 'vitest'
import { CARD_TYPES } from '../engine/cards'
import { legalActions, whyIllegal } from '../engine/engine'
import type { CardTypeId } from '../engine/types'
import { cardLesson, LESSON_CARDS } from './cardLessons'
import { act, askedAction, isLastStep, nextStep, startLesson, whyNotNow, type Lesson, type Progress } from './lesson'
import { TUTORIAL } from './tutorial'

/** Plays a lesson to the end, and returns where it stood at the start of every step and action. */
function playThrough(lesson: Lesson): Progress[] {
  const all = [startLesson(lesson)]
  while (!isLastStep(lesson, all.at(-1)!)) {
    const progress = all.at(-1)!
    const action = askedAction(progress)
    all.push(action === null ? nextStep(lesson, progress) : act(lesson, progress, action))
  }
  return all
}

describe.each([TUTORIAL, ...LESSON_CARDS.map(cardLesson)].map((lesson) => [lesson.title, lesson] as const))('%s', (_, lesson) => {
  test('can be finished, with nothing allowed but what is asked', () => {
    for (const progress of playThrough(lesson)) {
      const { isAnyOrder } = lesson.steps[progress.step]
      const { state, asks } = progress
      const allowed = legalActions(state).filter((action) => whyNotNow(lesson, progress, action) === null)
      if (asks.length === 0) expect(allowed).toEqual([])
      else expect(allowed).toContainEqual(askedAction(progress))
      // Two of the same card are equally right, but they are still the same choice.
      const choices = new Set(allowed.map((action) => JSON.stringify(action.type === 'playCard' ? { ...action, card: state.cards[action.card] } : action)))
      expect(choices.size).toBeLessThanOrEqual(isAnyOrder ? asks.length : 1)
      for (const { card } of state.turn.played) expect(whyNotNow(lesson, progress, { type: 'takeBack', card })).not.toBeNull()
    }
  })

  test('only points at tiles the player can see, except for the goal', () => {
    for (const { state, step } of playThrough(lesson)) {
      for (const id of lesson.steps[step].points ?? []) expect(state.hexes[id].revealed || state.hexes[id].isGoal || lesson.title === 'Lantern Bearer', `${lesson.steps[step].title} ${id}`).toBe(true)
    }
  })

  test('ends with something to read', () => expect(lesson.steps.at(-1)!.asks).toBeUndefined())
})

test('the tutorial shows fire, takes a token, opens a barrier and reaches the observatory', () => {
  const all = playThrough(TUTORIAL)
  const at = (title: string) => all.find(({ step }) => TUTORIAL.steps[step].title === title)!.state
  const beside = at('Fire!')
  const [fire] = TUTORIAL.steps.find(({ title }) => title === 'Fire!')!.points!
  expect(beside.hexes[fire]).toMatchObject({ terrain: 'fire', revealed: true })
  expect(whyIllegal(beside, { type: 'move', to: fire })).toContain('fire')
  expect(TUTORIAL.start.hexes[fire].revealed).toBe(false)

  expect(at('Keep a card').players[0].tokens).toHaveLength(1)
  expect(at('A barrier').barriers[0].revealed).toBe(true)
  expect(at('Go around the fire').barriers[0].revealed).toBe(false)
  expect(at('The barrier is open').barriers[0].clearedBy).toBe('p1')
  const end = all.at(-1)!.state
  expect(end.hexes[end.players[0].position].isGoal).toBe(true)
})

test('every card that can be bought has a lesson that uses it', () => {
  const buyable = (Object.keys(CARD_TYPES) as CardTypeId[]).filter((type) => CARD_TYPES[type].price !== null)
  expect(LESSON_CARDS).toEqual(buyable)
  for (const type of buyable) {
    const asks = cardLesson(type).steps.flatMap((step) => step.asks ?? [])
    expect(asks.some((ask) => (ask.type === 'play' && ask.card === type) || (ask.type === 'break' && ask.cards.includes(type))), type).toBe(true)
  }
})
