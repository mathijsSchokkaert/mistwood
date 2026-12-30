import { CARD_TYPES } from '../engine/cards'
import type { CardTypeId, GameState, PlayedCard } from '../engine/types'
import { Dialog } from './Dialog'
import { SKILL_NAMES } from './theme'

interface Props {
  state: GameState
  /** The cards and tokens that would lose points. */
  losses: PlayedCard[]
  /** What the player wants to use instead. */
  next: CardTypeId
  onConfirm: () => void
  onCancel: () => void
}

/** Asks whether the player really wants to give up the points a card has left. */
export function ConfirmLoss({ state, losses, next, onConfirm, onCancel }: Props) {
  const nameOf = ({ card }: PlayedCard) => CARD_TYPES[state.cards[card]].name
  // Only a card that was already used can lose points, so its skill is known.
  const pointsOf = ({ left, skill }: PlayedCard) => `${left} ${SKILL_NAMES[skill!]}`
  const nextName = CARD_TYPES[next].name
  return (
    <Dialog title="Lose the points you have left?" onClose={onCancel}>
      {losses.map((loss) => (
        <p key={loss.card}>
          Your {nameOf(loss)} still has <strong>{pointsOf(loss)}</strong>.
        </p>
      ))}
      <p>If you move with the {nextName} now, you can't use {losses.length > 1 ? 'these points' : 'the rest'} any more.</p>
      <div className="dialog-buttons">
        <button className="primary" autoFocus onClick={onCancel}>
          Keep using {nameOf(losses.at(-1)!)}
        </button>
        <button onClick={onConfirm}>
          Lose {losses.map(pointsOf).join(' and ')}, play {nextName}
        </button>
      </div>
    </Dialog>
  )
}
