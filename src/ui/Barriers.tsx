import { useState } from 'react'
import { waysToOpen, type Way } from '../engine/barrierPlan'
import { CARD_TYPES } from '../engine/cards'
import { barriersBeside } from '../engine/engine'
import type { Action, GameState } from '../engine/types'
import { Dialog } from './Dialog'
import { useWhyNot } from './rules'
import { TerrainIcon } from './TerrainIcon'
import { PLAYER_COLOURS, TERRAIN_NEEDS } from './theme'

interface Props {
  state: GameState
  canPlay: boolean
  onAction: (action: Action) => void
}

/** The barriers in the order they come on the way: what they take, or who opened them. */
export function Barriers({ state }: { state: GameState }) {
  return (
    <section>
      <h2>Barriers on the way</h2>
      <div className="barriers">
        {state.barriers.map((barrier, i) => {
          const owner = state.players.findIndex((p) => p.id === barrier.clearedBy)
          if (owner !== -1) {
            return (
              <span className="gate" key={i} title={`Opened by ${state.players[owner].name}`}>
                <span className="dot" style={{ background: PLAYER_COLOURS[owner] }} />
                <small>Open</small>
              </span>
            )
          }
          if (!barrier.revealed) {
            return (
              <span className="gate" key={i} title="Stand beside it, or light it with a lantern, to see what it takes">
                <strong>?</strong>
                <small>Hidden</small>
              </span>
            )
          }
          return (
            <span className="gate" key={i} title={`Takes ${barrier.parts.map((terrain) => TERRAIN_NEEDS[terrain]).join(', ')}`}>
              <span>
                {barrier.parts.map((terrain, n) => (
                  <TerrainIcon key={n} terrain={terrain} />
                ))}
              </span>
              <small>Closed</small>
            </span>
          )
        })}
      </div>
    </section>
  )
}

/** Shown over the map while the explorer stands beside a closed barrier. */
export function BarrierPanel(props: Props) {
  return barriersBeside(props.state).map((barrier) => <BarrierPrompt key={barrier} {...props} barrier={barrier} />)
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/** What a barrier takes, with a button to break it once the player has the cards. */
function BarrierPrompt({ state, canPlay, onAction, barrier }: Props & { barrier: number }) {
  const whyNot = useWhyNot()
  const [isChoosing, setIsChoosing] = useState(false)
  const ways = waysToOpen(state, barrier)
  const actionFor = ({ cards }: Way): Action => ({ type: 'breakBarrier', barrier, cards })
  const isOff = (way: Way) => !canPlay || whyNot(state, actionFor(way)) !== null

  /** For example "Pathfinder (2 left) + Wader". */
  const describeCards = ({ cards }: Way) =>
    cards
      .map((card) => {
        const { name } = CARD_TYPES[state.cards[card]]
        const played = state.turn.played.find((p) => p.card === card)
        return played ? `${name} (${played.left} left)` : name
      })
      .join(' + ')
  const describeLoss = ({ lost }: Way) => (lost > 0 ? `${plural(lost, 'leftover point')} lost` : 'Nothing lost')

  return (
    <div className="prompt barrier-prompt">
      <p>
        <strong>A barrier blocks the way</strong>
        <small>
          {ways.length === 0
            ? 'You don’t have the cards yet. Keep the ones that match for your next turn.'
            : ways.length === 1
              ? `Takes your ${describeCards(ways[0])}.${ways[0].lost > 0 ? ` ${describeLoss(ways[0])}.` : ''}`
              : 'You can choose which cards to use.'}
        </small>
      </p>
      <div className="parts">
        {state.barriers[barrier].parts.map((terrain, i) => (
          <span className="part" key={i}>
            <TerrainIcon terrain={terrain} /> 1 {TERRAIN_NEEDS[terrain]}
          </span>
        ))}
      </div>
      {ways.length > 0 && (
        <button className="primary" disabled={ways.every(isOff)} onClick={() => (ways.length === 1 ? onAction(actionFor(ways[0])) : setIsChoosing(true))}>
          Break barrier
        </button>
      )}
      {isChoosing && (
        <Dialog title="Which cards do you want to use?" onClose={() => setIsChoosing(false)}>
          <p>They are used up, so you can’t move with them afterwards.</p>
          <div className="ways">
            {ways.map((way) => (
              <button
                key={way.cards.join()}
                disabled={isOff(way)}
                onClick={() => {
                  setIsChoosing(false)
                  onAction(actionFor(way))
                }}
              >
                {describeCards(way)}
                <small>{describeLoss(way)}</small>
              </button>
            ))}
          </div>
          <div className="dialog-buttons">
            <button onClick={() => setIsChoosing(false)}>Not now</button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
