// Lantern Tide entry point: keyboard and mouse in, simulation stepped at a
// fixed rate, canvas drawn every frame. ?shot=<scene> stages a screenshot.

import { createGame, startDay, beginCharge, releaseCast, pressHook, dismissCatch, stepGame, sellBasket, buy } from './world.js';
import { drawGame, shopRows } from './render.js';
import { ensureAudio, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let g = shot ? stageShot(shot) : createGame(Number(params.get('seed') || 1));
const keys = new Set();
let holding = false;
let lastPhase = g.phase;
let reelTickT = 0;

function press() {
  ensureAudio();
  if (g.screen === 'title') { startDay(g); sfx.click(); return; }
  if (g.screen === 'summary') { nextDay(); return; }
  if (g.overlay) { g.overlay = null; sfx.click(); return; }
  if (g.phase === 'aim') beginCharge(g);
  else if (g.phase === 'waiting' || g.phase === 'bite') {
    const result = pressHook(g);
    if (result === 'hooked') sfx.hook();
    else if (result === 'spooked') sfx.splash();
  } else if (g.phase === 'caught') { dismissCatch(g); sfx.click(); }
  holding = true;
}
function release() {
  if (g.phase === 'charging') { releaseCast(g); sfx.cast(); }
  holding = false;
}
function nextDay() {
  sellBasket(g);
  g.day += 1;
  g.baitCount.worm += 6;
  startDay(g);
  sfx.coin();
}

canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
window.addEventListener('pointerup', release);
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  ensureAudio();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    if (g.screen !== 'play' || g.phase !== 'reeling') press();
    else holding = true;
  }
  if (g.screen !== 'play') return;
  if (k === '1') g.spot = 'shallows';
  if (k === '2') g.spot = 'kelp';
  if (k === '3') g.spot = 'channel';
  if (k === 'q') g.bait = 'worm';
  if (k === 'w') g.bait = 'shrimp';
  if (k === 'e') g.bait = 'lure';
  if (k === 'l') g.overlay = g.overlay === 'log' ? null : 'log';
  if (k === 's') g.overlay = g.overlay === 'shop' ? null : 'shop';
  if (k === 'escape') g.overlay = null;
  if (g.overlay === 'shop') {
    const row = shopRows(g).find((r) => r.key.toLowerCase() === k);
    if (row) {
      const ok = row.action === 'sell' ? sellBasket(g) > 0 : buy(g, row.action);
      if (ok) sfx.coin(); else sfx.click();
    }
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ') release();
});

function frameSounds(dt) {
  if (g.phase !== lastPhase) {
    if (g.phase === 'bite') sfx.bite();
    if (g.phase === 'waiting') sfx.splash();
    if (g.phase === 'caught' && g.lastCatch) sfx.caught(g.lastCatch.rarity);
    if (g.phase === 'aim' && lastPhase === 'reeling') sfx.snap();
    lastPhase = g.phase;
  }
  if (g.visitor && g.visitor.state === 'nibble' && Math.random() < dt * 3) sfx.nibble();
  if (g.phase === 'reeling' && holding) {
    reelTickT -= dt;
    if (reelTickT <= 0) { sfx.reelTick(); reelTickT = 0.09; }
  }
  if (g.hook && g.hook.running && Math.random() < dt * 0.8) sfx.run();
}

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    const lean = (keys.has('d') || keys.has('arrowright') ? 1 : 0)
      - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    if (!shot) stepGame(g, STEP, { holding, lean });
    else g.time += STEP; // staged scenes breathe but do not advance
    acc -= STEP;
  }
  frameSounds(STEP);
  drawGame(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
