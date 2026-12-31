/**
 * Closes the ground along the lines of its squares. Each square is drawn by itself, and where a road or a cutting bends the land on the one side of such a
 * line but the square on the other has no point there, their edges part: a slit, through which the sky shows from below. Here both edges of every line are
 * followed, and what lies between them is filled with a narrow upright strip. No graphics: the worker that makes the ground uses it.
 */
import type { Mesh } from './street/laid';

/** Metres between the lines: the finest squares there are. */
const GRID = 5;
/** Edges that part less than this are together, and more than this they are a step that is meant, with a wall of its own. */
const LEAST = 0.015, MOST = 1;

type Edge = readonly [t0: number, y0: number, t1: number, y1: number];
const on = (e: Edge, t: number): number => e[1] + ((e[3] - e[1]) * (t - e[0])) / (e[2] - e[0]);
/** The highest of some edges over all of a stretch, at its two ends. */
function top(l: readonly Edge[], a: number, b: number): readonly [number, number] | undefined {
  let best: readonly [number, number] | undefined; for (const e of l) if (e[0] < a + 1e-3 && e[2] > b - 1e-3) { const p = on(e, a), q = on(e, b); if (!best || p + q > best[0] + best[1]) best = [p, q]; } return best;
}

/** Fills the slits in a square of ground. `ox` and `oz` are where its pattern begins, `span` how far it goes: all as positions in the mesh. */
export function seams(m: Mesh, ox: number, oz: number, span: number): void {
  const { pos, nor, uv, idx } = m, lines = new Map<number, [Edge[], Edge[]]>(), count = idx.length;
  for (let i = 0; i < count; i += 3) for (const axis of [0, 2]) for (let k = 0; k < 3; k++) {
    const a = idx[i + k] * 3, b = idx[i + (k + 1) % 3] * 3, c = idx[i + (k + 2) % 3] * 3, v = pos[a + axis], line = Math.round(v / GRID);
    if (Math.abs(v - line * GRID) > 1e-3 || Math.abs(pos[b + axis] - v) > 1e-3 || Math.abs(pos[c + axis] - v) < 1e-3) continue;
    const s = pos[a + 2 - axis], t = pos[b + 2 - axis]; if (Math.abs(s - t) < 5e-3) continue;
    const key = (line * 4096 + Math.floor((s + t) / 2 / GRID)) * 2 + axis / 2, side = pos[c + axis] > v ? 1 : 0; let l = lines.get(key); if (!l) lines.set(key, l = [[], []]);
    l[side].push(s < t ? [s, pos[a + 1], t, pos[b + 1]] : [t, pos[b + 1], s, pos[a + 1]]);
  }
  for (const [key, [low, high]] of lines) {
    if (!low.length || !high.length || (low.length === 1 && high.length === 1 && low[0].every((v, i) => Math.abs(v - high[0][i]) < LEAST))) continue;
    const axis = key & 1 ? 2 : 0, at = Math.floor(((key - (key & 1)) / 2) / 4096) * GRID, stops = [...low, ...high].flatMap((e) => [e[0], e[2]]).sort((a, b) => a - b);
    const strip = (a: number, a0: number, a1: number, b: number, b0: number, b1: number): void => { // a0 and b0 of the lower side of the line, a1 and b1 of the higher
      if (Math.max(Math.abs(a0 - a1), Math.abs(b0 - b1)) < LEAST) return;
      const first = pos.length / 3;
      for (const [t, y] of [[a, a0], [b, b0], [b, b1], [a, a1]]) { const x = axis ? t : at, z = axis ? at : t; pos.push(x, y, z); nor.push(0, 127, 0, 0); uv.push((x - ox) / span, (z - oz) / span); }
      for (const n of axis ? [0, 3, 1, 1, 3, 2] : [0, 1, 3, 1, 2, 3]) // seen from where the ground is lower, whichever side that is
        idx.push(first + n);
    };
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i]; if (b - a < 5e-3) continue; const p = top(low, a, b), q = top(high, a, b); if (!p || !q) continue;
      const d = p[0] - q[0], e = p[1] - q[1]; if (Math.max(Math.abs(d), Math.abs(e)) > MOST) continue;
      if (d * e < 0) { const f = d / (d - e), t = a + (b - a) * f, y = p[0] + (p[1] - p[0]) * f; strip(a, p[0], q[0], t, y, y); strip(t, y, y, b, p[1], q[1]); } else strip(a, p[0], q[0], b, p[1], q[1]);
    }
  }
}
