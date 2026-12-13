// Canvas 2D rendering: a dusk that deepens as the day clock runs, a pier, a
// lantern, and the water opened like an aquarium so the fish, the line and
// the fight all read in one frame.

import { W, H, WATER_Y, SPECIES, SPOTS, BAITS, RODS, LINES } from './config.js';
import { clockHour, basketValue, isDusk } from './world.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(',')})`;
}
// Sky keyframes by hour: dawn, noon, golden, dusk, night.
const SKY = [
  [6, [255, 183, 140], [255, 226, 190]],
  [9, [110, 180, 230], [205, 238, 250]],
  [15, [96, 168, 224], [198, 232, 246]],
  [18, [240, 140, 90], [255, 205, 150]],
  [19.2, [92, 70, 130], [230, 130, 110]],
  [20, [24, 32, 66], [70, 70, 120]],
];
function skyColors(hour) {
  for (let i = 0; i < SKY.length - 1; i += 1) {
    const [h1, top1, bot1] = SKY[i];
    const [h2, top2, bot2] = SKY[i + 1];
    if (hour >= h1 && hour <= h2) {
      const t = (hour - h1) / (h2 - h1);
      return [mix(top1, top2, t), mix(bot1, bot2, t)];
    }
  }
  return [mix(SKY[5][1], SKY[5][1], 0), mix(SKY[5][2], SKY[5][2], 0)];
}

export function drawGame(ctx, g) {
  const hour = clockHour(g);
  drawSky(ctx, g, hour);
  drawWater(ctx, g, hour);
  drawAmbientFish(ctx, g);
  drawPierAndAngler(ctx, g);
  drawLineAndBobber(ctx, g);
  if (g.visitor) drawFish(ctx, g.visitor.species, g.visitor.x, g.visitor.y, g.visitor.dir || 1, g.time, 1);
  if (g.hook) drawFish(ctx, g.hook.species, g.hook.x, g.hook.y, -1, g.time * 2.2, 1.15);
  drawParticles(ctx, g);
  drawHud(ctx, g, hour);
  if (g.phase === 'caught' && g.lastCatch) drawCatchCard(ctx, g);
  if (g.overlay === 'log') drawLog(ctx, g);
  if (g.overlay === 'shop') drawShop(ctx, g);
  if (g.screen === 'title') drawTitle(ctx, g);
  if (g.screen === 'summary') drawSummary(ctx, g);
}

