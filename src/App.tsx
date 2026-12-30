import { useEffect, useState } from 'react'
import { CARD_TYPES } from './engine/cards'
import { chooseAction, STYLES } from './engine/computerPlayer'
import { applyAction } from './engine/engine'
import { replay, type GameRecord } from './engine/history'
import type { Action, CardTypeId, GameState } from './engine/types'
import { cardLesson, LESSON_CARDS } from './lessons/cardLessons'
import { TUTORIAL } from './lessons/tutorial'
import { CardExplorer } from './ui/CardExplorer'
import { COMPUTER_DELAY_MS } from './ui/computerDelay'
import { Game } from './ui/Game'
import { LessonScreen } from './ui/LessonScreen'
import { loadGame, saveGame } from './ui/savedGame'
import { Setup } from './ui/Setup'
import { playActionSound } from './ui/sound'
import { recordAction, type PlayedAction } from './ui/turnSummary'
import './App.css'

interface Session {
  /** Everything needed to rebuild the game; this is what gets saved. */
  record: GameRecord
  game: GameState
  /** What the computers did since the last human action. */
  computerActions: PlayedAction[]
}

/** The screens to visit without a game in progress. */
type Visit = { screen: 'menu' | 'tutorial' | 'cards' } | { screen: 'card'; card: CardTypeId }

const newSession = (record: GameRecord): Session => ({ record, game: replay(record), computerActions: [] })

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
  const [visit, setVisit] = useState<Visit>({ screen: 'menu' })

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
    const toMenu = () => setVisit({ screen: 'menu' })
    const toCards = () => setVisit({ screen: 'cards' })
    if (visit.screen === 'cards') return <CardExplorer onPick={(card) => setVisit({ screen: 'card', card })} onBack={toMenu} />
    if (visit.screen === 'tutorial') {
      return (
        <LessonScreen
          lesson={TUTORIAL}
          leaveLabel="Skip the tutorial"
          onLeave={toMenu}
          exits={[
            { label: 'Start a real race', onClick: toMenu },
            { label: 'Explore the cards', onClick: toCards },
          ]}
        />
      )
    }
    if (visit.screen === 'card') {
      const next = LESSON_CARDS[LESSON_CARDS.indexOf(visit.card) + 1]
      const all = { label: 'All cards', onClick: toCards }
      return (
        <LessonScreen
          key={visit.card}
          lesson={cardLesson(visit.card)}
          leaveLabel="All cards"
          onLeave={toCards}
          exits={next ? [{ label: `Next: ${CARD_TYPES[next].name}`, onClick: () => setVisit({ screen: 'card', card: next }) }, all] : [all]}
        />
      )
    }
    const saved = savedSession()
    return (
      <Setup
        onStart={(seats, seed) => setSession(newSession({ seats, seed, actions: [] }))}
        onLearn={() => setVisit({ screen: 'tutorial' })}
        onExplore={toCards}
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
      onAction={(action) => perform(session, action)}
      onNewGame={() => {
        setVisit({ screen: 'menu' })
        setSession(null)
      }}
    />
  )
}
