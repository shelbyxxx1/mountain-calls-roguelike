export const WIDTH = 46;
export const HEIGHT = 27;
export const DEFAULT_SEED = 12345;
export const REGION_NAMES = [
  'Cinderstep Refuge', 'Pineglass Traverse', 'Glasswind Notch',
  'Cairn of Crows', 'The Splitwater', 'Violet Teeth',
  'Hollowbell Reach', 'Rimebound Sanctum', 'The Last Antler',
];

export const PALETTE = {
  rock: '#405769', floor: '#465660', scree: '#9e8c74', high: '#d2b57d',
  tree: '#7ca88c', ice: '#9ae0e6', gap: '#b27d72', fog: '#b3a0dc',
  water: '#67bbda', gate: '#e3c28c', rubble: '#eb947b',
  player: '#ffcf78', enemy: '#ef967f', gear: '#b9dbb3', quest: '#ffcf78',
};

export const TERRAINS = {
  '#': { name: 'rock', color: 'rock' }, '.': { name: 'trail', color: 'floor' },
  ',': { name: 'scree', color: 'scree' }, '^': { name: 'high ground', color: 'high' },
  T: { name: 'pine cover', color: 'tree' }, '=': { name: 'ice', color: 'ice' },
  '0': { name: 'chasm', color: 'gap' }, '~': { name: 'curse fog', color: 'fog' },
  ';': { name: 'meltwater', color: 'water' }, '+': { name: 'pass gate', color: 'gate' },
  '<': { name: 'home exit', color: 'gate' }, X: { name: 'avalanche', color: 'rubble' },
};

export const GEAR = {
  crampons: { name: 'Iron Crampons', short: 'Crampons', glyph: 'c', hazard: '= ice / flood footing', region: 1, x: 8, y: 13 },
  rope: { name: 'Rope & Pitons', short: 'Rope & Pitons', glyph: 'r', hazard: '0 gaps / flood current', region: 2, x: 12, y: 13 },
  lantern: { name: 'Storm Lantern', short: 'Storm Lantern', glyph: 'L', hazard: '~ fog / curse shrine', region: 3, x: 14, y: 13 },
  ember: { name: 'Ember Charm', short: 'Ember Charm', glyph: 'e', hazard: 'A fire / W chill', region: 4, x: 18, y: 13 },
  shield: { name: 'Ashen Shield', short: 'Ashen Shield', glyph: 'b', hazard: '! rockfall / stronger brace', region: 5, x: 12, y: 13 },
};

export const ENEMIES = {
  w: { name: 'ridge wolf', hp: 7, damage: 2, notice: 8 },
  g: { name: 'stone goat', hp: 9, damage: 3, notice: 7 },
  W: { name: 'ash wraith', hp: 8, damage: 3, notice: 7 },
  A: { name: 'crown beast', hp: 22, damage: 5, notice: 10 },
};

export const DIRECTIONS = [
  { name: 'N', dx: 0, dy: -1, opposite: 'S' },
  { name: 'E', dx: 1, dy: 0, opposite: 'W' },
  { name: 'S', dx: 0, dy: 1, opposite: 'N' },
  { name: 'W', dx: -1, dy: 0, opposite: 'E' },
];

export const CREDITS = 'Art: original ASCII + CSS drawn for Nine Ridges — no external assets.';
