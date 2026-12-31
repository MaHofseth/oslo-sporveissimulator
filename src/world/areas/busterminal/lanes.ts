/** The bus terminal under Galleri Oslo: ceiling, pillars and lamps over the lanes, platforms with their kerbs, what is painted on the asphalt, the glass hall with what is seen of its inside, and the signs. */
import { Kind, lamps } from '../../../shade/lamps';
import { DECKS, out } from '../../decks';
import type { Works } from '../../decks/model';
import { rgb, type RGB } from '../../mesh';
import { BAYS, CURVE, CURVE_UP, HALL, KERB, PILLARS, PITCH, POSTS, PLATFORMS, SOFFIT, STORE, WAY, YARD, at, bay, from, inRing, tongue, type Spot2 } from './plan';
import { SLAB, type Ground } from './house';
import { WHITE, bar, block, cell, lid, outward, post, pt, sheet, sign, type Kit, type Uv } from './look';

const YELLOW = rgb('#e2b33a'), PAINT = rgb('#d9d9d2'), RED = rgb('#b3262b'), STONE = rgb('#b7b4ab'), DARK = rgb('#2d3136'), CONCRETE = rgb('#a5a197'), BLACK = rgb('#191c1f'), BIN = rgb('#3c4145'), STEEL = rgb('#8f979b'), SEAT = rgb('#8a5f3c'), COUNTER = rgb('#e9e6de'), FLOOR = rgb('#a69d8c'), TILE: RGB = [255, 255, 255];
const mix = (a: Spot2, b: Spot2, t: number): Spot2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], long = (a: Spot2, b: Spot2): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** An outline in strips across `u`, each with straight sides, so that a floor can follow the ground: where it begins and ends, and its edges there. */
export function strips(ring: readonly Spot2[], step: number, f: (u0: number, u1: number, a: readonly [number, number], b: readonly [number, number]) => void): void {
  const us = ring.map((p) => p[0]), lo = Math.min(...us), hi = Math.max(...us), cuts = [...us]; for (let u = Math.ceil(lo / step) * step; u < hi; u += step) cuts.push(u);
  const l = [...new Set(cuts.map((u) => Math.round(u * 1000) / 1000))].sort((a, b) => a - b);
  for (let i = 1; i < l.length; i++) {
    const [u0, u1] = [l[i - 1], l[i]], m = (u0 + u1) / 2, hit: [mid: number, a: number, b: number][] = []; if (u1 - u0 < 0.01) continue;
    ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length]; if (p[0] > m === q[0] > m) return; const v = (u: number): number => p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0]); hit.push([v(m), v(u0), v(u1)]); });
    hit.sort((a, b) => a[0] - b[0]); for (let k = 1; k < hit.length; k += 2) f(u0, u1, [hit[k - 1][1], hit[k - 1][2]], [hit[k][1], hit[k][2]]);
  }
}
/** Such a floor, so many metres over the ground. */
function floor(put: (a: ReturnType<typeof pt>, b: ReturnType<typeof pt>, c: ReturnType<typeof pt>, d: ReturnType<typeof pt>) => void, ring: readonly Spot2[], land: Ground, up: number, step = 4): void {
  strips(ring, step, (u0, u1, a, b) => { const n = Math.max(1, Math.ceil(Math.max(b[0] - a[0], b[1] - a[1]) / 5)), y = (u: number, v: number) => pt([u, v], land(u, v) + up); for (let k = 0; k < n; k++) { const v = (p: number, i: 0 | 1): number => a[i] + ((b[i] - a[i]) * p) / n; put(y(u0, v(k + 1, 0)), y(u1, v(k + 1, 1)), y(u1, v(k, 1)), y(u0, v(k, 0))); } });
}

/** The columns of the store in the yard: white as high as a bus, with a band of yellow. */
export function columns(k: Kit, land: Ground): void { for (const { at: p, r, high } of PILLARS) if (p[1] < -10) { const y = land(...p) - 0.4; post(k.front, p, y, r, 5, rgb('#dcdcd6'), 14); post(k.front, p, y + 5, r, high - y - 5, CONCRETE, 14); post(k.front, p, y + 1.75, r + 0.01, 0.16, rgb('#c9d63a'), 14); } }

