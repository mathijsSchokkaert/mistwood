import { useState } from 'react'
import { CARD_TYPES } from '../engine/cards'
import { whyIllegal } from '../engine/engine'
import type { Action, CardTypeId, GameState, Skill } from '../engine/types'
import { Board } from './Board'
import { describeSkill, describeSupplies, PLAYER_COLOURS, SKILL_NAMES, TERRAIN_NEEDS } from './theme'

interface Props {
  state: GameState
  onAction: (action: Action) => void
  onNewGame: () => void
}

export function Game({ state, onAction, onNewGame }: Props) {
  const [message, setMessage] = useState('')
  const player = state.players[state.currentPlayer]
  const winner = state.players.find((p) => p.id === state.winner)
  const someoneArrived = state.players.some((p) => state.hexes[p.position].isGoal)

  /** Performs a legal action, or explains why it isn't one. */
  function attempt(action: Action) {
    const problem = whyIllegal(state, action)
    setMessage(problem ?? '')
    if (problem === null) onAction(action)
  }

  return (
    <main className="game">
      <header>
        <h1>Mistwood</h1>
        <ul className="players">
          {state.players.map((p, i) => (
            <li key={p.id} className={i === state.currentPlayer && !winner ? 'current' : ''}>
              <span className="dot" style={{ background: PLAYER_COLOURS[i] }} />
              {p.name}
              <small>
                {state.barriers.filter((b) => b.clearedBy === p.id).length} barriers
                {state.hexes[p.position].isGoal && ', arrived'}
              </small>
            </li>
          ))}
        </ul>
        <button onClick={onNewGame}>New game</button>
      </header>

      <section className="map">
        <Board state={state} onHex={(to) => attempt({ type: 'move', to })} />
        <p className="message" role="status">
          {winner
            ? `${winner.name} wins the race to the observatory!`
            : message || (someoneArrived ? 'Someone has arrived: this is the last round.' : 'Play cards, then pick a glowing hex.')}
        </p>
      </section>

      <aside>
        <section>
          <h2>{winner ? 'Game over' : `${player.name}'s turn`}</h2>
          <dl className="points">
            {(Object.keys(SKILL_NAMES) as Skill[]).map((skill) => (
              <div key={skill}>
                <dt>{SKILL_NAMES[skill]}</dt>
                <dd>{state.turn.movement[skill]}</dd>
              </div>
            ))}
            <div>
              <dt>Supplies</dt>
              <dd>{state.turn.supplies}</dd>
            </div>
          </dl>
        </section>

        <section>
          <h2>Barriers</h2>
          {state.barriers.map((barrier, i) => {
            const owner = state.players.find((p) => p.id === barrier.clearedBy)
            return (
              <div className="line" key={i}>
                <span>
                  Barrier {i + 1}
                  <small>{owner ? `Cleared by ${owner.name}` : `Costs ${barrier.cost} ${TERRAIN_NEEDS[barrier.terrain]}`}</small>
                </span>
                {!owner && <ActionButton state={state} action={{ type: 'clearBarrier', barrier: i }} label="Clear" onAction={attempt} />}
              </div>
            )
          })}
        </section>

        <section>
          <h2>Market</h2>
          {(Object.keys(state.market) as CardTypeId[]).map((type) => (
            <div className="line" key={type}>
              <span>
                {CARD_TYPES[type].name}
                <small>
                  {describeSkill(CARD_TYPES[type].skill)} or {describeSupplies(CARD_TYPES[type].supplies)}, {state.market[type]} left
                </small>
              </span>
              <ActionButton
                state={state}
                action={{ type: 'buy', cardType: type }}
                label={`Buy for ${CARD_TYPES[type].price}`}
                onAction={attempt}
              />
            </div>
          ))}
        </section>
      </aside>

      <section className="hand" aria-label="Hand">
        {player.hand.map((id) => {
          const card = CARD_TYPES[state.cards[id]]
          return (
            <article className="card" key={id}>
              <h3>{card.name}</h3>
              <button disabled={!!winner} onClick={() => attempt({ type: 'playCard', card: id, use: 'skill' })}>
                {describeSkill(card.skill)}
              </button>
              <button disabled={!!winner} onClick={() => attempt({ type: 'playCard', card: id, use: 'supplies' })}>
                {describeSupplies(card.supplies)}
              </button>
            </article>
          )
        })}
        <div className="end">
          <small>
            Deck {player.deck.length}, discard {player.discard.length}, played {state.turn.played.length}
          </small>
          <button className="primary" disabled={!!winner} onClick={() => attempt({ type: 'endTurn' })}>
            End turn
          </button>
        </div>
      </section>
    </main>
  )
}

interface ActionButtonProps {
  state: GameState
  action: Action
  label: string
  onAction: (action: Action) => void
}

/** A button that is disabled, with the reason as its tooltip, while its action is illegal. */
function ActionButton({ state, action, label, onAction }: ActionButtonProps) {
  const problem = whyIllegal(state, action)
  return (
    <button disabled={problem !== null} title={problem ?? undefined} onClick={() => onAction(action)}>
      {label}
    </button>
  )
}
