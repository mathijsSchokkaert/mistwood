import { useEffect, useState } from 'react'
import type { GameState } from '../engine/types'
import { TUTORIAL_STEPS } from './tutorialSteps'

interface Props {
  state: GameState
  step: number
  onStep: (step: number) => void
  onEnd: () => void
}

/** Explains the game one step at a time. Steps that ask for something continue once it is done. */
export function Tutorial({ state, step, onStep, onEnd }: Props) {
  const [start] = useState(state)
  const { title, text, isDone } = TUTORIAL_STEPS[step]
  const isLast = step === TUTORIAL_STEPS.length - 1
  const isFinished = isDone?.(state, start) ?? false
  useEffect(() => {
    if (isFinished) onStep(step + 1)
  }, [isFinished, step, onStep])

  return (
    <div className="tutorial" role="dialog" aria-label="Tutorial">
      <small>
        {step + 1} of {TUTORIAL_STEPS.length}
      </small>
      <h2>{title}</h2>
      <p>{text}</p>
      <div>
        {!isLast && <button onClick={onEnd}>Skip the tutorial</button>}
        {(isLast || !isDone) && (
          <button className="primary" onClick={() => (isLast ? onEnd() : onStep(step + 1))}>
            {isLast ? 'Play on' : 'Next'}
          </button>
        )}
      </div>
    </div>
  )
}