export function* under(k: Kit, land: Ground): Generator<void> {
  // The ceiling: boards of dark wool, in fields between the beams.
  const m = k.shade, fields = (u0: number, u1: number, v0: number, v1: number): void => { const n = Math.round((u1 - u0) / 6.7), q = Math.round((v1 - v0) / 6.7), w = (u1 - u0) / n, d = (v1 - v0) / q; for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const u = u0 + i * w, v = v0 + j * d; m.quad(pt([u, v], SLAB), pt([u + w, v], SLAB), pt([u + w, v + d], SLAB), pt([u, v + d], SLAB), WHITE, 255, cell('ceiling')); } };
  fields(-98.3, -43.4, 0, 33); fields(-5.9, 171.6, 0, 33.9); yield; fields(-121.5, -98.3, 10.8, 33.9); yield;
  // White discs over the platform along the bays, and small square lamps everywhere.
  const disc = (u: number, v: number): void => { const n = 18; lid(k.inside, Array.from({ length: n }, (_, i): Spot2 => [u + Math.cos((i / n) * 6.2832) * 1.55, v + Math.sin((i / n) * 6.2832) * 1.55]), SLAB - 0.09, 'flat', rgb('#98968e'), true); };
  const square = (u: number, v: number, y: number, light: boolean): void => { const s = 0.17; k.lit.quad(pt([u - s, v - s], y), pt([u + s, v - s], y), pt([u + s, v + s], y), pt([u - s, v + s], y), rgb('#fff2d6'), 255, cell('light')); if (light) { const [x, z] = at(u, v); lamps.add(x, y - 0.1, z, { kind: Kind.tunnel, power: 1.35, reach: 1.4 }); } };
  for (let i = 0; i < 10; i++) disc(PITCH * 2 * i + 0.4, 5.4); for (let i = 0; i < 3; i++) disc(-55 - i * 13.4, 6);
  for (let i = 0; i < 26; i++) for (const v of [2.6, 24.6, 29.6]) { const u = i * PITCH - 2.6; if (v < 3 && u > 140) continue; square(u, v, SLAB - 0.03, i % 2 === 0 && v !== 29.6); }
  for (let i = 0; i < 8; i++) for (const v of [2.8, 24.4, 29.4]) square(-47 - i * 6.6, v, SLAB - 0.03, i % 2 === 0 && v !== 29.4);
  for (const [u, v] of [[-104, 15], [-104, 27], [-116, 15], [-116, 27], [148, 8], [148, 17], [165, 8], [165, 17]]) square(u, v, SLAB - 0.03, true);
  for (let i = 0; i < 10; i++) for (const v of [-18, -24]) square(76 + i * 6.7, v, STORE - 0.03, i % 2 === 0 && v === -18); yield;
  for (const [u, v] of POSTS) { const y = land(u, v), [x, z] = at(u, v), s = v < -15 ? 1 : -1; post(k.front, [u, v], y - 0.3, 0.09, 8.3, DARK, 8); block(k.front, u, v + 0.5 * s, y + 7.95, 0.34, 1.1, 0.14, 'flat', DARK); block(k.lit, u, v + 0.6 * s, y + 7.9, 0.26, 0.7, 0.05, 'light', rgb('#fff2d6')); lamps.add(x, y + 7.8, z, { power: 1.15, reach: 1.9 }); }
  // Floodlights under the edge of the roof light the yard, and the hall what lies before its glass.
  const spill = (u: number, v: number, y: number, power: number, reach: number): void => { const [x, z] = at(u, v); lamps.add(x, y, z, { kind: Kind.stop, power, reach }); };
  for (const u of [-85, -62, 12, 39, 66, 93, 120, 147]) { block(k.front, u, -0.45, 19.55, 0.5, 0.7, 0.3, 'flat', DARK); k.lit.quad(pt([u - 0.2, -0.75], 19.53), pt([u + 0.2, -0.75], 19.53), pt([u + 0.2, -0.2], 19.53), pt([u - 0.2, -0.2], 19.53), rgb('#fff2d6'), 255, cell('light')); spill(u, -9, 9, 1.5, 2.3); }
  for (let u = 4; u < 128; u += PITCH * 2) { spill(u, 6.5, 5.5, 1.15, 1.1); spill(u, 21.5, 5.5, 1.15, 1.1); } for (const u of [-52, -66, -80]) { spill(u, 8, 5.5, 1.15, 1.1); spill(u, 21, 5.5, 1.15, 1.1); }
  // The pillars of the bridges that stand in the yard are white there, with a band of red.
  for (const d of DECKS) for (const p of d.plan.piers ?? []) if (typeof p.size === 'number') for (const o of p.at) { const [x, , z] = out(d.at(p.s), o), [u, v] = from(x, z); if (!inRing(YARD, u, v) || inRing(HALL, u, v)) continue; const y = land(u, v); post(k.front, [u, v], y - 0.3, p.size + 0.02, 4.6, rgb('#d9d9d3'), 14); post(k.front, [u, v], y + 1.5, p.size + 0.03, 0.75, RED, 14); }
  // Pillars: dark along the bays with a band of yellow, plain towards the street, and white below under the store.
  for (const { at: p, r, high } of PILLARS) { if (p[1] < -10) continue; const y = land(...p) - 0.4, to = m; post(to, p, y, r, high + 0.3 - y, p[1] < 10 && p[0] > -92 ? DARK : CONCRETE, 14); if (p[1] < 10) post(to, p, y + 1.75, r + 0.01, 0.16, rgb('#c9d63a'), 14); }
  yield;
}

