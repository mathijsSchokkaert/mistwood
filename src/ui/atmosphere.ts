import { distance, neighbours } from '../engine/hex'
import type { GameState, HexId } from '../engine/types'

/** The final stretch starts when an explorer is this many hexes from the observatory. */
const FINAL_DISTANCE = 4

export function isFinalStretch(state: GameState): boolean {
  const goals = (Object.keys(state.hexes) as HexId[]).filter((id) => state.hexes[id].isGoal)
  return state.players.some(({ position }) => goals.some((goal) => distance(position, goal) <= FINAL_DISTANCE))
}

/** Whether the current explorer stands beside a fire that everyone can see. */
export function isNearFire(state: GameState): boolean {
  return neighbours(state.players[state.currentPlayer].position).some((id) => {
    const hex = state.hexes[id]
    return hex?.revealed && hex.terrain === 'fire'
  })
}
