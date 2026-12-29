import { test } from 'vitest'
import { simulateGames } from './simulateGames'

// Split over several files because Vitest runs files, not tests, in parallel.
test('random games 26-50 finish without breaking the rules', () => simulateGames(26, 50), 60_000)
