import { CARD_TYPES } from '../engine/cards'
import type { Action, CardId, CardTypeId, Player } from '../engine/types'
import { describeSupplies } from './theme'

export interface PlayedAction {
  /** Index in turn order. */
  player: number
  action: Action
}

/** Adds a computer action, dropping what that player did in its previous turn. */
export function recordAction(history: PlayedAction[], entry: PlayedAction): PlayedAction[] {
  const isNewTurn = history.at(-1)?.player !== entry.player
  return [...(isNewTurn ? history.filter((h) => h.player !== entry.player) : history), entry]
}

/** What a player is doing right now, for example "Computer 2 plays a Porter." */
export function describeAction(name: string, action: Action, cards: Record<CardId, CardTypeId>): string {
  switch (action.type) {
    case 'playCard': {
      const card = CARD_TYPES[cards[action.card]]
      if (card.isToken) return `${name} uses the ${card.name}.`
      if (action.use === 'discard') return `${name} discards a ${card.name}.`
      if (action.use === 'remove') return `${name} removes a ${card.name} for good.`
      return `${name} plays a ${card.name}${action.use === 'supplies' ? ` for ${describeSupplies(card.supplies)}` : ''}.`
    }
    case 'takeBack':
      return `${name} takes back a ${CARD_TYPES[cards[action.card]].name}.`
    case 'move':
      return `${name} moves on.`
    case 'breakBarrier':
      return `${name} breaks a part of barrier ${action.barrier + 1}.`
    case 'claim':
      return `${name} takes the token here.`
    case 'buy':
      return `${name} buys a ${CARD_TYPES[action.cardType].name}.`
    case 'takeCard':
      return `${name} takes a ${CARD_TYPES[action.cardType].name}.`
    case 'endTurn':
      return `${name} ends the turn.`
  }
}

/** For example: "Computer 2 moved 3 hexes and bought a Ferryman." */
export function summariseTurns(history: PlayedAction[], players: Player[]): string {
  return [...new Set(history.map((h) => h.player))]
    .map((player) => {
      const actions = history.filter((h) => h.player === player).map((h) => h.action)
      const moves = actions.filter((a) => a.type === 'move').length
      const parts = moves > 0 ? [`moved ${moves} ${moves === 1 ? 'hex' : 'hexes'}`] : []
      const broken = actions.filter((a) => a.type === 'breakBarrier').length
      if (broken > 0) parts.push(`broke ${broken} barrier ${broken === 1 ? 'part' : 'parts'}`)
      for (const action of actions) {
        if (action.type === 'playCard' && action.use === 'remove') parts.push('removed a card')
        if (action.type === 'claim') parts.push('took a token')
        if (action.type === 'takeCard') parts.push(`took a ${CARD_TYPES[action.cardType].name}`)
        if (action.type === 'buy') parts.push(`bought a ${CARD_TYPES[action.cardType].name}`)
      }
      if (parts.length === 0) {
        // Nothing to report yet, unless the turn is already over.
        return actions.at(-1)?.type === 'endTurn' ? `${players[player].name} stayed put.` : ''
      }
      return `${players[player].name} ${parts.join(' and ')}.`
    })
    .filter(Boolean)
    .join(' ')
}
