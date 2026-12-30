import { useEffect, useState, type ReactNode } from 'react'
import { pointsLostBy } from '../engine/engine'
import type { GameRecord } from '../engine/history'
import { activeCard } from '../engine/movement'
import { reachWith } from '../engine/reach'
import type { Action, CardId, GameState, HexId, PlayedCard, Skill } from '../engine/types'
import type { Spot } from '../lessons/lesson'
import { ActionButton } from './ActionButton'
import { isFinalStretch, isNearFire } from './atmosphere'
import { BarrierPanel, Barriers } from './Barriers'
import { Board } from './Board'
import { TokenArt } from './CardArt'
import { ConfirmLoss } from './ConfirmLoss'
import { EndScreen } from './EndScreen'
import { ComputerHand, Hand } from './Hand'
import { Market, type MarketTab } from './Market'
import { useWhyNot } from './rules'
import { isMuted, setAmbience, setMuted } from './sound'
import { TerrainIcon } from './TerrainIcon'
import { describeDiscovery, PLAYER_COLOURS, SKILL_NAMES, SKILL_TERRAIN } from './theme'
import { useReplay } from './useReplay'
import { Tokens } from './Tokens'
import { describeAction, summariseTurns, type PlayedAction } from './turnSummary'

/** What a lesson adds to the screen. */
interface LessonView {
  panel: ReactNode
  step: number
  /** What it draws attention to. */
  spot?: Spot
  points?: HexId[]
  tab: MarketTab
}

interface Props {
  state: GameState
  /** Null for a lesson, which isn't a real game. */
  record: GameRecord | null
  isComputerTurn: boolean
  computerActions: PlayedAction[]
  lesson?: LessonView
  onAction: (action: Action) => void
  onNewGame: () => void
}

