import type { CSSProperties, ReactNode } from 'react'
import { CARD_TYPES } from '../engine/cards'
import { isReserveOpen } from '../engine/engine'
import type { Action, CardTypeId, GameState } from '../engine/types'
import { ActionButton } from './ActionButton'
import { CardArt } from './CardArt'
import { CardUseLabel } from './CardUseLabel'
import { CARD_COLOURS, describeSupplies } from './theme'

export type MarketTab = 'market' | 'reserve'

interface Props {
  state: GameState
  canPlay: boolean
  onAction: (action: Action) => void
  tab: MarketTab
  /** Left out if the tab can't be changed now. */
  onTab?: (tab: MarketTab) => void
}

/** The piles for sale, with the reserve on a second tab. Sold-out piles are not shown. */
export function Market({ state, canPlay, onAction, tab, onTab }: Props) {
  const isOpen = isReserveOpen(state)
  const isFree = state.turn.freeCards > 0
  const piles = state[tab]
  const types = (Object.keys(CARD_TYPES) as CardTypeId[]).filter((type) => piles[type])
  const emptySpots = Object.values(state.market).filter((left) => left === 0).length

  return (
    <section className="market">
      <div className="tabs">
        <button aria-pressed={tab === 'market'} disabled={!onTab} onClick={() => onTab?.('market')}>
          Market
        </button>
        <button
          aria-pressed={tab === 'reserve'}
          disabled={!onTab}
          title={isOpen ? 'A pile you buy from moves to the empty spot on the market' : 'You can buy here once a market pile sells out'}
          onClick={() => onTab?.('reserve')}
        >
          Reserve <small>{isOpen ? 'open' : 'closed'}</small>
        </button>
      </div>
      <div className="stall">
        {types.map((type) => (
          <Offer key={type} type={type} left={piles[type]!}>
            <ActionButton
              state={state}
              action={{ type: isFree ? 'takeCard' : 'buy', cardType: type }}
              label={isFree ? 'Take' : `Buy for ${CARD_TYPES[type].price}`}
              canPlay={canPlay}
              onAction={onAction}
            />
          </Offer>
        ))}
        {tab === 'market' &&
          Array.from({ length: emptySpots }, (_, i) => (
            <button key={i} className="empty-spot" disabled={!onTab} onClick={() => onTab?.('reserve')}>
              Empty spot
              <small>Pick from the reserve</small>
            </button>
          ))}
      </div>
    </section>
  )
}

/** One pile as a small card: what it does, the supplies it gives, and how many are left. */
function Offer({ type, left, children }: { type: CardTypeId; left: number; children: ReactNode }) {
  const { name, skill, supplies, singleUse } = CARD_TYPES[type]
  return (
    <article className="offer" style={{ '--card': CARD_COLOURS[type] } as CSSProperties}>
      <div className="offer-art">
        <CardArt type={type} />
        {singleUse && <span className="once" title="This card leaves the game after one use">1 use</span>}
        <span className="count" title={`${left} left`}>×{left}</span>
      </div>
      <h3>{name}</h3>
      <p>
        {skill !== null && <CardUseLabel type={type} use="skill" hideOnce />}
        <span className="coin" title={`Or ${describeSupplies(supplies)}`}>{supplies}</span>
      </p>
      {children}
    </article>
  )
}
