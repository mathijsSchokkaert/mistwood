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

const LEVELS: { level: Level; label: string }[] = [
  { level: 'easy', label: 'Easy' },
  { level: 'normal', label: 'Medium' },
  { level: 'hard', label: 'Hard' },
]

interface Player {
  name: string
  isComputer: boolean
}

const COMPUTER: Player = { name: '', isComputer: true }

const randomSeed = () => Math.random().toString(36).slice(2, 8)

export function Setup({ onStart, onLearn, onExplore, onContinue }: Props) {
  const [players, setPlayers] = useState<Player[]>([{ name: '', isComputer: false }, COMPUTER])
  /** The same for every computer. */
  const [level, setLevel] = useState<Level>('normal')
  const [seed, setSeed] = useState('')
  const defaultName = (i: number) => `${players[i].isComputer ? 'Computer' : 'Player'} ${i + 1}`
  const change = (i: number, changes: Partial<Player>) =>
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
          const seats = players.map(({ name, isComputer }, i) => ({ name: name.trim() || defaultName(i), level: isComputer ? level : null }))
          onStart(seats, seed.trim() || randomSeed())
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
            <label>
              <input
                type="checkbox"
                aria-label={`Player ${i + 1} is a computer`}
                checked={player.isComputer}
                onChange={(event) => change(i, { isComputer: event.target.checked })}
              />
              Computer
            </label>
          </div>
        ))}
        <div className="row">
          <button type="button" disabled={players.length === 4} onClick={() => setPlayers([...players, COMPUTER])}>
            Add player
          </button>
          <button type="button" disabled={players.length === 2} onClick={() => setPlayers(players.slice(0, -1))}>
            Remove player
          </button>
        </div>
        {players.some(({ isComputer }) => isComputer) && (
          <div className="row" role="radiogroup" aria-labelledby="level-label">
            <span id="level-label">Computer level</span>
            {LEVELS.map((option) => (
              <label className="choice" key={option.level}>
                <input type="radio" name="level" checked={level === option.level} onChange={() => setLevel(option.level)} />
                {option.label}
              </label>
            ))}
          </div>
        )}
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
