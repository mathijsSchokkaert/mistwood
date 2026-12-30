import type { GameRecord } from '../engine/history'

const KEY = 'mistwood-game'

export function saveGame(record: GameRecord): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(record))
  } catch {
    // Storage can be full or switched off. The game itself still works, it just won't be kept.
  }
}

export function loadGame(): GameRecord | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}
