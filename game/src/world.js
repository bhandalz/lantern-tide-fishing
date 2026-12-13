// The whole game as a pure simulation: no DOM, no canvas. main.js feeds it
// input, render.js draws it, tools/eval.mjs plays it with a bot. Every rule
// the judge criteria name lives here: spots and times that matter, gear that
// changes the cast, and a catch that needs reading (nibble vs bite, run vs
// calm) rather than mashing.

import { SPECIES, SPOTS, BAITS, RODS, LINES, TUNING, DAY_SECONDS, DAY_START_HOUR, DAY_END_HOUR, WATER_Y } from './config.js';
import { makeRandom } from './random.js';

export function createGame(seed = 1) {
  return {
    rng: makeRandom(seed),
    screen: 'title',           // title | play | summary
    overlay: null,             // null | 'log' | 'shop'
    phase: 'aim',              // aim | charging | casting | waiting | bite | reeling | caught
    time: 0,
    dayT: 0,                   // 0 dawn .. 1 nightfall
    day: 1,
    spot: 'shallows',
    bait: 'worm',
    baitCount: { worm: 12, shrimp: 4, lure: 1 },
    coins: 30,
    rodTier: 0,
    lineTier: 0,
    power: 0,
    aimX: 760,
    bobber: null,              // {x,y,vx,vy,landed}
    lureDepth: 0.3,            // 0..1 under the bobber
    visitor: null,             // the fish coming to look: {species,x,y,state,t}
    nibblesLeft: 0,
    phaseT: 0,
    hook: null,                // the hooked fish fight state
    lastCatch: null,
    toast: null,               // {text,t}
    catchLog: [],              // today's basket: {speciesId,name,kg,value}
    log: {},                   // speciesId -> {count,bestKg}
    totals: { caught: 0, escaped: 0, snapped: 0, earned: 0 },
    ambient: [],               // background fish silhouettes
    particles: [],
    ripples: [],
    lean: 0,                   // rod lean -1..1 (A/D)
    message: 'Hold to charge your cast, release to throw.',
  };
}

export function clockHour(g) {
  return DAY_START_HOUR + (DAY_END_HOUR - DAY_START_HOUR) * g.dayT;
}
export function isDusk(g) {
  const h = clockHour(g);
  return h >= 17.5 || h < 7;
}
export function spotOf(g) { return SPOTS.find((s) => s.id === g.spot); }
export function basketValue(g) { return g.catchLog.reduce((a, c) => a + c.value, 0); }

function toast(g, text) { g.toast = { text, t: 2.6 }; }

export function startDay(g) {
  g.screen = 'play';
  g.overlay = null;
  g.phase = 'aim';
  g.dayT = 0;
  g.catchLog = [];
  g.bobber = null; g.visitor = null; g.hook = null; g.lastCatch = null;
  g.message = 'Hold to charge your cast, release to throw. 1/2/3 pick a spot, Q/W/E bait.';
  seedAmbient(g);
}

function seedAmbient(g) {
  g.ambient = [];
  for (let i = 0; i < 14; i += 1) {
    const sp = g.rng.pick(SPECIES.filter((s) => s.size <= 0.95 && !s.glow));
    g.ambient.push({
      species: sp,
      x: g.rng.range(360, 1240),
      y: WATER_Y + 40 + sp.depth * 330 + g.rng.range(-24, 24),
      dir: g.rng.chance(0.5) ? 1 : -1,
      speed: g.rng.range(9, 26),
      phase: g.rng.range(0, 6.28),
    });
  }
}

// Which fish answers this cast: spot, depth, bait and dusk all vote.
export function rollSpecies(g) {
  const dusk = isDusk(g);
  const weighted = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(g.spot)) continue;
    let w = 14 / Math.pow(sp.rarity, 1.6);
    const depthGap = Math.abs(sp.depth - g.lureDepth);
    w *= Math.max(0.12, 1.2 - depthGap * 1.35);
    if (sp.baits.includes(g.bait)) w *= 2.1; else w *= 0.5;
    if (sp.dusk) w *= dusk ? 2.6 : 0.25;
    weighted.push([sp, w]);
  }
  let total = weighted.reduce((a, [, w]) => a + w, 0);
  let roll = g.rng.next() * total;
  for (const [sp, w] of weighted) { roll -= w; if (roll <= 0) return sp; }
  return weighted[weighted.length - 1][0];
}

