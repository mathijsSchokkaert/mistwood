import type { HexId } from './types'

const DIRECTIONS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]] as const

export const hexId = (q: number, r: number): HexId => `${q},${r}`

/** The hex at a column and row of a rectangular map, where odd rows sit half a hex to the right. */
export const hexAt = (column: number, row: number): HexId => hexId(column - Math.floor(row / 2), row)

/** Parsing is the engine's hottest spot and an id always means the same hex, so remember results. */
const parsed = new Map<HexId, readonly [q: number, r: number]>()

export function parseHex(id: HexId): readonly [q: number, r: number] {
  let hex = parsed.get(id)
  if (!hex) {
    const [q, r] = id.split(',').map(Number)
    hex = [q, r]
    parsed.set(id, hex)
  }
  return hex
}

/** All six surrounding coordinates, including ones that aren't on the map. */
export function neighbours(id: HexId): readonly HexId[] {
  let result = knownNeighbours.get(id)
  if (!result) {
    const [q, r] = parseHex(id)
    result = DIRECTIONS.map(([dq, dr]) => hexId(q + dq, r + dr))
    knownNeighbours.set(id, result)
  }
  return result
}

/** Remembered for the same reason as parsed hexes: route finding asks for them constantly. */
const knownNeighbours = new Map<HexId, readonly HexId[]>()

export function distance(a: HexId, b: HexId): number {
  const [aq, ar] = parseHex(a)
  const [bq, br] = parseHex(b)
  const dq = aq - bq
  const dr = ar - br
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2
}

export function add(a: HexId, b: HexId): HexId {
  const [aq, ar] = parseHex(a)
  const [bq, br] = parseHex(b)
  return hexId(aq + bq, ar + br)
}

/** Turns a hex around 0,0 in steps of 60 degrees. */
export function rotate(id: HexId, turns: number): HexId {
  let [q, r] = parseHex(id)
  for (let i = 0; i < turns; i++) [q, r] = [-r, q + r]
  return hexId(q, r)
}

/** Reflects a hex in a line through 0,0. */
export function mirror(id: HexId): HexId {
  const [q, r] = parseHex(id)
  return hexId(r, q)
}
