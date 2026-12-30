import { CARD_TYPES } from '../engine/cards'
import { whyIllegal } from '../engine/engine'
import type { Action, CardId, GameState } from '../engine/types'
import { ActionButton } from './ActionButton'
import { TokenArt } from './CardArt'
import { CardUseLabel } from './CardUseLabel'
import { previewOn } from './previewOn'

interface Props {
  state: GameState
  canPlay: boolean
  onAction: (action: Action) => void
  onPreview: (card: CardId | null) => void
}

/** The current player's tokens, including those played this turn. */
export function Tokens({ state, canPlay, onAction, onPreview }: Props) {
  const { tokens } = state.players[state.currentPlayer]
  const played = state.turn.played.map(({ card }) => card).filter((id) => CARD_TYPES[state.cards[id]].isToken)
  if (tokens.length + played.length === 0) return null

  return (
    <div className="tokens" role="group" aria-label="Your tokens">
      {[...tokens, ...played].toSorted().map((id) => {
        const type = state.cards[id]
        const use = CARD_TYPES[type].singleUse!
        const takeBack: Action = { type: 'takeBack', card: id }
        const isPlayed = played.includes(id)
        const label = !isPlayed ? 'Use' : whyIllegal(state, takeBack) === null ? 'Cancel' : 'Used up'
        return (
          <div className={isPlayed ? 'token played' : 'token'} key={id} title={CARD_TYPES[type].name} {...previewOn(id, onPreview)}>
            <svg className="token-art" viewBox="-15 -15 30 30" aria-hidden="true">
              <TokenArt type={type} size={13} />
            </svg>
            <small>
              <CardUseLabel type={type} use={use} hideOnce />
            </small>
            <ActionButton state={state} action={isPlayed ? takeBack : { type: 'playCard', card: id, use }} label={label} canPlay={canPlay} onAction={onAction} />
          </div>
        )
      })}
    </div>
  )
}
