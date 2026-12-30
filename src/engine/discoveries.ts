import { TOKENS } from './cards'
import { anyCost, findPath, onlyOnes } from './easyRoute'
import type { GameMap } from './maps'
import type { HexId, TokenId } from './types'

/** How many cards from the hand a token costs; any cards will do. The Compass passes almost everything. */
export const tokenPrice = (token: TokenId): number => (token === 'compass' ? 2 : 1)

/**
 * Hides one token per section, all different, on the easy route where it strays from the direct way.
 * That rewards the detour. Only hexes of cost 1 are used, so any deck can get there. Changes `hexes`.
 */
export function addDiscoveries(hexes: GameMap['hexes'], starts: HexId[], shuffled: <T>(items: readonly T[]) => T[]): void {
  const easy = new Set(findPath(hexes, starts, onlyOnes))
  const direct = new Set(findPath(hexes, starts, anyCost))
  const free = (Object.keys(hexes) as HexId[]).filter(
    (id) => hexes[id].terrain !== 'fire' && hexes[id].cost === 1 && !hexes[id].isGoal && !starts.includes(id),
  )
  shuffled(TOKENS).forEach((token, section) => {
    const options = shuffled(free.filter((id) => hexes[id].section === section))
    const id = options.find((o) => easy.has(o) && !direct.has(o)) ?? options.find((o) => easy.has(o)) ?? options[0]
    if (id !== undefined) hexes[id] = { ...hexes[id], discovery: { token, claimedBy: null } }
  })
}
