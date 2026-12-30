import type { GameMap } from './maps'

/** Steps from a section's centre to its edge: rows of 4, 5, 6, 7, 6, 5 and 4 hexes. */
export const SECTION_RADIUS = 3
export const SECTIONS_PER_GAME = 5
/** Burning hexes on the whole map. */
export const FIRE_COUNT = 14

/**
 * Hand-made hexagonal map pieces, in parseMap's notation. They set the terrain and the rough
 * costs; easyRoute.ts then adjusts some costs so every map has a winding route of only 1s.
 */
export const SECTIONS: { land: string; rows: string[] }[] = [
  // Ridge: a band of cliffs from side to side
  {
    land: 'Ridge',
    rows: [
      'm1 m2 m1 m1',
      'm1 c1 m2 m1 m2',
      'c2 c3 c2 m1 m1 m1',
      'm1 c2 c3 c2 m2 m1 m1',
      'm1 m1 c1 c3 c2 c1',
      'm2 m1 m2 c1 m1',
      'm1 m1 m2 m1',
    ],
  },
  // Delta: water everywhere, with a few dry islands
  {
    land: 'Delta',
    rows: [
      'w1 m1 w2 w1',
      'm1 w1 w2 m1 w1',
      'w2 m2 w1 w3 w1 m1',
      'w1 w1 m1 w3 m2 w2 w1',
      'm1 w2 w3 w1 m1 w1',
      'w1 m1 w1 w2 w1',
      'm1 w1 w1 m1',
    ],
  },
  // Two shores: rock on one side, water on the other
  {
    land: 'Shores',
    rows: [
      'c1 c1 m1 c1',
      'c1 m1 c2 c1 c1',
      'c2 c1 c3 m1 c2 m1',
      'm1 m3 m2 m3 m2 m3 m1',
      'w1 w2 m1 w3 w1 w2',
      'w1 w1 w2 m1 w1',
      'm1 w1 w1 w1',
    ],
  },
  // Open meadows: quick, but every step costs a card
  {
    land: 'Meadows',
    rows: [
      'm1 m1 m2 m1',
      'm2 m1 m1 m1 m1',
      'm1 m1 w1 m2 m1 m2',
      'm1 m2 m1 c1 m1 m1 m1',
      'm2 m1 m1 m2 w1 m1',
      'm1 m1 m2 m1 m1',
      'm1 m2 m1 m1',
    ],
  },
  // Terraces: a patchwork of rock, water and grass
  {
    land: 'Terraces',
    rows: [
      'm1 c1 w1 m1',
      'c1 m1 w2 c1 m1',
      'w1 c2 m1 w1 c2 w1',
      'm1 w1 c1 m2 w1 c1 m1',
      'c1 m1 w2 c1 m1 w2',
      'w1 c1 m1 w1 c1',
      'm1 w1 c1 m1',
    ],
  },
  // Crater lake: over the rim and through the water, or the long way round
  {
    land: 'Crater',
    rows: [
      'm1 m1 m2 m1',
      'm2 c2 c1 c2 m1',
      'm1 c1 w2 w2 c2 m1',
      'm1 c2 w2 w3 w2 c1 m2',
      'm1 c1 w2 w2 c2 m1',
      'm1 c2 c1 c2 m1',
      'm1 m2 m1 m1',
    ],
  },
  // Thicket: heavy going for everyone
  {
    land: 'Thicket',
    rows: [
      'm2 m1 m2 m1',
      'm1 m3 m2 m3 m2',
      'm2 m2 c1 m3 m1 m1',
      'm1 m3 m2 w1 m2 m3 m2',
      'm2 m1 m3 c1 m3 m1',
      'm1 m3 m1 m2 m2',
      'm2 m1 m2 m1',
    ],
  },
  // High pass: strong climbers and waders cut straight through
  {
    land: 'Pass',
    rows: [
      'm1 m2 m1 m2',
      'm2 c3 c1 c3 m1',
      'm1 c2 c1 c2 w2 m1',
      'm2 m1 c3 c1 w3 m1 m1',
      'm1 w2 w1 w2 c2 m2',
      'm1 w3 w1 w3 m1',
      'm2 m1 m2 m1',
    ],
  },
]

/** Each game shuffles these and uses the first few. Every part takes 1 point, so starting cards can break them all. */
export const BARRIER_POOL: GameMap['barriers'] = [
  ['marsh'],
  ['meadow', 'cliff'],
  ['meadow', 'marsh'],
  ['cliff', 'marsh'],
  ['meadow', 'cliff', 'marsh'],
  ['meadow', 'meadow', 'cliff'],
]
