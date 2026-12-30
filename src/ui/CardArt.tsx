import { memo, type CSSProperties, type ReactNode } from 'react'
import type { CardTypeId } from '../engine/types'
import { CARD_COLOURS } from './theme'

type Hat = 'wide' | 'hood' | 'helmet' | 'cap' | 'none'

/** An explorer standing in the right half of the picture. */
function Person({ coat, hat, skin = '#e8b98f' }: { coat: string; hat: Hat; skin?: string }) {
  return (
    <>
      <path d="M118 46 Q119 26 130 25 Q141 26 142 46 Z" fill={coat} />
      <path d="M130 25 Q141 26 142 46 H132 Z" fill="#000" opacity={0.18} />
      {hat === 'hood' && <path d="M122 25 Q121 9 130 9 Q139 9 138 25 Z" fill={coat} />}
      <circle cx={130} cy={18.5} r={6} fill={skin} />
      {hat === 'none' && <path d="M124 18 Q123 11 130 11.5 Q137 11 136 18 Q133 14 130 15 Q127 14 124 18" fill="#4a3021" />}
      {hat === 'wide' && <path d="M118 15.5 Q130 12 142 15.5 Q130 18 118 15.5 M124.5 15 Q124 8 130 8 Q136 8 135.5 15 Z" fill="#6b4a2a" />}
      {hat === 'helmet' && <path d="M123.5 16 Q123 9 130 9 Q137 9 136.5 16 Z" fill="#d8443a" />}
      {hat === 'cap' && <path d="M123.5 16 Q123 9 130 9.5 Q136 9 136.5 14 L143 16 Z" fill="#33566b" />}
    </>
  )
}

const wood = { stroke: '#7a5230', strokeWidth: 2.4, strokeLinecap: 'round', fill: 'none' } as const
const Crate = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g stroke="#55371c" strokeWidth={1.2}>
    <rect x={x} y={y} width={size} height={size} fill="#c08a4d" />
    <path d={`M${x} ${y} l${size} ${size} m0 ${-size} l${-size} ${size}`} />
  </g>
)
const Water = () => <path d="M90 40 q5 -4 10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 V48 H90 Z" fill="#3f8ba0" stroke="#a9dbe4" strokeWidth={1.2} />

