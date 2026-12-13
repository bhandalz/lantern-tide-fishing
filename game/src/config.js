// Lantern Tide tuning: species, spots, baits and gear. One table per idea,
// so the balance the eval script measures is the balance the player feels.

export const W = 1280;
export const H = 720;
export const WATER_Y = 302;
export const DAY_SECONDS = 360; // 06:00 -> 20:00 in six real minutes
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 20;

// depth: 0 surface .. 1 bottom. fight: how hard it runs. value: coins per kg.
export const SPECIES = [
  { id: 'minnow',   name: 'Glass Minnow',    depth: 0.15, size: 0.45, fight: 0.25, value: 6,   rarity: 1, body: '#bfe3ea', fin: '#7fb6c4', stripe: '#e8f7fa', spots: ['shallows'], baits: ['worm', 'shrimp'] },
  { id: 'perch',    name: 'Ember Perch',     depth: 0.35, size: 0.7,  fight: 0.45, value: 14,  rarity: 1, body: '#e8833a', fin: '#b85a1e', stripe: '#7a3c12', spots: ['shallows', 'kelp'], baits: ['worm', 'lure'] },
  { id: 'dace',     name: 'Silver Dace',     depth: 0.25, size: 0.6,  fight: 0.5,  value: 12,  rarity: 1, body: '#cfd8dc', fin: '#90a4ae', stripe: '#546e7a', spots: ['shallows', 'channel'], baits: ['shrimp', 'lure'] },
  { id: 'kelpling', name: 'Kelp Kelpling',   depth: 0.55, size: 0.8,  fight: 0.55, value: 20,  rarity: 2, body: '#4e9a51', fin: '#2e6b34', stripe: '#c8e6c9', spots: ['kelp'], baits: ['worm', 'shrimp'] },
  { id: 'trout',    name: 'Lantern Trout',   depth: 0.45, size: 0.95, fight: 0.8,  value: 34,  rarity: 2, body: '#5b8dd9', fin: '#e8a13a', stripe: '#f2c14e', spots: ['kelp', 'channel'], baits: ['lure', 'shrimp'], dusk: true },
  { id: 'catfish',  name: 'Mudwhisker',      depth: 0.9,  size: 1.25, fight: 0.9,  value: 30,  rarity: 2, body: '#6d5a4a', fin: '#4a3a2e', stripe: '#a08b74', spots: ['channel', 'kelp'], baits: ['worm'], whiskers: true },
  { id: 'pike',     name: 'Reed Pike',       depth: 0.4,  size: 1.2,  fight: 1.05, value: 42,  rarity: 3, body: '#7a9a4e', fin: '#4e6b2e', stripe: '#e3ecc8', spots: ['kelp'], baits: ['lure'], long: true },
  { id: 'koi',      name: 'Paper Koi',       depth: 0.3,  size: 0.9,  fight: 0.65, value: 85,  rarity: 3, body: '#f5f0e6', fin: '#e85d3a', stripe: '#e85d3a', spots: ['shallows'], baits: ['shrimp'], dusk: true },
  { id: 'eel',      name: 'Glass Eel',       depth: 0.8,  size: 1.1,  fight: 1.0,  value: 55,  rarity: 3, body: '#9ad1c8', fin: '#5a9a92', stripe: '#e0f2f0', spots: ['channel'], baits: ['worm', 'shrimp'], long: true },
  { id: 'sturgeon', name: 'Old Sturgeon',    depth: 0.95, size: 1.7,  fight: 1.35, value: 95,  rarity: 4, body: '#7d8a99', fin: '#4e5a66', stripe: '#c3cedb', spots: ['channel'], baits: ['worm'] },
  { id: 'moonfish', name: 'Moon Lanternfish', depth: 0.6, size: 0.85, fight: 0.85, value: 140, rarity: 4, body: '#3a4a8a', fin: '#f2c14e', stripe: '#ffe9a8', spots: ['channel', 'kelp'], baits: ['lure'], dusk: true, glow: true },
  { id: 'king',     name: 'The Dusk King',   depth: 0.7,  size: 1.9,  fight: 1.6,  value: 320, rarity: 5, body: '#8a3a5a', fin: '#f2c14e', stripe: '#ffd76e', spots: ['channel'], baits: ['lure'], dusk: true, glow: true },
];

export const SPOTS = [
  { id: 'shallows', name: 'Sunlit Shallows', key: '1', depthMax: 0.55, blurb: 'Warm water, quick bites, small fish.' },
  { id: 'kelp',     name: 'The Kelp Bed',    key: '2', depthMax: 0.8,  blurb: 'Ambush country. Lures shine here.' },
  { id: 'channel',  name: 'Deep Channel',    key: '3', depthMax: 1.0,  blurb: 'Slow, dark, and worth the wait.' },
];

export const BAITS = [
  { id: 'worm',   name: 'Worm',   key: 'Q', price: 2, blurb: 'Honest. Everything nibbles.' },
  { id: 'shrimp', name: 'Shrimp', key: 'W', price: 5, blurb: 'Bright fish love it.' },
  { id: 'lure',   name: 'Brass Lure', key: 'E', price: 9, blurb: 'For hunters and legends. Reusable.' },
];

export const RODS = [
  { name: 'Bamboo Rod',    price: 0,   reel: 1.0,  cast: 1.0 },
  { name: 'Cedar Rod',     price: 180, reel: 1.18, cast: 1.08 },
  { name: 'Lantern Rod',   price: 520, reel: 1.38, cast: 1.16 },
];
export const LINES = [
  { name: 'Hemp Line',     price: 0,   tensionCap: 100, calm: 1.0 },
  { name: 'Silk Line',     price: 150, tensionCap: 118, calm: 1.15 },
  { name: 'Moonwire Line', price: 450, tensionCap: 140, calm: 1.32 },
];

export const TUNING = {
  chargeSeconds: 1.15,       // hold to full power
  biteWindow: 0.95,          // seconds to hook a real bite
  nibbleScare: 0.55,         // chance an early hook spooks the fish
  reelRate: 0.21,            // progress per second at rod tier 1
  tensionGain: 22,           // per second while reeling a calm fish
  tensionRunGain: 64,        // per second while it runs
  tensionDecay: 34,          // per second eased off
  runEvery: [2.2, 4.2],      // seconds between runs, scaled by fight
  runLength: [0.7, 1.4],
  pullBack: 0.028,           // progress lost per second during a run, eased off
};