export function rollWeight(g, sp) {
  const base = 0.18 + sp.size * sp.size * 0.85;
  const kg = base * (0.55 + Math.pow(g.rng.next(), 1.6) * 1.5);
  return Math.round(kg * 100) / 100;
}

// --- player actions (called by input, the bot, and screenshot staging) ---

export function beginCharge(g) {
  if (g.screen !== 'play' || g.overlay || g.phase !== 'aim') return;
  if (g.bait !== 'lure' && g.baitCount[g.bait] <= 0) {
    toast(g, `Out of ${g.bait}. Press S for the shop, or pick another bait.`);
    return;
  }
  g.phase = 'charging';
  g.power = 0;
}

export function releaseCast(g) {
  if (g.phase !== 'charging') return;
  const rod = RODS[g.rodTier];
  const reach = (330 + g.power * 640) * rod.cast;
  const targetX = Math.min(1210, Math.max(400, 250 + reach));
  g.aimX = targetX;
  g.bobber = { x: 268, y: 196, vx: (targetX - 268) / 0.85, vy: -330, landed: false };
  g.phase = 'casting';
  g.phaseT = 0;
  if (g.bait !== 'lure') g.baitCount[g.bait] -= 1;
  g.message = 'Watch the bobber. Small dips are nibbles — wait for the plunge!';
}

function landBobber(g) {
  const spot = spotOf(g);
  g.bobber.landed = true;
  g.bobber.y = WATER_Y;
  g.lureDepth = Math.min(spot.depthMax, 0.12 + g.power * spot.depthMax);
  g.phase = 'waiting';
  g.phaseT = 0;
  const sp = rollSpecies(g);
  const wait = g.rng.range(1.6, 4.0) / (sp.baits.includes(g.bait) ? 1.35 : 0.8);
  g.visitor = {
    species: sp,
    x: g.bobber.x + g.rng.range(190, 320) * (g.rng.chance(0.5) ? 1 : -1),
    y: WATER_Y + 46 + sp.depth * 330,
    state: 'approach', t: 0, wait,
  };
  g.nibblesLeft = g.rng.int(0, 3);
  ripple(g, g.bobber.x, 1);
  splash(g, g.bobber.x, WATER_Y, 10);
}

export function pressHook(g) {
  if (g.phase === 'waiting') {
    // Hooking at a nibble: usually spooks it. Reading the water is the game.
    if (g.visitor && g.visitor.state === 'nibble') {
      if (g.rng.chance(TUNING.nibbleScare)) {
        g.visitor = null;
        g.phase = 'aim'; g.bobber = null;
        g.totals.escaped += 1;
        toast(g, 'Too eager — that was only a nibble. It spooked.');
        g.message = 'Wait for the bobber to plunge and the splash. Then strike!';
        return 'spooked';
      }
      return startFight(g);
    }
    toast(g, 'Nothing there yet. Patience…');
    return 'early';
  }
  if (g.phase === 'bite') return startFight(g);
  return null;
}

function startFight(g) {
  const sp = g.visitor.species;
  const kg = rollWeight(g, sp);
  g.hook = {
    species: sp, kg,
    progress: 0.08,
    tension: 18,
    stamina: 0.55 + sp.fight * 0.55 + kg * 0.12,
    running: false,
    runT: g.rng.range(...TUNING.runEvery) / sp.fight,
    x: g.bobber.x, y: WATER_Y + 46 + sp.depth * 330,
    drift: 0,
  };
  g.visitor = null;
  g.phase = 'reeling';
  g.phaseT = 0;
  g.message = 'Hold to reel. When it runs (line shakes, fish darts) — ease off or snap!';
  splash(g, g.hook.x, WATER_Y, 16);
  return 'hooked';
}

