// Every sound is synthesized with WebAudio — no audio files. Waves are
// filtered noise, the reel is a click train, a catch is a small plucked chord.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWaves();
  } catch { ctx = null; }
}

function startWaves() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.16;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, freq, vol) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start();
}

export const sfx = {
  cast() { noiseBurst(0.35, 1400, 0.12); tone(520, 0.3, 'sine', 0.05, 180); },
  splash() { noiseBurst(0.28, 700, 0.22); },
  nibble() { tone(880, 0.09, 'sine', 0.1, 660); },
  bite() { tone(1180, 0.16, 'triangle', 0.24, 1560); noiseBurst(0.3, 900, 0.26); },
  hook() { tone(340, 0.14, 'triangle', 0.2, 620); },
  reelTick() { tone(1900, 0.03, 'square', 0.035); },
  run() { noiseBurst(0.4, 500, 0.18); tone(220, 0.35, 'sawtooth', 0.05, 150); },
  snap() { tone(1400, 0.22, 'sawtooth', 0.16, 240); noiseBurst(0.2, 2000, 0.16); },
  caught(rarity = 1) {
    const base = 523 + rarity * 40;
    [0, 4, 7, 12].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.42, 'triangle', 0.18, null, i * 0.09));
  },
  coin() { tone(1560, 0.12, 'square', 0.07); tone(2090, 0.2, 'square', 0.07, null, 0.07); },
  click() { tone(720, 0.06, 'triangle', 0.1); },
};
