import { memo } from 'react'
import { parseHex } from '../engine/hex'
import type { Hex, HexId, TokenId } from '../engine/types'
import { corners, SIZE } from './hexShape'

const Pine = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <rect x={-1.5} y={9} width={3} height={5} fill="#4b3826" />
    <path d="M0 -15 L7 -1 H3 L10 10 H-10 L-3 -1 H-7 Z" fill="#2c5a35" />
    <path d="M0 -15 L-7 -1 H-3 L-10 10 H-2 Z" fill="#3b7143" />
  </g>
)

const Peak = ({ x, y, size = 1, snow = true }: { x: number; y: number; size?: number; snow?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-17 15 L0 -18 L17 15 Z" fill="#b3a797" />
    <path d="M0 -18 L17 15 H3 L-3 2 L2 -5 Z" fill="#5f574e" />
    {snow && <path d="M0 -18 L6 -6 L2 -9 L-1 -4 L-3 -8 L-6 -6 Z" fill="#f4f7f5" />}
  </g>
)

const Reeds = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} stroke="#9fbf6c" strokeWidth={1.6} fill="none">
    <path d="M-4 8 Q-4 0 -7 -6 M0 8 V-9 M4 8 Q4 1 7 -5" />
    <path d="M0 -12 V-7 M7 -8 V-3" stroke="#7a4f2a" strokeWidth={3} strokeLinecap="round" />
  </g>
)

const waves = (y: number) => `M-36 ${y} q6 -5 12 0 t12 0 t12 0 t12 0 t12 0 t12 0`

