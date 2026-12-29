import { test } from 'vitest'
import { simulateGames } from './simulateGames'

// Split over several files because Vitest runs files, not tests, in parallel.
test('random games 126-150 finish without breaking the rules', () => simulateGames(126, 150), 60_000)
