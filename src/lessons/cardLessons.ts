import { CARD_TYPES } from '../engine/cards'
import { hexAt } from '../engine/hex'
import type { CardTypeId } from '../engine/types'
import { move, play, scene, type Lesson, type Step } from './lesson'

/** A made-up moment in a game for each card that can be bought. The last step says when to buy it. */
const LESSONS: Partial<Record<CardTypeId, { start: Lesson['start']; steps: Step[] }>> = {
  pathfinder: {
    start: scene({
      rows: ['c2 w1 m1 c1 m2', 'm1 m1 m2 w2 m1', 'w1 c1 w2 m1 c1', 'm1 m1 c2 m1 w1'],
      at: hexAt(0, 1),
      rivalAt: hexAt(0, 3),
      hand: ['pathfinder', 'porter', 'climber', 'wader'],
    }),
    steps: [
      {
        title: 'Two meadows ahead',
        text: 'The second meadow costs 2. A Porter has only 1 Trek, and two Porters can’t pay for one tile together.',
        points: [hexAt(1, 1), hexAt(2, 1)],
      },
      { title: 'Play the Pathfinder', text: 'It has 3 Trek on one card.', asks: [play('pathfinder')], spot: 'hand' },
      { title: 'Walk on', text: 'Cross both meadows. The first takes 1 of its points, the second takes 2.', asks: [move(hexAt(1, 1)), move(hexAt(2, 1))], spot: 'map' },
      { title: 'When to buy it', text: 'Early on, when you see a lot of meadow ahead. Points you don’t use are lost when you play another movement card or end your turn.' },
    ],
  },
  mountaineer: {
    start: scene({
      rows: ['m1 w1 w2 m1 m1', 'm1 c3 m1 m1 w1', 'm1 f1 f1 m2 c1', 'w1 m1 m1 m1 m1'],
      at: hexAt(0, 1),
      rivalAt: hexAt(0, 3),
      hand: ['mountaineer', 'climber', 'porter', 'porter'],
    }),
    steps: [
      { title: 'A steep shortcut', text: 'This cliff costs 3. Going around the fire takes many more steps, and a Climber has only 1 Climb.', points: [hexAt(1, 1)] },
      { title: 'Play the Mountaineer', text: 'It has 3 Climb, enough for the steepest cliffs.', asks: [play('mountaineer')], spot: 'hand' },
      { title: 'Climb over', text: 'Move onto the cliff. That uses all 3 points.', asks: [move(hexAt(1, 1))], spot: 'map' },
      { title: 'And straight on', text: 'Play a Porter and walk down the other side. You are past the fire.', asks: [play('porter'), move(hexAt(2, 1))], spot: 'hand' },
      { title: 'When to buy it', text: 'When high cliffs stand between you and a shorter route. You start with only two Climbers, so more Climb is always welcome.' },
    ],
  },
  ferryman: {
    start: scene({
      rows: ['m1 c2 m2 | m1 c1', 'm1 w1 w1 | m1 m1', 'c1 w2 m1 | w1 m2', 'm1 m1 c1 | m1 m1'],
      barriers: [['marsh']],
      at: hexAt(0, 1),
      rivalAt: hexAt(0, 3),
      hand: ['ferryman', 'porter', 'porter', 'climber'],
    }),
    steps: [
      { title: 'Water and a barrier', text: 'You want to cross two water tiles and break a barrier that takes 1 Wade. That is 3 Wade in total.', points: [hexAt(1, 1), hexAt(2, 1)], spot: 'barriers' },
      { title: 'Play the Ferryman', text: 'It has 3 Wade.', asks: [play('ferryman')], spot: 'hand' },
      { title: 'Cross the water', text: 'Take both water tiles. You keep 1 point.', asks: [move(hexAt(1, 1)), move(hexAt(2, 1))], spot: 'map' },
      { title: 'Break the barrier', text: 'Points left on a card can also break barriers. Click Break.', asks: [{ type: 'breakBarrier', barrier: 0, part: 0 }], spot: 'map' },
      { title: 'When to buy it', text: 'When there is water ahead, or a barrier that takes Wade. Your starting deck has only two Waders.' },
    ],
  },
  guide: {
    start: scene({
      rows: ['w1 m2 m1 | m1 c1', 'm1 m1 m1 | m1 m1', 'c1 w2 m1 | w1 m2', 'm1 m1 c1 | m1 m1'],
      barriers: [['cliff']],
      at: hexAt(2, 1),
      rivalAt: hexAt(0, 3),
      hand: ['guide', 'porter', 'porter', 'wader'],
    }),
    steps: [
      { title: 'The wrong cards', text: 'This barrier takes 1 Climb, but you drew no Climber.', spot: 'barriers' },
      { title: 'Play the Guide', text: 'It has 1 point that can be Trek, Climb or Wade. You choose when you use it.', asks: [play('guide')], spot: 'hand' },
      { title: 'Use it as Climb', text: 'Break the barrier with it.', asks: [{ type: 'breakBarrier', barrier: 0, part: 0 }], spot: 'map' },
      { title: 'Walk through', text: 'Now a Porter gets you to the other side.', asks: [play('porter'), move(hexAt(3, 1))], spot: 'hand' },
      { title: 'When to buy it', text: 'When you keep getting stuck on small obstacles. It is cheap and always useful, but it won’t take you far: tiles that cost 2 or 3 are too much for it.' },
    ],
  },
  quartermaster: {
    start: scene({
      rows: ['w1 m2 m1 c1', 'm1 m1 w1 m1', 'c1 w2 m1 m2'],
      at: hexAt(0, 1),
      rivalAt: hexAt(3, 1),
      hand: ['quartermaster', 'climber', 'wader', 'porter'],
      market: ['pathfinder', 'mountaineer', 'veteran', 'guide', 'quartermaster', 'lanternBearer'],
    }),
    steps: [
      { title: 'An expensive card', text: 'You’d like the Veteran, which costs 5. With starting cards that would take 5 cards, and you hold only 4.', spot: 'market' },
      { title: 'Collect supplies', text: 'The Quartermaster gives 3 supplies. Click “3 supplies”, and “1 supply” on the Climber and the Wader.', asks: [play('quartermaster', 'supplies'), play('climber', 'supplies'), play('wader', 'supplies')], isAnyOrder: true, spot: 'hand' },
      { title: 'Buy the Veteran', text: '3 + 1 + 1 makes 5.', asks: [{ type: 'buy', cardType: 'veteran' }], spot: 'market' },
      { title: 'You can still move', text: 'You kept your Porter, so you can take a step as well.', asks: [play('porter'), move(hexAt(1, 1))], spot: 'hand' },
      { title: 'When to buy it', text: 'Early, so you can afford strong cards for the rest of the race. If you don’t need supplies, it can also be used for 1 Trek.' },
    ],
  },
  lanternBearer: {
    start: scene({
      rows: ['m1 m2 c1 f1 m1 m2', 'm1 m1 f1 f1 c2 m1', 'm1 m1 w3 m1 m1 c1', 'm1 m1 m1 m1 w1 m1'],
      at: hexAt(1, 1),
      rivalAt: hexAt(0, 3),
      hand: ['lanternBearer', 'porter', 'porter', 'climber'],
      hasMist: true,
    }),
    steps: [
      { title: 'Which way?', text: 'You can see only the tiles beside the explorers. The upper way or the lower way: one of them may be a dead end.', points: [hexAt(2, 0), hexAt(1, 2)] },
      { title: 'Light the lantern', text: 'The Lantern Bearer lifts the mist up to 3 tiles away, without moving.', asks: [play('lanternBearer')], spot: 'hand' },
      { title: 'Now you know', text: 'The upper way ends in fire, but below there is a path of meadows. A lantern also shows what a barrier takes.', points: [hexAt(2, 0), hexAt(3, 0), hexAt(2, 1), hexAt(3, 1)] },
      { title: 'Take the lower way', text: 'Play a Porter and move down.', asks: [play('porter'), move(hexAt(1, 2))], spot: 'hand' },
      { title: 'When to buy it', text: 'Before a big choice of route. Lifted mist can’t be undone, everyone sees it too, and the card leaves the game after this use. Or use it for 2 supplies: then you keep it.' },
    ],
  },
  trailmaster: {
    start: scene({
      rows: ['w1 c1 m2 | m1 w1 c1', 'm1 m2 m1 | m1 c1 m1', 'c1 w2 c1 | w1 m1 m2', 'm1 m1 c1 | m1 m1 m1'],
      barriers: [['meadow']],
      at: hexAt(0, 1),
      rivalAt: hexAt(0, 3),
      hand: ['trailmaster', 'porter', 'climber', 'wader'],
    }),
    steps: [
      { title: 'A long way over meadows', text: 'Three meadows and a barrier that takes Trek. Together they cost 5.', points: [hexAt(1, 1), hexAt(2, 1), hexAt(3, 1)], spot: 'barriers' },
      { title: 'Play the Trailmaster', text: 'It has 5 Trek, the most of all cards you can use again and again.', asks: [play('trailmaster')], spot: 'hand' },
      { title: 'Up to the barrier', text: 'Cross the first two meadows, for 2 + 1.', asks: [move(hexAt(1, 1)), move(hexAt(2, 1))], spot: 'map' },
      { title: 'Break it and walk on', text: 'Break the barrier for 1, and use your last point to walk through. All that with one card.', asks: [{ type: 'breakBarrier', barrier: 0, part: 0 }, move(hexAt(3, 1))], spot: 'map' },
      { title: 'When to buy it', text: 'When you can afford 5 supplies and there is still a lot of meadow ahead. It is no help on cliffs and water.' },
    ],
  },
  veteran: {
    start: scene({
      rows: ['w1 m2 m1 | m1 c1', 'm1 m1 m1 | m1 m1', 'c1 w2 m1 | w1 m2', 'm1 m1 c1 | m1 m1'],
      barriers: [['cliff', 'cliff']],
      at: hexAt(2, 1),
      rivalAt: hexAt(0, 3),
      hand: ['veteran', 'porter', 'porter', 'wader'],
    }),
    steps: [
      { title: 'A double barrier', text: 'This barrier takes 1 Climb twice, and both parts must break in one turn.', spot: 'barriers' },
      { title: 'Play the Veteran', text: 'It has 2 points of one kind: Trek, Climb or Wade.', asks: [play('veteran')], spot: 'hand' },
      { title: 'Choose Climb', text: 'Break the first part. That settles it: both points are now Climb.', asks: [{ type: 'breakBarrier', barrier: 0, part: 0 }], spot: 'map' },
      { title: 'Break the second part', text: 'It also takes Climb, so the last point works.', asks: [{ type: 'breakBarrier', barrier: 0, part: 1 }], spot: 'map' },
      { title: 'When to buy it', text: 'Whenever you can: it fits almost any situation. But the icons mean “or”. For a barrier that takes 1 Trek and 1 Climb, the Veteran alone is not enough.' },
    ],
  },
  wayfinder: {
    start: scene({
      rows: ['m1 c1 m1 m1 m1', 'm1 w3 m1 m1 w1', 'm1 f1 f1 m2 c1', 'w1 m1 m1 m1 m1'],
      at: hexAt(0, 1),
      rivalAt: hexAt(0, 3),
      hand: ['wayfinder', 'porter', 'porter', 'climber'],
    }),
    steps: [
      { title: 'Deep water', text: 'This tile costs 3 Wade, and you have no Wade at all.', points: [hexAt(1, 1)] },
      { title: 'Play the Wayfinder', text: 'It enters any one tile, whatever that tile costs. Only fire is impossible.', asks: [play('wayfinder')], spot: 'hand' },
      { title: 'Cross the deep water', text: 'One move, and you are in.', asks: [move(hexAt(1, 1))], spot: 'map' },
      { title: 'And on', text: 'A Porter takes you to the other side.', asks: [play('porter'), move(hexAt(2, 1))], spot: 'hand' },
      { title: 'When to buy it', text: 'When the shortest route has tiles that cost 3. It is best on expensive tiles: on a tile that costs 1, a Porter or Climber does the same.' },
    ],
  },
  brushCutter: {
    start: scene({
      rows: ['w1 c1 m2 c1 m1', 'm1 m3 m2 m1 m1', 'c1 w2 c2 w1 m2', 'm1 m1 c1 m1 m1'],
      at: hexAt(0, 1),
      rivalAt: hexAt(0, 3),
      hand: ['brushCutter', 'porter', 'climber', 'wader'],
    }),
    steps: [
      { title: 'Thick forest', text: 'The next three meadows cost 3, 2 and 1: together 6 Trek.', points: [hexAt(1, 1), hexAt(2, 1), hexAt(3, 1)] },
      { title: 'Play the Brush Cutter', text: 'It has 6 Trek for only 3 supplies, but you can use its skill just once in the game.', asks: [play('brushCutter')], spot: 'hand' },
      { title: 'Cut your way through', text: 'Cross all three tiles.', asks: [move(hexAt(1, 1)), move(hexAt(2, 1)), move(hexAt(3, 1))], spot: 'map' },
      { title: 'When to buy it', text: 'When you know where you’ll use it. It leaves the game when your turn ends, so save it until all 6 points count. Until then you can keep it in your hand.' },
    ],
  },
  balloon: {
    start: scene({
      rows: ['m1 c1 m2 m1 m1', 'm1 w3 w1 m1 c1', 'm1 f1 f1 m2 m1', 'w1 m1 m1 m1 m1'],
      at: hexAt(0, 1),
      rivalAt: hexAt(0, 3),
      hand: ['balloon', 'porter', 'porter', 'climber'],
    }),
    steps: [
      { title: 'A lake in the way', text: 'The water costs 3 and then 1: together 4 Wade.', points: [hexAt(1, 1), hexAt(2, 1)] },
      { title: 'Play the Balloon', text: 'It has 4 points of one kind: Trek, Climb or Wade.', asks: [play('balloon')], spot: 'hand' },
      { title: 'Fly over the lake', text: 'The first tile is water, so all 4 points become Wade. Cross both tiles.', asks: [move(hexAt(1, 1)), move(hexAt(2, 1))], spot: 'map' },
      { title: 'When to buy it', text: 'For one big shortcut or a hard barrier. After its flight the Balloon leaves the game, so don’t waste it on small steps.' },
    ],
  },
  merchant: {
    start: scene({
      rows: ['w1 m2 m1 c1', 'm1 m1 c1 m1', 'c1 w2 m1 m2'],
      at: hexAt(0, 1),
      rivalAt: hexAt(3, 1),
      hand: ['merchant', 'porter', 'climber', 'wader'],
      market: ['pathfinder', 'mountaineer', 'balloon', 'guide', 'quartermaster', 'lanternBearer'],
    }),
    steps: [
      { title: 'Buy or move?', text: 'With starting cards, buying a card of 4 takes your whole hand, so you stand still that turn.', spot: 'market' },
      { title: 'Play the Merchant', text: 'It gives 4 supplies at once. Click “4 supplies”.', asks: [play('merchant', 'supplies')], spot: 'hand' },
      { title: 'Buy a Balloon', text: 'One card pays for it.', asks: [{ type: 'buy', cardType: 'balloon' }], spot: 'market' },
      { title: 'And move', text: 'Your other cards are still free. Take a step with the Porter and one with the Climber.', asks: [play('porter'), move(hexAt(1, 1)), play('climber'), move(hexAt(2, 1))], spot: 'hand' },
      { title: 'When to buy it', text: 'Early in a long race, because it pays you back every time you draw it. Near the finish you’re better off with movement cards.' },
    ],
  },
  supplyCrate: {
    start: scene({
      rows: ['w1 m2 m1 c1', 'm1 m1 w1 m1', 'c1 w2 m1 m2'],
      at: hexAt(0, 1),
      rivalAt: hexAt(3, 1),
      hand: ['supplyCrate', 'porter', 'climber', 'wader'],
      market: ['pathfinder', 'mountaineer', 'trailmaster', 'guide', 'quartermaster', 'lanternBearer'],
    }),
    steps: [
      { title: 'A strong card for sale', text: 'The Trailmaster costs 5 supplies. That is a lot for one turn.', spot: 'market' },
      { title: 'Open the crate', text: 'The Supply Crate can’t move you, but it gives 5 supplies. Click it.', asks: [play('supplyCrate', 'supplies')], spot: 'hand' },
      { title: 'Buy the Trailmaster', text: 'The crate pays for all of it.', asks: [{ type: 'buy', cardType: 'trailmaster' }], spot: 'market' },
      { title: 'When to buy it', text: 'It costs 3 and gives 5, but only once: then it leaves the game. Buy it when you want an expensive card soon. Spend it all in one turn, because supplies you don’t use are lost.' },
    ],
  },
  mapmaker: {
    start: scene({
      rows: ['w1 c1 m1 c1', 'm1 m3 c1 m1', 'c1 w2 c2 w1', 'm1 m1 c1 m1'],
      at: hexAt(0, 1),
      rivalAt: hexAt(0, 3),
      hand: ['mapmaker', 'wader', 'wader', 'porter'],
      deck: ['pathfinder', 'climber', 'porter', 'porter', 'climber'],
    }),
    steps: [
      { title: 'A weak hand', text: 'The meadow ahead costs 3, and nothing in your hand can pay for it.', points: [hexAt(1, 1)] },
      { title: 'Play the Mapmaker', text: 'It lets you draw 2 cards right away. Click “Draw 2”.', asks: [play('mapmaker')], spot: 'hand' },
      { title: 'New options', text: 'You drew a Pathfinder and a Climber, and you can use them this turn. Cross the meadow with the Pathfinder.', asks: [play('pathfinder'), move(hexAt(1, 1))], spot: 'hand' },
      { title: 'Go even further', text: 'The Climber takes you onto the cliff.', asks: [play('climber'), move(hexAt(2, 1))], spot: 'hand' },
      { title: 'When to buy it', text: 'When your deck already holds a few good cards, because then you draw better ones. Drawn cards can’t be put back.' },
    ],
  },
  starChart: {
    start: scene({
      rows: ['w1 m1 | m1 c1', 'm1 m1 | m1 m1', 'c1 w2 | w1 m2', 'm1 m1 | m1 m1'],
      barriers: [['cliff', 'marsh']],
      at: hexAt(1, 1),
      rivalAt: hexAt(0, 3),
      hand: ['starChart', 'porter', 'porter', 'porter'],
      deck: ['climber', 'wader', 'porter', 'porter', 'climber'],
    }),
    steps: [
      { title: 'Two parts at once', text: 'The barrier takes 1 Climb and 1 Wade in the same turn. You hold only Porters.', spot: 'barriers' },
      { title: 'Play the Star Chart', text: 'It draws 3 cards. Click “Draw 3”.', asks: [play('starChart')], spot: 'hand' },
      { title: 'Break the first part', text: 'You drew a Climber. Play it and break the Climb part.', asks: [play('climber'), { type: 'breakBarrier', barrier: 0, part: 0 }], spot: 'hand' },
      { title: 'And the second', text: 'You drew a Wader too. Play it and break the Wade part.', asks: [play('wader'), { type: 'breakBarrier', barrier: 0, part: 1 }], spot: 'hand' },
      { title: 'When to buy it', text: 'It costs only 2, for one very big turn. After that it leaves the game, so save it for a barrier or the final sprint.' },
    ],
  },
  naturalist: {
    start: scene({
      rows: ['w1 c1 m1 c1', 'm1 m2 m1 m1', 'c1 w2 c2 w1', 'm1 m1 c1 m1'],
      at: hexAt(0, 1),
      rivalAt: hexAt(0, 3),
      hand: ['naturalist', 'wader', 'porter', 'climber'],
      deck: ['pathfinder', 'climber', 'porter', 'porter', 'pathfinder'],
    }),
    steps: [
      { title: 'Too many weak cards', text: 'Your starting cards stay in your deck, and every time you draw one, you don’t draw a strong card.', spot: 'hand' },
      { title: 'Play the Naturalist', text: 'You draw 1 card, and you may remove 1 card from your hand for good.', asks: [play('naturalist')], spot: 'hand' },
      { title: 'Remove a weak card', text: 'There is no more water on your way, so you don’t need the Wader. Click Remove on it.', asks: [play('wader', 'remove')], spot: 'hand' },
      { title: 'Use what you drew', text: 'You drew a Pathfinder. Cross the two meadows with it.', asks: [play('pathfinder'), move(hexAt(1, 1)), move(hexAt(2, 1))], spot: 'hand' },
      { title: 'When to buy it', text: 'Early, because it makes your deck a little better each time. Remove is not Discard: a discarded card comes back later, a removed card never does. You always keep at least 4 lasting cards.' },
    ],
  },
  campJournal: {
    start: scene({
      rows: ['w1 c1 m1 c1', 'm1 c3 m1 m1', 'c1 w2 c2 w1', 'm1 m1 c1 m1'],
      at: hexAt(0, 1),
      rivalAt: hexAt(0, 3),
      hand: ['campJournal', 'wader', 'porter', 'porter'],
      deck: ['mountaineer', 'wader', 'porter', 'pathfinder', 'climber', 'ferryman'],
    }),
    steps: [
      { title: 'Clean up in one go', text: 'You have bought some strong cards, but your starting cards keep getting in the way.', spot: 'hand' },
      { title: 'Play the Camp Journal', text: 'You draw 2 cards, and may remove up to 2 cards from your hand for good.', asks: [play('campJournal')], spot: 'hand' },
      { title: 'Remove both Waders', text: 'Your Ferryman does their work better. Click Remove on both.', asks: [play('wader', 'remove'), play('wader', 'remove')], spot: 'hand' },
      { title: 'Use what you drew', text: 'The new Mountaineer climbs the high cliff.', asks: [play('mountaineer'), move(hexAt(1, 1))], spot: 'hand' },
      { title: 'When to buy it', text: 'After your first good purchases. It works once and then leaves the game too, so your deck ends up three cards smaller.' },
    ],
  },
  messengerBird: {
    start: scene({
      rows: ['w1 m2 m1 c1', 'm1 m1 w1 m1', 'c1 w2 m1 m2'],
      at: hexAt(0, 1),
      rivalAt: hexAt(3, 1),
      hand: ['messengerBird', 'porter', 'climber', 'wader'],
    }),
    steps: [
      { title: 'The reserve is closed', text: 'The Veteran is still in the reserve, and it costs 5. Normally you would have to wait until a market pile sells out.', spot: 'market', showsReserve: true },
      { title: 'Send the bird', text: 'The Messenger Bird fetches any one card for free. Click “Take any card”.', asks: [play('messengerBird')], spot: 'hand' },
      { title: 'Take the Veteran', text: 'It may come from the market or from the reserve, even while the reserve is closed.', asks: [{ type: 'takeCard', cardType: 'veteran' }], spot: 'market', showsReserve: true },
      { title: 'And you can still buy', text: 'A free card doesn’t count as your purchase. Use your other three cards for supplies.', asks: [play('porter', 'supplies'), play('climber', 'supplies'), play('wader', 'supplies')], isAnyOrder: true, spot: 'hand' },
      { title: 'Buy a Pathfinder', text: 'That makes two new cards in one turn.', asks: [{ type: 'buy', cardType: 'pathfinder' }], spot: 'market' },
      { title: 'When to buy it', text: 'It costs 4, so use it for a card that costs 5. It works once and then leaves the game.' },
    ],
  },
}

/** Every card that can be bought, in the order they are shown. */
export const LESSON_CARDS = (Object.keys(CARD_TYPES) as CardTypeId[]).filter((type) => LESSONS[type] !== undefined)

export const cardLesson = (type: CardTypeId): Lesson => ({ title: CARD_TYPES[type].name, ...LESSONS[type]! })
