/** Mulberry32: a small seeded generator. Returns a value in [0, 1) and the next state. */
export function nextRandom(state: number): [value: number, nextState: number] {
  const next = (state + 0x6d2b79f5) | 0
  let t = Math.imul(next ^ (next >>> 15), 1 | next)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next]
}

/** Fisher-Yates shuffle that leaves the input alone. */
export function shuffle<T>(items: readonly T[], state: number): [shuffled: T[], nextState: number] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const [value, next] = nextRandom(state)
    state = next
    const j = Math.floor(value * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return [result, state]
}
