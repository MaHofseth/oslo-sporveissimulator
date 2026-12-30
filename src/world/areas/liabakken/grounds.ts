import { rgb, type Mesher, type RGB, type Vec } from '../../mesh';
import { inside } from '../../index2d';
import { bar, dice, flat, prism, type Side, type Spot } from '../gronland/kit';
import type { Land, Level, Set } from './blocks';
import { BLOCKS, DOORS, LANES, PLAY, onMap, ownerOf, type Block } from './plan';

/** What lies between the blocks: the lanes past the porches, lamps, fences, hedges and bushes, and the playground at number 9. */
const ASPHALT = rgb('#55565a'), KERB = rgb('#b1aeaa'), PAVED = rgb('#94908a'), STEEL = rgb('#9ba2a5'), CAP = rgb('#7d868a'), LAMP = rgb('#f2ead6'), SLAT = rgb('#5f544c'), WOOD = rgb('#8a5f3f'), SAND = rgb('#cdb98d'), RED = rgb('#b5281f'), GREEN = rgb('#2f6b45'), GRAVEL = rgb('#a39c8f');
const LEAVES = ['#4c6b2c', '#5b7a35', '#41602b', '#71853f'].map((c) => rgb(c)), REDS = ['#6d2430', '#7f2c38', '#5a1f2a'].map((c) => rgb(c)), HEDGE = ['#3c5527', '#46602c'].map((c) => rgb(c));
/** Half the width of a lane, and how far over the ground its asphalt lies. */
const HALF = 1.55, LIFT = 0.03;
export interface Way { w: number; p: readonly number[] }
export interface Counts { lamps: Spot[]; fences: number; bushes: number; hedges: number; paved: number }

