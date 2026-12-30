import { parseMap } from './maps'

/** Small map for testing the rules, not a balanced one. */
export const TEST_MAP = parseMap(
  [
    'm1 m1 c1 | m1 w2 | m1 c1 m1*',
    'm1 m1 m2 | w1 m1 | c2 m1 m1*',
    'm1 w1 m1 | c1 m1 | w1 m2 m1*',
    'm1 m1 c3 | m1 m1 | m1 w1 m1*',
  ],
  ['0,0', '0,1', '-1,2', '-1,3'],
  [['meadow'], ['marsh']],
)