export function* platforms(to: Works, k: Kit, land: Ground): Generator<void> {
  for (const { name, ring } of PLATFORMS) {
    floor((a, b, c, d) => to.road.quad(a, b, c, d, TILE), ring, land, KERB); yield;
    const q = outward(ring); q.forEach((a, i) => { const b = q[(i + 1) % q.length], n = Math.max(1, Math.ceil(long(a, b) / 4)); for (let j = 0; j < n; j++) { const p = mix(a, b, j / n), r = mix(a, b, (j + 1) / n); to.stone.quad(pt(p, land(...p) - 0.15), pt(r, land(...r) - 0.15), pt(r, land(...r) + KERB), pt(p, land(...p) + KERB), STONE); } });
    // The edge towards the lanes is painted.
    q.forEach((a, i) => { const b = q[(i + 1) % q.length], l = long(a, b), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; if (l < 0.4 || name === 'street') return; const n = Math.max(1, Math.ceil(l / 4)), y = (p: Spot2): ReturnType<typeof pt> => pt(p, land(...p) + KERB + 0.012), o = (t: number, w: number): Spot2 => { const p = mix(a, b, t); return [p[0] + dz * w, p[1] - dx * w]; }; for (let j = 0; j < n; j++) to.paint.quad(y(o(j / n, 0)), y(o((j + 1) / n, 0)), y(o((j + 1) / n, 0.16)), y(o(j / n, 0.16)), YELLOW); });
    yield;
  }
  // The curved wall beside the path in the west, with a coping, and the fence along the street.
  for (let i = 1; i < CURVE.length; i++) { const [a, b] = [CURVE[i - 1], CURVE[i]], d: Spot2 = [(a[1] - b[1]) / long(a, b) * 0.25, (b[0] - a[0]) / long(a, b) * 0.25], y = (p: Spot2): number => land(...p), s = (p: Spot2, w: number): Spot2 => [p[0] + d[0] * w, p[1] + d[1] * w]; to.stone.quad(pt(b, y(b) - 0.4), pt(a, y(a) - 0.4), pt(a, y(a) + CURVE_UP), pt(b, y(b) + CURVE_UP), rgb('#8f9190')); to.stone.quad(pt(s(b, 1), y(b) - 0.4), pt(s(a, 1), y(a) - 0.4), pt(s(a, 1), y(a) + CURVE_UP), pt(s(b, 1), y(b) + CURVE_UP), rgb('#8f9190')); to.stone.quad(pt(s(a, 1), y(a) - 0.4), pt(s(b, 1), y(b) - 0.4), pt(s(b, 1), y(b) + CURVE_UP), pt(s(a, 1), y(a) + CURVE_UP), rgb('#8f9190')); to.stone.quad(pt(a, y(a) + CURVE_UP), pt(s(a, 1), y(a) + CURVE_UP), pt(s(b, 1), y(b) + CURVE_UP), pt(b, y(b) + CURVE_UP), rgb('#a9aaa7')); to.stone.quad(pt(a, y(a) + CURVE_UP), pt(b, y(b) + CURVE_UP), pt(s(b, 1), y(b) + CURVE_UP), pt(s(a, 1), y(a) + CURVE_UP), rgb('#a9aaa7')); }
  yield;
  for (let i = 0; i < 32; i++) { const a: Spot2 = [12.6 + i * 3, 33.52], b: Spot2 = [a[0] + 3, 33.52], y = (p: Spot2, h: number): ReturnType<typeof pt> => pt(p, land(...p) + KERB + h); bar(k.front, y(a, 0), y(a, 1.05), 0.035, BLACK); if (i === 31) break; for (const h of [0.3, 0.68, 1.05]) bar(k.front, y(a, h), y(b, h), 0.025, BLACK); }
  yield;
}

