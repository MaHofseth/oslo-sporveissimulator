/** What the vehicles share with the platforms. Apart from layout.ts, which knows the whole town, so that the showroom does without that (src/start.ts). */
/** On the metro, platforms are as high as the trains' floors, and their edges further out, as the trains are wider. They have no ramps. */
export const METRO = { rise: 1.0, edge: 1.62 };

export function random(seed: number): () => number {
  let a = (seed * 2654435761 + 1013904223) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
