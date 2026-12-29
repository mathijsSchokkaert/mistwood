import { test } from 'vitest'
import { simulateGames } from './simulateGames'

// Split over several files because Vitest runs files, not tests, in parallel.
test('random games 151-175 finish without breaking the rules', () => simulateGames(151, 175), 60_000)
