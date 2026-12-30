import { expect, test } from 'vitest'
import { anyCost, findPath, onlyOnes } from './easyRoute'
import { neighbours, parseHex } from './hex'
import { FIRE_COUNT, SECTIONS, SECTIONS_PER_GAME } from './sections'
import { createMap, createSeededGame } from './seededGame'
import type { HexId } from './types'

const seeds = Array.from({ length: 60 }, (_, i) => `seed ${i}`)

test('the same seed gives the same game, ignoring capitals and spaces', () => {
  expect(createSeededGame(['A', 'B'], 'Foggy Owl')).toEqual(createSeededGame(['A', 'B'], ' foggy owl '))
})

test('a seed gives the same map for any number of players', () => {
  const two = createSeededGame(['A', 'B'], 'owl')
  const four = createSeededGame(['A', 'B', 'C', 'D'], 'owl')
  expect(Object.keys(four.hexes)).toEqual(Object.keys(two.hexes))
  for (const id of Object.keys(two.hexes) as HexId[]) expect(four.hexes[id]).toMatchObject({ ...two.hexes[id], revealed: expect.any(Boolean) })
  expect(four.barriers).toEqual(two.barriers)
})

test('different seeds give different maps', () => {
  expect(new Set(seeds.map((seed) => JSON.stringify(createMap(seed)))).size).toBe(seeds.length)
})

test('every section is a hexagon', () => {
  for (const section of SECTIONS) expect(section.rows.map((row) => row.split(' ').length)).toEqual([4, 5, 6, 7, 6, 5, 4])
})

test('sections join in all directions without overlapping or touching out of order', () => {
  const headings = new Set<string>()
  for (const seed of seeds) {
    const map = createMap(seed)
    const ids = Object.keys(map.hexes) as HexId[]
    expect(ids, seed).toHaveLength(SECTIONS_PER_GAME * 37)
    expect(new Set(map.starts).size).toBe(4)
    expect(ids.filter((id) => map.hexes[id].isGoal)).toHaveLength(4)
    const skipsBarrier = (id: HexId, next: HexId) =>
      Object.hasOwn(map.hexes, next) && Math.abs(map.hexes[id].section - map.hexes[next].section) > 1
    expect(ids.filter((id) => neighbours(id).some((next) => skipsBarrier(id, next))), seed).toEqual([])
    // Which way each section lies from the one before, comparing the middle hex of each.
    const middles = Array.from({ length: SECTIONS_PER_GAME }, (_, n) => {
      const hexes = ids.filter((id) => map.hexes[id].section === n).map(parseHex)
      return [0, 1].map((axis) => Math.round(hexes.reduce((sum, hex) => sum + hex[axis], 0) / hexes.length))
    })
    middles.slice(1).forEach(([q, r], n) => headings.add(`${q - middles[n][0]},${r - middles[n][1]}`))
  }
  expect(headings.size).toBe(6)
})

test('every map has a route of only 1s that starting cards can walk, usually a real detour', () => {
  let detours = 0
  for (const seed of seeds) {
    const { hexes, starts, barriers } = createMap(seed)
    for (const start of starts) expect(findPath(hexes, [start], onlyOnes), seed).not.toBeNull()
    for (const parts of barriers) expect([1, 2, 3]).toContain(parts.length)
    const burning = Object.values(hexes).filter((hex) => hex.terrain === 'fire')
    expect(burning, seed).toHaveLength(FIRE_COUNT)
    expect(burning.some((hex) => hex.isGoal)).toBe(false)
    const easy = findPath(hexes, starts, onlyOnes)!
    const direct = findPath(hexes, starts, anyCost)!
    if (easy.length >= direct.length * 1.2) detours++
  }
  expect(detours).toBeGreaterThan(seeds.length * 0.8)
})
