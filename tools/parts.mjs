// Large houses that stand in steps, as a tower over a row of shops: the map has one outline for them, and the laser sees roofs at several heights. Here such an outline
// is cut along the house's own walls wherever the roof makes a step, and each part gets the height and the roof of its own.
//   node tools/parts.mjs measure <map> <folder of the laser's pictures> [more]   writes data/raw/city/parts.json, for the next build; `more`: for a map that was built with that file, whose houses stand in parts already: only those with yards and the largest, the others stay as they are
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { inside } from './osm.mjs';
import { COARSE, EDGE, N, SQUARE, picture } from './greenery.mjs';
import { measure, plainRings, plainYards, spotOf } from './city.mjs';
import { readSquare } from './squares.mjs';

const FILE = 'data/raw/city/parts.json', SIZE = 500;
/** Houses smaller than `LEAST` stay whole, those over `LARGE` may have many parts; no part is smaller than `PART` m² or narrower than `THIN` metres; and a step is at least `STEP` metres high. */
const LEAST = 250, LARGE = 1500, PART = 45, THIN = 4, STEP = 3;
const areaOf = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const mid = (l) => { const s = [...l].sort((a, b) => a - b); return s[s.length >> 1]; };

/** Rings (an outline, and yards that run the other way round) cut by the line where `axis` (0 or 1) is `at`: the pieces on both sides, those below first. */
export function cutRings(rings, axis, at) {
  const on = [], q = [], side = (p) => { const d = p[axis] - at; return Math.abs(d) < 1e-4 ? 1e-4 : d; };
  for (const ring of rings) { const own = []; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], s = side(a), t = side(b); own.push({ p: a, s }); if (s * t < 0) { const k = s / (s - t), m = { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], s: 0 }; own.push(m); on.push(m); } }); own.forEach((m, i) => { m.next = own[(i + 1) % own.length]; }); q.push(...own); }
  if (!on.length || on.length % 2) return [[], []];
  on.sort((a, b) => a.p[1 - axis] - b.p[1 - axis]); on.forEach((m, i) => { m.to = on[i ^ 1]; });
  const sides = [[], []];
  for (const [n, sign] of [[0, -1], [1, 1]]) { const seen = new Set(); for (const from of q) { if (Math.sign(from.s) !== sign || seen.has(from)) continue; const out = []; let m = from, guard = 0; do { out.push(m.p); seen.add(m); m = m.next; if (m.s === 0) { out.push(m.p); m = m.to; out.push(m.p); m = m.next; } } while (m !== from && ++guard < 4 * q.length); if (guard < 4 * q.length && out.length > 2) sides[n].push(out.filter((p, i) => { const o = out[(i + 1) % out.length]; return Math.hypot(p[0] - o[0], p[1] - o[1]) > 0.05; })); } }
  return sides;
}
/** The same for one ring without yards. */
export const cut = (ring, axis, at) => cutRings([ring], axis, at);
/** An outline with its yards ({ r, holes }) cut in two or more, each piece with the yards that are left in it. */
function split({ r, holes }, axis, at) {
  const way = Math.sign(areaOf(r)), out = []; for (const l of cutRings([r, ...holes], axis, at)) { const mine = l.filter((q) => Math.sign(areaOf(q)) === way).map((q) => ({ r: q, holes: [] })); for (const h of l) if (Math.sign(areaOf(h)) !== way && Math.abs(areaOf(h)) > 0.8) mine.find((q) => inside(h[0], q.r))?.holes.push(h); out.push(...mine); }
  return out.filter((q) => Math.abs(areaOf(q.r)) > 0.8);
}
/** The parts of a house as rings, or `undefined` if its roof has no steps. `dom(x, z)` is how high the surface is. If it has yards, it is cut through each of them too, so that no part has one. */
export function parts(p, dom, yards = []) {
  if (Math.abs(areaOf(p)) < LEAST) return undefined;
  // Along the direction that most of its walls have.
  let best = 0, ang = 0; const dirs = p.map((a, i) => { const b = p[(i + 1) % p.length]; return [Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1])]; }); for (const [a] of dirs) { const s = dirs.reduce((t, [b, l]) => t + (Math.abs(Math.sin(2 * (b - a))) < 0.09 ? l : 0), 0); if (s > best) { best = s; ang = a; } }
  const c = Math.cos(ang), s = Math.sin(ang), o = p[0], to = ([x, z]) => [(x - o[0]) * c + (z - o[1]) * s, -(x - o[0]) * s + (z - o[1]) * c], back = ([u, v]) => [o[0] + u * c - v * s, o[1] + u * s + v * c], ring = p.map(to), way = Math.sign(areaOf(p)), open = yards.map((h) => (Math.sign(areaOf(h)) === way ? [...h].reverse() : h).map(to)), solid = (q, r, holes) => inside(q, r) && !holes.some((h) => inside(q, h)), net = (q) => Math.abs(areaOf(q.r)) - q.holes.reduce((n, h) => n + Math.abs(areaOf(h)), 0);
  const us = ring.map((q) => q[0]), vs = ring.map((q) => q[1]), u0 = Math.floor(Math.min(...us)), v0 = Math.floor(Math.min(...vs)), w = Math.ceil(Math.max(...us)) - u0, d = Math.ceil(Math.max(...vs)) - v0, grid = new Float32Array(w * d).fill(NaN);
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const q = [u0 + i + 0.5, v0 + j + 0.5]; if (solid(q, ring, open)) { const y = dom(...back(q)); if (Number.isFinite(y) && y > -20) grid[j * w + i] = y; } }
  // A mast or a tree over the roof is not a part of it: each spot counts as the middle one of the nine round it.
  const calm = new Float32Array(w * d).fill(NaN); for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { if (Number.isNaN(grid[j * w + i])) continue; const l = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const y = i + a >= 0 && i + a < w && j + b >= 0 && j + b < d ? grid[(j + b) * w + i + a] : NaN; if (!Number.isNaN(y)) l.push(y); } if (l.length > 3) calm[j * w + i] = mid(l); }
  const done = [], work = [{ r: ring, holes: open }], most = Math.max(open.length ? 30 : 14, Math.min(40, Math.round(Math.abs(areaOf(p)) / 250))); let cuts = 0;
  while (work.length) {
    const one = work.pop(), { r, holes } = one, spots = []; const ru = r.map((q) => q[0]), rv = r.map((q) => q[1]); for (let i = Math.max(0, Math.floor(Math.min(...ru)) - u0); i < Math.min(w, Math.ceil(Math.max(...ru)) - u0); i++) for (let j = Math.max(0, Math.floor(Math.min(...rv)) - v0); j < Math.min(d, Math.ceil(Math.max(...rv)) - v0); j++) { const y = calm[j * w + i]; if (!Number.isNaN(y) && solid([u0 + i + 0.5, v0 + j + 0.5], r, holes)) spots.push([u0 + i + 0.5, v0 + j + 0.5, y]); }
    let found; if (cuts < most && spots.length > 2 * PART) {
      const all = spots.reduce((t, q) => t + q[2], 0), sq = spots.reduce((t, q) => t + q[2] ** 2, 0), sse = sq - all ** 2 / spots.length; let top = sse * Math.max(0.06, Math.min(0.25, LARGE / 4 / spots.length)) + spots.length * 0.3; // one cut does less for a large house, that has many parts
      for (const axis of [0, 1]) {
        const by = [...spots].sort((a, b) => a[axis] - b[axis]); let n = 0, sum = 0, ss = 0;
        for (let k = 0; k + 1 < by.length; k++) { n++; sum += by[k][2]; ss += by[k][2] ** 2; if (by[k + 1][axis] - by[k][axis] < 0.5 || n < PART || by.length - n < PART) continue; const gain = sse - (ss - sum ** 2 / n) - (sq - ss - (all - sum) ** 2 / (by.length - n)); if (gain <= top) continue; const at = (by[k][axis] + by[k + 1][axis]) / 2, near = (f, t) => by.filter((q) => q[axis] > at + f && q[axis] < at + t).map((q) => q[2]), a = near(-3.2, -0.8), b = near(0.8, 3.2); if (a.length < 4 || b.length < 4 || Math.abs(mid(a) - mid(b)) < STEP * 0.75 || Math.abs(mid(by.slice(0, n).map((q) => q[2])) - mid(by.slice(n).map((q) => q[2]))) < STEP) continue; top = gain; found = [axis, at]; }
      }
    }
    if (!found) { done.push(one); continue; }
    // To the corner of the house that is nearest, as steps mostly stand over one.
    const [axis, at] = found, corner = [r, ...holes].flat().map((q) => q[axis]).filter((v) => Math.abs(v - at) < 1.3).sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0], tries = corner === undefined ? [at] : [corner + 0.02, corner - 0.02, at]; let ok = false;
    for (const t of tries) { const pieces = sound(one, axis, t); if (!pieces) continue; work.push(...pieces); cuts++; ok = true; break; }
    if (!ok) done.push(one);
  }
  if (!cuts) return undefined;
  // What still has a yard is cut along one of its walls, so that a whole wing comes off, or else through the middle of it.
  const out = []; while (done.length) {
    const q = done.pop(); if (!q.holes.length) { out.push(q.r); continue; } if (out.length + done.length > 60) return undefined;
    const h = q.holes[0], tries = [0, 1].flatMap((axis) => { const l = h.map((e) => e[axis]), a = Math.min(...l), b = Math.max(...l), o = h.map((e) => e[1 - axis]), wide = Math.max(...o) - Math.min(...o), mouth = (t) => { const c = h.flatMap((e, i) => { const f = h[(i + 1) % h.length]; return (e[axis] - t) * (f[axis] - t) < 0 ? [e[1 - axis] + ((f[1 - axis] - e[1 - axis]) * (t - e[axis])) / (f[axis] - e[axis])] : []; }); return c.length ? (Math.max(...c) - Math.min(...c)) / wide : 0; }; return [[axis, a + 0.02, mouth(a + 0.02) > 0.6 ? 1 : 3], [axis, b - 0.02, mouth(b - 0.02) > 0.6 ? 1 : 3], [axis, (a + b) / 2, 2]]; }).sort((a, b) => a[2] - b[2]);
    let pieces; for (const [axis, t] of tries) { pieces = sound(q, axis, t); if (pieces) break; } if (!pieces) return undefined; done.push(...pieces);
  }
  return out.map((r) => r.map(back));

  /** The pieces of a cut, unless one of them is too small or too narrow to be a part, or something was lost. */
  function sound(q, axis, t) { const l = split(q, axis, t); return l.length < 2 || l.some((e) => { const x = e.r.map((v) => v[0]), y = e.r.map((v) => v[1]); return net(e) < PART * 0.6 || Math.min(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)) < THIN; }) || Math.abs(l.reduce((n, e) => n + net(e), 0) - net(q)) > 3 ? undefined : l; }
}
/** A ring in decimetres without the spikes that rounding makes of a cut close to a corner: out and straight back again. */
export function tidy(ring) {
  const p = ring.map((q) => [...q]);
  for (let i = 0, still = 0; p.length > 3 && still <= p.length; i++) {
    const n = p.length, a = p[(i + n - 1) % n], b = p[i % n], c = p[(i + 1) % n], ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], l = Math.hypot(ux, uz), m = Math.hypot(vx, vz);
    if (!l || !m || (ux * vx + uz * vz < 0 && Math.abs(ux * vz - uz * vx) / Math.max(l, m) < 1.5)) { p.splice(i % n, 1); still = 0; i -= 2; if (i < -1) i = p.length - 2; } else still++;
  }
  return p;
}
/** Whether a ring in decimetres crosses itself, or has a corner as sharp as a wedge. */
export function pinched(p) {
  const n = p.length, turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n], c = p[(i + 2) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.hypot(c[0] - b[0], c[1] - b[1]); if ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < -0.985 * l * m && Math.min(l, m) > 6) return true;
    for (let j = i + 2; j < n; j++) { if (!i && j === n - 1) continue; const d = p[j], e = p[(j + 1) % n]; if (turn(a, b, d) * turn(a, b, e) < 0 && turn(d, e, a) * turn(d, e, b) < 0) return true; }
  }
  return false;
}
/** How far some corners reach, along x and along z. */
const box = (l) => [0, 1].flatMap((c) => { const v = l.map((q) => q[c]); return [Math.min(...v), Math.max(...v)]; });
/** Houses that the cutting cannot manage, as the laser saw cranes over them: each part is [u0, v0, u1, v1, metres high] in a frame at x, z with u along (ux, uz) and v along (uz, -ux), and all have flat roofs. */
export const BY_HAND = [
  { name: 'Mariakvartalet', x: 1761.61, z: 1555.11, ux: 0.3151, uz: -0.9491, parts: [[-46, 21, -9, 37, 26], [-9, 16.5, 13.5, 37, 20.5], [13.5, 21, 46, 37, 28], [29, 7, 46, 21, 26.5], [29, -11, 46, 7, 17.5], [29, -20.5, 46, -11, 26], [25, -37, 46, -20.5, 26], [12, -37, 25, -20.5, 23], [-12, -37, 12, -20.5, 26], [-24, -37, -12, -20.5, 17], [-46, -37, -24, -20.5, 23.2], [-46, -20.5, -31.5, -5, 23], [-46, -5, -31.5, 21, 17]] },
];
/** An outline cut to the parts of one of BY_HAND. */
export function byHand({ x, z, ux, uz, parts: l }, ring) {
  const to = ([a, b]) => [(a - x) * ux + (b - z) * uz, (a - x) * uz - (b - z) * ux], back = ([u, v]) => [x + u * ux + v * uz, z + u * uz - v * ux], own = ring.map(to);
  const clip = (p, axis, at, up) => p.flatMap((a, i) => { const b = p[(i + 1) % p.length], s = (a[axis] - at) * up, t = (b[axis] - at) * up, k = s / (s - t); return [...(s >= 0 ? [a] : []), ...(s * t < 0 ? [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]] : [])]; });
  return l.map(([u0, v0, u1, v1, h]) => ({ m: [Math.round(h * 10), 0, 0], ring: clip(clip(clip(clip(own, 0, u0, 1), 0, u1, -1), 1, v0, 1), 1, v1, -1).map((q) => back(q).map((c) => Math.round(c * 10) / 10)) })).filter((q) => q.ring.length > 2);
}
/** What is known of the parts of a house: a list of { ring, m } with `m` as from measure(), or `undefined`. Houses may begin at the same corner and be as large, so its outline has to reach as far as the parts do. */
export function partsOf() {
  const known = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
  const pairs = (r) => r.reduce((t, v, i) => (i % 2 ? (t.at(-1).push(v), t) : [...t, [v]]), []);
  return (first, area, ring) => {
    const hand = BY_HAND.find((q) => inside([q.x, q.z], ring)); if (hand) return byHand(hand, ring);
    const at = box(ring), l = known[spotOf(first)]?.find((q) => Math.abs(q.a - area) < Math.max(3, area * 0.02) && (q.b ?? box(q.p.flatMap(({ r }) => pairs(r))).map((v) => v / 10)).every((v, i) => Math.abs(v - at[i]) < 0.5));
    const out = l?.p.map(({ m, r }) => ({ m, ring: tidy(pairs(r)) })); if (!out || out.some((q) => q.ring.length < 3 || pinched(q.ring))) return undefined;
    return out.map(({ m, ring: r }) => ({ m, ring: r.map((q) => q.map((v) => v / 10)) }));
  };
}
async function measureAll(map, keep, only) {
  const todo = new Map(), pics = new Map(), out = only ? JSON.parse(readFileSync(FILE, 'utf8')) : {}; let n = 0, houses = 0, count = 0;
  for (const f of readdirSync(`${map}/chunks`)) { const c = readSquare(`${map}/chunks/${f}`), [i, j] = f.replace('.json', '').split('_').map((v) => v * SIZE); const yards = plainYards(c, i, j); plainRings(c, i, j).forEach((p, n) => { p.yards = yards.get(n) ?? []; if (Math.abs(areaOf(p)) < LEAST || (only && !p.yards.length && Math.abs(areaOf(p)) < LARGE)) return; const k = `${Math.floor(p[0][0] / SQUARE)}_${Math.floor(p[0][1] / SQUARE)}`; if (!todo.has(k)) todo.set(k, []); todo.get(k).push(p); }); }
  const get = async (k) => { if (!pics.has(k)) { const [i, j] = k.split('_').map(Number); let v; try { v = existsSync(`${keep}/${k}-dom.tif`) ? { dom: await picture('dom', i, j, keep), dtm: await picture('dtm', i, j, keep) } : undefined; } catch { v = undefined; } pics.set(k, v); if (pics.size > 24) pics.delete(pics.keys().next().value); } return pics.get(k); };
  for (const k of [...todo.keys()].sort((a, b) => { const [i, j] = a.split('_').map(Number), [x, y] = b.split('_').map(Number); return i - x || j - y; })) {
    for (const p of todo.get(k)) {
      houses++; const mine = new Map(); for (const [x, z] of p) { const q = `${Math.floor(x / SQUARE)}_${Math.floor(z / SQUARE)}`; if (!mine.has(q)) mine.set(q, await get(q)); }
      const cell = (kind) => (x, z) => { const i = Math.floor(x / SQUARE), j = Math.floor(z / SQUARE), g = mine.get(`${i}_${j}`)?.[kind]; if (!g) return undefined; return kind === 'dom' ? g[Math.min(N - 1, Math.floor(z - j * SQUARE + EDGE)) * N + Math.min(N - 1, Math.floor(x - i * SQUARE + EDGE))] : g[Math.min(COARSE - 1, Math.floor(((z - j * SQUARE) / SQUARE) * COARSE)) * COARSE + Math.min(COARSE - 1, Math.floor(((x - i * SQUARE) / SQUARE) * COARSE))]; };
      const spot = spotOf(p[0]), a = Math.round(Math.abs(areaOf(p))); if (only && out[spot]) { out[spot] = out[spot].filter((q) => Math.abs(q.a - a) > 2); if (!out[spot].length) delete out[spot]; } const l = parts(p, cell('dom'), p.yards); if (!l) continue; let m = l.map((r) => ({ r, m: measure(r, cell('dom'), cell('dtm')) })); const gone = m.filter((q) => !q.m || q.m[0] < 20).reduce((n, q) => n + Math.abs(areaOf(q.r)), 0); if (gone > a * 0.15 || (gone && a < LARGE)) continue; m = m.filter((q) => q.m?.[0] >= 20); // parts where nothing stands: the house is younger than the picture, or half of it is gone; of a large one a corner may be, and is left out
      (out[spot] ??= []).push({ a, ...(gone && { b: box(p) }), p: m.map(({ m: q, r }) => ({ m: q, r: r.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]) })) }); count++;
    }
    if (++n % 200 === 0) console.log(`${n} of ${todo.size} squares, ${count} of ${houses} houses stand in steps`);
  }
  writeFileSync(FILE, JSON.stringify(out)); console.log(`${count} of ${houses} houses of more than ${LEAST} m² stand in steps, in ${Object.values(out).flat().reduce((t, q) => t + q.p.length, 0)} parts`);
}
if (process.argv[1]?.endsWith('parts.mjs') && process.argv[2] === 'measure') await measureAll(process.argv[3], process.argv[4], process.argv[5] === 'more');
