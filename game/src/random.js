import { DEFAULT_SEED } from './config.js';

export function parseSeed(value) {
  if (value === null || value === undefined || value === '') return DEFAULT_SEED;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) >>> 0 : DEFAULT_SEED;
}

export function createRandom(seed) {
  let value = seed >>> 0;
  return {
    next() {
      value = (value + 0x6d2b79f5) >>> 0;
      let mixed = Math.imul(value ^ (value >>> 15), value | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    },
    int(limit) { return Math.floor(this.next() * limit); },
    pick(values) { return values[this.int(values.length)]; },
  };
}
