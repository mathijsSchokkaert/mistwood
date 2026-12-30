import { CARD_TYPES } from '../engine/cards'
import { whyIllegal } from '../engine/engine'
import type { Action, CardId, GameState } from '../engine/types'
import { ActionButton } from './ActionButton'
import { TokenArt } from './CardArt'
import { CardUseLabel } from './CardUseLabel'
import { playedStatus } from './playedStatus'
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
  const played = state.turn.played.filter(({ card }) => CARD_TYPES[state.cards[card]].isToken)
  if (tokens.length + played.length === 0) return null

  return (
    <div className="tokens" role="group" aria-label="Your tokens">
      {[...tokens, ...played.map(({ card }) => card)].toSorted().map((id) => {
        const type = state.cards[id]
        const use = CARD_TYPES[type].singleUse!
        const takeBack: Action = { type: 'takeBack', card: id }
        const playedToken = played.find(({ card }) => card === id)
        const isPlayed = playedToken !== undefined
        const status = playedToken && playedStatus(state, playedToken)
        const label = !isPlayed ? 'Use' : whyIllegal(state, takeBack) === null ? 'Cancel' : status === 'selected' ? 'In use' : 'Used up'
        return (
          <div className={isPlayed ? `token played ${status}` : 'token'} key={id} title={CARD_TYPES[type].name} {...previewOn(id, onPreview)}>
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
