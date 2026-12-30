import { TERRAIN_COLOURS, TERRAIN_SYMBOLS } from './theme'
import type { Terrain } from '../engine/types'

/** A small copy of a map tile, so skills and costs visibly match the board. */
export function TerrainIcon({ terrain }: { terrain: Terrain | 'mist' }) {
  return (
    <svg className="terrain-icon" viewBox="-28 -32 56 64" aria-hidden="true">
      <polygon points="0,-31 27,-15.5 27,15.5 0,31 -27,15.5 -27,-15.5" fill={TERRAIN_COLOURS[terrain]} />
      <path d={TERRAIN_SYMBOLS[terrain]} />
    </svg>
  )
}
