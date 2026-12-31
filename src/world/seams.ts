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

/** Metres that a strip stands outside the edge of a floor, behind the face of the wall there, and how long its pieces are, as the land beside may bend. */
const BEHIND = 0.03, PIECE = 2.5, /** Less than this is not worth a strip. */ SLIT = 0.02, /** And the ground beside is looked up just outside it: further off a steep slope would seem a step. */ JUST = 0.008;
/** Metres of the squares by which the triangles are found again. */
const CELL = 2.5;

/**
 * And along every other edge that two pieces of ground do not share, from the triangle at `from` on: round the floors of cuttings, and where the bed of a road ends at one. Up or
 * down to the ground as it is drawn beside, where the walls only know the land.
 */
export function rims(m: Mesh, from: number, ox: number, oz: number, span: number): void {
  const { pos, nor, uv, idx } = m, end = idx.length; if (from >= end) return;
  // The same place at the same height has the same number, whichever piece it belongs to; and an edge that two pieces share lies inside the ground.
  const known = new Map<number, number>(), place = new Int32Array(pos.length / 3).fill(-1), at = (v: number): number => { if (place[v] < 0) { const k = ((Math.round(pos[v * 3] * 200) + 1000) * 131072 + Math.round(pos[v * 3 + 2] * 200) + 1000) * 65536 + Math.round(pos[v * 3 + 1] * 120) + 5000; let n = known.get(k); if (n === undefined) known.set(k, n = known.size); place[v] = n; } return place[v]; };
  const edges = new Map<number, number>();
  for (let i = from; i < end; i += 3) for (let k = 0; k < 3; k++) { const p = at(idx[i + k]), q = at(idx[i + (k + 1) % 3]); if (p === q) continue; const e = p < q ? p * 2097152 + q : q * 2097152 + p; edges.set(e, edges.has(e) ? -1 : i + k); }
  const key = (x: number, z: number): number => (Math.floor(x / CELL) + 8192) * 32768 + Math.floor(z / CELL) + 8192;
  const parts: { ax: number; ay: number; az: number; bx: number; by: number; bz: number; ex: number; ez: number }[] = [], cells = new Map<number, number[]>();
  for (const e of edges.values()) {
    if (e < 0) continue; const i = e - (e % 3), a = idx[e], b = idx[i + ((e - i + 1) % 3)], c = idx[i + ((e - i + 2) % 3)], cx = pos[c * 3], cz = pos[c * 3 + 2], ux = pos[b * 3] - pos[a * 3], uz = pos[b * 3 + 2] - pos[a * 3 + 2], l = Math.hypot(ux, uz); if (l < 0.02 || Math.abs((cx - pos[a * 3]) * uz - (cz - pos[a * 3 + 2]) * ux) < 1e-3 * l) continue; // too short, or its piece stands upright
    if ([0, 2].some((axis) => { const v = pos[a * 3 + axis], w = Math.round(v / GRID) * GRID; return Math.abs(v - w) < 1e-3 && Math.abs(pos[b * 3 + axis] - v) < 1e-3; })) continue; // done above
    let ex = -uz / l, ez = ux / l; if ((cx - pos[a * 3]) * ex + (cz - pos[a * 3 + 2]) * ez > 0) { ex = -ex; ez = -ez; }
    for (let i = 0, n = Math.ceil(l / PIECE); i < n; i++) {
      const on = (t: number): [number, number, number] => [pos[a * 3] + ux * t + ex * BEHIND, pos[a * 3 + 1] + (pos[b * 3 + 1] - pos[a * 3 + 1]) * t, pos[a * 3 + 2] + uz * t + ez * BEHIND], [ax, ay, az] = on(i / n), [bx, by, bz] = on((i + 1) / n);
      parts.push({ ax, ay, az, bx, by, bz, ex, ez }); for (const t of [0.03, 0.97]) cells.set(key(ax + (bx - ax) * t - ex * (BEHIND - JUST), az + (bz - az) * t - ez * (BEHIND - JUST)), []);
    }
  }
  const count = idx.length;
  for (let i = 0; i < count; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], x0 = Math.min(pos[a], pos[b], pos[c]), x1 = Math.max(pos[a], pos[b], pos[c]), z0 = Math.min(pos[a + 2], pos[b + 2], pos[c + 2]), z1 = Math.max(pos[a + 2], pos[b + 2], pos[c + 2]);
    for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) for (let z = Math.floor(z0 / CELL); z <= Math.floor(z1 / CELL); z++) cells.get((x + 8192) * 32768 + z + 8192)?.push(i);
  }
  const height = (x: number, z: number): number | undefined => {
    let best: number | undefined;
    for (const i of cells.get(key(x, z)) ?? []) {
      const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = pos[b] - pos[a], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vz = pos[c + 2] - pos[a + 2], d = ux * vz - uz * vx; if (Math.abs(d) < 1e-7) continue;
      const px = x - pos[a], pz = z - pos[a + 2], u = (px * vz - pz * vx) / d, v = (ux * pz - uz * px) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
      const y = pos[a + 1] + (pos[b + 1] - pos[a + 1]) * u + (pos[c + 1] - pos[a + 1]) * v; if (best === undefined || y > best) best = y;
    }
    return best;
  };
  for (const { ax, ay, az, bx, by, bz, ex, ez } of parts) {
    const at = (t: number): number | undefined => height(ax + (bx - ax) * t - ex * (BEHIND - JUST), az + (bz - az) * t - ez * (BEHIND - JUST)), p = at(0.03), q = at(0.97); if (p === undefined || q === undefined) continue;
    const slope = (q - p) / 0.94, a = p - slope * 0.03, b = q + slope * 0.03, off = Math.max(Math.abs(a - ay), Math.abs(b - by)); if (off < SLIT || off > MOST) continue;
    const back = a + b < ay + by ? BEHIND * 2 : 0; // behind the wall also where that is seen from outside: under the floor
    const first = pos.length / 3; for (const [x, y, z] of [[ax, ay, az], [bx, by, bz], [bx, b, bz], [ax, a, az]]) { pos.push(x - ex * back, y, z - ez * back); nor.push(0, 127, 0, 0); uv.push((x - ox) / span, (z - oz) / span); }
    // Seen from the lower side: from the floor where the land is higher, from outside where it is lower.
    for (const n of (bz - az) * -ex + (bx - ax) * ez < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) idx.push(first + n);
  }
}