export function Game({ state, record, isComputerTurn, computerActions, lesson, onAction, onNewGame }: Props) {
  const whyNot = useWhyNot()
  const [message, setMessage] = useState('')
  const [chosenTab, setChosenTab] = useState<MarketTab>('market')
  const marketTab = lesson?.tab ?? chosenTab
  const [showAll, setShowAll] = useState(false)
  const player = state.players[state.currentPlayer]
  const winner = state.players.find((p) => p.id === state.winner)
  const active = activeCard(state)
  const canPlay = !winner && !isComputerTurn

  // The tiles within reach of the card under the mouse, or else of the card in use.
  const [previewed, setPreviewed] = useState<CardId | null>(null)
  const owned = [...player.hand, ...player.tokens, ...state.turn.played.map(({ card }) => card)]
  const preview = previewed !== null && owned.includes(previewed) ? previewed : active?.card
  const reach = canPlay && preview !== undefined ? reachWith(state, preview) : undefined

  const { story, step, isPlaying, restart } = useReplay(record, winner !== undefined)
  // During the replay, everyone stands where they were at that moment.
  const shown = story === null ? state : { ...state, players: state.players.map((p, i) => ({ ...p, position: story.positions[step][i] })) }
  const routes = story?.positions[0].map((_, i) => story.positions.slice(0, step + 1).map((positions) => positions[i]))
  const someoneArrived = state.players.some((p) => state.hexes[p.position].isGoal)

  const [isSilent, setIsSilent] = useState(isMuted)
  const isFinal = isFinalStretch(state)
  const nearFire = isNearFire(state)
  useEffect(() => setAmbience({ isNearFire: nearFire, isFinalStretch: isFinal }), [nearFire, isFinal])
  useEffect(() => () => setAmbience(null), [])

  const { discovery } = state.hexes[player.position]
  const place = state.places[state.visited.at(-1)!]
  // A lesson says something new at each step, so an old message no longer fits.
  const [messageStep, setMessageStep] = useState(lesson?.step)
  const shownMessage = messageStep === lesson?.step ? message : ''
  const lastAction = computerActions.at(-1)

  const { removals, freeCards } = state.turn
  const hint =
    canPlay &&
    ((freeCards > 0 && 'Take any card from the market or reserve for free.') ||
      (active !== null && active.skills.length > 1 && active.left > 1 && 'The first tile you use this card on picks the skill for all its points.') ||
      (removals > 0 && `You may remove ${removals === 1 ? 'a card' : `up to ${removals} cards`} from your hand for good.`))

  /** A card the player wants to use, although another one still has points left. */
  const [pending, setPending] = useState<{ action: Extract<Action, { type: 'playCard' }>; losses: PlayedCard[] } | null>(null)

  /** Performs a legal action, or explains why it isn't one. Asks first if it wastes points. */
  function attempt(action: Action) {
    if (!canPlay) return
    const problem = whyNot(state, action)
    setMessage(problem ?? '')
    setMessageStep(lesson?.step)
    if (problem !== null) return
    const losses = pointsLostBy(state, action)
    if (action.type === 'playCard' && losses.length > 0) setPending({ action, losses })
    else onAction(action)
  }

  return (
    <main className={`game${isFinal ? ' final-stretch' : ''}${winner ? ' over' : ''}${lesson ? ' guided' : ''}`} data-show={lesson?.spot}>
      <header>
        <h1>Mistwood</h1>
        <ul className="players">
          {state.players.map((p, i) => (
            <li key={p.id} className={i === state.currentPlayer && !winner ? 'current' : ''}>
              <span className="dot" style={{ background: PLAYER_COLOURS[i] }} />
              {p.name}
              <small>
                {state.barriers.filter((b) => b.clearedBy === p.id).length} barriers
                {p.tokens.length > 0 && `, ${p.tokens.length} ${p.tokens.length === 1 ? 'token' : 'tokens'}`}
                {state.hexes[p.position].isGoal ? ', arrived' : `, ${state.places[state.hexes[p.position].section]}`}
              </small>
            </li>
          ))}
        </ul>
        <span className="seed-label">
          {record && (
            <>
              Seed: <strong>{record.seed}</strong>
            </>
          )}
        </span>
        <button
          aria-pressed={!isSilent}
          onClick={() => {
            setMuted(!isSilent)
            setIsSilent(!isSilent)
          }}
        >
          {isSilent ? 'Sound off' : 'Sound on'}
        </button>
        {!lesson && <button onClick={onNewGame}>New game</button>}
      </header>

      <section className="map">
        {lesson?.panel}
        <div className="map-view">
          <Board state={shown} showAll={showAll || winner !== undefined || lesson !== undefined} canPlay={canPlay} reach={reach} routes={routes} points={lesson?.points} onHex={(to) => attempt({ type: 'move', to })} />
          <div className="light" />
          {/* A new key replays the animation, which ends with the banner hidden. */}
          {!lesson && <p className="banner" role="status" key={isFinal ? 'final' : place}>
            <small>{isFinal ? 'The final stretch' : state.visited.length === 1 ? 'The race starts in' : 'Discovered'}</small>
            {isFinal ? 'The observatory is near' : place}
          </p>}
          <div className="prompts">
          {canPlay && <BarrierPanel state={state} canPlay={canPlay} onAction={attempt} />}
          {discovery?.claimedBy === null && canPlay && (
            <div className="prompt found">
              <svg className="token-art" viewBox="-15 -15 30 30" aria-hidden="true">
                <TokenArt type={discovery.token} size={13} />
              </svg>
              {describeDiscovery(discovery.token)}
              <ActionButton state={state} action={{ type: 'claim' }} label="Take" canPlay={canPlay} onAction={attempt} />
            </div>
          )}
          </div>
        </div>
        <div className="map-bar">
        <p className="message" role="status">
          {winner
            ? `${winner.name} wins the race to the observatory!`
            : isComputerTurn && lastAction?.player === state.currentPlayer
              ? describeAction(player.name, lastAction.action, state.cards)
              : shownMessage ||
              [
                hint,
                summariseTurns(computerActions, state.players),
                someoneArrived && 'Someone has arrived: this is the last round.',
                canPlay && !lesson && !hint && computerActions.length === 0 && !someoneArrived && 'Play a card, then pick a glowing hex.',
              ]
                .filter(Boolean)
                .join(' ')}
        </p>
        {!isComputerTurn && <Tokens state={state} canPlay={canPlay} onAction={attempt} onPreview={setPreviewed} />}
        {winner ? (
          <button disabled={isPlaying} onClick={restart}>
            {isPlaying ? 'Replaying the race...' : 'Watch the race again'}
          </button>
        ) : lesson ? null : (
          <button aria-pressed={showAll} onClick={() => setShowAll(!showAll)}>
            Whole map
          </button>
        )}
        </div>
      </section>

      {story && <EndScreen state={state} journeys={story.journeys} />}
      {!winner && (
      <aside>
        <section>
          <h2>{player.name}'s turn</h2>
          <dl className="points">
            {(Object.keys(SKILL_NAMES) as Skill[]).map((skill) => (
              <div key={skill}>
                <dt>
                  <TerrainIcon terrain={SKILL_TERRAIN[skill]} /> {SKILL_NAMES[skill]}
                </dt>
                <dd>{active?.skills.includes(skill) ? active.left : 0}</dd>
              </div>
            ))}
            <div>
              <dt>Supplies</dt>
              <dd>{state.turn.supplies}</dd>
            </div>
          </dl>
        </section>

        {/* The reserve is twice as big as the market, so it gets this space too. */}
        {marketTab === 'market' && state.barriers.length > 0 && <Barriers state={state} />}
        <Market state={state} canPlay={canPlay} onAction={attempt} tab={marketTab} onTab={lesson ? undefined : setChosenTab} />
      </aside>
      )}

      {winner ? null : isComputerTurn ? (
        <ComputerHand state={state} />
      ) : (
        <Hand state={state} canPlay={canPlay} onAction={attempt} onPreview={setPreviewed} />
      )}

      {pending && (
        <ConfirmLoss
          state={state}
          losses={pending.losses}
          next={state.cards[pending.action.card]}
          onConfirm={() => {
            setPending(null)
            onAction(pending.action)
          }}
          onCancel={() => setPending(null)}
        />
      )}
    </main>
  )
}
