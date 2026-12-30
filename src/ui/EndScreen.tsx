import type { Journey } from '../engine/history'
import type { CardTypeId, GameState } from '../engine/types'
import { CARD_TYPES } from '../engine/cards'
import { CardArt, TokenArt } from './CardArt'
import { PLAYER_COLOURS } from './theme'

/** How the game went for each player, the winner first. */
export function EndScreen({ state, journeys }: { state: GameState; journeys: Journey[] }) {
  const order = state.players.map((_, i) => i).sort((a, b) => Number(state.players[b].id === state.winner) - Number(state.players[a].id === state.winner))
  return (
    <aside className="end-screen">
      <h2>The story of this race</h2>
      {order.map((i) => {
        const player = state.players[i]
        const { bought, tokensUsed, barriers, turns } = journeys[i]
        const isWinner = player.id === state.winner
        return (
          <section key={player.id} className={isWinner ? 'result winner' : 'result'}>
            <h3>
              <span className="dot" style={{ background: PLAYER_COLOURS[i] }} /> {player.name}
              <small>{isWinner ? 'Winner' : state.hexes[player.position].isGoal ? 'Arrived too' : `Got to ${state.places[state.hexes[player.position].section]}`}</small>
            </h3>
            <p>
              {turns} {turns === 1 ? 'turn' : 'turns'}, {barriers} {barriers === 1 ? 'barrier' : 'barriers'} opened
            </p>
            <Collection title="Cards bought" types={bought} />
            <Collection title="Tokens used" types={tokensUsed} />
          </section>
        )
      })}
    </aside>
  )
}

/** Small pictures, one per type, with how many there are. */
function Collection({ title, types }: { title: string; types: CardTypeId[] }) {
  return (
    <div className="collection">
      <small>
        {title}: {types.length === 0 && 'none'}
      </small>
      {[...new Set(types)].map((type) => {
        const count = types.filter((t) => t === type).length
        return (
          <span key={type} title={`${count} × ${CARD_TYPES[type].name}`}>
            {CARD_TYPES[type].isToken ? (
              <svg className="token-art" viewBox="-15 -15 30 30" aria-hidden="true">
                <TokenArt type={type} size={13} />
              </svg>
            ) : (
              <CardArt type={type} isSmall />
            )}
            {CARD_TYPES[type].name}
            {count > 1 && ` ×${count}`}
          </span>
        )
      })}
    </div>
  )
}
