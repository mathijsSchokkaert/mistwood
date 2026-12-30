import type { CSSProperties } from 'react'
import { CARD_TYPES, HAND_SIZE } from '../engine/cards'
import { isUnused, whyIllegal } from '../engine/engine'
import type { Action, CardId, CardTypeId, CardUse, GameState, PlayedCard } from '../engine/types'
import { ActionButton } from './ActionButton'
import { CardArt } from './CardArt'
import { CardUseLabel } from './CardUseLabel'
import { playedStatus } from './playedStatus'
import { previewOn } from './previewOn'
import { useWhyNot } from './rules'
import { CARD_COLOURS } from './theme'

const CARD_ORDER = Object.keys(CARD_TYPES) as CardTypeId[]
const cardColour = (type: CardTypeId) => ({ '--card': CARD_COLOURS[type] }) as CSSProperties

interface Props {
  state: GameState
  canPlay: boolean
  onAction: (action: Action) => void
  /** Called with a card while the mouse or keyboard is on it, and with null afterwards. */
  onPreview: (card: CardId | null) => void
}

/** The current player's draw pile, hand and discard pile. */
export function Hand({ state, canPlay, onAction, onPreview }: Props) {
  const whyNot = useWhyNot()
  const player = state.players[state.currentPlayer]
  const byType = (a: CardId, b: CardId) =>
    CARD_ORDER.indexOf(state.cards[a]) - CARD_ORDER.indexOf(state.cards[b]) || a.localeCompare(b)
  // Played cards stay visible until the turn ends. Sorting by type keeps every card in its place.
  const handCards = [...player.hand, ...state.turn.played.map(({ card }) => card)].filter((id) => !CARD_TYPES[state.cards[id]].isToken).sort(byType)

  // What ending the turn now would do.
  const unused = state.turn.played.filter((played) => !CARD_TYPES[state.cards[played.card]].isToken && isUnused(state, played))
  const kept = player.hand.length + unused.length

  return (
    <section className="hand" aria-label="Your cards">
      {/* Sorted, because the real order of the draw pile is a secret. */}
      <Pile name="Draw pile" types={player.deck.toSorted(byType).map((id) => state.cards[id])} />
      <div className="cards">
        {handCards.map((id) => (
          <HandCard
            key={id}
            state={state}
            id={id}
            played={state.turn.played.find(({ card }) => card === id) ?? null}
            canPlay={canPlay}
            onAction={onAction}
            onPreview={onPreview}
          />
        ))}
      </div>
      <Pile name="Discard" types={player.discard.toReversed().map((id) => state.cards[id])} />
      <div className="end">
        <small>
          Keep {kept}, draw {Math.max(0, HAND_SIZE - kept)}
        </small>
        <button className="primary" disabled={!canPlay || whyNot(state, { type: 'endTurn' }) !== null} onClick={() => onAction({ type: 'endTurn' })}>
          End turn
        </button>
      </div>
    </section>
  )
}

/** A stack of cards seen from the side, top card first. Click it to list what is in there. */
function Pile({ name, types }: { name: string; types: CardTypeId[] }) {
  return (
    <details className="pile">
      <summary>
        <span className="stack" aria-hidden="true">
          {types.map((type, i) => (
            <span key={i} style={cardColour(type)} title={CARD_TYPES[type].name} />
          ))}
        </span>
        <span>
          {name}: <strong>{types.length}</strong>
        </span>
      </summary>
      <ul>
        {types.length === 0 && <li>Empty</li>}
        {CARD_ORDER.filter((type) => types.includes(type)).map((type) => (
          <li key={type} style={cardColour(type)}>
            <span className="swatch" /> {types.filter((t) => t === type).length} × {CARD_TYPES[type].name}
            <span className="function">
              <CardUseLabel type={type} use="skill" />
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}

const CardTitle = ({ type }: { type: CardTypeId }) => (
  <div className="card-title">
    <CardArt type={type} />
    <h3>{CARD_TYPES[type].name}</h3>
  </div>
)

/** The computer's cards: played ones face up, and the backs of the ones it still holds. */
export function ComputerHand({ state }: { state: GameState }) {
  const player = state.players[state.currentPlayer]
  return (
    <section className="hand" aria-label={`${player.name}'s cards`}>
      <div className="cards">
        {state.turn.played.map((played) => ({ ...played, status: playedStatus(state, played) })).map(({ card, use, status }) => (
          <article key={card} className={`card shown ${status}`} style={cardColour(state.cards[card])}>
            <CardTitle type={state.cards[card]} />
            <p className="chosen">
              <CardUseLabel type={state.cards[card]} use={use} />
            </p>
          </article>
        ))}
        {player.hand.map((card) => (
          <div key={card} className="card-back" />
        ))}
      </div>
    </section>
  )
}

interface HandCardProps extends Props {
  id: CardId
  /** Null if the card is still available. */
  played: PlayedCard | null
}

/** A card with a button per use. Once played, it is raised and shows the chosen use and Cancel. */
function HandCard({ state, id, played, canPlay, onAction, onPreview }: HandCardProps) {
  const whyNot = useWhyNot()
  const preview = previewOn(id, onPreview)
  const type = state.cards[id]
  const { skill, singleUse } = CARD_TYPES[type]

  if (played === null) {
    const whyNotRemovable = whyNot(state, { type: 'playCard', card: id, use: 'remove' })
    const isOff = (use: CardUse) => !canPlay || whyNot(state, { type: 'playCard', card: id, use }) !== null
    return (
      <article className="card" style={cardColour(type)} {...preview}>
        <CardTitle type={type} />
        {(['skill', 'supplies'] as const)
          .filter((use) => use === 'supplies' || skill !== null)
          .map((use) => (
            <button key={use} disabled={isOff(use)} onClick={() => onAction({ type: 'playCard', card: id, use })}>
              <CardUseLabel type={type} use={use} />
            </button>
          ))}
        <div className="drop">
          <button
            disabled={isOff('discard')}
            title="Put it on your discard pile instead of keeping it for your next turn"
            onClick={() => onAction({ type: 'playCard', card: id, use: 'discard' })}
          >
            Discard
          </button>
          {state.turn.removals > 0 && (
            <button
              disabled={isOff('remove')}
              title={whyNotRemovable ?? 'Take it out of your deck for the rest of the game'}
              onClick={() => onAction({ type: 'playCard', card: id, use: 'remove' })}
            >
              Remove
            </button>
          )}
        </div>
      </article>
    )
  }

  const takeBack: Action = { type: 'takeBack', card: id }
  const isMovement = played.use === 'skill' && skill?.kind === 'move'
  const isFinal = whyIllegal(state, takeBack) !== null
  const status = playedStatus(state, played)
  return (
    <article className={`card played ${status}`} style={cardColour(type)} {...preview}>
      <CardTitle type={type} />
      <p className="chosen">
        <CardUseLabel type={type} use={played.use} />
        {isMovement && played.left > 0 && `, ${played.left} ${status === 'selected' ? 'left' : 'lost'}`}
      </p>
      <ActionButton
        state={state}
        action={takeBack}
        label={!isFinal ? 'Cancel' : status === 'selected' ? 'In use' : (played.use === 'barrier' ? 'skill' : played.use) === singleUse ? 'Used up' : 'Used'}
        canPlay={canPlay}
        onAction={onAction}
      />
    </article>
  )
}
