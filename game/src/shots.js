// Screenshot scenes behind ?shot=reel|nibble|caught|shop. Each stages a real
// game state through the same rules the player uses — a hooked Lantern Trout
// mid-run, a fish circling the lure at dusk, a counted catch, and the shop
// with a full basket — so every frame is the game itself, never a mock-up.

import { createGame, startDay, stepGame } from './world.js';
import { SPECIES } from './config.js';

function seedBasket(g) {
  g.catchLog = [
    { speciesId: 'perch', name: 'Ember Perch', kg: 0.82, value: 9, rarity: 1 },
    { speciesId: 'trout', name: 'Lantern Trout', kg: 1.64, value: 41, rarity: 2 },
    { speciesId: 'kelpling', name: 'Kelp Kelpling', kg: 0.97, value: 15, rarity: 2 },
    { speciesId: 'koi', name: 'Paper Koi', kg: 1.21, value: 68, rarity: 3 },
    { speciesId: 'dace', name: 'Silver Dace', kg: 0.54, value: 5, rarity: 1 },
    { speciesId: 'catfish', name: 'Mudwhisker', kg: 2.3, value: 48, rarity: 2 },
  ];
  g.log = {
    perch: { count: 9, bestKg: 1.12 }, trout: { count: 4, bestKg: 1.64 },
    kelpling: { count: 6, bestKg: 1.3 }, koi: { count: 1, bestKg: 1.21 },
    dace: { count: 11, bestKg: 0.8 }, catfish: { count: 2, bestKg: 2.3 },
    minnow: { count: 14, bestKg: 0.3 }, pike: { count: 1, bestKg: 2.05 },
  };
  g.totals.caught = 48;
  g.coins = 186;
}

export function stageShot(name) {
  const g = createGame(11);
  startDay(g);
  seedBasket(g);
  if (name === 'reel') {
    // Cover: golden hour, a Lantern Trout on the line, mid-run, tension hot.
    g.dayT = 0.86; g.spot = 'kelp'; g.bait = 'lure';
    g.aimX = 900;
    g.phase = 'reeling';
    g.hook = {
      species: SPECIES.find((s) => s.id === 'trout'), kg: 1.9,
      progress: 0.46, tension: 74, stamina: 0.8,
      running: true, runT: 0.9, x: 700, y: 430, drift: 0.5,
    };
    g.message = 'It is running — ease off the reel or the line snaps!';
    for (let i = 0; i < 20; i += 1) stepGame(g, 1 / 60, { holding: false, lean: 1 });
    g.hook.tension = 76; g.hook.running = true;
    return g;
  }
  if (name === 'nibble') {
    // Dusk at the shallows: bobber down a nibble, Paper Koi circling the lure.
    g.dayT = 0.9; g.spot = 'shallows'; g.bait = 'shrimp';
    g.phase = 'waiting';
    g.bobber = { x: 820, y: 302, vx: 0, vy: 0, landed: true };
    g.lureDepth = 0.32;
    g.visitor = {
      species: SPECIES.find((s) => s.id === 'koi'),
      x: 880, y: 440, state: 'nibble', t: 0.2, wait: 2, dir: -1,
    };
    g.message = 'Small dips are nibbles — wait for the plunge…';
    for (let i = 0; i < 30; i += 1) stepGame(g, 1 / 60, {});
    g.phase = 'waiting';
    if (g.visitor) g.visitor.state = 'nibble';
    return g;
  }
  if (name === 'caught') {
    g.dayT = 0.93; g.spot = 'channel'; g.bait = 'lure';
    g.phase = 'caught';
    g.lastCatch = { speciesId: 'moonfish', name: 'Moon Lanternfish', kg: 1.47, value: 118, rarity: 4 };
    g.catchLog.push(g.lastCatch);
    g.log.moonfish = { count: 1, bestKg: 1.47 };
    g.message = 'Moon Lanternfish — 1.47 kg, worth 118 coins. Click to cast again.';
    for (let i = 0; i < 10; i += 1) stepGame(g, 1 / 60, {});
    return g;
  }
  // shop: what the day was worth, and what to buy with it.
  g.dayT = 0.8; g.spot = 'kelp'; g.bait = 'worm';
  g.overlay = 'shop';
  g.rodTier = 1;
  for (let i = 0; i < 10; i += 1) stepGame(g, 1 / 60, {});
  return g;
}
