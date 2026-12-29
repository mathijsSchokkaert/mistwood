import { test } from 'vitest'
import { simulateGames } from './simulateGames'

// Split over several files because Vitest runs files, not tests, in parallel.
test('random games 101-125 finish without breaking the rules', () => simulateGames(101, 125), 60_000)
