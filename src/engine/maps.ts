import { hexAt } from './hex'
import type { Hex, HexId, Terrain } from './types'

export interface GameMap {
  hexes: Record<HexId, Omit<Hex, 'revealed'>>
  /** What each part of each barrier is made of. */
  barriers: Terrain[][]
  /** The name of each section. */
  places: string[]
  /** One per player, in turn order. */
  starts: HexId[]
}

const TERRAIN: Record<string, Hex['terrain']> = { m: 'meadow', c: 'cliff', w: 'marsh', f: 'fire' }

/** Reads a token such as "c2" or "m1*": terrain, cost, and * for a goal. */
export function parseToken(token: string): Pick<Hex, 'terrain' | 'cost' | 'isGoal'> {
  const match = /^([mcwf])([123])(\*?)$/.exec(token)
  if (!match) throw new Error(`Bad map token "${token}"`)
  return { terrain: TERRAIN[match[1]], cost: Number(match[2]) as Hex['cost'], isGoal: match[3] === '*' }
}

/**
 * Rows of tokens such as "m1 c2 w1*".
 * A | marks a barrier, so every row needs one | per barrier.
 * Odd rows sit half a hex to the right, which makes the map a rectangle.
 */
export function parseMap(rows: string[], starts: HexId[], barriers: GameMap['barriers'] = []): GameMap {
  const hexes: GameMap['hexes'] = {}
  rows.forEach((row, r) => {
    let column = 0
    let section = 0
    for (const token of row.trim().split(/\s+/)) {
      if (token === '|') {
        section++
        continue
      }
      hexes[hexAt(column++, r)] = { ...parseToken(token), section }
    }
    if (section !== barriers.length) throw new Error(`Map row ${r} needs ${barriers.length} barriers`)
  })
  for (const start of starts) {
    if (!Object.hasOwn(hexes, start)) throw new Error(`Start ${start} is not on the map`)
  }
  const places = Array.from({ length: barriers.length + 1 }, (_, i) => `Place ${i + 1}`)
  return { hexes, starts, barriers, places }
}
