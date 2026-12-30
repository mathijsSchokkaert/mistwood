import { whyIllegal } from '../engine/engine'
import type { Action, GameState } from '../engine/types'

interface Props {
  state: GameState
  action: Action
  label: string
  canPlay: boolean
  onAction: (action: Action) => void
}

/** A button that is disabled, with the reason as its tooltip, while its action is illegal. */
export function ActionButton({ state, action, label, canPlay, onAction }: Props) {
  const problem = whyIllegal(state, action)
  return (
    <button disabled={!canPlay || problem !== null} title={problem ?? undefined} onClick={() => onAction(action)}>
      {label}
    </button>
  )
}
