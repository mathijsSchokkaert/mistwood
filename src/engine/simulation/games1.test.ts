import { test } from 'vitest'
import { simulateGames } from './simulateGames'

// Split over several files because Vitest runs files, not tests, in parallel.
test('random games 1-25 finish without breaking the rules', () => simulateGames(1, 25), 60_000)
