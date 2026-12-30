import { memo } from 'react'
import { distance } from '../engine/hex'
import { nextRandom } from '../engine/random'
import type { GameState, HexId } from '../engine/types'
import { centre, corners, SIZE } from './hexShape'

/** Delay per hex of distance, so mist rolls back from the explorer who lifts it. */
const LIFT_DELAY_MS = 110

interface Bounds {
  left: number
  top: number
  width: number
  height: number
}

/** Big soft clouds spread over the map, always in the same places. */
function placeClouds({ left, top, width, height }: Bounds) {
  let random = 7
  const next = () => {
    const [value, state] = nextRandom(random)
    random = state
    return value
  }
  return Array.from({ length: Math.round((width * height) / 42_000) }, (_, i) => {
    const rx = 90 + next() * 110
    return { key: i, cx: left + next() * width, cy: top + next() * height, rx, ry: rx * (0.35 + next() * 0.2), fill: `url(#${i % 3 === 0 ? 'cloud-shade' : 'cloud'})` }
  })
}

/** Two groups of clouds that drift in different directions. */
const Clouds = memo(function Clouds(bounds: Bounds) {
  const clouds = placeClouds(bounds).map(({ key, ...shape }) => <ellipse key={key} {...shape} />)
  return (
    <>
      <g className="clouds">{clouds.filter((_, i) => i % 2 === 0)}</g>
      <g className="clouds other-way">{clouds.filter((_, i) => i % 2 === 1)}</g>
    </>
  )
})

/** One hex of mist. Lifting it makes the puffs drift apart and fade. */
const Cover = memo(function Cover({ id, isLifted, delay }: { id: HexId; isLifted: boolean; delay: number }) {
  const [x, y] = centre(id)
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`mist-cover${isLifted ? ' lifted' : ''}`} style={{ transitionDelay: `${delay}ms` }}>
        <polygon points={corners(SIZE)} />
        <circle className="puff left" cx={-14} cy={4} r={34} fill="url(#cloud)" />
        <circle className="puff right" cx={15} cy={-8} r={32} fill="url(#cloud)" />
      </g>
    </g>
  )
})

/** The mist over every hidden hex. It lies on top of the tiles and lets clicks through. */
export function MistLayer({ state, bounds }: { state: GameState; bounds: Bounds }) {
  const ids = Object.keys(state.hexes) as HexId[]
  const { position } = state.players[state.currentPlayer]
  return (
    <g className="mist-layer">
      <defs>
        <radialGradient id="cloud">
          <stop offset="0" stopColor="#e6efec" stopOpacity="0.75" />
          <stop offset="1" stopColor="#e6efec" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cloud-shade">
          <stop offset="0" stopColor="#5f7879" stopOpacity="0.55" />
          <stop offset="1" stopColor="#5f7879" stopOpacity="0" />
        </radialGradient>
        <clipPath id="mist-clip">
          {ids.filter((id) => !state.hexes[id].revealed).map((id) => <polygon key={id} points={corners(SIZE, ...centre(id))} />)}
        </clipPath>
      </defs>
      {ids.map((id) => {
        const isLifted = state.hexes[id].revealed
        return <Cover key={id} id={id} isLifted={isLifted} delay={isLifted ? LIFT_DELAY_MS * Math.min(4, distance(position, id)) : 0} />
      })}
      <g clipPath="url(#mist-clip)">
        <Clouds {...bounds} />
      </g>
    </g>
  )
}