const between = (a: Spot, b: Spot, k: number): Spot => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const line = (a: Spot, b: Spot): Side => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { a, b, long, i: 0, nx: -(b[1] - a[1]) / long, nz: (b[0] - a[0]) / long }; };
/** Spots every `step` metres or less along a line, with the way to its right at each. */
function walk(p: readonly Spot[], step: number): { at: Spot; n: Spot; s: number }[] {
  const out: { at: Spot; n: Spot; s: number }[] = [], sides = p.slice(1).map((b, i) => line(p[i], b)); let s = 0;
  sides.forEach((l, i) => { const m = Math.max(1, Math.ceil(l.long / step)); for (let k = i ? 1 : 0; k <= m; k++) { const next = k === m ? sides[i + 1] ?? l : l, nx = l.nx + next.nx, nz = l.nz + next.nz, d = Math.hypot(nx, nz), wide = 2 / d; out.push({ at: between(l.a, l.b, k / m), n: [(nx / d) * wide, (nz / d) * wide], s: s + (l.long * k) / m }); } s += l.long; });
  return out;
}
/** A line with its corners rounded off, each over 4 m or less to either side, as the map has no more than a spot at each bend. */
export const bent = (p: readonly Spot[]): Spot[] => p.flatMap((q, i) => {
  const a = p[i - 1], b = p[i + 1]; if (!a || !b) return [q]; const reach = (o: Spot): Spot => { const l = Math.hypot(o[0] - q[0], o[1] - q[1]); return between(q, o, Math.min(4, l * 0.45) / l); }, s = reach(a), e = reach(b);
  return [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => between(between(s, q, t), between(q, e, t), t));
});
/** Metres between the points of the map's land, which is drawn as two triangles in each square of them. */
const GRID = 10;
/** Part of a polygon where a x + b z >= c. */
const keep = (p: readonly Spot[], a: number, b: number, c: number): Spot[] => p.flatMap((q, i) => { const r = p[(i + 1) % p.length], s = q[0] * a + q[1] * b - c, t = r[0] * a + r[1] * b - c, out: Spot[] = s >= 0 ? [q] : []; if (s >= 0 !== t >= 0) out.push(between(q, r, s / (s - t))); return out; });
/** Something flat with corners all outwards that lies on the ground: cut along the triangles of the land, so that nothing of it goes under. */
function drape(to: Mesher, p: readonly Spot[], land: Land, lift: number, c: RGB): void {
  const X = p.map((q) => q[0] / GRID), Z = p.map((q) => q[1] / GRID);
  for (let i = Math.floor(Math.min(...X)); i < Math.max(...X); i++) for (let j = Math.floor(Math.min(...Z)); j < Math.max(...Z); j++) {
    const cell = keep(keep(keep(keep(p, 1, 0, i * GRID), -1, 0, -(i + 1) * GRID), 0, 1, j * GRID), 0, -1, -(j + 1) * GRID); if (cell.length < 3) continue; const d = (i + j + 1) * GRID;
    for (const half of [keep(cell, -1, -1, -d), keep(cell, 1, 1, d)]) for (let k = 1; k + 1 < half.length; k++) {
      const [q, r, s] = [half[0], half[k], half[k + 1]], up = (r[1] - q[1]) * (s[0] - q[0]) - (r[0] - q[0]) * (s[1] - q[1]); if (Math.abs(up) < 1e-4) continue;
      const v = (e: Spot): Vec => [e[0], land(...e) + lift, e[1]]; if (up > 0) to.quad(v(q), v(r), v(s), v(s), c); else to.quad(v(q), v(s), v(r), v(r), c);
    }
  }
}
/** A lane of asphalt that follows the ground, `half` metres to either side of a line, between kerbs of granite. Only what `mine` says of its places. */
function lane(to: Mesher, p: readonly Spot[], half: number, land: Land, mine: (z: number) => boolean): void {
  const w = walk(p, 1.2), at = (k: number, o: number): Spot => [w[k].at[0] + w[k].n[0] * o, w[k].at[1] + w[k].n[1] * o], up = (s: Spot, h: number): Vec => [s[0], land(...s) + h, s[1]], out = half + 0.14, h = 0.12;
  for (let k = 1; k < w.length; k++) {
    if (!mine((w[k].at[1] + w[k - 1].at[1]) / 2)) continue; drape(to, [at(k - 1, -half), at(k, -half), at(k, half), at(k - 1, half)], land, LIFT, ASPHALT);
    for (const e of [-1, 1]) {
      drape(to, [at(k - 1, e * half), at(k, e * half), at(k, e * out), at(k - 1, e * out)], land, h, KERB);
      for (const [o, face] of [[half, -e], [out, e]]) { const a = at(k - 1, e * o), b = at(k, e * o), [f, g] = face > 0 ? [a, b] : [b, a]; to.quad(up(f, -0.2), up(g, -0.2), up(g, h), up(f, h), KERB); }
    }
  }
}
/** Paving from a door, at the height of its floor there, to a path, and over the land between if that is higher. Its edges go down to the ground. */
function landing(to: Mesher, a: Spot, b: Spot, y: number, wide: number, land: Land): void {
  const l = line(a, b), n = Math.max(2, Math.ceil(l.long / 0.5)), M = 4, end = land(...b) + 0.05, at = (k: number, m: number): Vec => { const t = k / n, [x, z] = between(a, b, t), o = (m / M - 0.5) * wide; const X = x + l.nx * o, Z = z + l.nz * o; return [X, Math.max(land(X, Z) + 0.04, y + (end - y) * Math.min(1, t * 1.05)), Z]; }, low = (v: Vec): Vec => [v[0], Math.min(v[1], land(v[0], v[2])) - 0.3, v[2]];
  for (let k = 0; k < n; k++) { for (let m = 0; m < M; m++) to.quad(at(k, m + 1), at(k + 1, m + 1), at(k + 1, m), at(k, m), PAVED); to.quad(low(at(k + 1, 0)), low(at(k, 0)), at(k, 0), at(k + 1, 0), KERB); to.quad(low(at(k, M)), low(at(k + 1, M)), at(k + 1, M), at(k, M), KERB); }
}
/** Something round that grows: three rings and a top. */
function bush(to: Mesher, [x, z]: Spot, y: number, r: number, h: number, c: RGB): void {
  const N = 7, turn = dice(x, z) * 6, RINGS = [[0.55, -0.15], [1, 0.35], [0.72, 0.8], [0, 1]] as const, at = (k: number, i: number): Vec => { const a = turn + (k / N) * Math.PI * 2, [w, u] = RINGS[i], e = w * r * (0.88 + 0.24 * dice(k % N, i + x)); return [x + Math.cos(a) * e, y + u * h, z + Math.sin(a) * e]; };
  for (let i = 0; i < 3; i++) for (let k = 0; k < N; k++) { const f = 0.78 + i * 0.11 + dice(k, i + z) * 0.1; to.quad(at(k + 1, i), at(k, i), at(k, i + 1), at(k + 1, i + 1), [c[0] * f, c[1] * f, c[2] * f]); }
}
/** A lamp like a mushroom on a post of steel. */
function lamp(to: Set, [x, z]: Spot, y: number): void {
  to.wall.post(x, y - 0.4, z, 0.05, 4, STEEL, 8); to.wall.post(x, y + 3.45, z, 0.13, 0.3, LAMP, 8); const N = 10, at = (k: number, r: number, h: number): Vec => [x + Math.cos((k / N) * Math.PI * 2) * r, y + h, z + Math.sin((k / N) * Math.PI * 2) * r];
  for (let k = 0; k < N; k++) { to.wall.quad(at(k + 1, 0.34, 3.72), at(k, 0.34, 3.72), at(k, 0.12, 3.9), at(k + 1, 0.12, 3.9), CAP); to.wall.quad(at(k + 1, 0.12, 3.9), at(k, 0.12, 3.9), at(k, 0, 3.92), at(k, 0, 3.92), CAP); to.wall.quad(at(k, 0.34, 3.72), at(k + 1, 0.34, 3.72), at(k + 1, 0.12, 3.74), at(k, 0.12, 3.74), LAMP); }
}
/** A fence of lying slats between two spots, that goes down in steps with the ground. */
function fence(to: Set, a: Spot, b: Spot, land: Land, walls: number[]): number {
  const l = line(a, b), n = Math.max(1, Math.round(l.long / 1.8));
  for (let k = 0; k < n; k++) {
    const t0 = (l.long * k) / n, t1 = (l.long * (k + 1)) / n, p = between(a, b, t0 / l.long), q = between(a, b, t1 / l.long), y = Math.max(land(...p), land(...q)) + 0.08, back: Side = { ...l, a: l.b, b: l.a, nx: -l.nx, nz: -l.nz };
    for (const [x, z] of k === n - 1 ? [p, q] : [p]) to.wall.box(x, Math.min(land(...p), land(...q)) - 0.3, z, l.nx, l.nz, 0.09, y + 1.3 - Math.min(land(...p), land(...q)), 0.09, SLAT);
    for (let i = 0; i < 6; i++) { bar(to.wall, l, t0 + 0.03, t1 - 0.03, y + i * 0.18, y + i * 0.18 + 0.12, 0.03, SLAT); flat(to.wall, back, l.long - t1 + 0.03, l.long - t0 - 0.03, y + i * 0.18, y + i * 0.18 + 0.12, SLAT); }
  }
  prism(walls, [a, b], Math.min(land(...a), land(...b)) - 0.5, Math.max(land(...a), land(...b)) + 1.2); return n;
}

