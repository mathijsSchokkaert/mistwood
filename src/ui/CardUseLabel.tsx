import { CARD_TYPES } from '../engine/cards'
import type { CardTypeId, PlayedCard } from '../engine/types'
import { TerrainIcon } from './TerrainIcon'
import { describeSkill, describeSupplies, SKILL_TERRAIN } from './theme'

/** What a card does when used this way, with the tiles it works on. */
export function CardUseLabel({ type, use, hideOnce = false }: { type: CardTypeId; use: PlayedCard['use']; hideOnce?: boolean }) {
  const { skill, supplies, singleUse } = CARD_TYPES[type]
  if (use === 'discard') return 'Discarded'
  if (use === 'barrier') return 'Broke a barrier'
  if (use === 'remove') return 'Removed for good'
  const once = !hideOnce && singleUse !== undefined && (skill === null || singleUse === use) && (
    <span className="once" title="This card leaves the game after you use it this way">
      1 use
    </span>
  )
  if (use === 'supplies' || skill === null) {
    return (
      <>
        {describeSupplies(supplies)}
        {once}
      </>
    )
  }
  return (
    <>
      {skill.kind === 'move' && skill.skills.map((s, i) => (
        <span key={s}>
          {i > 0 && '/'}
          <TerrainIcon terrain={SKILL_TERRAIN[s]} />
        </span>
      ))}
      {skill.kind === 'reveal' && <TerrainIcon terrain="mist" />} {describeSkill(skill)}
      {once}
    </>
  )
}
