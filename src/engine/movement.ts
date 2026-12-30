import { CARD_TYPES } from './cards'
import type { CardId, GameState, PlayedCard, Skill } from './types'

/** What a played card moves with, or null if it was played for something else. */
export function movementOf(state: GameState, { card, use }: Pick<PlayedCard, 'card' | 'use'>) {
  const { skill } = CARD_TYPES[state.cards[card]]
  return use === 'skill' && skill?.kind === 'move' ? skill : null
}

const isTokenIn = (state: GameState, card: CardId) => CARD_TYPES[state.cards[card]].isToken === true

/**
 * The card the player is moving with: the latest one played for movement. Playing another ends
 * it, so what it had left is lost; taking that other card back makes this one active again.
 * Tokens are extras: once one is used up, the card before it carries on.
 */
export function activeCard(state: GameState): (PlayedCard & { skills: Skill[]; ignoresCost: boolean }) | null {
  const played = state.turn.played.findLast((p) => movementOf(state, p) !== null && (p.left > 0 || !isTokenIn(state, p.card)))
  if (!played) return null
  const { skills, ignoresCost = false } = movementOf(state, played)!
  // The icons on a card mean "or": once it has been used for one skill, the rest is that skill too.
  return { ...played, skills: played.skill ? [played.skill] : skills, ignoresCost }
}

/** The card in use and the tokens played after it. Anything before that was given up when that card was played. */
export function movementInUse(state: GameState): PlayedCard[] {
  const { played } = state.turn
  const latest = played.findLastIndex((p) => movementOf(state, p) !== null && !isTokenIn(state, p.card))
  return played.slice(Math.max(latest, 0)).filter((p) => movementOf(state, p) !== null && p.left > 0)
}
