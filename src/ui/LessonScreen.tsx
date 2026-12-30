import { useCallback, useEffect, useState } from 'react'
import type { Action, GameState } from '../engine/types'
import { act, askedAction, isLastStep, nextStep, startLesson, whyNotNow, type Lesson } from '../lessons/lesson'
import { COMPUTER_DELAY_MS } from './computerDelay'
import { Game } from './Game'
import { RulesContext } from './rules'
import { playActionSound } from './sound'

/** A way to go on from here. The first one is the obvious choice. */
export interface Exit {
  label: string
  onClick: () => void
}

interface Props {
  lesson: Lesson
  leaveLabel: string
  onLeave: () => void
  /** Offered once the lesson is done. */
  exits: Exit[]
}

/** The normal game screen, with an explanation above the map and only the asked action allowed. */
export function LessonScreen({ lesson, leaveLabel, onLeave, exits }: Props) {
  const [progress, setProgress] = useState(() => startLesson(lesson))
  const { state, step } = progress
  const { title, text, asks, isRival = false, spot, points, showsReserve = false } = lesson.steps[step]

  const perform = useCallback(
    (action: Action) => {
      const next = act(lesson, progress, action)
      playActionSound(progress.state, action, next.state)
      setProgress(next)
    },
    [lesson, progress],
  )

  useEffect(() => {
    if (!isRival) return
    const action = askedAction(progress)!
    const timer = setTimeout(() => perform(action), COMPUTER_DELAY_MS[action.type])
    return () => clearTimeout(timer)
  }, [isRival, progress, perform])

  const whyNot = useCallback((_: GameState, action: Action) => whyNotNow(lesson, progress, action), [lesson, progress])

  const panel = (
    <div className="lesson" role="region" aria-label={lesson.title}>
      <div aria-live="polite">
        <small>
          {lesson.title}, {step + 1} of {lesson.steps.length}
        </small>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className="lesson-buttons">
        {isLastStep(lesson, progress) ? (
          exits.map(({ label, onClick }, i) => (
            <button key={label} className={i === 0 ? 'primary' : undefined} onClick={onClick}>
              {label}
            </button>
          ))
        ) : (
          <>
            {!asks && (
              <button className="primary" onClick={() => setProgress(nextStep(lesson, progress))}>
                Next
              </button>
            )}
            <button onClick={onLeave}>{leaveLabel}</button>
          </>
        )}
      </div>
    </div>
  )

  return (
    <RulesContext value={whyNot}>
      <Game
        state={state}
        record={null}
        isComputerTurn={isRival}
        computerActions={[]}
        lesson={{ panel, step, spot, points, tab: showsReserve ? 'reserve' : 'market' }}
        onAction={perform}
        onNewGame={onLeave}
      />
    </RulesContext>
  )
}
