import { test } from 'vitest'
import { playFairGames } from './playFairGames'

test('computer games 20-29 finish without using hidden information', () => playFairGames(20, 29), 60_000)