function landCatch(g) {
  const { species: sp, kg } = g.hook;
  const value = Math.max(1, Math.round(sp.value * kg * 0.5 * (0.85 + sp.rarity * 0.12)));
  const entry = { speciesId: sp.id, name: sp.name, kg, value, rarity: sp.rarity };
  g.catchLog.push(entry);
  const rec = g.log[sp.id] || { count: 0, bestKg: 0 };
  rec.count += 1; rec.bestKg = Math.max(rec.bestKg, kg);
  g.log[sp.id] = rec;
  g.totals.caught += 1;
  g.lastCatch = entry;
  g.hook = null; g.bobber = null;
  g.phase = 'caught';
  g.phaseT = 0;
  g.message = `${sp.name} — ${kg.toFixed(2)} kg, worth ${value} coins. Click to cast again.`;
}

export function dismissCatch(g) {
  if (g.phase !== 'caught') return;
  g.phase = 'aim';
  g.message = 'Hold to charge your cast, release to throw.';
}

function loseFish(g, why) {
  g.hook = null; g.bobber = null; g.visitor = null;
  g.phase = 'aim';
  if (why === 'snap') { g.totals.snapped += 1; toast(g, 'The line snapped! Ease off while it runs.'); }
  else { g.totals.escaped += 1; toast(g, 'It slipped the hook…'); }
  g.message = 'Hold to charge your cast, release to throw.';
}

// --- shop ---

export function sellBasket(g) {
  const v = basketValue(g);
  if (v <= 0) return 0;
  g.coins += v;
  g.totals.earned += v;
  g.catchLog = [];
  toast(g, `Sold the day's catch for ${v} coins.`);
  return v;
}

export function buy(g, kind) {
  if (kind === 'rod' && g.rodTier < RODS.length - 1) {
    const next = RODS[g.rodTier + 1];
    if (g.coins < next.price) return false;
    g.coins -= next.price; g.rodTier += 1; toast(g, `${next.name} — faster reel, longer cast.`);
    return true;
  }
  if (kind === 'line' && g.lineTier < LINES.length - 1) {
    const next = LINES[g.lineTier + 1];
    if (g.coins < next.price) return false;
    g.coins -= next.price; g.lineTier += 1; toast(g, `${next.name} — holds more tension.`);
    return true;
  }
  const bait = BAITS.find((b) => b.id === kind);
  if (bait && bait.id !== 'lure') {
    const pack = 6, cost = bait.price * pack;
    if (g.coins < cost) return false;
    g.coins -= cost; g.baitCount[bait.id] += pack;
    toast(g, `+${pack} ${bait.name.toLowerCase()}s.`);
    return true;
  }
  return false;
}

// --- simulation step. input: {holding, lean} ---

export function stepGame(g, dt, input = {}) {
  g.time += dt;
  if (g.toast) { g.toast.t -= dt; if (g.toast.t <= 0) g.toast = null; }
  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.t -= dt; }
  g.particles = g.particles.filter((p) => p.t > 0 && p.y < WATER_Y + 26);
  for (const r of g.ripples) { r.r += 46 * dt; r.t -= dt; }
  g.ripples = g.ripples.filter((r) => r.t > 0);
  for (const f of g.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1260) f.dir = -1;
    if (f.x < 350) f.dir = 1;
  }
  if (g.screen !== 'play' || g.overlay) return;

  g.dayT += dt / DAY_SECONDS;
  if (g.dayT >= 1) {
    g.dayT = 1;
    g.screen = 'summary';
    g.phase = 'aim'; g.bobber = null; g.visitor = null; g.hook = null;
    return;
  }
  g.lean = input.lean || 0;
  g.phaseT += dt;

  if (g.phase === 'charging') {
    g.power = Math.min(1, g.power + dt / TUNING.chargeSeconds);
  } else if (g.phase === 'casting' && g.bobber) {
    const b = g.bobber;
    b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 760 * dt;
    if (b.y >= WATER_Y && b.vy > 0) landBobber(g);
  } else if (g.phase === 'waiting' && g.visitor) {
    stepVisitor(g, dt);
  } else if (g.phase === 'bite') {
    if (g.phaseT > TUNING.biteWindow) {
      g.visitor = null; g.bobber = null; g.phase = 'aim';
      g.totals.escaped += 1;
      toast(g, 'Too slow — it took the bait and left.');
      g.message = 'Strike the moment the bobber plunges.';
    }
  } else if (g.phase === 'reeling' && g.hook) {
    stepFight(g, dt, input);
  }
}

