import { parseHex } from '../engine/hex'
import type { HexId } from '../engine/types'

/** From a hex's centre to its corners, in map units. */
export const SIZE = 40
export const HEX_WIDTH = Math.sqrt(3) * SIZE

export function centre(id: HexId): [x: number, y: number] {
  const [q, r] = parseHex(id)
  return [HEX_WIDTH * (q + r / 2), SIZE * 1.5 * r]
}

/** The corners of a hex around x,y, as SVG points. */
export function corners(size: number, x = 0, y = 0): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30)
    return `${(x + size * Math.cos(angle)).toFixed(1)},${(y + size * Math.sin(angle)).toFixed(1)}`
  }).join(' ')
}
