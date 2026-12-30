import { CARD_TYPES } from '../engine/cards'
import { tokenPrice } from '../engine/discoveries'
import type { CardSkill, CardTypeId, Skill, Terrain, TokenId } from '../engine/types'

/** In turn order. */
export const PLAYER_COLOURS = ['#f2b84b', '#f07f6a', '#c3a5f5', '#f4f1e6']

export const TERRAIN_COLOURS: Record<Terrain | 'mist' | 'fire', string> = {
  meadow: '#6f9950',
  cliff: '#8c8175',
  marsh: '#357685',
  mist: '#a7b8b6',
  fire: '#c4401f',
}

/** SVG paths, drawn around 0,0. */
export const TERRAIN_SYMBOLS: Record<Terrain | 'mist' | 'fire', string> = {
  meadow: 'M-10 8 Q-9 0 -13 -5 M-10 8 Q-9 -2 -6 -7 M4 8 Q5 0 1 -5 M4 8 Q5 -2 9 -7',
  cliff: 'M-15 8 L-5 -9 L1 1 L6 -5 L15 8 Z',
  marsh: 'M-14 -4 q3.5 -5 7 0 t7 0 t7 0 t7 0 M-14 5 q3.5 -5 7 0 t7 0 t7 0 t7 0',
  fire: 'M0 18 C-13 18 -16 6 -9 -3 C-8 2 -5 3 -4 1 C-7 -8 -1 -15 4 -19 C3 -11 14 -6 13 6 C12 14 7 18 0 18 Z M0 18 C-6 15 -5 9 0 4 C5 9 6 15 0 18',
  mist: 'M-18 -5 q9 -8 18 0 t18 0 M-18 7 q9 -8 18 0 t18 0',
}

export const SKILL_NAMES: Record<Skill, string> = { trek: 'Trek', climb: 'Climb', wade: 'Wade' }

/** The terrain each skill is meant for. */
export const SKILL_TERRAIN: Record<Skill, Terrain> = { trek: 'meadow', climb: 'cliff', wade: 'marsh' }

/** What a meadow, cliff or marsh accepts as payment. */
export const TERRAIN_NEEDS: Record<Terrain, string> = { meadow: 'Trek', cliff: 'Climb', marsh: 'Wade' }

/** Green for Trek, brown for Climb, blue for Wade, white for any skill, gold for supplies, purple for actions. */
export const CARD_COLOURS: Record<CardTypeId, string> = {
  porter: '#8fbf6a',
  pathfinder: '#5d9440',
  trailmaster: '#2f7a2b',
  brushCutter: '#b9dc7a',
  climber: '#b39a80',
  mountaineer: '#8a6544',
  wader: '#6fb4c4',
  ferryman: '#2f7f99',
  guide: '#f7f5ea',
  veteran: '#d5d9d6',
  wayfinder: '#aeb8bd',
  balloon: '#f3cfc4',
  quartermaster: '#f2b84b',
  merchant: '#d98a1f',
  supplyCrate: '#f6dc8a',
  lanternBearer: '#ff8f5a',
  mapmaker: '#a98be0',
  starChart: '#6f63c9',
  naturalist: '#cf8fd0',
  campJournal: '#a14f9e',
  messengerBird: '#e06a9a',
  boots: '#5d9440',
  rope: '#8a6544',
  raft: '#2f7f99',
  coinPurse: '#f2b84b',
  compass: '#aeb8bd',
  fieldNotes: '#a98be0',
}

export const describeSupplies = (amount: number) => `${amount} ${amount === 1 ? 'supply' : 'supplies'}`

/** For example: "Discard 1 card to take the Raft (2 Wade, once)". */
export function describeDiscovery(token: TokenId): string {
  const { name, skill, supplies } = CARD_TYPES[token]
  const price = tokenPrice(token)
  return `Discard ${price} ${price === 1 ? 'card' : 'cards'} to take the ${name} (${skill === null ? describeSupplies(supplies) : describeSkill(skill)}, once)`
}

export function describeSkill(skill: CardSkill): string {
  switch (skill.kind) {
    case 'move':
      if (skill.ignoresCost) return 'Any hex but fire'
      if (skill.skills.length === 1) return `${skill.points} ${SKILL_NAMES[skill.skills[0]]}`
      return skill.points === 1 ? '1 any' : `${skill.points} of one kind`
    case 'reveal':
      return `Lift mist within ${skill.range}`
    case 'draw':
      return `Draw ${skill.cards}${skill.remove > 0 ? `, remove up to ${skill.remove}` : ''}`
    case 'freeCard':
      return 'Take any card'
  }
}
