// Plays Lantern Tide with a reading-the-water bot and reports balance:
// catch rate, snap rate, seconds per catch, coins per day, species spread.
// Run: node tools/eval.mjs [seed] [days]
import { createGame, startDay, beginCharge, releaseCast, pressHook, dismissCatch, stepGame, sellBasket, basketValue } from '../game/src/world.js';

const seed = Number(process.argv[2] || 7);
const days = Number(process.argv[3] || 6);
const g = createGame(seed);
const speciesSeen = {};
let casts = 0, fightSeconds = 0, fights = 0;

for (let d = 0; d < days; d += 1) {
  startDay(g);
  g.spot = ['shallows', 'kelp', 'channel'][d % 3];
  g.bait = ['worm', 'shrimp', 'lure'][d % 3];
  g.baitCount = { worm: 999, shrimp: 999, lure: 1 };
  let guard = 0;
  while (g.screen === 'play' && guard < 400000) {
    guard += 1;
    const dt = 1 / 30;
    let holding = false;
    if (g.phase === 'aim') { beginCharge(g); casts += 1; }
    else if (g.phase === 'charging') {
      stepGame(g, dt, {});
      if (g.power >= 0.55 + (casts % 5) * 0.09) releaseCast(g);
      continue;
    } else if (g.phase === 'bite') pressHook(g);
    else if (g.phase === 'caught') dismissCatch(g);
    else if (g.phase === 'reeling') {
      fightSeconds += dt;
      // The bot reads the fish: reel when calm, ease off on a run or hot line.
      holding = process.env.BOT==='mash' ? true : (!g.hook.running && g.hook.tension < 72);
    }
    const before = g.totals.caught;
    stepGame(g, dt, { holding, lean: g.hook ? Math.sign(g.hook.drift) : 0 });
    if (g.totals.caught > before) {
      fights += 1;
      const c = g.catchLog[g.catchLog.length - 1];
      if (c) speciesSeen[c.name] = (speciesSeen[c.name] || 0) + 1;
    }
  }
  console.log(`day ${d + 1} spot=${g.spot} bait=${g.bait} basket=${g.catchLog.length} fish, ${basketValue(g)} coins`);
  sellBasket(g);
}
console.log(JSON.stringify({
  casts,
  caught: g.totals.caught,
  escaped: g.totals.escaped,
  snapped: g.totals.snapped,
  catchPerCast: +(g.totals.caught / Math.max(1, casts)).toFixed(3),
  avgFightSeconds: +(fightSeconds / Math.max(1, fights)).toFixed(1),
  coinsEarned: g.totals.earned,
  coinsPerDay: Math.round(g.totals.earned / days),
  species: speciesSeen,
}, null, 1));