/** What is painted on the asphalt: a line at either side of a bay, its number for whoever drives in, hatched corners, and the red crossing in the west. */
export function* markings(to: Works, land: Ground): Generator<void> {
  const y = (p: Spot2): ReturnType<typeof pt> => pt(p, land(...p) + 0.022);
  const line = (a: Spot2, b: Spot2, w: number, c: RGB): void => { const l = long(a, b), n = Math.max(1, Math.ceil(l / 2.5)), o = (t: number, s: number): Spot2 => { const p = mix(a, b, t); return [p[0] - ((b[1] - a[1]) / l) * s, p[1] + ((b[0] - a[0]) / l) * s]; }; for (let i = 0; i < n; i++) to.paint.quad(y(o(i / n, -w / 2)), y(o(i / n, w / 2)), y(o((i + 1) / n, w / 2)), y(o((i + 1) / n, -w / 2)), c); };
  const path = (p: readonly Spot2[], w: number, c: RGB): void => { for (let i = 1; i < p.length; i++) line(p[i - 1], p[i], w, c); };
  for (let n = 1; n <= BAYS; n++) {
    const [, tip] = tongue(n), out = 13.2 / WAY[1]; line([tip[0] - WAY[0] * 0.3, tip[1] - WAY[1] * 0.3], [tip[0] - WAY[0] * out, tip[1] - WAY[1] * out], 0.13, YELLOW);
    // The number stands upright for the driver, 2.6 m long.
    const c = bay(n, -10.5), s: Spot2 = [-WAY[1], WAY[0]], p = (across: number, up: number): Spot2 => [c[0] + s[0] * across + WAY[0] * up, c[1] + s[1] * across + WAY[1] * up];
    const digits = String(n); [...digits].forEach((d, i) => { const o = (i - (digits.length - 1) / 2) * 1.35; for (const [ax, ay, bx, by] of STROKES[Number(d)]) line(p(o + (ax - 0.5) * 0.9, (ay - 0.5) * 2.5), p(o + (bx - 0.5) * 0.9, (by - 0.5) * 2.5), 0.26, PAINT); }); yield;
  }
  path([[-68, -4.2], [-68, -7.6], [-53.5, -7.6]], 0.12, YELLOW); path([[-80.5, -5.4], [-80.5, -0.9], [-66, -0.9]], 0.12, YELLOW); path([[-80, 6.4], [-80, 2.6]], 0.12, YELLOW);
  const hatch = (ring: readonly Spot2[]): void => { path([...ring, ring[0]], 0.13, YELLOW); const us = ring.map((p) => p[0]); for (let u = Math.min(...us) + 0.8; u < Math.max(...us); u += 1.1) { const at: number[] = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if (p[0] > u !== q[0] > u) at.push(p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0])); }); at.sort((a, b) => a - b); for (let i = 1; i < at.length; i += 2) line([u, at[i - 1]], [u, at[i]], 0.12, YELLOW); } };
  hatch([[-95.2, -11.6], [-92, -14.8], [-88, -17.3], [-83, -18.6], [-77, -19], [-80.5, -16.4], [-86, -14], [-91, -10.6]]); hatch([[-91, -0.2], [-84, 0.6], [-79, 0.8], [-84, 1.6]]); yield;
  // White stripes across red, from the corner of the house to the curved wall.
  { const a: Spot2 = [-88.6, -0.6], b: Spot2 = [-94, -12.4]; line(a, b, 3.4, RED); const n = 11; for (let i = 0; i < n; i++) { const p = mix(a, b, (i + 0.25) / n), q = mix(a, b, (i + 0.75) / n), l = long(a, b), w: Spot2 = [((a[1] - b[1]) / l) * -1.45, ((b[0] - a[0]) / l) * -1.45], up = (s: Spot2): ReturnType<typeof pt> => pt(s, land(...s) + 0.034); to.paint.quad(up([p[0] + w[0], p[1] + w[1]]), up([p[0] - w[0], p[1] - w[1]]), up([q[0] - w[0], q[1] - w[1]]), up([q[0] + w[0], q[1] + w[1]]), PAINT); } }
  yield;
}
/** Digits in straight strokes: from and to, across and up in a square. */
const [TL, TR, ML, MR, BL, BR] = [[0, 1], [1, 1], [0, 0.5], [1, 0.5], [0, 0], [1, 0]], S = (...p: number[][][]): number[][] => p.map(([a, b]) => [...a, ...b]);
const STROKES: readonly number[][][] = [S([TL, TR], [TR, BR], [BR, BL], [BL, TL]), S([[0.55, 1], [0.55, 0]]), S([TL, TR], [TR, MR], [MR, ML], [ML, BL], [BL, BR]), S([TL, TR], [TR, BR], [MR, ML], [BL, BR]), S([TL, ML], [ML, MR], [TR, BR]), S([TR, TL], [TL, ML], [ML, MR], [MR, BR], [BR, BL]), S([TR, TL], [TL, BL], [BL, BR], [BR, MR], [MR, ML]), S([TL, TR], [TR, BR]), S([TL, TR], [TR, BR], [BR, BL], [BL, TL], [ML, MR]), S([MR, ML], [ML, TL], [TL, TR], [TR, BR], [BR, BL])];

