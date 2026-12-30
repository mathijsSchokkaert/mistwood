import { test } from 'vitest'
import { playFairGames } from './playFairGames'

test('computer games 10-19 finish without using hidden information', () => playFairGames(10, 19), 60_000)
