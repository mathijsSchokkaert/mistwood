import { useEffect, useState } from 'react'
import { chooseAction, STYLES } from './engine/computerPlayer'
import { applyAction } from './engine/engine'
import { replay, type GameRecord } from './engine/history'
import type { Action, GameState } from './engine/types'
import { Game } from './ui/Game'
import { loadGame, saveGame } from './ui/savedGame'
import { Setup } from './ui/Setup'
import { playActionSound } from './ui/sound'
import { TUTORIAL } from './ui/tutorialSteps'
import { recordAction, type PlayedAction } from './ui/turnSummary'
import './App.css'

/** Pause before each kind of computer action, so people can follow what it does. */
const COMPUTER_DELAY_MS: Record<Action['type'], number> = {
  playCard: 750,
  takeBack: 750,
  move: 700,
  breakBarrier: 900,
  claim: 900,
  buy: 900,
  takeCard: 900,
  endTurn: 1100,
}

interface Session {
  /** Everything needed to rebuild the game; this is what gets saved. */
  record: GameRecord
  game: GameState
  /** What the computers did since the last human action. */
  computerActions: PlayedAction[]
  isTutorial: boolean
}

const newSession = (record: GameRecord, isTutorial = false): Session => ({ record, game: replay(record), computerActions: [], isTutorial })

/** The saved game, or null if there is none or it no longer fits the rules. */
function savedSession(): Session | null {
  const record = loadGame()
  if (record === null) return null
  try {
    return newSession(record)
  } catch {
    return null
  }
}

/** The one place where the game changes: every click or computer choice becomes an engine action. */
function play(session: Session, action: Action): Session {
  const { record, game } = session
  const player = game.currentPlayer
  return {
    ...session,
    record: { ...record, actions: [...record.actions, action] },
    game: applyAction(game, action),
    computerActions: record.seats[player].level !== null ? recordAction(session.computerActions, { player, action }) : [],
  }
}

export default function App() {
  const [session, setSession] = useState<Session | null>(savedSession)

  function perform(session: Session, action: Action) {
    const next = play(session, action)
    playActionSound(session.game, action, next.game)
    setSession(next)
  }

  useEffect(() => {
    if (session === null) return
    saveGame(session.record)
    const level = session.record.seats[session.game.currentPlayer].level
    if (session.game.winner !== null || level === null) return
    const action = chooseAction(session.game, STYLES[level])
    const timer = setTimeout(() => perform(session, action), COMPUTER_DELAY_MS[action.type])
    return () => clearTimeout(timer)
  }, [session])

  if (session === null) {
    const saved = savedSession()
    return (
      <Setup
        onStart={(seats, seed) => setSession(newSession({ seats, seed, actions: [] }))}
        onLearn={() => setSession(newSession(TUTORIAL, true))}
        onContinue={saved !== null && saved.game.winner === null ? () => setSession(saved) : null}
      />
    )
  }
  const { record, game } = session
  return (
    <Game
      state={game}
      record={record}
      isComputerTurn={record.seats[game.currentPlayer].level !== null}
      computerActions={session.computerActions}
      isTutorial={session.isTutorial}
      onEndTutorial={() => setSession({ ...session, isTutorial: false })}
      onAction={(action) => perform(session, action)}
      onNewGame={() => setSession(null)}
    />
  )
}
