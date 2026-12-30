import { useEffect, useMemo, useState } from 'react'
import { tellStory, type GameRecord } from '../engine/history'

const LONGEST_MS = 9000
const STEP_MS = { min: 60, max: 350 }

/** Once a game is over: what happened, and a step through all its moves that plays by itself. */
export function useReplay(record: GameRecord | null, isOver: boolean) {
  const story = useMemo(() => (record !== null && isOver ? tellStory(record) : null), [record, isOver])
  const [step, setStep] = useState(0)
  const last = story === null ? 0 : story.positions.length - 1

  useEffect(() => {
    if (step >= last) return
    const delay = Math.min(STEP_MS.max, Math.max(STEP_MS.min, LONGEST_MS / last))
    const timer = setTimeout(() => setStep(step + 1), delay)
    return () => clearTimeout(timer)
  }, [step, last])

  return { story, step: Math.min(step, last), isPlaying: step < last, restart: () => setStep(0) }
}