/** The hall behind its glass: a light floor, a dark ceiling with rods of light hung from it, counters, boards and seats. */
export function* hall(k: Kit, land: Ground): Generator<void> {
  const m = k.inside, uv = cell('flat', [0.5, 0.5, 0.5, 0.5]); floor((a, b, c, d) => m.quad(a, b, c, d, FLOOR, 255, uv), HALL, land, KERB + 0.02, 6); yield;
  strips(HALL, 12, (u0, u1, a, b) => { const y = SOFFIT - 0.12; m.quad(pt([u0, a[0]], y), pt([u1, a[1]], y), pt([u1, b[1]], y), pt([u0, b[0]], y), rgb('#3d3630'), 255, uv); }); yield;
  // The glass, in pieces as long as its panes; a door at each bay.
  const q = outward(HALL), wall = (a: Spot2, b: Spot2, name: 'pane' | 'door', part = 1): void => { const y = land(...mix(a, b, 0.5)) + KERB; sheet(k.glass, a, b, y, SLAB, cell(name, [0, 0, part, 1])); };
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length], l = long(a, b);
    if (Math.abs(a[1] - 8.6) < 0.05 && Math.abs(b[1] - 8.6) < 0.05) { for (let n = 0; n < 21; n++) { const u = 130.8 - n * PITCH, e = Math.max(-6.7, u - PITCH); if (u - e < 2.4) { wall([u, 8.6], [e, 8.6], 'pane', (u - e) / 4.7); break; } wall([u, 8.6], [u - 2.35, 8.6], 'door'); wall([u - 2.35, 8.6], [e, 8.6], 'pane', Math.min(1, (u - 2.35 - e) / 4.35)); } continue; }
    const n = Math.max(1, Math.round(l / 4.7)); for (let j = 0; j < n; j++) wall(mix(a, b, j / n), mix(a, b, (j + 1) / n), n > 2 && j % 3 === 1 ? 'door' : 'pane', l < 3.6 ? l / 4.7 : 1);
  }
  yield;
  for (let u = -46; u > -78; u -= 4) sheet(m, [u, 10.35], [u - 4, 10.35], land(u, 10) + KERB, land(u, 10) + KERB + 0.8, cell('flat'), rgb('#d0641f')); // a strip of orange behind the lowest panes in the west
  const g = (u: number, v: number): number => land(u, v) + KERB, box = (u: number, v: number, w: number, d: number, up: number, c: RGB, y = 0): void => block(m, u, v, g(u, v) + y, w, d, up, 'flat', c), some = (i: number): number => { const v = Math.sin(i * 33.1 + 5) * 43758.5; return v - Math.floor(v); };
  // Rods of light, at different heights.
  let i = 0; for (const [u0, u1, v0, v1] of [[-85, -45, 11.6, 17.8], [-40, -11, -4, 17.6], [-4, 129, 10.4, 17.8]]) { for (let u = u0; u < u1; u += 2.9) for (let v = v0; v < v1; v += 2.4) { const a = u + some(i) * 1.6, b = v + some(i + 500) * 1.2, y = 5.9 + some(i++ + 900) * 0.7; if (inRing(HALL, a, b)) bar(k.lit, pt([a, b], y), pt([a, b], y + 1.05), 0.035, rgb('#fff6e4')); } yield; }
  for (let u = -78; u < 130; u += PITCH * 2) if (inRing(HALL, u, 14)) post(m, [u, 14], g(u, 14), 0.36, SOFFIT - g(u, 14), rgb('#4a4540'), 10);
  // The round café under the bridge, shops at the ends, seats, and boards with the departures.
  const c: Spot2 = [-25.5, 5], ring = (r: number, a0: number, a1: number, n: number): Spot2[] => Array.from({ length: n + 1 }, (_, j): Spot2 => { const a = a0 + ((a1 - a0) * j) / n; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
  { const p = ring(8.4, Math.PI * 0.98, Math.PI * 0.02, 10), y = g(...c); for (let j = 1; j < p.length; j++) { sheet(m, p[j], p[j - 1], y, y + 1.05, cell('flat'), COUNTER); sheet(m, p[j - 1], p[j], y, y + 1.05, cell('flat'), COUNTER); } lid(m, [...p, ...ring(7.5, Math.PI * 0.02, Math.PI * 0.98, 10)], y + 1.05, 'flat', COUNTER); }
  { const p = ring(5.6, -Math.PI, 0, 8), y = g(...c); for (let j = 1; j < p.length; j++) { sheet(m, p[j - 1], p[j], y, y + 3.2, cell('poster', [(j - 1) / 8, 0, j / 8, 1])); sheet(m, p[j], p[j - 1], y, y + 3.2, cell('kiosk')); } sheet(m, [-31.1, 5], [-19.9, 5], y, y + 3.2, cell('kiosk')); }
  for (const [u, v, w, d, name] of [[-80, 14.4, 9, 6.4, 'poster'], [22, 16.8, 9, 3.6, 'kiosk'], [74, 16.8, 7, 3.6, 'poster'], [121, 14, 8, 6, 'kiosk']] as const) { const r = outward([[u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [u - w / 2, v + d / 2]]); r.forEach((a, j) => sheet(m, a, r[(j + 1) % 4], g(u, v), g(u, v) + 3.3, cell(name))); lid(m, r, g(u, v) + 3.3, 'flat', DARK); }
  for (let u = 8; u < 116; u += PITCH) if (Math.abs(u - 22) > 6 && Math.abs(u - 74) > 6) { box(u, 12.2, 2.4, 0.55, 0.1, SEAT, 0.4); box(u - 0.9, 12.2, 0.12, 0.5, 0.4, DARK); box(u + 0.9, 12.2, 0.12, 0.5, 0.4, DARK); }
  for (const [u, v] of [[-52, 15], [-14, 15], [36, 14], [62, 14], [96, 14]]) for (const s of [-1, 1]) { const y = g(u, v) + 2.5, a: Spot2 = [u + s * 0.06, v - s * 2.2], b: Spot2 = [u + s * 0.06, v + s * 2.2]; sheet(k.lit, s > 0 ? b : b, s > 0 ? a : a, y, y + 1.5, cell('board'), rgb('#b9b9b9')); }
  // Moving stairs up to the first floor at both sides of the bridge.
  for (const [u0, u1] of [[-46, -57], [-3, 9]]) { const y0 = g(u0, 17), a = pt([u0, 15.9], y0), b = pt([u0, 18.1], y0), e = pt([u1, 18.1], SOFFIT), f = pt([u1, 15.9], SOFFIT), up = (p: ReturnType<typeof pt>, h: number): ReturnType<typeof pt> => [p[0], p[1] + h, p[2]], grey = rgb('#6e7478'), s = u1 > u0; m.quad(...(s ? [b, e, f, a] : [a, f, e, b]) as [typeof a, typeof a, typeof a, typeof a], grey, 255, uv); m.quad(...(s ? [a, f, e, b] : [b, e, f, a]) as [typeof a, typeof a, typeof a, typeof a], DARK, 255, uv); for (const [p, r] of [[a, f], [b, e]]) { m.quad(p, r, up(r, 1), up(p, 1), rgb('#8f989c'), 255, uv); m.quad(r, p, up(p, 1), up(r, 1), rgb('#8f989c'), 255, uv); } }
  yield;
}

export function* signs(k: Kit, land: Ground): Generator<void> {
  const g = (u: number, v: number): number => land(u, v) + KERB;
  /** A board seen from both sides, across the way `(du, dv)` one looks along. */
  const board = (u: number, v: number, du: number, dv: number, y: number, w: number, h: number, uv: Uv, m = k.sign): void => { const s: Spot2 = [-dv, du], a: Spot2 = [u - s[0] * w / 2, v - s[1] * w / 2], b: Spot2 = [u + s[0] * w / 2, v + s[1] * w / 2], o = (p: Spot2, q: number): Spot2 => [p[0] + du * q, p[1] + dv * q]; sheet(m, o(a, -0.05), o(b, -0.05), y, y + h, uv); sheet(m, o(b, 0.05), o(a, 0.05), y, y + h, uv); };
  // At every bay: a box of dark steel for rubbish and wires, a mast up to the ceiling, a small screen, and its name.
  for (let n = 1; n <= BAYS; n++) {
    const u = n === BAYS ? 132.2 : (n - 1) * PITCH + 0.6, v = n === BAYS ? 12.6 : 6.5, y = g(u, v); block(k.shade, u, v, y, 0.95, 0.42, 0.9, 'flat', BIN); bar(k.shade, pt([u, v], y + 0.9), pt([u, v], SLAB), 0.045, DARK);
    board(u, v, 0, 1, y + 1.05, 0.42, 0.42, sign(`A${n}`)); board(u, v, 0, 1, y + 1.5, 0.42, 0.78, cell('board', [0, 0.1, 0.33, 1]));
  }
  yield;
  // Towards the street and in the west the names hang from the ceiling, and that of the outer island stands on a post.
  for (const [name, u, v] of [['B1', -70, 20.6], ['B2', 33.5, 20.6], ['B3', 54.5, 20.8], ['B4', 74.5, 20.7], ['B5', 95, 20.9], ['B6', 111, 21], ['C1', -65, 7.6], ['C2', -64.4, 0.7]] as const) { board(u, v, 1, 0, 6.35, 0.75, 0.75, sign(name)); for (const s of [-0.3, 0.3]) bar(k.shade, pt([u, v + s], 7.1), pt([u, v + s], SLAB), 0.02, DARK); }
  { const u = -52, v = -5.7, y = g(u, v); bar(k.shade, pt([u, v], y), pt([u, v], y + 3), 0.05, DARK); board(u, v, 1, 0, y + 2.5, 0.75, 0.75, sign('C3')); block(k.shade, u + 0.8, v, y, 0.5, 0.5, 1, 'flat', BIN); }
  yield;
  // Its names on the walls. The letters stand off a little, and shine at night.
  const flat = (u0: number, u1: number, v: number, y0: number, y1: number, name: Parameters<typeof cell>[0]): void => sheet(k.cut, [u0, v], [u1, v], y0, y1, cell(name));
  flat(59, 69.4, 35.05, 8.55, 10.15, 'name'); flat(62, 66.8, 33.72, 16.1, 20.9, 'bus'); flat(140, 146.4, 34.2, 21.2, 22.8, 'galleri'); sheet(k.cut, [-54, -0.2], [-59.5, -0.2], 17.8, 19.2, cell('galleri'));
  sheet(k.sign, [80, 19.55], [83, 19.55], 6.3, 7.3, cell('inngang')); sheet(k.sign, [40, 19.55], [43, 19.55], 6.3, 7.3, cell('inngang')); sheet(k.sign, [-72, 9.9], [-75, 9.9], 6.3, 7.3, cell('inngang')); sheet(k.sign, [-60, 19.4], [-57, 19.4], 6.3, 7.3, cell('inngang'));
  // On the east side the house has its name up along the corner, and the same by the way in from the west.
  const tall = (a: Spot2, b: Spot2, y0: number, y1: number): void => { const [u0, v0, u1, v1] = cell('galleri', [0, 0, 0.98, 1]), p = [pt(a, y0), pt(b, y0), pt(b, y1), pt(a, y1)], m = k.cut, i = m.count; p.forEach((q, j) => m.vertex(...q, 0, 0, 1, WHITE, 255, j === 0 || j === 1 ? u1 : u0, j === 0 || j === 3 ? v0 : v1)); m.idx.three(i, i + 1, i + 2); m.idx.three(i, i + 2, i + 3); };
  tall([181.6, 34.8], [183.2, 38.2], 13.5, 20.5); tall([-142, 19.02], [-143.8, 19.02], 13, 20.5);
  // The way in from the path by the hotel: doors under the vault, the bus in its ring on the glass, and the name on the wall of slats.
  { const u = -138.72, y = g(-139, 15); sheet(k.front, [u, 10.9], [u, 19.2], y - 0.4, 7.7, cell('entrance')); sheet(k.cut, [u - 0.15, 12.7], [u - 0.15, 16.7], 13.6, 17.6, cell('bus')); sheet(k.cut, [u - 0.15, 12.2], [u - 0.15, 18], 7.9, 9.3, cell('galleri')); }
  { const a: Spot2 = [-142.9, 7.45], b: Spot2 = [-139.75, 10.45], y = g(-142, 10) - 0.4, d: Spot2 = [-0.05, 0.05]; sheet(k.front, a, b, y, y + 9.8, cell('slats', [0, 0, 1, 1])); sheet(k.cut, [a[0] + 0.5 + d[0], a[1] + 0.48 + d[1]], [b[0] - 0.5 + d[0], b[1] - 0.48 + d[1]], 9.6, 10.15, cell('name')); }
  yield;
  // How high it is under the store and the bridge, the sign to the bays, and one to go slowly.
  sheet(k.web, [77.14, -15.45], [77.14, -14.55], 5.7, 6.6, cell('m41')); sheet(k.web, [-42.7, -15.4], [-42.7, -14.3], 8.45, 9.55, cell('m44')); sheet(k.sign, [-42.7, -13.4], [-42.7, -9], 8.6, 9.4, cell('to123'));
  for (const u of [138.2, 145.2]) { bar(k.front, pt([u, 35.1], land(u, 35.1)), pt([u, 35.1], land(u, 35.1) + 2.9), 0.04, STEEL); sheet(k.web, [u - 0.32, 35.16], [u + 0.32, 35.16], land(u, 35.1) + 2.25, land(u, 35.1) + 2.89, cell('stop')); } // no way in where they come out
  { const p = PILLARS.find((q) => q.at[0] === -48.5)!; sheet(k.sign, [p.at[0] - 0.42, p.at[1] - 0.5], [p.at[0] - 0.42, p.at[1] + 0.5], 5.1, 6.4, cell('slow')); }
  for (const [u, s] of [[-44, 1], [-8, -1]] as const) { sheet(k.lit, [u, 14 + s * 3.4], [u, 14 - s * 3.4], 5.6, 7, cell('hall'), rgb('#cfcfcf')); }
  yield;
}
