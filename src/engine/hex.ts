import type { HexId } from './types'

const DIRECTIONS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]] as const

export const hexId = (q: number, r: number): HexId => `${q},${r}`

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
export function neighbours(id: HexId): HexId[] {
  const [q, r] = parseHex(id)
  return DIRECTIONS.map(([dq, dr]) => hexId(q + dq, r + dr))
}

export function distance(a: HexId, b: HexId): number {
  const [aq, ar] = parseHex(a)
  const [bq, br] = parseHex(b)
  const dq = aq - bq
  const dr = ar - br
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2
}
