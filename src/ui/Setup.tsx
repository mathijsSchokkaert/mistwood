import { useState } from 'react'
import type { Level } from '../engine/computerPlayer'
import type { Seat } from '../engine/history'
import { PLAYER_COLOURS } from './theme'

interface Props {
  onStart: (seats: Seat[], seed: string) => void
  onLearn: () => void
  onExplore: () => void
  /** Null if there is no unfinished game. */
  onContinue: (() => void) | null
}

const randomSeed = () => Math.random().toString(36).slice(2, 8)

export function Setup({ onStart, onLearn, onExplore, onContinue }: Props) {
  const [players, setPlayers] = useState<Seat[]>([
    { name: '', level: null },
    { name: '', level: null },
  ])
  const [seed, setSeed] = useState('')
  const defaultName = (i: number) => `${players[i].level !== null ? 'Computer' : 'Player'} ${i + 1}`
  const change = (i: number, changes: Partial<Seat>) =>
    setPlayers(players.map((player, j) => (j === i ? { ...player, ...changes } : player)))

  return (
    <main className="setup">
      <h1>Mistwood</h1>
      <p>Race through the cloud forest to the lost observatory. 2-4 players share this screen, and the computer can take any seat.</p>
      <div className="shortcuts">
        {onContinue && (
          <button className="primary" onClick={onContinue}>
            Continue your game
          </button>
        )}
        <button onClick={onLearn}>Learn to play</button>
        <button onClick={onExplore}>Explore the cards</button>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onStart(players.map((p, i) => ({ ...p, name: p.name.trim() || defaultName(i) })), seed.trim() || randomSeed())
        }}
      >
        {players.map((player, i) => (
          <div className="row" key={i}>
            <span className="dot" style={{ background: PLAYER_COLOURS[i] }} />
            <input
              aria-label={`Name of player ${i + 1}`}
              placeholder={defaultName(i)}
              maxLength={16}
              value={player.name}
              onChange={(event) => change(i, { name: event.target.value })}
            />
            <select
              aria-label={`Who plays as player ${i + 1}`}
              value={player.level ?? 'person'}
              onChange={(event) => change(i, { level: event.target.value === 'person' ? null : (event.target.value as Level) })}
            >
              <option value="person">Person</option>
              <option value="easy">Computer, easy</option>
              <option value="normal">Computer, normal</option>
              <option value="hard">Computer, hard</option>
            </select>
          </div>
        ))}
        <div className="row">
          <button type="button" disabled={players.length === 4} onClick={() => setPlayers([...players, { name: '', level: null }])}>
            Add player
          </button>
          <button type="button" disabled={players.length === 2} onClick={() => setPlayers(players.slice(0, -1))}>
            Remove player
          </button>
        </div>
        <label className="seed">
          Map seed
          <input
            placeholder="Random"
            maxLength={24}
            value={seed}
            aria-describedby="seed-help"
            onChange={(event) => setSeed(event.target.value)}
          />
        </label>
        <small id="seed-help">Enter the same seed to get the same map again.</small>
        <button className={onContinue ? undefined : 'primary'}>Start the expedition</button>
      </form>
    </main>
  )
}
