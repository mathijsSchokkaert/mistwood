const MOODS = ['Foggy', 'Silent', 'Whispering', 'Crooked', 'Lost', 'Moonlit', 'Hollow', 'Drifting', 'Sleeping', 'Silver', 'Forgotten', 'Weeping']
const CREATURES = ['Owl', 'Heron', 'Fox', 'Otter', 'Raven', 'Moth', 'Stag', 'Toad', 'Lynx', 'Badger', 'Crane', 'Hare']

/** Names such as "Foggy Owl Marsh": one for each kind of land, without repeating a word. */
export function namePlaces(lands: string[], shuffled: <T>(items: readonly T[]) => T[]): string[] {
  const moods = shuffled(MOODS)
  const creatures = shuffled(CREATURES)
  return lands.map((land, i) => `${moods[i]} ${creatures[i]} ${land}`)
}
