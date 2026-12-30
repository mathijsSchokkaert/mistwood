import { test } from 'vitest'
import { playFairGames } from './playFairGames'

test('computer games 30-39 finish without using hidden information', () => playFairGames(30, 39), 60_000)
