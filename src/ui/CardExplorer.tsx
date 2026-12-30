import type { CSSProperties } from 'react'
import { CARD_TYPES } from '../engine/cards'
import type { CardTypeId } from '../engine/types'
import { LESSON_CARDS } from '../lessons/cardLessons'
import { CardArt } from './CardArt'
import { CardUseLabel } from './CardUseLabel'
import { CARD_COLOURS, describeSupplies } from './theme'

interface Props {
  onPick: (card: CardTypeId) => void
  onBack: () => void
}

/** Every card that can be bought. Click one to try it out in a small made-up situation. */
export function CardExplorer({ onPick, onBack }: Props) {
  return (
    <main className="explorer-page">
      <header>
        <div>
          <h1>Explore the cards</h1>
          <p>Pick a card to try it out in a small practice situation.</p>
        </div>
        <button onClick={onBack}>Back to the menu</button>
      </header>
      <div className="card-choices">
        {LESSON_CARDS.map((type) => {
          const { name, skill, supplies, price } = CARD_TYPES[type]
          return (
            <button key={type} className="card-choice" style={{ '--card': CARD_COLOURS[type] } as CSSProperties} onClick={() => onPick(type)}>
              <CardArt type={type} />
              <strong>{name}</strong>
              {skill !== null && (
                <span>
                  <CardUseLabel type={type} use="skill" />
                </span>
              )}
              <span>
                {skill !== null && 'or '}
                {skill === null ? <CardUseLabel type={type} use="supplies" /> : describeSupplies(supplies)}
              </span>
              <small>Costs {describeSupplies(price!)}</small>
            </button>
          )
        })}
      </div>
    </main>
  )
}
