import { hexId } from './hex'
import type { Barrier, Hex, HexId, Terrain } from './types'

export interface GameMap {
  hexes: Record<HexId, Omit<Hex, 'revealed'>>
  barriers: Omit<Barrier, 'clearedBy'>[]
  /** One per player, in turn order. */
  starts: HexId[]
}

const TERRAIN: Record<string, Terrain> = { m: 'meadow', c: 'cliff', w: 'marsh' }

/**
 * Rows of tokens such as "m1 c2 w1*": terrain, cost, and * for a goal.
 * A | marks a barrier, so every row needs one | per barrier.
 * Column is q and row is r, so on screen each row sits half a hex further right.
 */
export function parseMap(rows: string[], starts: HexId[], barriers: GameMap['barriers'] = []): GameMap {
  const hexes: GameMap['hexes'] = {}
  rows.forEach((row, r) => {
    let q = 0
    let section = 0
    for (const token of row.trim().split(/\s+/)) {
      if (token === '|') {
        section++
        continue
      }
      const match = /^([mcw])([123])(\*?)$/.exec(token)
      if (!match) throw new Error(`Bad map token "${token}" at ${q},${r}`)
      hexes[hexId(q++, r)] = {
        terrain: TERRAIN[match[1]],
        cost: Number(match[2]) as Hex['cost'],
        isGoal: match[3] === '*',
        section,
      }
    }
    if (section !== barriers.length) throw new Error(`Map row ${r} needs ${barriers.length} barriers`)
  })
  for (const start of starts) {
    if (!Object.hasOwn(hexes, start)) throw new Error(`Start ${start} is not on the map`)
  }
  return { hexes, starts, barriers }
}

/** Small map for testing the rules, not a balanced one. */
export const TEST_MAP = parseMap(
  [
    'm1 m1 c1 | m1 w2 | m1 c1 m1*',
    'm1 m1 m2 | w1 m1 | c2 m1 m1*',
    'm1 w1 m1 | c1 m1 | w1 m2 m1*',
    'm1 m1 c3 | m1 m1 | m1 w1 m1*',
  ],
  ['0,0', '0,1', '0,2', '0,3'],
  [
    { terrain: 'meadow', cost: 2 },
    { terrain: 'marsh', cost: 1 },
  ],
)
