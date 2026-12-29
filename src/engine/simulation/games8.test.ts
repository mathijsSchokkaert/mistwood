import { test } from 'vitest'
import { simulateGames } from './simulateGames'

// Split over several files because Vitest runs files, not tests, in parallel.
test('random games 176-200 finish without breaking the rules', () => simulateGames(176, 200), 60_000)