function drawSky(ctx, g, hour) {
  const [top, bottom] = skyColors(hour);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, top); grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);
  // Sun arcs; moon takes over late.
  const dayFrac = (hour - 6) / 14;
  const sunX = 140 + dayFrac * 1000;
  const sunY = WATER_Y - 30 - Math.sin(Math.min(1, dayFrac) * Math.PI) * 205;
  if (hour < 19.4) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
    glow.addColorStop(0, 'rgba(255,236,180,0.95)');
    glow.addColorStop(0.25, 'rgba(255,205,120,0.45)');
    glow.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, 6.29); ctx.fill();
  } else {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath(); ctx.arc(1080, 82, 24, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(24,32,66,0.9)';
    ctx.beginPath(); ctx.arc(1092, 74, 21, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 173) % W, y = (i * 97) % 210;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // Clouds drift.
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  for (let i = 0; i < 6; i += 1) {
    const x = ((i * 260 + g.time * (4 + i)) % (W + 260)) - 130;
    const y = 42 + i * 26;
    ellipse(ctx, x, y, 74, 17); ellipse(ctx, x + 44, y + 6, 52, 13); ellipse(ctx, x - 48, y + 7, 46, 12);
  }
  // Far hills and the lighthouse.
  ctx.fillStyle = hour > 18 ? 'rgba(52,48,92,0.85)' : 'rgba(84,120,140,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, WATER_Y - 16 - Math.abs(Math.sin(x * 0.004 + 1.2)) * 42);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  const lx = 1178;
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.moveTo(lx - 13, WATER_Y - 58); ctx.lineTo(lx + 13, WATER_Y - 58);
  ctx.lineTo(lx + 8, WATER_Y - 138); ctx.lineTo(lx - 8, WATER_Y - 138); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c24a3a';
  ctx.fillRect(lx - 11, WATER_Y - 104, 22, 15);
  ctx.fillRect(lx - 10, WATER_Y - 148, 20, 12);
  if (hour > 17.4) {
    const a = Math.sin(g.time * 0.35) * 0.5;
    ctx.save();
    ctx.translate(lx, WATER_Y - 142); ctx.rotate(a);
    const beam = ctx.createLinearGradient(0, 0, -420, 0);
    beam.addColorStop(0, 'rgba(255,240,180,0.5)');
    beam.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-420, -34); ctx.lineTo(-420, 34); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Birds.
  ctx.strokeStyle = 'rgba(40,50,70,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 310 + g.time * 22) % (W + 120)) - 60;
    const y = 66 + i * 19 + Math.sin(g.time * 2 + i) * 5;
    const flap = Math.sin(g.time * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y + flap); ctx.quadraticCurveTo(x, y - 5, x + 1, y);
    ctx.quadraticCurveTo(x + 3, y - 5, x + 13, y + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, g, hour) {
  const dusk = isDusk(g);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, dusk ? '#1d4e63' : '#2e86a8');
  grad.addColorStop(0.45, dusk ? '#123a52' : '#1d6488');
  grad.addColorStop(1, '#0a2438');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Light rays.
  ctx.save();
  ctx.globalAlpha = dusk ? 0.07 : 0.13;
  ctx.fillStyle = '#fff7d6';
  for (let i = 0; i < 7; i += 1) {
    const x = 380 + i * 135 + Math.sin(g.time * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 42, WATER_Y);
    ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Surface sparkle line.
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.045 + g.time * 2.4) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Kelp, rocks, sand.
  ctx.fillStyle = '#0e2c3e';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 90) ctx.lineTo(x, H - 16 - Math.abs(Math.sin(x * 0.01)) * 22);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  const kelpCount = g.spot === 'kelp' ? 26 : g.spot === 'channel' ? 8 : 13;
  for (let i = 0; i < kelpCount; i += 1) {
    const x = 350 + ((i * 197) % 900);
    const hgt = 90 + ((i * 67) % 150);
    ctx.strokeStyle = i % 3 ? 'rgba(46,140,90,0.75)' : 'rgba(70,170,105,0.8)';
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, H - 14);
    ctx.quadraticCurveTo(x + Math.sin(g.time * 0.9 + i) * 16, H - hgt * 0.6,
      x + Math.sin(g.time * 0.7 + i * 1.7) * 26, H - hgt);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(90,110,125,0.9)';
  for (let i = 0; i < 9; i += 1) {
    const x = 380 + ((i * 263) % 850);
    ellipse(ctx, x, H - 22 - (i % 3) * 7, 34 + (i % 4) * 12, 15);
  }
  // Bubbles.
  ctx.strokeStyle = 'rgba(220,245,255,0.5)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i += 1) {
    const x = 360 + ((i * 149) % 880);
    const y = H - ((g.time * (14 + (i % 5) * 5) + i * 83) % 380);
    ctx.beginPath(); ctx.arc(x + Math.sin(g.time * 2 + i) * 4, y, 2 + (i % 3), 0, 6.29); ctx.stroke();
  }
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.t * 0.55)})`;
    ctx.lineWidth = 2;
    ellipseStroke(ctx, r.x, WATER_Y + 3, r.r, r.r * 0.24);
    ellipseStroke(ctx, r.x, WATER_Y + 3, r.r * 0.62, r.r * 0.15);
  }
}

function drawAmbientFish(ctx, g) {
  for (const f of g.ambient) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawFish(ctx, f.species, f.x, f.y + Math.sin(g.time * 1.6 + f.phase) * 7, f.dir, g.time + f.phase, 0.58);
    ctx.restore();
  }
}

// One fish, drawn from its species: body, stripes, fins, whiskers, glow.
export function drawFish(ctx, sp, x, y, dir, t, scale = 1) {
  const len = (sp.long ? 118 : 88) * sp.size * scale;
  const hgt = len * (sp.long ? 0.24 : 0.42);
  const wig = Math.sin(t * 7) * 0.14;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(wig * 0.35);
  if (sp.glow) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    glow.addColorStop(0, 'rgba(255,215,110,0.5)');
    glow.addColorStop(1, 'rgba(255,215,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }
  // Tail.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.72, -hgt * (0.75 + wig), -len * 0.66, -hgt * 0.1);
  ctx.quadraticCurveTo(-len * 0.72, hgt * (0.75 - wig), -len * 0.42, 0);
  ctx.fill();
  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bodyGrad.addColorStop(0, sp.body);
  bodyGrad.addColorStop(1, sp.fin);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.62, len * 0.34, -hgt * 0.3);
  ctx.quadraticCurveTo(len * 0.55, 0, len * 0.34, hgt * 0.3);
  ctx.quadraticCurveTo(-len * 0.1, hgt * 0.62, -len * 0.48, 0);
  ctx.fill();
  // Stripes clipped to the body.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = sp.stripe;
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 4; i += 1) {
    const sx = -len * 0.3 + i * len * 0.19;
    ctx.beginPath();
    ctx.ellipse(sx, 0, len * 0.045, hgt * 0.62, 0.25, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // Dorsal + pectoral fins.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.06, -hgt * 0.95, len * 0.24, -hgt * 0.38);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.12, hgt * 0.18);
  ctx.quadraticCurveTo(len * 0.02, hgt * 0.72, -len * 0.14, hgt * 0.55);
  ctx.closePath(); ctx.fill();
  if (sp.whiskers) {
    ctx.strokeStyle = sp.stripe; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, s * hgt * 0.1);
      ctx.quadraticCurveTo(len * 0.72, s * hgt * 0.42, len * 0.6, s * hgt * 0.85);
      ctx.stroke();
    }
  }
  // Eye and mouth.
  ctx.fillStyle = '#12222e';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.12, Math.max(2.4, len * 0.035), 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.16, Math.max(1, len * 0.013), 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(18,34,46,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.44, hgt * 0.08, len * 0.07, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

function drawPierAndAngler(ctx, g) {
  // Pier deck and posts.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, WATER_Y - 6, 330, 16);
  ctx.fillStyle = '#7d5836';
  for (let x = 4; x < 330; x += 42) ctx.fillRect(x, WATER_Y - 6, 36, 5);
  ctx.fillStyle = '#54391f';
  for (const x of [26, 120, 214, 302]) ctx.fillRect(x, WATER_Y + 8, 15, 210);
  ctx.fillStyle = 'rgba(20,40,55,0.35)';
  for (const x of [26, 120, 214, 302]) ctx.fillRect(x, WATER_Y + 8, 15, 60);
  // Bucket with today's catch, tackle box.
  ctx.fillStyle = '#3a6ea8';
  ctx.beginPath(); ctx.moveTo(96, WATER_Y - 34); ctx.lineTo(138, WATER_Y - 34);
  ctx.lineTo(132, WATER_Y - 6); ctx.lineTo(102, WATER_Y - 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c5684'; ctx.fillRect(94, WATER_Y - 38, 46, 7);
  if (g.catchLog.length) {
    const sp = SPECIES.find((s) => s.id === g.catchLog[g.catchLog.length - 1].speciesId);
    if (sp) drawFish(ctx, sp, 117, WATER_Y - 42, 1, g.time, 0.42);
  }
  ctx.fillStyle = '#a83a32'; ctx.fillRect(150, WATER_Y - 30, 52, 24);
  ctx.fillStyle = '#7d2a24'; ctx.fillRect(150, WATER_Y - 34, 52, 7);
  // Lantern post: the game's namesake, lit as dusk falls.
  const lx = 52;
  ctx.fillStyle = '#3d2c1c'; ctx.fillRect(lx - 4, WATER_Y - 148, 8, 142);
  ctx.fillRect(lx - 4, WATER_Y - 148, 34, 7);
  const lit = isDusk(g) || clockHour(g) > 16.5;
  if (lit) {
    const glow = ctx.createRadialGradient(lx + 26, WATER_Y - 122, 3, lx + 26, WATER_Y - 122, 120);
    glow.addColorStop(0, 'rgba(255,205,110,0.75)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 100, WATER_Y - 250, 260, 260);
  }
  ctx.fillStyle = lit ? '#ffd76e' : '#c8c2ae';
  ctx.fillRect(lx + 17, WATER_Y - 134, 18, 24);
  ctx.strokeStyle = '#3d2c1c'; ctx.lineWidth = 3;
  ctx.strokeRect(lx + 17, WATER_Y - 134, 18, 24);
  ctx.beginPath(); ctx.moveTo(lx + 26, WATER_Y - 141); ctx.lineTo(lx + 26, WATER_Y - 134); ctx.stroke();

  // The angler: seated silhouette, rod bending with the fight.
  const ax = 232, ay = WATER_Y - 6;
  const tension = g.hook ? g.hook.tension / LINES[g.lineTier].tensionCap : 0;
  const bend = g.phase === 'charging' ? -g.power * 26 : tension * 46 + (g.phase === 'reeling' ? 12 : 0);
  ctx.strokeStyle = '#26313d'; ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 6, ay - 8); ctx.stroke(); // torso
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 10); ctx.lineTo(ax + 40, ay - 12); ctx.lineTo(ax + 44, ay + 26); ctx.stroke(); // leg
  ctx.beginPath(); ctx.moveTo(ax + 2, ay - 10); ctx.lineTo(ax + 30, ay - 4); ctx.lineTo(ax + 30, ay + 30); ctx.stroke();
  // Coat.
  ctx.fillStyle = '#c2543a';
  ctx.beginPath();
  ctx.moveTo(ax - 14, ay - 64); ctx.quadraticCurveTo(ax + 16, ay - 70, ax + 18, ay - 40);
  ctx.lineTo(ax + 14, ay - 6); ctx.lineTo(ax - 12, ay - 6); ctx.closePath(); ctx.fill();
  // Head + hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(ax + 3, ay - 78, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8a13a';
  ellipse(ctx, ax + 3, ay - 88, 24, 6);
  ctx.beginPath(); ctx.arc(ax + 3, ay - 88, 13, Math.PI, 6.29); ctx.fill();
  // Arm to the rod grip.
  const gripX = ax + 34, gripY = ay - 52;
  ctx.strokeStyle = '#a8462f'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 10, ay - 56); ctx.lineTo(gripX, gripY); ctx.stroke();
  // Rod: a curve whose tip the line hangs from. Lean shifts it.
  const leanX = (g.lean || 0) * 26;
  const tipX = gripX + 128 + leanX - bend * 0.55;
  const tipY = gripY - 96 + bend;
  ctx.strokeStyle = g.rodTier === 2 ? '#8a5aa8' : '#4a3520';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 12);
  ctx.quadraticCurveTo(gripX + 78 + leanX * 0.4, gripY - 74 + bend * 0.35, tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath(); ctx.arc(gripX + 4, gripY + 9, 8, 0, 6.29); ctx.fill();
  g._rodTip = { x: tipX, y: tipY };
}

function drawLineAndBobber(ctx, g) {
  const tip = g._rodTip || { x: 390, y: 160 };
  let end = null;
  if (g.phase === 'aim' || g.phase === 'charging') {
    const sway = Math.sin(g.time * 1.8) * 7;
    end = { x: tip.x + 14 + sway, y: tip.y + 74 };
    if (g.phase === 'charging') {
      // Aim arc preview.
      ctx.save();
      ctx.setLineDash([5, 9]);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      const reach = 330 + g.power * 640;
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(tip.x + reach * 0.45, tip.y - 130, Math.min(1210, 250 + reach), WATER_Y);
      ctx.stroke();
      ctx.restore();
    }
  } else if (g.bobber) {
    end = { x: g.bobber.x, y: g.bobber.y };
  } else if (g.hook) {
    end = { x: g.hook.x - 30, y: g.hook.y };
  }
  if (!end) return;
  const taut = g.phase === 'reeling';
  const shake = g.hook && g.hook.running ? Math.sin(g.time * 46) * 3.2 : 0;
  ctx.strokeStyle = taut && g.hook.tension > 72 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = taut ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = taut ? 6 : Math.max(18, Math.abs(end.x - tip.x) * 0.11);
  ctx.quadraticCurveTo((tip.x + end.x) / 2 + shake, Math.max(tip.y, end.y) + sag - 40, end.x + shake, end.y);
  ctx.stroke();
  if (g.bobber && g.bobber.landed) {
    const nibbling = g.visitor && g.visitor.state === 'nibble';
    const dip = g.phase === 'bite' ? 15 : nibbling ? Math.sin(g.time * 16) * 4 + 4 : Math.sin(g.time * 2.6) * 2.4;
    const bx = g.bobber.x, by = WATER_Y + dip;
    ctx.fillStyle = '#e8452c';
    ctx.beginPath(); ctx.arc(bx, by, 10, Math.PI, 6.29); ctx.fill();
    ctx.fillStyle = '#f7f3e8';
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#26313d'; ctx.fillRect(bx - 1.6, by - 22, 3.2, 13);
    ctx.fillStyle = '#ffd76e'; ctx.beginPath(); ctx.arc(bx, by - 24, 4, 0, 6.29); ctx.fill();
    // Lure below, on its own faint leader.
    const lureY = WATER_Y + 30 + g.lureDepth * 330;
    ctx.strokeStyle = 'rgba(240,248,255,0.4)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bx, by + 8); ctx.lineTo(bx, lureY); ctx.stroke();
    ctx.fillStyle = g.bait === 'lure' ? '#f2c14e' : g.bait === 'shrimp' ? '#f2a0a0' : '#c98a5a';
    ellipse(ctx, bx, lureY, 7, 4.5);
    if (g.phase === 'bite') {
      ctx.fillStyle = '#ffd76e';
      ctx.font = `900 54px ${FONT}`;
      ctx.textAlign = 'center';
      const pop = 1 + Math.sin(g.time * 18) * 0.12;
      ctx.save(); ctx.translate(bx, WATER_Y - 58); ctx.scale(pop, pop);
      ctx.fillText('!', 0, 0);
      ctx.restore();
      ctx.textAlign = 'left';
    }
  } else if (g.bobber) {
    ctx.fillStyle = '#e8452c';
    ctx.beginPath(); ctx.arc(g.bobber.x, g.bobber.y, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f7f3e8';
    ctx.beginPath(); ctx.arc(g.bobber.x, g.bobber.y + 3, 8, 0, Math.PI); ctx.fill();
  }
}

function drawParticles(ctx, g) {
  ctx.fillStyle = 'rgba(235,250,255,0.9)';
  for (const p of g.particles) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 6.29); ctx.fill();
  }
}

// --- HUD and panels ---

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(13,27,42,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,110,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#f4f1de', weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
}

function drawHud(ctx, g, hour) {
  panel(ctx, 18, 16, 430, 86);
  const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
  text(ctx, `Day ${g.day}   ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}${isDusk(g) ? '  · dusk bite!' : ''}`, 36, 46, 24, '#ffd76e', 800);
  // Day arc.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(36, 58, 250, 9, 5); ctx.fill();
  const grad = ctx.createLinearGradient(36, 0, 286, 0);
  grad.addColorStop(0, '#ffb37a'); grad.addColorStop(0.55, '#7ec8e8'); grad.addColorStop(1, '#5a4a8a');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(36, 58, 250 * Math.max(0.02, g.dayT), 9, 5); ctx.fill();
  text(ctx, `Caught ${g.catchLog.length}  ·  basket ${basketValue(g)}c  ·  coins ${g.coins}`, 36, 90, 19);

  panel(ctx, W - 448, 16, 430, 86);
  const spot = SPOTS.find((s) => s.id === g.spot);
  const bait = BAITS.find((b) => b.id === g.bait);
  text(ctx, `${spot.name}`, W - 430, 46, 23, '#ffd76e', 800);
  text(ctx, `Bait: ${bait.name}${g.bait === 'lure' ? '' : ` × ${g.baitCount[g.bait]}`}   ·   ${RODS[g.rodTier].name} · ${LINES[g.lineTier].name}`, W - 430, 74, 17);
  text(ctx, '1/2/3 spot · Q/W/E bait · L log · S shop', W - 430, 94, 15, '#b9d4e2');

  // Message bar.
  panel(ctx, 300, H - 58, 680, 42, 0.66);
  text(ctx, g.message, W / 2, H - 30, 19, '#f4f1de', 650, 'center');
  if (g.toast) {
    panel(ctx, 390, 118, 500, 44, 0.85);
    text(ctx, g.toast.text, W / 2, 147, 19, '#ffd76e', 750, 'center');
  }
  if (g.phase === 'charging') {
    panel(ctx, 470, 560, 340, 54, 0.8);
    text(ctx, 'CAST POWER', 640, 584, 15, '#b9d4e2', 800, 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.roundRect(492, 592, 296, 13, 7); ctx.fill();
    const pg = ctx.createLinearGradient(492, 0, 788, 0);
    pg.addColorStop(0, '#7ec8e8'); pg.addColorStop(0.7, '#ffd76e'); pg.addColorStop(1, '#e85d3a');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.roundRect(492, 592, 296 * g.power, 13, 7); ctx.fill();
  }
  if (g.phase === 'reeling' && g.hook) drawFightHud(ctx, g);
}

function drawFightHud(ctx, g) {
  const h = g.hook;
  const cap = LINES[g.lineTier].tensionCap;
  panel(ctx, 400, 116, 480, 104, 0.85);
  text(ctx, h.running ? `${h.species.name} is RUNNING — ease off!` : `Reeling in a ${h.species.name}…`,
    640, 146, 21, h.running ? '#ff9a7a' : '#ffd76e', 850, 'center');
  text(ctx, 'TENSION', 428, 172, 13, '#b9d4e2', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(428, 178, 424, 14, 7); ctx.fill();
  const frac = Math.min(1, h.tension / cap);
  ctx.fillStyle = frac > 0.78 ? '#e8452c' : frac > 0.52 ? '#f2a13a' : '#62c370';
  ctx.beginPath(); ctx.roundRect(428, 178, 424 * frac, 14, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
  const dangerX = 428 + 424 * 0.82;
  ctx.beginPath(); ctx.moveTo(dangerX, 176); ctx.lineTo(dangerX, 194); ctx.stroke();
  text(ctx, 'TO SHORE', 428, 210, 13, '#b9d4e2', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(512, 200, 340, 11, 6); ctx.fill();
  ctx.fillStyle = '#7ec8e8';
  ctx.beginPath(); ctx.roundRect(512, 200, 340 * Math.min(1, h.progress), 11, 6); ctx.fill();
}

function drawCatchCard(ctx, g) {
  const c = g.lastCatch;
  const sp = SPECIES.find((s) => s.id === c.speciesId);
  panel(ctx, 440, 150, 400, 300, 0.92);
  text(ctx, 'CAUGHT!', 640, 196, 30, '#ffd76e', 900, 'center');
  drawFish(ctx, sp, 640, 268, 1, g.time, 1.5);
  text(ctx, c.name, 640, 346, 30, '#f4f1de', 850, 'center');
  text(ctx, '★'.repeat(c.rarity) + '☆'.repeat(5 - c.rarity), 640, 376, 22, '#ffd76e', 800, 'center');
  text(ctx, `${c.kg.toFixed(2)} kg  ·  worth ${c.value} coins`, 640, 406, 21, '#b9d4e2', 700, 'center');
  text(ctx, `Basket: ${g.catchLog.length} fish · ${basketValue(g)} coins`, 640, 434, 18, '#f4f1de', 650, 'center');
}

function drawLog(ctx, g) {
  panel(ctx, 240, 92, 800, 520, 0.94);
  text(ctx, 'The Catch Log', 640, 140, 34, '#ffd76e', 900, 'center');
  text(ctx, `${Object.keys(g.log).length} of ${SPECIES.length} species  ·  ${g.totals.caught} caught all-time  ·  L or click to close`,
    640, 168, 17, '#b9d4e2', 650, 'center');
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 286 + col * 262, y = 206 + row * 98;
    const rec = g.log[sp.id];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(x - 14, y - 34, 248, 88, 12); ctx.fill();
    ctx.save();
    if (!rec) ctx.globalAlpha = 0.28;
    drawFish(ctx, sp, x + 52, y + 2, 1, g.time + i, 0.62);
    ctx.restore();
    text(ctx, rec ? sp.name : '???', x + 112, y - 6, 18, rec ? '#f4f1de' : '#8aa4b4', 800);
    text(ctx, '★'.repeat(sp.rarity), x + 112, y + 16, 15, '#ffd76e', 800);
    text(ctx, rec ? `× ${rec.count} · best ${rec.bestKg.toFixed(2)} kg` : sp.dusk ? 'a dusk fish…' : 'not yet caught',
      x + 112, y + 38, 15, '#b9d4e2', 600);
  });
}

function drawShop(ctx, g) {
  panel(ctx, 330, 92, 620, 452, 0.94);
  text(ctx, "Mabel's Tackle Shop", 640, 140, 34, '#ffd76e', 900, 'center');
  text(ctx, `Coins ${g.coins}  ·  basket ${g.catchLog.length} fish worth ${basketValue(g)}  ·  S or click to close`,
    640, 168, 17, '#b9d4e2', 650, 'center');
  const rows = shopRows(g);
  rows.forEach((row, i) => {
    const y = 196 + i * 64;
    ctx.fillStyle = row.can ? 'rgba(255,215,110,0.13)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(366, y, 548, 54, 12); ctx.fill();
    text(ctx, row.key, 392, y + 36, 20, '#ffd76e', 900);
    text(ctx, row.label, 436, y + 25, 20, '#f4f1de', 800);
    text(ctx, row.sub, 436, y + 45, 15, '#b9d4e2', 600);
    text(ctx, row.price, 892, y + 36, 19, row.can ? '#ffd76e' : '#8aa4b4', 850, 'right');
  });
}

export function shopRows(g) {
  const rows = [];
  rows.push({
    key: 'V', label: 'Sell the whole basket', sub: `${g.catchLog.length} fish, priced by weight and rarity`,
    price: basketValue(g) ? `+${basketValue(g)}c` : 'empty', can: basketValue(g) > 0, action: 'sell',
  });
  const nextRod = RODS[g.rodTier + 1];
  rows.push({
    key: 'R', label: nextRod ? nextRod.name : `${RODS[g.rodTier].name} (best)`,
    sub: nextRod ? 'Faster reel, longer cast' : 'Nothing finer on the shelf',
    price: nextRod ? `${nextRod.price}c` : '—', can: !!nextRod && g.coins >= nextRod.price, action: 'rod',
  });
  const nextLine = LINES[g.lineTier + 1];
  rows.push({
    key: 'T', label: nextLine ? nextLine.name : `${LINES[g.lineTier].name} (best)`,
    sub: nextLine ? 'Holds more tension before it snaps' : 'Nothing finer on the shelf',
    price: nextLine ? `${nextLine.price}c` : '—', can: !!nextLine && g.coins >= nextLine.price, action: 'line',
  });
  for (const bait of BAITS) {
    if (bait.id === 'lure') continue;
    rows.push({
      key: bait.id === 'worm' ? 'B' : 'N', label: `${bait.name}s × 6 (have ${g.baitCount[bait.id]})`,
      sub: bait.blurb, price: `${bait.price * 6}c`, can: g.coins >= bait.price * 6, action: bait.id,
    });
  }
  return rows;
}

function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(10,20,36,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 120, 600, 430, 0.9);
  text(ctx, 'LANTERN TIDE', 640, 196, 58, '#ffd76e', 900, 'center');
  text(ctx, 'one pier, one lantern, a whole day of fish', 640, 230, 20, '#b9d4e2', 650, 'center');
  const lines = [
    'Hold mouse / Space to charge, release to cast.',
    'Small dips are nibbles — strike only when the bobber plunges!',
    'Hold to reel; ease off when the fish runs, or the line snaps.',
    'A / D leans the rod against the fish. 1/2/3 spots, Q/W/E bait.',
    'Dusk brings the rare ones. Sell at Mabel’s (S), log with L.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 284 + i * 34, 19, '#f4f1de', 620, 'center'));
  const pulse = 0.75 + Math.sin(g.time * 3.4) * 0.25;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, 'Click or press Enter to start the day', 640, 500, 24, '#ffd76e', 900, 'center');
  ctx.restore();
}

function drawSummary(ctx, g) {
  ctx.fillStyle = 'rgba(8,16,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 360, 110, 560, 470, 0.94);
  text(ctx, `Day ${g.day} — the lantern is lit`, 640, 168, 34, '#ffd76e', 900, 'center');
  const best = g.catchLog.reduce((a, c) => (c.kg > (a?.kg || 0) ? c : a), null);
  const rows = [
    ['Fish in the basket', `${g.catchLog.length}`],
    ['Basket worth', `${basketValue(g)} coins`],
    ['Best fish', best ? `${best.name}, ${best.kg.toFixed(2)} kg` : '—'],
    ['Species in the log', `${Object.keys(g.log).length} of ${SPECIES.length}`],
    ['Coins in pocket', `${g.coins}`],
    ['Lines snapped (all-time)', `${g.totals.snapped}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 420, 226 + i * 42, 20, '#b9d4e2', 650);
    text(ctx, v, 860, 226 + i * 42, 20, '#f4f1de', 850, 'right');
  });
  text(ctx, 'Enter: sell up and start tomorrow', 640, 528, 22, '#ffd76e', 900, 'center');
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
}
function ellipseStroke(ctx, x, y, rx, ry) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.stroke();
}