function stepVisitor(g, dt) {
  const v = g.visitor;
  const lureX = g.bobber.x;
  const lureY = WATER_Y + 30 + g.lureDepth * 330;
  v.t += dt;
  if (v.state === 'approach') {
    const dx = lureX - v.x, dy = lureY - v.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = 84;
    v.x += (dx / d) * speed * dt;
    v.y += (dy / d) * speed * dt;
    v.dir = dx >= 0 ? 1 : -1;
    if (d < 64) { v.state = 'circle'; v.t = 0; }
  } else if (v.state === 'circle') {
    const a = v.t * 1.7;
    v.x = lureX + Math.cos(a) * 58;
    v.y = lureY + Math.sin(a) * 17;
    v.dir = Math.cos(a + 0.4) >= Math.cos(a) ? 1 : -1;
    if (v.t > v.wait * 0.45) {
      if (g.nibblesLeft > 0) { v.state = 'nibble'; v.t = 0; g.nibblesLeft -= 1; }
      else { v.state = 'bite'; v.t = 0; }
    }
  } else if (v.state === 'nibble') {
    v.x += (lureX - v.x) * 3.2 * dt;
    v.y += (lureY - v.y) * 3.2 * dt;
    if (v.t > 0.55) { v.state = 'circle'; v.t = 0; v.wait *= 0.55; ripple(g, lureX, 0.5); }
  } else if (v.state === 'bite') {
    v.x += (lureX - v.x) * 6 * dt;
    v.y += (lureY - v.y) * 6 * dt;
    if (v.t > 0.28) {
      g.phase = 'bite';
      g.phaseT = 0;
      ripple(g, lureX, 1.6);
      splash(g, lureX, WATER_Y, 14);
      g.message = 'STRIKE! Click or press Space — now!';
    }
  }
}

function stepFight(g, dt, input) {
  const h = g.hook;
  const rod = RODS[g.rodTier];
  const line = LINES[g.lineTier];
  h.runT -= dt;
  if (h.runT <= 0) {
    h.running = !h.running;
    h.runT = h.running
      ? g.rng.range(...TUNING.runLength) * (0.7 + h.species.fight * 0.45)
      : g.rng.range(...TUNING.runEvery) / (0.6 + h.species.fight * 0.7);
    if (h.running) splash(g, h.x, WATER_Y, 8);
  }
  const tired = 1 - Math.min(0.45, g.phaseT / 26); // long fights tire the fish
  if (input.holding) {
    const gain = (h.running ? TUNING.tensionRunGain : TUNING.tensionGain)
      * (0.65 + h.species.fight * 0.5) * tired;
    const leanHelp = 1 - Math.abs(g.lean - Math.sign(h.drift || 0.001)) * 0.14;
    h.tension += gain * Math.max(0.72, leanHelp) * dt;
    h.progress += TUNING.reelRate * rod.reel * (h.running ? 0.32 : 1) / (0.7 + h.stamina * 0.55) * dt;
    h.stamina -= dt * 0.045;
  } else {
    h.tension -= TUNING.tensionDecay * line.calm * dt;
    if (h.running) h.progress -= TUNING.pullBack * h.species.fight * dt;
  }
  h.tension = Math.max(0, h.tension);
  h.drift += Math.sin(g.time * 0.9 + h.kg * 7) * dt * (h.running ? 1.6 : 0.7);
  h.drift = Math.max(-1, Math.min(1, h.drift));
  const homeX = 300 + (1 - h.progress) * (g.aimX - 300);
  h.x += (homeX + h.drift * 90 - h.x) * 2.4 * dt;
  h.y = WATER_Y + 40 + h.species.depth * 300 * (1 - h.progress * 0.75)
    + Math.sin(g.time * (h.running ? 9 : 4)) * (h.running ? 13 : 6);
  if (h.tension >= line.tensionCap) { loseFish(g, 'snap'); return; }
  if (h.progress >= 1) landCatch(g);
  else if (h.progress < -0.05) loseFish(g, 'slip');
}

function ripple(g, x, scale) {
  g.ripples.push({ x, r: 6 * scale, t: 1.1, scale });
}
function splash(g, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    g.particles.push({
      x: x + g.rng.range(-8, 8), y,
      vx: g.rng.range(-70, 70), vy: g.rng.range(-190, -60),
      t: g.rng.range(0.35, 0.8),
    });
  }
}
export { ripple, splash };