const outline = (b: Block): Spot[] => Array.from({ length: b.p.length / 2 }, (_, i) => onMap(b, b.p[2 * i], b.p[2 * i + 1]));
const extent = (b: Block): { u0: number; u1: number; v0: number; v1: number } => { const U = b.p.filter((_, i) => i % 2 === 0), V = b.p.filter((_, i) => i % 2); return { u0: Math.min(...U), u1: Math.max(...U), v0: Math.min(...V), v1: Math.max(...V) }; };
/** How far a spot is from a line, and the nearest spot on it. */
function nearest([x, z]: Spot, p: readonly number[]): { d: number; at: Spot } {
  let best = { d: Infinity, at: [x, z] as Spot };
  for (let i = 0; i + 3 < p.length; i += 2) { const a = p[i], b = p[i + 1], dx = p[i + 2] - a, dz = p[i + 3] - b, k = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))), at: Spot = [a + dx * k, b + dz * k], d = Math.hypot(x - at[0], z - at[1]); if (d < best.d) best = { d, at }; }
  return best;
}

/** All of it round some of the blocks. `levels` are their entrances, `ways` are the streets and paths of the map there. */
export function* grounds(to: Set, blocks: readonly Block[], levels: readonly Level[], ways: readonly Way[], land: Land, walls: number[]): Generator<void, Counts> {
  const counts: Counts = { lamps: [], fences: 0, bushes: 0, hedges: 0, paved: 0 }, mine = (z: number): boolean => { let best: Block | undefined, d = Infinity; for (const b of BLOCKS) { const e = Math.abs(b.at[1] - z) + (ownerOf(b) === 'liabakken' ? 0 : 30); if (e < d) { d = e; best = b; } } return !!best && blocks.includes(best); };
  const by: Set = { ...to, wall: to.loose ?? to.wall };
  const lines = [...LANES.map((p) => ({ w: HALF * 2, p: p.flat() })), ...ways.filter((w) => LANES.every((l) => l.filter((q) => nearest(q, w.p).d < 1).length < 3))], houses = BLOCKS.map((b) => ({ b, p: outline(b).flat() }));
  const inHouse = (s: Spot, room: number): boolean => houses.some(({ b, p }) => Math.hypot(s[0] - b.at[0], s[1] - b.at[1]) < 50 && (inside(...s, p) || nearest(s, [...p, p[0], p[1]]).d < room)), free = (s: Spot, room: number): boolean => !inHouse(s, room) && lines.every((w) => nearest(s, w.p).d > w.w / 2 + room);
  const grow = (s: Spot, seed: number, red: number, size = 1): void => { if (!free(s, 0.35)) return; const r = (0.45 + dice(seed, 1) * 0.45) * size, c = dice(seed, 2) < red ? REDS[Math.floor(dice(seed, 3) * 3)] : LEAVES[Math.floor(dice(seed, 3) * 4)]; bush(by.wall, s, land(...s), r, r * (1.1 + dice(seed, 4) * 0.6), c); counts.bushes++; };

  // The lanes, each part with the blocks it runs past.
  for (const l of LANES) { lane(to.wall, bent(l), HALF, land, mine); yield; }
  // Paving from every door out to the nearest path.
  for (const { b, u, y, wide } of levels) {
    const { v1 } = extent(b), from = onMap(b, u, v1 + 0.05); let best = { d: 15, at: from }; for (const w of lines) { const q = nearest(from, w.p); if (q.d < best.d) best = q; }
    const d = Math.hypot(best.at[0] - from[0], best.at[1] - from[1]); if (d < 0.8 || ((best.at[0] - from[0]) * b.up[0] + (best.at[1] - from[1]) * b.up[1]) / d < 0.3) continue;
    landing(to.wall, from, LANES.some((l) => nearest(best.at, l.flat()).d < 0.1) ? between(from, best.at, Math.max(0.2, 1 - (HALF + 0.05) / d)) : best.at, y, wide, land); counts.paved++;
  }
  yield;
  // Lamps beside the lanes and the paths that go past the blocks.
  for (const w of lines) {
    const p = Array.from({ length: w.p.length / 2 }, (_, i): Spot => [w.p[2 * i], w.p[2 * i + 1]]); if (p.length < 2 || w.w > 3.5) continue; let last = -14;
    for (const { at, n, s } of walk(p, 2)) {
      if (s - last < 24 || !mine(at[1]) || !blocks.some((b) => nearest(at, [...outline(b).flat(), ...outline(b)[0]]).d < 9)) continue;
      for (const e of [1, -1]) { const o = (w.w / 2 + 0.55) * e, q: Spot = [at[0] + n[0] * o, at[1] + n[1] * o]; if (!free(q, 0.3) || counts.lamps.some((m) => Math.hypot(m[0] - q[0], m[1] - q[1]) < 14)) continue; lamp(by, q, land(...q)); counts.lamps.push(q); last = s; break; }
    }
    yield;
  }
  // Fences with bushes before them, from house to house along the lanes.
  const low = BLOCKS.filter((b) => ownerOf(b) === 'liabakken' && b.stairs === 1).sort((a, b) => b.at[1] - a.at[1]);
  for (let i = 0; i + 1 < low.length; i++) {
    const b = low[i], c = low[i + 1]; if (!blocks.includes(b)) continue; const p = onMap(b, extent(b).u1 - 1.4, 1.5), q = onMap(c, extent(c).u0 + 1.4, 1.5), long = Math.hypot(p[0] - q[0], p[1] - q[1]); if (long > 26) continue;
    counts.fences += fence(by, p, q, land, walls); const l = line(p, q), hill = l.nx * b.up[0] + l.nz * b.up[1] > 0 ? 1 : -1;
    for (let t = 0.8; t < long - 0.5; t += 1.15) for (const o of [0.9, 2.1]) { const [x, z] = between(p, q, t / long); if (dice(t + i, o) < 0.75) grow([x + l.nx * o * hill, z + l.nz * o * hill], Math.round(t * 10) + i * 100 + o, 0.35); }
    yield;
  }
  for (const b of blocks) {
    const { u0, u1, v1 } = extent(b), doors = (DOORS[b.id] ?? []).map((d) => d[0]), owner = ownerOf(b), open = (u: number): boolean => doors.some((d) => Math.abs(d - u) < 2.6);
    if (b.stairs === 1) { for (let u = u0 + 2; u < u1 - 1.5; u += 1.3) if (!open(u) && dice(u, b.id % 97) < 0.6) grow(onMap(b, u, v1 + 0.8), Math.round(u * 10) + (b.id % 1000), 0.3, 0.8); yield; continue; }
    // Clipped hedges before the galleries, with a rounder bush here and there; at Liabakken bushes in a bed.
    for (let u = u0 + 1.2; u < u1 - 3; u += 2.5) {
      if (open(u) || open(u + 2.4)) continue; const s = onMap(b, u + 1.2, v1 + 1.5), seed = Math.round(u * 10) + (b.id % 1000);
      if (owner === 'liabakken') { grow(onMap(b, u + 0.6, v1 + 1.3), seed, 0.35); grow(onMap(b, u + 1.7, v1 + 1.7), seed + 1, 0.35); continue; }
      if (dice(seed, 9) < 0.22) { grow(s, seed, 0, 1.3); continue; } if (!free(onMap(b, u, v1 + 1.5), 0.6) || !free(onMap(b, u + 2.4, v1 + 1.5), 0.6)) continue;
      const y = Math.min(land(...onMap(b, u, v1 + 1.5)), land(...onMap(b, u + 2.4, v1 + 1.5))) - 0.2, c = HEDGE[seed & 1], h = Math.abs(land(...onMap(b, u, v1 + 1.5)) - land(...onMap(b, u + 2.4, v1 + 1.5))) + 0.95 + dice(seed, 3) * 0.12;
      by.wall.box(s[0], y, s[1], b.up[1], -b.up[0], 0.95, h, 2.44, c); prism(walls, [onMap(b, u, v1 + 1), onMap(b, u + 2.4, v1 + 1), onMap(b, u + 2.4, v1 + 2), onMap(b, u, v1 + 2)], y, y + h); counts.hedges++;
    }
    yield;
  }
  const nine = blocks.find((b) => b.id === PLAY.block); if (nine) { playground(to, nine, land); yield; }
  const north = blocks.find((b) => b.id === 166685734); if (north) { stair(to, north, land); yield; }
  return counts;
}

