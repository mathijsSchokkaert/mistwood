import { addDiscoveries } from './discoveries'
import { addFire, ensureEasyRoute } from './easyRoute'
import { add, distance, hexId, mirror, neighbours, rotate } from './hex'
import { parseToken, type GameMap } from './maps'
import { namePlaces } from './placeNames'
import { hashSeed, nextRandom, shuffle } from './random'
import { BARRIER_POOL, FIRE_COUNT, SECTION_RADIUS, SECTIONS, SECTIONS_PER_GAME } from './sections'
import { createGame } from './setup'
import type { GameState, HexId } from './types'

const CENTRE = hexId(0, 0)

/** From one section's centre to the next, in each of the six directions sections can join. */
const SECTION_STEPS = [0, 1, 2, 3, 4, 5].map((turns) =>
  rotate(hexId(2 * SECTION_RADIUS + 1, -SECTION_RADIUS), turns),
)

/** A section's hexes around 0,0, with their tokens. */
function sectionHexes(rows: string[]): [HexId, string][] {
  return rows.flatMap((row, i) => {
    const r = i - SECTION_RADIUS
    const firstQ = Math.max(-SECTION_RADIUS, -SECTION_RADIUS - r)
    return row.split(' ').map((token, n): [HexId, string] => [hexId(firstQ + n, r), token])
  })
}

/** The hexes of the section at `centre` that touch the (possibly imaginary) section at `other`. */
function side(centre: HexId, other: HexId, hexes: HexId[]): HexId[] {
  return hexes.filter(
    (id) => distance(id, centre) <= SECTION_RADIUS && neighbours(id).some((n) => distance(n, other) <= SECTION_RADIUS),
  )
}

/** Builds a full-length map. The same seed always gives the same map. */
export function createMap(seed: string): GameMap {
  let rng = hashSeed('map', seed)
  const random = (choices: number) => {
    const [value, next] = nextRandom(rng)
    rng = next
    return Math.floor(value * choices)
  }
  const shuffled = <T>(items: readonly T[]) => {
    const [result, next] = shuffle(items, rng)
    rng = next
    return result
  }

  // Lay the route: straight on or a 60 degree bend each time. A sharper turn would make a section
  // touch the one before last, which would let players skip a barrier. The first and last spots
  // stay empty; they only mark the outer sides where the explorers start and the goal lies.
  let direction = random(6)
  const route = [CENTRE]
  while (route.length < SECTIONS_PER_GAME + 2) {
    route.push(add(route[route.length - 1], SECTION_STEPS[direction]))
    direction = (direction + random(3) + 5) % 6
  }
  const centres = route.slice(1, -1)

  const hexes: GameMap['hexes'] = {}
  const sections = shuffled(SECTIONS).slice(0, SECTIONS_PER_GAME)
  sections.forEach(({ rows }, section) => {
    const turns = random(6)
    const mirrored = random(2) === 1
    for (const [id, token] of sectionHexes(rows)) {
      const turned = rotate(mirrored ? mirror(id) : id, turns)
      hexes[add(centres[section], turned)] = { ...parseToken(token), section }
    }
  })

  const ids = Object.keys(hexes) as HexId[]
  const starts = side(centres[0], route[0], ids)
  const goals = side(centres[centres.length - 1], route[route.length - 1], ids)
  for (const id of starts) hexes[id] = { ...hexes[id], terrain: 'meadow', cost: 1 }
  for (const id of goals) hexes[id] = { ...hexes[id], terrain: 'meadow', cost: 1, isGoal: true }
  ensureEasyRoute(hexes, starts, shuffled)

  const map = { hexes, starts: shuffled(starts), barriers: shuffled(BARRIER_POOL).slice(0, SECTIONS_PER_GAME - 1) }
  addFire(hexes, starts, FIRE_COUNT, shuffled)
  addDiscoveries(hexes, starts, shuffled)
  return { ...map, places: namePlaces(sections.map(({ land }) => land), shuffled) }
}

/** The same seed gives the same map; with the same number of players, also the same card shuffles. */
export function createSeededGame(playerNames: string[], seed: string): GameState {
  return createGame(createMap(seed), playerNames, hashSeed('cards', seed))
}
