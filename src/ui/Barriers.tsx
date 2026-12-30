import { planBarrier } from '../engine/barrierPlan'
import { barriersBetween, whyIllegal } from '../engine/engine'
import { neighbours } from '../engine/hex'
import type { Action, GameState } from '../engine/types'
import { ActionButton } from './ActionButton'
import { TerrainIcon } from './TerrainIcon'
import { PLAYER_COLOURS, TERRAIN_NEEDS } from './theme'

interface Props {
  state: GameState
  canPlay: boolean
  onAction: (action: Action) => void
}

/** The barriers in the order they come on the way: what is left to break, or who opened them. */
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
          const left = barrier.parts.filter((part) => !part.isBroken)
          return (
            <span className="gate" key={i} title={`Still needs ${left.map(({ terrain }) => TERRAIN_NEEDS[terrain]).join(', ')}`}>
              <span>
                {left.map(({ terrain }, n) => (
                  <TerrainIcon key={n} terrain={terrain} />
                ))}
              </span>
              <small>
                {left.length} of {barrier.parts.length} left
              </small>
            </span>
          )
        })}
      </div>
    </section>
  )
}

/** Shown over the map when the explorer stands beside a closed barrier, with a button for each part. */
export function BarrierPanel({ state, canPlay, onAction }: Props) {
  const { position } = state.players[state.currentPlayer]
  const beside = new Set(neighbours(position).flatMap((id) => (Object.hasOwn(state.hexes, id) ? barriersBetween(state, position, id) : [])))
  return [...beside].map((index) => {
    const { parts } = state.barriers[index]
    const canBreak = parts.some((_, part) => whyIllegal(state, { type: 'breakBarrier', barrier: index, part }) === null)
    const canOpen = planBarrier(state, index) !== null
    const isStarted = parts.some((part) => part.isBroken)
    return (
      <div className="prompt barrier-prompt" key={index}>
        <p>
          <strong>{parts.length === 1 ? 'A barrier blocks the way' : 'Break every part in one turn'}</strong>
          <small>
            {!canOpen
              ? isStarted
                ? 'Your cards are not enough for the rest. It closes again when your turn ends.'
                : 'Your cards are not enough yet. Keep the ones that match for your next turn.'
              : canBreak
                ? 'Your cards are enough. Click Break.'
                : 'Your cards are enough. Play one that matches a part.'}
          </small>
        </p>
        <div className="parts">
          {parts.map(({ terrain, isBroken }, part) => (
            <span className={isBroken ? 'part broken' : 'part'} key={part}>
              <span>
                <TerrainIcon terrain={terrain} /> 1 {TERRAIN_NEEDS[terrain]}
              </span>
              {isBroken ? (
                <small>Broken</small>
              ) : (
                <ActionButton state={state} action={{ type: 'breakBarrier', barrier: index, part }} label="Break" canPlay={canPlay} onAction={onAction} />
              )}
            </span>
          ))}
        </div>
      </div>
    )
  })
}
