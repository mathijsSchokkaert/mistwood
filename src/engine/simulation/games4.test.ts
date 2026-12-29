import { test } from 'vitest'
import { simulateGames } from './simulateGames'

// Split over several files because Vitest runs files, not tests, in parallel.
test('random games 76-100 finish without breaking the rules', () => simulateGames(76, 100), 60_000)
