import { neighbours } from './hex'
import type { GameMap } from './maps'
import type { HexId } from './types'

type Hexes = GameMap['hexes']

/** How much longer than the most direct way the easy route should be, if the terrain allows it. */
const EASY_ROUTE_LENGTH = 1.35

/** The cheapest path from a start to a goal around the fire, or null. A weight of Infinity blocks a hex. */
export function findPath(hexes: Hexes, starts: HexId[], weight: (cost: number) => number): HexId[] | null {
  const totals = new Map<HexId, number>(starts.map((id) => [id, 0]))
  const cameFrom = new Map<HexId, HexId>()
  const waiting = new Set(starts)
  // A Set visits what is added on the way; deleting first lets a hex be queued again if it improves.
  for (const id of waiting) {
    waiting.delete(id)
    for (const next of neighbours(id)) {
      if (!Object.hasOwn(hexes, next) || hexes[next].terrain === 'fire') continue
      const total = totals.get(id)! + weight(hexes[next].cost)
      if (total >= (totals.get(next) ?? Infinity)) continue
      totals.set(next, total)
      cameFrom.set(next, id)
      waiting.add(next)
    }
  }

  let end: HexId | null = null
  for (const [id, total] of totals) {
    if (hexes[id].isGoal && (end === null || total < totals.get(end)!)) end = id
  }
  if (end === null) return null
  const path = [end]
  for (let id = cameFrom.get(end); id !== undefined; id = cameFrom.get(id)) path.unshift(id)
  return path
}

export const onlyOnes = (cost: number) => (cost === 1 ? 1 : Infinity)
export const anyCost = () => 1

/**
 * Makes sure there is a route of only 1s, which starting cards can always walk, and that it is
 * a detour. Changes `hexes`. The harder hexes are the shortcuts that make strong cards worth buying.
 */
export function ensureEasyRoute(hexes: Hexes, starts: HexId[], shuffled: <T>(items: T[]) => T[]): void {
  const setCost = (id: HexId, cost: 1 | 2) => (hexes[id] = { ...hexes[id], cost })

  // Open up the route where it's interrupted, changing as little as possible.
  const opened = findPath(hexes, starts, (cost) => (cost === 1 ? 1 : 5))!
  for (const id of opened) if (hexes[id].cost !== 1) setCost(id, 1)

  // While it's too direct, block it somewhere that still leaves another way round.
  const target = findPath(hexes, starts, anyCost)!.length * EASY_ROUTE_LENGTH
  for (let route = findPath(hexes, starts, onlyOnes)!; route.length < target; ) {
    const candidates = shuffled(route.filter((id) => !starts.includes(id) && !hexes[id].isGoal))
    let detour: HexId[] | null = null
    for (const id of candidates) {
      setCost(id, 2)
      detour = findPath(hexes, starts, onlyOnes)
      if (detour !== null) break
      setCost(id, 1)
    }
    if (detour === null) return
    route = detour
  }
}

/** Sets up to `count` hexes on fire, always leaving a route of only 1s from every start. Changes `hexes`. */
export function addFire(hexes: Hexes, starts: HexId[], count: number, shuffled: <T>(items: T[]) => T[]): void {
  const candidates = (Object.keys(hexes) as HexId[]).filter((id) => !starts.includes(id) && !hexes[id].isGoal)
  let left = count
  for (const id of shuffled(candidates)) {
    if (left === 0) return
    const before = hexes[id]
    hexes[id] = { ...before, terrain: 'fire' }
    if (starts.every((start) => findPath(hexes, [start], onlyOnes) !== null)) left--
    else hexes[id] = before
  }
}
