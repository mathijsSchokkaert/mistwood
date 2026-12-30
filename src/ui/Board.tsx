import { useEffect, useRef } from 'react'
import { tokenPrice } from '../engine/discoveries'
import type { GameState, Hex, HexId } from '../engine/types'
import { BarrierWall } from './BarrierWall'
import { TokenArt } from './CardArt'
import { centre, corners, SIZE } from './hexShape'
import { MistLayer } from './MistLayer'
import { useWhyNot } from './rules'
import { describeDiscovery, PLAYER_COLOURS, TERRAIN_COLOURS, TERRAIN_SYMBOLS } from './theme'
import { DiscoveryArt, Tile, TileDefs } from './TileArt'

/** Screen pixels per map unit when following the explorers. */
const ZOOM = 1.15

const TILE_CORNERS = corners(SIZE - 1.5)
const STAR = 'M0 -33 l3 6.5 7 .8 -5.2 4.8 1.4 7 -6.2 -3.5 -6.2 3.5 1.4 -7 -5.2 -4.8 7 -.8z'

function describeHex(hex: Hex): string {
  const place = hex.isGoal ? 'Observatory, ' : ''
  if (!hex.revealed) return `${place}Mist`
  if (hex.terrain === 'fire') return 'Fire, nobody can enter'
  const { discovery } = hex
  const found = !discovery ? '' : discovery.claimedBy === null ? `. ${describeDiscovery(discovery.token)}` : '. The token here is gone'
  return `${place}${hex.terrain}, cost ${hex.cost}${found}`
}

interface Props {
  state: GameState
  onHex: (id: HexId) => void
  /** Fit the whole map in view instead of following the current explorer. */
  showAll: boolean
  /** False while the computer plays. */
  canPlay: boolean
  /** Hexes to mark as within reach of a card. */
  reach?: Set<HexId>
  /** The way each player went, to draw on the map. */
  routes?: HexId[][]
  /** Hexes that an explanation is about. */
  points?: HexId[]
}

export function Board({ state, onHex, showAll, canPlay, reach, routes = [], points = [] }: Props) {
  const whyNot = useWhyNot()
  const ids = Object.keys(state.hexes) as HexId[]
  const centres = ids.map(centre)
  const xs = centres.map(([x]) => x)
  const ys = centres.map(([, y]) => y)
  const [left, top] = [Math.min(...xs) - SIZE - 4, Math.min(...ys) - SIZE - 4]
  const [width, height] = [Math.max(...xs) + SIZE + 4 - left, Math.max(...ys) + SIZE + 4 - top]
  const bounds = { left, top, width, height }

  // The map is bigger than the screen, so keep the current explorer in the middle.
  const scroller = useRef<HTMLDivElement>(null)
  const [x, y] = centre(state.players[state.currentPlayer].position)
  const [across, down] = [(x - left) / width, (y - top) / height]
  useEffect(() => {
    const element = scroller.current
    element?.scrollTo({
      left: across * element.scrollWidth - element.clientWidth / 2,
      top: down * element.scrollHeight - element.clientHeight / 2,
    })
  }, [across, down, showAll])

  // Initials, or turn-order numbers if two players share an initial.
  const initials = state.players.map((p) => p.name.slice(0, 1).toUpperCase())
  const tokenLabels = new Set(initials).size === initials.length ? initials : initials.map((_, i) => i + 1)

  return (
    <div className="board-scroller" ref={scroller}>
    <svg
      className="board"
      viewBox={`${left} ${top} ${width} ${height}`}
      style={showAll ? { width: '100%', height: '100%' } : { width: width * ZOOM, height: height * ZOOM }}
      aria-label="Map"
    >
      <TileDefs />
      {ids.map((id) => {
        const hex = state.hexes[id]
        const [x, y] = centre(id)
        const canMove = canPlay && whyNot(state, { type: 'move', to: id }) === null
        const label = describeHex(hex)
        const { discovery } = hex
        return (
          <g
            key={id}
            className={`hex${canMove ? ' can-move' : ''}${reach?.has(id) ? ' in-reach' : ''}`}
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
            <title>{label}</title>
            <polygon points={TILE_CORNERS} fill={TERRAIN_COLOURS[hex.revealed ? hex.terrain : 'mist']} />
            {hex.revealed && (
              <>
                <Tile id={id} terrain={hex.terrain} cost={hex.cost} isPlain={discovery !== undefined} />
                {discovery && (
                  <g className={discovery.claimedBy === null ? 'discovery' : 'discovery claimed'} transform="translate(0 -5)">
                    <DiscoveryArt token={discovery.token} />
                    {discovery.claimedBy === null && (
                      <>
                        <g className="price" transform="translate(0 -25)">
                          <rect x={-6 - 4 * tokenPrice(discovery.token)} y={-7} width={12 + 8 * tokenPrice(discovery.token)} height={14} rx={7} />
                          {/* One little card for each card it costs. */}
                          {Array.from({ length: tokenPrice(discovery.token) }, (_, i) => (
                            <path key={i} d={`M${(i - (tokenPrice(discovery.token) - 1) / 2) * 9 - 3} -4.5 h6 v9 h-6 z`} />
                          ))}
                        </g>
                        <g transform="translate(18 1)">
                          <TokenArt type={discovery.token} size={13} />
                        </g>
                      </>
                    )}
                  </g>
                )}
                {hex.terrain !== 'fire' && (
                  <g className="cost" transform="translate(0 24)">
                    <rect x={-15} y={-8} width={30} height={16} rx={8} />
                    <path className="terrain" transform="translate(-6 0) scale(.42)" d={TERRAIN_SYMBOLS[hex.terrain]} />
                    <text x={7} y={5}>
                      {hex.cost}
                    </text>
                  </g>
                )}
              </>
            )}
            <polygon className="outline" points={TILE_CORNERS} />
          </g>
        )
      })}

      <MistLayer state={state} bounds={bounds} />
      {ids
        .filter((id) => state.hexes[id].isGoal)
        .map((id) => (
          <path key={id} className="goal" data-hex={id} transform={`translate(${centre(id).join(' ')})`} d={STAR} />
        ))}

      {state.barriers.map((_, i) => (
        <BarrierWall key={i} state={state} index={i} />
      ))}

      {points.map((id) => (
        <polygon key={id} className="point" transform={`translate(${centre(id).join(' ')})`} points={TILE_CORNERS} />
      ))}

      {/* Side by side, so routes that share a hex both stay visible. */}
      {routes.map((route, i) => (
        <polyline
          key={i}
          className="route"
          stroke={PLAYER_COLOURS[i]}
          transform={`translate(${(i - (routes.length - 1) / 2) * 7} ${(i - (routes.length - 1) / 2) * 7})`}
          points={route.map((id) => centre(id).join()).join(' ')}
        />
      ))}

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
            <ellipse className="shadow" cy={13} rx={13} ry={5} />
            {/* A new key restarts the little hop on every step. */}
            <g className="hop" key={player.position}>
              <circle r={14} fill={PLAYER_COLOURS[i]} />
              <text y={5}>{tokenLabels[i]}</text>
            </g>
          </g>
        )
      })}
    </svg>
    </div>
  )
}
