import { useState } from 'react'
import { PLAYER_COLOURS } from './theme'

export function Setup({ onStart }: { onStart: (names: string[]) => void }) {
  const [names, setNames] = useState(['', ''])
  const finalNames = names.map((name, i) => name.trim() || `Player ${i + 1}`)

  return (
    <main className="setup">
      <h1>Mistwood</h1>
      <p>Race through the cloud forest to the lost observatory. 2-4 players share this screen.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onStart(finalNames)
        }}
      >
        {names.map((name, i) => (
          <label key={i}>
            <span className="dot" style={{ background: PLAYER_COLOURS[i] }} />
            <input
              aria-label={`Name of player ${i + 1}`}
              placeholder={`Player ${i + 1}`}
              maxLength={16}
              value={name}
              onChange={(event) => setNames(names.map((n, j) => (j === i ? event.target.value : n)))}
            />
          </label>
        ))}
        <div className="row">
          <button type="button" disabled={names.length === 4} onClick={() => setNames([...names, ''])}>
            Add player
          </button>
          <button type="button" disabled={names.length === 2} onClick={() => setNames(names.slice(0, -1))}>
            Remove player
          </button>
        </div>
        <button className="primary">Start the expedition</button>
      </form>
    </main>
  )
}
