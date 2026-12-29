import { useState } from 'react'
import { applyAction } from './engine/engine'
import { TEST_MAP } from './engine/maps'
import { createGame } from './engine/setup'
import type { GameState } from './engine/types'
import { Game } from './ui/Game'
import { Setup } from './ui/Setup'
import './App.css'

export default function App() {
  // The one place where the game changes: every click becomes an action for the engine.
  const [game, setGame] = useState<GameState | null>(null)

  if (game === null) {
    return <Setup onStart={(names) => setGame(createGame(TEST_MAP, names, Date.now()))} />
  }
  return (
    <Game state={game} onAction={(action) => setGame(applyAction(game, action))} onNewGame={() => setGame(null)} />
  )
}
