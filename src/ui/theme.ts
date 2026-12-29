import type { CardSkill, Skill, Terrain } from '../engine/types'

/** In turn order. */
export const PLAYER_COLOURS = ['#f2b84b', '#f07f6a', '#c3a5f5', '#f4f1e6']

export const TERRAIN_COLOURS: Record<Terrain, string> = {
  meadow: '#6f9950',
  cliff: '#8c8175',
  marsh: '#357685',
}

export const SKILL_NAMES: Record<Skill, string> = { trek: 'Trek', climb: 'Climb', wade: 'Wade' }

/** What a meadow, cliff or marsh accepts as payment. */
export const TERRAIN_NEEDS: Record<Terrain, string> = { meadow: 'movement', cliff: 'Climb', marsh: 'Wade' }

export const describeSupplies = (amount: number) => `${amount} ${amount === 1 ? 'supply' : 'supplies'}`

export function describeSkill(skill: CardSkill): string {
  return skill.kind === 'move' ? `${skill.points} ${SKILL_NAMES[skill.skill]}` : `Lift mist within ${skill.range}`
}
