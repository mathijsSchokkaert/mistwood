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

/**
 * Turns seed text into a number (FNV-1a). Capitals and surrounding spaces don't matter.
 * Each purpose gets its own number, so the map says nothing about the card shuffles.
 */
export function hashSeed(purpose: 'map' | 'cards', seed: string): number {
  let hash = 0x811c9dc5
  for (const char of `${purpose}:${seed.trim().toLowerCase()}`) {
    hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193)
  }
  return hash | 0
}