const PICTURES: Record<CardTypeId, ReactNode> = {
  porter: <><rect x={136} y={21} width={15} height={21} rx={4} fill="#a8713a" /><rect x={135} y={16} width={17} height={6} rx={3} fill="#d9c08a" /><Person coat="#5d8a45" hat="cap" /></>,
  climber: <><path d="M150 46 L152 14" {...wood} /><path d="M143 17 Q151 9 160 16" stroke="#cfd6d8" strokeWidth={3} fill="none" /><Person coat="#a3653c" hat="helmet" /></>,
  wader: <><path d="M150 44 L146 8" {...wood} /><Person coat="#3b7f93" hat="hood" skin="#a9744f" /><Water /></>,
  pathfinder: <><path d="M151 46 V15" {...wood} /><path d="M144 15 H157 L161 19 L157 23 H144 Z" fill="#d9b77a" /><Person coat="#3e7a34" hat="wide" /></>,
  mountaineer: <><path d="M96 46 L114 14 L132 46 Z" fill="#8f867b" /><path d="M114 14 L119 23 L114 21 L109 23 Z" fill="#fff" /><path d="M151 46 V10" {...wood} /><path d="M151 10 L162 14 L151 19 Z" fill="#d8443a" /><Person coat="#70503a" hat="helmet" skin="#8d5a3c" /></>,
  ferryman: <><path d="M154 44 L143 8" {...wood} /><Person coat="#2f6377" hat="wide" /><path d="M104 32 H156 Q152 44 144 44 H116 Q108 44 104 32 Z" fill="#8a5a31" /><Water /></>,
  guide: <><path d="M151 46 V9" {...wood} /><path d="M146 11 H159 L162 14 L159 17 H146 Z" fill="#6f9950" /><path d="M157 19 H146 L142 22 L146 25 H157 Z" fill="#8c8175" /><path d="M146 27 H159 L162 30 L159 33 H146 Z" fill="#357685" /><Person coat="#c8b98f" hat="wide" skin="#c68e62" /></>,
  quartermaster: <><Crate x={143} y={30} size={15} /><Crate x={146} y={18} size={12} /><Person coat="#b5852f" hat="cap" /></>,
  lanternBearer: <><circle cx={152} cy={25} r={17} fill="#ffcf5a" opacity={0.35} /><path d="M140 30 L152 16" {...wood} /><path d="M148 18 H156 V31 H148 Z" fill="#ffe08a" stroke="#4c3a1d" strokeWidth={1.6} /><Person coat="#3c4a63" hat="hood" /></>,
  trailmaster: <><path d="M88 46 Q112 42 106 34 T118 26" stroke="#e5d29a" strokeWidth={3} strokeDasharray="4 3" fill="none" /><path d="M151 46 V8" {...wood} /><path d="M151 8 H164 L160 13 L164 18 H151 Z" fill="#f2b84b" /><Person coat="#1f5c2a" hat="wide" skin="#8d5a3c" /></>,
  veteran: <><path d="M151 46 L149 13" {...wood} /><Person coat="#5b6470" hat="wide" /><path d="M124.5 19 Q130 34 135.5 19 Q130 24 124.5 19" fill="#eceae2" /><path d="M136 32 l1.2 2.4 2.6 .4 -1.9 1.8 .5 2.6 -2.4 -1.2 -2.4 1.2 .5 -2.6 -1.9 -1.8 2.6 -.4z" fill="#f2b84b" /></>,
  wayfinder: <><circle cx={152} cy={27} r={11} fill="#efe6cf" stroke="#a97e33" strokeWidth={2.6} /><path d="M152 18 L155 27 H149 Z" fill="#d8443a" /><path d="M152 36 L155 27 H149 Z" fill="#46606b" /><Person coat="#6b7a80" hat="hood" /></>,
  brushCutter: <><path d="M143 34 L160 12 Q163 20 149 37 Z" fill="#d5dcdd" stroke="#5d686b" strokeWidth={1} /><path d="M143 34 L139 39" stroke="#5c3b1f" strokeWidth={4} strokeLinecap="round" /><Person coat="#7a9a3c" hat="none" skin="#c68e62" /><path d="M96 46 Q98 32 106 34 Q108 40 104 46 M150 46 Q154 37 162 40 V46 Z" fill="#4d8436" /></>,
  balloon: <><path d="M118 17 Q118 2 133 2 Q148 2 148 17 Q146 26 138 31 H128 Q120 26 118 17" fill="#e2664d" /><path d="M128 31 Q124 17 133 2 Q142 17 138 31 Z" fill="#f6dc9a" /><path d="M128 31 L129.5 37 M138 31 L136.5 37" stroke="#4d3219" strokeWidth={1} /><rect x={128} y={37} width={10} height={7} rx={1.5} fill="#8a5a31" /></>,
  merchant: <><path d="M145 44 Q141 29 149 27 L147 22 H157 L155 27 Q163 29 159 44 Z" fill="#c9a35c" stroke="#55371c" strokeWidth={1.2} /><circle cx={152} cy={36} r={4.5} fill="#ffd95a" stroke="#9a6d14" /><Person coat="#8b3b5a" hat="cap" skin="#a9744f" /></>,
  supplyCrate: <><Crate x={112} y={20} size={24} /><Crate x={138} y={28} size={16} /><path d="M110 20 H138" stroke="#e8d08e" strokeWidth={3} /></>,
  mapmaker: <><path d="M140 22 L147 19 L154 22 L161 19 V37 L154 40 L147 37 L140 40 Z" fill="#efe0b5" stroke="#8a6a35" strokeWidth={1.2} /><path d="M143 34 Q148 26 152 31 T158 25" stroke="#c4401f" strokeWidth={1.6} strokeDasharray="3 2" fill="none" /><Person coat="#6d55a3" hat="none" /></>,
  starChart: <><path d="M110 8 H156 V42 H110 Z" fill="#232a5c" stroke="#d9c08a" strokeWidth={2} /><path d="M118 32 L127 20 L137 25 L148 14" stroke="#aab4ff" strokeWidth={1.2} fill="none" />{[[118, 32], [127, 20], [137, 25], [148, 14], [144, 34], [120, 13]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={2.2} fill="#fff3b8" />)}</>,
  naturalist: <><path d="M143 44 L152 20" {...wood} /><circle cx={154} cy={14} r={7} fill="#fff" fillOpacity={0.35} stroke="#eee" strokeWidth={1.5} /><path d="M108 20 q-6 -8 -8 0 q0 5 8 3 q8 2 8 -3 q-2 -8 -8 0" fill="#f29ad0" /><Person coat="#4f8a6d" hat="wide" /></>,
  campJournal: <><path d="M112 14 Q123 9 134 14 Q145 9 156 14 V41 Q145 36 134 41 Q123 36 112 41 Z" fill="#f3e6c4" stroke="#7a3d6c" strokeWidth={2.6} /><path d="M134 14 V41 M117 20 Q123 17 129 20 M117 26 Q123 23 129 26 M117 32 Q123 29 129 32" stroke="#8a7452" strokeWidth={1.3} fill="none" /><path d="M140 33 L146 21 L152 33 Z" fill="#c98f4e" /></>,
  messengerBird: <><path d="M108 24 Q122 8 134 22 Q146 4 160 8 Q152 14 148 24 Q142 36 126 32 Z" fill="#f4f1e6" /><path d="M134 22 Q146 4 160 8 Q152 14 148 24 Z" fill="#cfd6d8" /><path d="M108 24 L101 26 L110 28 Z" fill="#f2b84b" /><circle cx={114} cy={23} r={1.3} fill="#222" /><path d="M122 33 H136 V42 H122 Z" fill="#fff" stroke="#a33" strokeWidth={1.2} /><path d="M122 33 L129 38 L136 33" stroke="#a33" strokeWidth={1.2} fill="none" /></>,
  boots: <path d="M117 8 H128 V26 L136 30 Q139 33 138 37 H117 Z M137 12 H147 V28 L153 31 Q156 34 155 38 H137 V31 Z" fill="#8a5a31" stroke="#3f2713" strokeWidth={1.5} strokeLinejoin="round" />,
  rope: <><circle cx={133} cy={24} r={12} fill="none" stroke="#7a5230" strokeWidth={7} /><circle cx={133} cy={24} r={12} fill="none" stroke="#c9a35c" strokeWidth={4} strokeDasharray="3 2" /><path d="M143 32 L152 42" stroke="#7a5230" strokeWidth={4} strokeLinecap="round" /></>,
  raft: <><path d="M116 24 L148 14 L153 20 L121 31 Z M119 30 L151 20 L155 27 L124 37 Z" fill="#a8713a" stroke="#4d3219" strokeWidth={1.5} /><path d="M113 41 q5 -4 10 0 t10 0 t10 0 t10 0" stroke="#357685" strokeWidth={3} fill="none" /></>,
  coinPurse: <><path d="M121 40 Q114 24 127 18 L123 9 H143 L139 18 Q152 24 145 40 Z" fill="#8b3b5a" stroke="#3b1826" strokeWidth={1.5} /><path d="M126 18 H140" stroke="#f2b84b" strokeWidth={3} /><circle cx={133} cy={30} r={5.5} fill="#ffd95a" stroke="#9a6d14" /></>,
  compass: <><circle cx={133} cy={24} r={17} fill="#fffaf0" stroke="#46606b" strokeWidth={3.5} /><path d="M133 10 L138 24 H128 Z" fill="#d8443a" /><path d="M133 38 L138 24 H128 Z" fill="#46606b" /></>,
  fieldNotes: <><path d="M118 7 H148 V41 H118 Z" fill="#fffaf0" stroke="#7a3d6c" strokeWidth={2.5} /><path d="M123 15 H143 M123 21 H143 M123 27 H136" stroke="#8a7452" strokeWidth={2} /><path d="M140 36 L150 22" stroke="#d8443a" strokeWidth={3} strokeLinecap="round" /></>,
}