/** A tower with a slide, a sandpit, a table with benches, and two red animals on springs. */
function playground(to: Set, b: Block, land: Land): void {
  const d: Spot = [b.up[1], -b.up[0]], at = (u: number, v: number): Spot => onMap(b, PLAY.u + u, PLAY.v + v), w = to.wall, box = (u: number, v: number, y: number, along: number, across: number, up: number, c: RGB): void => { const [x, z] = at(u, v); w.box(x, y, z, ...d, across, up, along, c); };
  const patch = (u: number, v: number, a: number, c: number, col: RGB, lift: number): void => { const N = 3; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const p = (k: number, l: number): Vec => { const [x, z] = at(u - a / 2 + (a * k) / N, v - c / 2 + (c * l) / N); return [x, land(x, z) + lift, z]; }; w.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), col); } };
  patch(3.2, 0, 6.4, 4, GRAVEL, 0.05); { // the tower, and the slide down towards the north
    const y = land(...at(2, 0)); for (const [u, v] of [[1.3, -0.65], [2.7, -0.65], [1.3, 0.65], [2.7, 0.65]]) box(u, v, y - 0.3, 0.1, 0.1, 3, WOOD); box(2, 0, y + 1.25, 1.5, 1.4, 0.1, WOOD); for (const v of [-0.68, 0.68]) box(2, v, y + 1.35, 1.4, 0.05, 0.7, GREEN);
    const p = (u: number, v: number, h: number): Vec => { const [x, z] = at(u, v); return [x, y + h, z]; }; for (const e of [-1, 1]) { const o = [p(1.1, e * 0.9, 2.65), p(2.9, e * 0.9, 2.65), p(2.9, 0, 3.4), p(1.1, 0, 3.4)] as const; w.quad(...o, GREEN); w.quad(o[1], o[0], o[3], o[2], GREEN); }
    const foot = land(...at(5.6, 0)) - y + 0.25; w.quad(p(2.75, 0.28, 1.35), p(5.6, 0.28, foot), p(5.6, -0.28, foot), p(2.75, -0.28, 1.35), STEEL); w.quad(p(2.75, -0.28, 1.35), p(5.6, -0.28, foot), p(5.6, 0.28, foot), p(2.75, 0.28, 1.35), STEEL);
    for (const v of [-0.3, 0.3]) for (const e of [0, 1]) { const o = [p(2.75, v, 1.3), p(5.6, v, foot - 0.05), p(5.6, v, foot + 0.15), p(2.75, v, 1.6)] as const; if (e) w.quad(...o, RED); else w.quad(o[1], o[0], o[3], o[2], RED); } for (let i = 1; i < 5; i++) box(1.2, 0, y + i * 0.26, 0.05, 0.6, 0.05, STEEL);
  }
  { const y = land(...at(-1.6, 0.2)); for (const [u, v, a, c] of [[-1.6, -1.2, 3, 0.16], [-1.6, 1.6, 3, 0.16], [-3.1, 0.2, 0.16, 2.9], [-0.1, 0.2, 0.16, 2.9]]) box(u, v, y - 0.4, a, c, 0.72, WOOD); box(-1.6, 0.2, y - 0.3, 2.9, 2.7, 0.45, SAND); }
  { const y = Math.max(land(...at(-6, 0)), land(...at(-6, 0.7))); patch(-6, 0, 3, 3, PAVED, 0.05); box(-6, 0, y + 0.7, 1.9, 0.75, 0.06, WOOD); for (const v of [-0.72, 0.72]) box(-6, v, y + 0.42, 1.9, 0.28, 0.05, WOOD); for (const u of [-6.7, -5.3]) { box(u, 0, y - 0.2, 0.08, 1.5, 0.62, WOOD); box(u, 0, y - 0.2, 0.1, 0.1, 0.9, WOOD); } }
  for (const [u, v] of [[-9.4, -0.4], [7.8, -0.8]]) { const [x, z] = at(u, v), y = land(x, z); w.post(x, y - 0.2, z, 0.09, 0.62, STEEL, 8); box(u, v, y + 0.42, 0.8, 0.24, 0.34, RED); box(u + 0.36, v, y + 0.7, 0.26, 0.2, 0.36, RED); box(u - 0.3, v, y + 0.7, 0.14, 0.2, 0.2, RED); box(u + 0.16, v, y + 0.86, 0.05, 0.62, 0.05, STEEL); }
}
/** The stair of steel from the lane up along the end of 66 to 72. */
function stair(to: Set, b: Block, land: Land): void {
  const { u0, v0, v1 } = extent(b), U = u0 - 1.1, d: Spot = [b.up[0], b.up[1]], from = v0 + 0.5, till = v1, y0 = land(...onMap(b, U, from)), y1 = land(...onMap(b, U, till)); let lift = 0.1; for (let v = from; v < till; v += 1) lift = Math.max(lift, land(...onMap(b, U, v)) - (y0 + ((y1 - y0) * (v - from)) / (till - from)) + 0.12);
  const n = Math.max(4, Math.round((y1 - y0) / 0.175)), y = (v: number): number => y0 + lift + ((y1 - y0) * (v - from)) / (till - from), run = (till - from) / n, w = to.wall;
  for (let i = 0; i < n; i++) { const v = from + (i + 0.5) * run, [x, z] = onMap(b, U, v); w.box(x, y(v) - 0.05, z, ...d, 1.3, 0.05, run * 0.96, STEEL); }
  for (const e of [-0.68, 0.68]) {
    const p = (v: number, h: number): Vec => { const [x, z] = onMap(b, U + e, v); return [x, y(v) + h, z]; };
    for (const [h0, h1] of [[-0.25, 0.02], [0.5, 0.54], [0.98, 1.04]]) { w.quad(p(from, h0), p(till, h0), p(till, h1), p(from, h1), CAP); w.quad(p(till, h0), p(from, h0), p(from, h1), p(till, h1), CAP); }
    for (let v = from + 0.1; v < till; v += 1.9) { const [x, z] = onMap(b, U + e, v); w.box(x, land(x, z) - 0.3, z, ...d, 0.06, y(v) + 1.02 - land(x, z) + 0.3, 0.06, CAP); }
  }
}
