import { test } from 'vitest'
import { playFairGames } from './playFairGames'

test('computer games 0-9 finish without using hidden information', () => playFairGames(0, 9), 60_000)
