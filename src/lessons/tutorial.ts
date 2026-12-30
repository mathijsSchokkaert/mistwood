import { hexAt } from '../engine/hex'
import { move, play, scene, type Lesson } from './lesson'

const FIRE = hexAt(3, 2)
const FINISH = [0, 1, 2, 3, 4].map((row) => hexAt(7, row))

/** A short practice race that meets everything once: mist, buying, fire, a token and a barrier. */
export const TUTORIAL: Lesson = {
  title: 'Learn to play',
  start: scene({
    rows: [
      'm2 c2 m2 c1 w1 | c2 m2 m1*',
      'w1 m1 c1 m1 m1 | w2 m1 m1*',
      'm1 m1 m1 f1 w2 | c3 m2 m1*',
      'm1 m1 m1 w1 c2 | m1 w2 m1*',
      'w2 c1 m2 m3 m1 | m2 c1 m1*',
    ],
    barriers: [['meadow', 'marsh']],
    at: hexAt(0, 2),
    rivalAt: hexAt(0, 3),
    hand: ['porter', 'porter', 'climber', 'wader'],
    deck: ['porter', 'porter', 'climber', 'wader'],
    token: { at: hexAt(2, 1), type: 'raft' },
    hasMist: true,
    // Chosen so that the third turn starts with the Pathfinder and two Porters.
    shuffle: 11,
  }),
  steps: [
    {
      title: 'Welcome to Mistwood',
      text: 'This is a short practice race. Only the parts that glow can be clicked, so you can’t go wrong. The goal: be the first to reach the observatory, the tiles with stars.',
      points: FINISH,
    },
    {
      title: 'Play a card',
      text: 'You can use each card in one of two ways: its skill moves you, or it gives supplies to buy with. Click “1 Trek” on a Porter.',
      asks: [play('porter')],
      spot: 'hand',
    },
    {
      title: 'Move',
      text: 'Trek is for meadows, Climb for cliffs and Wade for water. The number on a tile is what it costs. This meadow costs 1. Click it.',
      asks: [move(hexAt(1, 2))],
      spot: 'map',
    },
    {
      title: 'You lifted the mist',
      text: 'Mist hides the tiles. Stepping next to a misty tile reveals it, for everyone and for good.',
      points: [hexAt(1, 1), hexAt(2, 2)],
    },
    {
      title: 'Collect supplies',
      text: 'Your other three cards can’t help you further now, but they can pay for a better card. Click “1 supply” on all three.',
      asks: [play('porter', 'supplies'), play('climber', 'supplies'), play('wader', 'supplies')],
      isAnyOrder: true,
      spot: 'hand',
    },
    {
      title: 'Buy a better card',
      text: 'A Pathfinder has 3 Trek, as much as three Porters. You can buy one card each turn. Buy it for your 3 supplies.',
      asks: [{ type: 'buy', cardType: 'pathfinder' }],
      spot: 'market',
    },
    {
      title: 'The reserve',
      text: 'Your Pathfinder is on your discard pile and will turn up later. More cards wait here in the reserve. You can buy them once a market pile sells out.',
      spot: 'market',
      showsReserve: true,
    },
    {
      title: 'End your turn',
      text: 'Used cards go to your discard pile, and you draw until you hold 4 again. Click End turn.',
      asks: [{ type: 'endTurn' }],
      spot: 'end',
    },
    {
      title: 'Your rival’s turn',
      text: 'Now the other player moves. Two explorers can’t stand on the same tile.',
      asks: [play('porter'), move(hexAt(1, 3)), { type: 'endTurn' }],
      isRival: true,
    },
    {
      title: 'Go on into the mist',
      text: 'You have four new cards. Play a Porter and move to the glowing meadow.',
      asks: [play('porter'), move(hexAt(2, 2))],
      spot: 'hand',
    },
    {
      title: 'Fire!',
      text: 'The mist was hiding a fire. Nobody can ever enter fire, whatever card they play, so you have to go around it.',
      points: [FIRE],
    },
    {
      title: 'Go around the fire',
      text: 'The way around is a cliff, and a cliff needs Climb. Your Porter can’t help here. Play your Climber and move to the cliff.',
      asks: [play('climber'), move(hexAt(2, 1))],
      spot: 'hand',
    },
    {
      title: 'You found a token',
      text: 'This tile holds a Raft. It goes to the first explorer who stands here and discards a card for it. Click Discard on your Porter.',
      asks: [play('porter', 'discard')],
      spot: 'hand',
      points: [hexAt(2, 1)],
    },
    {
      title: 'Take the Raft',
      text: 'The card is paid. Now click Take. You keep a token until you use it, and you can use it once.',
      asks: [{ type: 'claim' }],
      spot: 'map',
    },
    {
      title: 'Keep a card',
      text: 'You didn’t use your Wader, so it stays in your hand for the next turn. That will come in handy. Click End turn.',
      asks: [{ type: 'endTurn' }],
      spot: 'end',
    },
    {
      title: 'Your rival’s turn',
      text: 'Your rival is right behind you.',
      asks: [play('porter'), move(hexAt(2, 3)), { type: 'endTurn' }],
      isRival: true,
    },
    {
      title: 'Your Pathfinder is here',
      text: 'One card can pay for several tiles, but several cards can’t pay for one tile together. Play the Pathfinder and take two steps with it.',
      asks: [play('pathfinder'), move(hexAt(3, 1)), move(hexAt(4, 1))],
      spot: 'hand',
    },
    {
      title: 'A barrier',
      text: 'This wooden wall closes off the rest of the map. What it takes stays hidden until someone stands beside it. This one takes 1 Trek and 1 Wade.',
      spot: 'barriers',
      points: [hexAt(5, 0), hexAt(5, 1)],
    },
    {
      title: 'Break the barrier',
      text: 'You may use several cards, but all parts must break in the same turn, or it closes again. Break the Trek part with your Pathfinder’s last point. Then play your Wader and break the Wade part.',
      asks: [{ type: 'breakBarrier', barrier: 0, part: 0 }, play('wader'), { type: 'breakBarrier', barrier: 0, part: 1 }],
      spot: 'map',
    },
    {
      title: 'The barrier is open',
      text: 'It now stays open for everyone, also for your rival. But you opened it, and if players arrive in the same round, the one who opened the most barriers wins.',
      spot: 'barriers',
    },
    {
      title: 'Use your token',
      text: 'The water behind the barrier costs 2. Your Raft gives 2 Wade: click Use, then cross the water.',
      asks: [play('raft'), move(hexAt(5, 1))],
      spot: 'tokens',
    },
    {
      title: 'The last steps',
      text: 'The observatory is near. Play a Porter and move, then do it once more.',
      asks: [play('porter'), move(hexAt(6, 1)), play('porter'), move(hexAt(7, 1))],
      spot: 'hand',
    },
    {
      title: 'You reached the observatory!',
      text: 'In a real race the round is now finished, and then the winner is known. You’re ready to play. You can also explore what each card does first.',
    },
  ],
}
