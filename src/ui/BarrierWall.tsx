import { neighbours } from '../engine/hex'
import type { GameState, HexId } from '../engine/types'
import { centre, HEX_WIDTH, SIZE } from './hexShape'
import { PLAYER_COLOURS, TERRAIN_COLOURS, TERRAIN_NEEDS, TERRAIN_SYMBOLS } from './theme'

type Point = [x: number, y: number]

/** The shared side of two neighbouring hexes: its middle, and its two ends as an SVG path. */
function sharedEdge(a: HexId, b: HexId): { middle: Point; path: string } {
  const [ax, ay] = centre(a)
  const [bx, by] = centre(b)
  const [mx, my] = [(ax + bx) / 2, (ay + by) / 2]
  // Perpendicular to the line between the centres, half a side long.
  const [dx, dy] = [((ay - by) / HEX_WIDTH) * (SIZE / 2), ((bx - ax) / HEX_WIDTH) * (SIZE / 2)]
  return { middle: [mx, my], path: `M${mx - dx} ${my - dy} L${mx + dx} ${my + dy}` }
}

const PART_WIDTH = 24

/** A barrier on the map: a wooden wall with a sign that shows what each part takes. */
export function BarrierWall({ state, index }: { state: GameState; index: number }) {
  const { parts, revealed, clearedBy } = state.barriers[index]
  const ids = Object.keys(state.hexes) as HexId[]
  const edges = ids
    .filter((id) => state.hexes[id].section === index)
    .flatMap((id) => neighbours(id).filter((other) => state.hexes[other]?.section === index + 1).map((other) => sharedEdge(id, other)))
  const path = edges.map((edge) => edge.path).join(' ')

  const owner = state.players.findIndex((p) => p.id === clearedBy)
  if (owner !== -1) {
    return (
      <path className="barrier-open" d={path} stroke={PLAYER_COLOURS[owner]}>
        <title>{`Opened by ${state.players[owner].name}`}</title>
      </path>
    )
  }

  // The sign hangs on the edge nearest to the middle of the wall.
  const middle = [0, 1].map((axis) => edges.reduce((sum, edge) => sum + edge.middle[axis], 0) / edges.length)
  const [{ middle: sign }] = edges.toSorted((a, b) => Math.hypot(a.middle[0] - middle[0], a.middle[1] - middle[1]) - Math.hypot(b.middle[0] - middle[0], b.middle[1] - middle[1]))
  const width = (revealed ? parts.length : 1) * PART_WIDTH + 8
  const needs = parts.map(({ terrain, isBroken }) => `1 ${TERRAIN_NEEDS[terrain]}${isBroken ? ' (broken)' : ''}`).join(', ')
  return (
    <g className="barrier-wall">
      <title>{revealed ? `Barrier: takes ${needs}` : 'Barrier: stand beside it to see what it takes'}</title>
      <path className="barrier" d={path} />
      <path className="barrier-planks" d={path} />
      <g transform={`translate(${sign.join(' ')})`}>
        <rect className="sign" x={-width / 2} y={-15} width={width} height={30} rx={6} />
        {!revealed && <text y={6}>?</text>}
        {revealed &&
          parts.map(({ terrain, isBroken }, i) => (
            <g key={i} transform={`translate(${(i - (parts.length - 1) / 2) * PART_WIDTH} 0)`}>
              <circle r={10} fill={TERRAIN_COLOURS[terrain]} opacity={isBroken ? 0.3 : 1} />
              <path className="terrain" transform="scale(.5)" d={TERRAIN_SYMBOLS[terrain]} opacity={isBroken ? 0.3 : 1} />
              {isBroken && <path className="tick" d="M-6 0 L-2 5 L7 -6" />}
            </g>
          ))}
      </g>
    </g>
  )
}
