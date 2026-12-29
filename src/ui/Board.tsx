import { whyIllegal } from '../engine/engine'
import { neighbours, parseHex } from '../engine/hex'
import type { GameState, HexId, Terrain } from '../engine/types'
import { PLAYER_COLOURS, TERRAIN_COLOURS } from './theme'

const SIZE = 40
const WIDTH = Math.sqrt(3) * SIZE

function centre(id: HexId): [x: number, y: number] {
  const [q, r] = parseHex(id)
  return [WIDTH * (q + r / 2), SIZE * 1.5 * r]
}

const CORNERS = Array.from({ length: 6 }, (_, i) => {
  const angle = (Math.PI / 180) * (60 * i - 30)
  return `${(SIZE - 1.5) * Math.cos(angle)},${(SIZE - 1.5) * Math.sin(angle)}`
}).join(' ')

const TERRAIN_ICONS: Record<Terrain, string> = {
  meadow: 'M-10 8 Q-9 0 -13 -5 M-10 8 Q-9 -2 -6 -7 M4 8 Q5 0 1 -5 M4 8 Q5 -2 9 -7',
  cliff: 'M-15 8 L-5 -9 L1 1 L6 -5 L15 8 Z',
  marsh: 'M-14 -4 q3.5 -5 7 0 t7 0 t7 0 t7 0 M-14 5 q3.5 -5 7 0 t7 0 t7 0 t7 0',
}

/** The shared side of two neighbouring hexes, as an SVG path. */
function sharedEdge(a: HexId, b: HexId): string {
  const [ax, ay] = centre(a)
  const [bx, by] = centre(b)
  const [mx, my] = [(ax + bx) / 2, (ay + by) / 2]
  // Perpendicular to the line between the centres, half a side long.
  const [dx, dy] = [((ay - by) / WIDTH) * (SIZE / 2), ((bx - ax) / WIDTH) * (SIZE / 2)]
  return `M${mx - dx} ${my - dy} L${mx + dx} ${my + dy}`
}

interface Props {
  state: GameState
  onHex: (id: HexId) => void
}

export function Board({ state, onHex }: Props) {
  const ids = Object.keys(state.hexes) as HexId[]
  const centres = ids.map(centre)
  const xs = centres.map(([x]) => x)
  const ys = centres.map(([, y]) => y)
  const [left, top] = [Math.min(...xs) - SIZE - 4, Math.min(...ys) - SIZE - 4]
  const viewBox = [left, top, Math.max(...xs) + SIZE + 4 - left, Math.max(...ys) + SIZE + 4 - top].join(' ')

  // Initials, or turn-order numbers if two players share an initial.
  const initials = state.players.map((p) => p.name.slice(0, 1).toUpperCase())
  const tokenLabels = new Set(initials).size === initials.length ? initials : initials.map((_, i) => i + 1)

  const barrierPaths = state.barriers.map((barrier, i) =>
    barrier.clearedBy !== null
      ? ''
      : ids
          .filter((id) => state.hexes[id].section <= i)
          .flatMap((id) =>
            neighbours(id)
              .filter((other) => Object.hasOwn(state.hexes, other) && state.hexes[other].section > i)
              .map((other) => sharedEdge(id, other)),
          )
          .join(' '),
  )

  return (
    <svg className="board" viewBox={viewBox} aria-label="Map">
      {ids.map((id) => {
        const hex = state.hexes[id]
        const [x, y] = centre(id)
        const canMove = whyIllegal(state, { type: 'move', to: id }) === null
        const label = !hex.revealed ? 'Mist' : `${hex.isGoal ? 'Observatory, ' : ''}${hex.terrain}, cost ${hex.cost}`
        return (
          <g
            key={id}
            className={`hex${canMove ? ' can-move' : ''}`}
            transform={`translate(${x} ${y})`}
            role="button"
            tabIndex={canMove ? 0 : -1}
            aria-label={canMove ? `Move to ${label}` : label}
            data-hex={id}
            onClick={() => onHex(id)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              onHex(id)
            }}
          >
            <polygon points={CORNERS} fill={hex.revealed ? TERRAIN_COLOURS[hex.terrain] : '#a7b8b6'} />
            {hex.revealed ? (
              <>
                <path className="terrain" d={TERRAIN_ICONS[hex.terrain]} />
                <text className="cost" y={29}>
                  {hex.cost}
                </text>
              </>
            ) : (
              <path className="mist" d="M-18 -5 q9 -8 18 0 t18 0 M-18 7 q9 -8 18 0 t18 0" />
            )}
            {hex.isGoal && <path className="goal" d="M0 -33 l3 6.5 7 .8 -5.2 4.8 1.4 7 -6.2 -3.5 -6.2 3.5 1.4 -7 -5.2 -4.8 7 -.8z" />}
          </g>
        )
      })}

      {barrierPaths.map((path, i) => path && <path key={i} className="barrier" d={path} />)}

      {state.players.map((player, i) => {
        const [x, y] = centre(player.position)
        // Only the goal can hold several explorers; spread them out there.
        const sharing = state.players.filter((p) => p.position === player.position)
        const offset = (sharing.indexOf(player) - (sharing.length - 1) / 2) * (sharing.length > 3 ? 18 : 27)
        return (
          <g
            key={player.id}
            className={`explorer${i === state.currentPlayer ? ' current' : ''}`}
            style={{ transform: `translate(${x + offset}px, ${y}px)` }}
          >
            <circle r={14} fill={PLAYER_COLOURS[i]} />
            <text y={5}>{tokenLabels[i]}</text>
          </g>
        )
      })}
    </svg>
  )
}
