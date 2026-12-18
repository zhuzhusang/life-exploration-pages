import { eligibleCards, shuffle } from './cards.js';

export function wheelCards(settings, random = Math.random) {
  const candidates = shuffle(eligibleCards(settings), random);
  if (!candidates.length) return Array(12).fill(null);
  return Array.from({ length: 12 }, (_, index) => candidates[index % candidates.length]);
}

const wrap = value => ((value % 360) + 360) % 360;

/** Slot zero starts at 12 o'clock. Fixed pointer is also at 12 o'clock. */
export function stopRotation(current, index, count = 12, turns = 4) {
  return current + turns * 360 + wrap(-current - index * 360 / count);
}

export function pointedIndex(rotation, count = 12) {
  return Math.round(wrap(-rotation) / (360 / count)) % count;
}
