// Squares that are the roof of something, with streets, trees and people on them: the survey's bare ground leaves them out, as it does houses, and gives the ground below or a guess
// between the edges. The land lies as high as the square here. A ring runs under the walls of the houses beside it, so that the step down is hidden inside them.

/** `y`: metres over the sea, read from Kartverket's laser with houses and all. `ring`: x and z. */
export const RAISED = [
  { name: 'the square between the two long houses of Telenor at Fornebu, over a car park', y: 17, ring: [[-5632, 2112], [-5632, 2176], [-5560, 2172], [-5503, 2162], [-5450, 2142], [-5420, 2128], [-5411, 2122], [-5402.5, 2132], [-5401.3, 2099], [-5375, 2062], [-5392, 2044], [-5452, 2038], [-5504, 2052], [-5554, 2076], [-5594, 2104]] },
];

const inside = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

/** Lifts the points of the land that lie within the rings; none is lowered. `chunks`: the squares by `i_j`, with open heights. */
export function raise(chunks, size) {
  let n = 0, most = 0;
  for (const { y, ring } of RAISED) {
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), h = Math.round(y * 100);
    for (let i = Math.floor(Math.min(...xs) / size); i <= Math.floor(Math.max(...xs) / size); i++) for (let j = Math.floor(Math.min(...zs) / size); j <= Math.floor(Math.max(...zs) / size); j++) {
      const t = chunks.get(`${i}_${j}`)?.terrain; if (!t) continue; const step = size / t.n;
      for (let b = 0; b <= t.n; b++) for (let a = 0; a <= t.n; a++) { const k = b * (t.n + 1) + a; if (t.h[k] >= h || !inside(i * size + a * step, j * size + b * step, ring)) continue; most = Math.max(most, h - t.h[k]); t.h[k] = h; n++; }
    }
  }
  return `${n} points of ${RAISED.length} square on the roof of something raised, by at most ${(most / 100).toFixed(1)} m`;
}