const FLAME = 'M0 14 C-11 14 -13 4 -7 -4 C-6 0 -4 1 -3 0 C-6 -8 -1 -13 3 -17 C3 -9 12 -5 11 5 C10 11 6 14 0 14 Z'
const Flame = ({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <g className="flame" style={{ animationDelay: `${delay}s` }}>
      <path d={FLAME} fill="#ff8a1f" />
      <path d={FLAME} fill="#ffd95a" transform="translate(0 5) scale(.55)" />
    </g>
  </g>
)

/** What a tile shows. A higher cost looks harder: a wood grows denser, a peak higher, water deeper. */
function Scenery({ terrain, cost }: Pick<Hex, 'terrain' | 'cost'>) {
  switch (terrain) {
    case 'meadow':
      return (
        <>
          <path d="M-40 6 Q-14 -8 8 3 T40 0 V40 H-40 Z" fill="#7fab5c" />
          <path d="M-40 22 Q-10 10 12 20 T40 16 V40 H-40 Z" fill="#628a47" />
          {cost === 1 && (
            <>
              <path d="M-22 -4 q1 -6 -2 -10 M-22 -4 q1 -7 4 -11 M16 12 q1 -6 -2 -10 M16 12 q1 -7 4 -11 M12 -14 q1 -5 -1 -8 M12 -14 q1 -5 3 -8" stroke="#b9d98f" strokeWidth={1.8} fill="none" />
              {[[-15, 9, '#f5d76e'], [22, -7, '#f3f0e4'], [-4, -18, '#f3f0e4'], [-25, 13, '#e79ab0']].map(([x, y, colour]) => (
                <circle key={x} cx={x} cy={y} r={2} fill={String(colour)} />
              ))}
            </>
          )}
          {cost === 2 && (
            <>
              <Pine x={-17} y={-6} size={1.05} />
              <Pine x={18} y={-10} size={0.85} />
              <Pine x={23} y={6} size={0.7} />
            </>
          )}
          {cost === 3 && [[-8, -21, 0.8], [11, -20, 0.8], [-22, -9, 0.95], [23, -8, 0.95], [1, -6, 1], [-20, 9, 1], [20, 10, 1]].map(([x, y, size]) => <Pine key={x} x={x} y={y} size={size} />)}
        </>
      )
    case 'cliff':
      return (
        <>
          <path d="M-40 8 L-22 -2 L-6 8 L14 -4 L40 10 V40 H-40 Z" fill="#776d62" />
          {cost === 1 && (
            <>
              <Peak x={-14} y={-2} size={0.6} snow={false} />
              <Peak x={14} y={-6} size={0.75} snow={false} />
              <path d="M-26 14 l5 -6 7 1 4 6 z M12 16 l4 -5 8 2 2 4 z" fill="#a69a8a" />
            </>
          )}
          {cost === 2 && (
            <>
              <Peak x={14} y={-4} size={0.85} snow={false} />
              <Peak x={-9} y={-7} size={1.15} />
            </>
          )}
          {cost === 3 && (
            <>
              <Peak x={-19} y={-3} size={1.05} />
              <Peak x={20} y={-3} size={1.05} />
              <Peak x={0} y={-6} size={1.5} />
            </>
          )}
        </>
      )
    case 'marsh':
      return (
        <>
          {cost === 1 && (
            <>
              <path d="M-40 -14 Q-20 -24 -8 -14 T-22 2 Q-34 4 -40 0 Z M10 14 Q24 2 40 8 V30 H14 Z" fill="#6d9a63" />
              <path d={waves(9)} className="water" />
              <Reeds x={-19} y={-10} />
              <Reeds x={21} y={8} />
            </>
          )}
          {cost === 2 && (
            <>
              <rect x={-40} y={-4} width={80} height={44} fill="#2c6577" />
              <path d={`${waves(-16)} ${waves(-4)} ${waves(8)}`} className="water" />
              <Reeds x={-22} y={-8} />
              <path d="M12 -11 a7 4 0 1 0 8 -1 l-4 2 z" fill="#7fb069" />
            </>
          )}
          {cost === 3 && (
            <>
              <rect x={-40} y={-40} width={80} height={80} fill="#1f4c63" />
              <ellipse cx={0} cy={0} rx={28} ry={20} fill="#163a50" />
              <path d={`${waves(-24)} ${waves(-14)} ${waves(-4)} ${waves(6)} ${waves(16)}`} className="water" />
            </>
          )}
        </>
      )
    case 'fire':
      return (
        <>
          <rect x={-40} y={-40} width={80} height={80} fill="#7c2414" />
          <ellipse cx={0} cy={14} rx={32} ry={17} fill="#d4501f" />
          <path d="M-24 24 L-14 12 M24 24 L10 14 M-20 14 L-4 24" stroke="#2c1510" strokeWidth={4} strokeLinecap="round" />
          <Flame x={-16} y={2} size={0.95} delay={-0.3} />
          <Flame x={17} y={0} size={1} delay={-0.8} />
          <Flame x={0} y={2} size={1.55} delay={0} />
        </>
      )
  }
}

/** The ground of a tile. Half of them are mirrored, so the map looks less repetitive. */
export const Tile = memo(function Tile({ id, terrain, cost, isPlain }: { id: HexId; terrain: Hex['terrain']; cost: Hex['cost']; isPlain: boolean }) {
  const [q, r] = parseHex(id)
  const isMirrored = (((q * 7 + r * 13) % 5) + 5) % 2 === 1
  return (
    <g clipPath="url(#hex-clip)" transform={isMirrored ? 'scale(-1 1)' : undefined}>
      {/* A discovery needs room, so its tile only shows the ground. */}
      {!isPlain && <Scenery terrain={terrain} cost={cost} />}
    </g>
  )
})

/** Shared by all tiles. */
export const TileDefs = () => (
  <defs>
    <clipPath id="hex-clip">
      <polygon points={corners(SIZE - 1.5)} />
    </clipPath>
  </defs>
)

/** The place where a token lies, drawn around 0,0 and about 50 wide. */
export function DiscoveryArt({ token }: { token: TokenId }) {
  switch (token) {
    case 'compass':
    case 'fieldNotes':
      return (
        <g fill="#d8d2c0" stroke="#5c5647" strokeWidth={1.2} strokeLinejoin="round">
          <path d="M-24 14 H24 V18 H-24 Z" />
          <path d="M-20 14 V-12 H-13 V14 Z M-4 14 V-3 L0 -6 L4 -1 V14 Z M13 14 V-12 H20 V14 Z" />
          <path d="M-23 -16 H-3 L-6 -11 H-23 Z M10 -16 H23 V-11 H10 Z" />
          <path d="M-20 4 q5 -3 7 0 M13 -4 q4 3 7 0" stroke="#5f8a4a" strokeWidth={2} fill="none" />
        </g>
      )
    case 'boots':
    case 'rope':
      return (
        <g strokeLinejoin="round">
          <path d="M-24 14 L-4 -16 L16 14 Z" fill="#c98f4e" stroke="#59391d" strokeWidth={1.4} />
          <path d="M-9 14 L-4 -8 L3 14 Z" fill="#38261a" />
          <path d="M14 15 L25 11 M14 11 L25 15" stroke="#59391d" strokeWidth={3} strokeLinecap="round" />
          <path d="M19.5 11 q-5 -4 0 -11 q5 7 0 11" fill="#ffae3b" />
        </g>
      )
    case 'raft':
    case 'coinPurse':
      return (
        <g stroke="#4d3219" strokeWidth={1.4} strokeLinejoin="round">
          <path d="M-22 -4 H2 V15 H-22 Z" fill="#b07a41" />
          <path d="M-22 -4 L2 15 M2 -4 L-22 15" />
          <path d="M-15 -17 H1 V-4 H-15 Z" fill="#c9935a" />
          <path d="M5 15 Q2 2 11 1 L9 -4 H18 L16 1 Q25 3 22 15 Z" fill="#dcc48d" />
          <path d="M10 1 H17" stroke="#8b3b2a" strokeWidth={2.4} />
        </g>
      )
  }
}