/** A round token around 0,0, for use inside another drawing. */
export const TokenArt = ({ type, size }: { type: CardTypeId; size: number }) => (
  <g>
    <circle r={size} fill="#f1e2bd" stroke="#a9761f" strokeWidth={size / 7} />
    <svg x={-size * 0.8} y={-size * 0.8} width={size * 1.6} height={size * 1.6} viewBox="111 1 45 45">
      {PICTURES[type]}
    </svg>
  </g>
)

/** A card's picture: a wide scene, or only the figure in it if `isSmall`. */
export const CardArt = memo(function CardArt({ type, isSmall = false }: { type: CardTypeId; isSmall?: boolean }) {
  return (
    <svg
      className={isSmall ? 'card-art small' : 'card-art'}
      style={{ '--card': CARD_COLOURS[type] } as CSSProperties}
      viewBox={isSmall ? '111 1 45 45' : '0 0 170 46'}
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <rect x={-200} y={-50} width={400} height={100} fill="#22403f" />
      <rect x={-200} y={-50} width={400} height={100} fill="var(--card)" opacity={0.42} />
      <path d="M-200 34 L20 30 L48 20 L74 32 L98 22 L130 34 L170 24 V60 H-200 Z" fill="#17302b" opacity={0.55} />
      <path d="M-200 42 Q40 34 90 41 T170 38 V60 H-200 Z" fill="#12241f" opacity={0.75} />
      {PICTURES[type]}
    </svg>
  )
})
