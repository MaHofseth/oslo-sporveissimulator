/** Galleri Oslo as it is seen from outside: its fronts of yellow slabs, the vault of glass, what stands on its roofs, the trusses over Nylandsbrua, the store in the yard and the bridge to it. From photographs (Wikimedia Commons) and Kartverket's laser survey. */
import type { Mesher, RGB } from '../../mesh';
import { rgb } from '../../mesh';
import { BLOCKS, DEPOT, DEPOT_TOP, FEET, FIRST, FOOT, NORTH, SOFFIT, SOUTH, STORE, STOREY, TALL, VAULT, type Spot2 } from './plan';
import { WHITE, bar, block, cell, lid, outward, pt, sheet, tiled, type CellName, type Kit } from './look';

export type Ground = (u: number, v: number) => number;
const BAY = 2.7, FELT = rgb('#ffffff'), STEEL = rgb('#a9b0b3'), PALE = rgb('#d9dcd9'), DARK = rgb('#3b4046'), WOOD = rgb('#8a5f3c');
/** The underside between the beams. */
export const SLAB = SOFFIT + 0.25;
const some = (i: number): number => { const v = Math.sin(i * 57.3 + 1.9) * 43758.5; return v - Math.floor(v); };
const mix = (a: Spot2, b: Spot2, t: number): Spot2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const long = (a: Spot2, b: Spot2): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** What a window is like: those of the lowest storey are tall, some have blinds down. `own` may choose another. */
type Pick = (u: number, v: number, k: number) => CellName | undefined;
/** A front with a window in every bay and storey, from the first floor up to the edge of the roof. */
function front(m: Mesher, a: Spot2, b: Spot2, top: number, own: Pick = () => undefined, foot = FIRST): void {
  const l = long(a, b), n = Math.max(1, Math.round(l / BAY)), floors = Math.floor((top - 1 - foot) / STOREY);
  for (let i = 0; i < n; i++) {
    const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), [u, v] = mix(p, q, 0.5);
    for (let k = 0; k < floors; k++) { const r = some(Math.round(u * 3) + k * 101 + Math.round(v)), y = foot + k * STOREY; sheet(m, p, q, y, y + STOREY, cell(own(u, v, k) ?? (k ? (r < 0.62 ? 'small' : r < 0.85 ? 'small2' : 'small3') : r < 0.45 ? 'tall' : r < 0.8 ? 'tall3' : 'tall2'))); }
    const y = foot + floors * STOREY; sheet(m, p, q, y, top - 0.12, cell('stone', [0, 0, 1, (top - 0.12 - y) / STOREY]));
  }
}
/** A plain wall of slabs. */
const plain = (m: Mesher, a: Spot2, b: Spot2, y0: number, y1: number, name: CellName = 'stone'): void => tiled(m, a, b, y0, y1, name, BAY, STOREY);

/** Fields of pale tiles in the front to the street, by the storey and where along it they are. */
const PALES: readonly (readonly [k: number, u0: number, u1: number])[] = [[1, 11.5, 14.5], [1, 43.7, 46.7], [1, 57, 81], [1, 110.5, 129.5], [1, 133, 136], [1, 138.5, 141.5], [1, -165.6, -151.8], [2, -165.6, -151.8], [3, -165.6, -151.8], [4, -165.6, -151.8]];
const street: Pick = (u, _v, k) => (PALES.some(([q, a, b]) => q === k && u > a && u < b) ? 'pale' : undefined);

export function* fronts(k: Kit, land: Ground): Generator<void> {
  const m = k.front;
  // Towards the yard, and the ends beside Nylandsbrua.
  front(m, [-43.4, 0], [-98.3, 0], NORTH); front(m, [171.6, 0], [-5.9, 0], NORTH); yield;
  const lone: Pick = (_u, v, s) => (s === 1 && v > 4 && v < 7 ? undefined : 'stone');
  front(m, [-98.3, 0], [-98.3, 10.8], NORTH, lone); front(m, [-43.4, 10.8], [-43.4, 0], NORTH, lone); front(m, [-5.9, 0], [-5.9, 10.8], NORTH, lone);
  front(m, [-5.9, 20.6], [-5.9, 33.2], SOUTH, lone); front(m, [-43.4, 32.1], [-43.4, 20.6], SOUTH, lone); yield;
  // Towards the street.
  const run = (p: readonly Spot2[], top: number): void => { for (let i = 1; i < p.length; i++) front(m, p[i - 1], p[i], top, street); };
  run([[-170.9, 35.7], [-136.3, 35.3], [-130.6, 35], [-115.5, 33.9], [-107.2, 33.2], [-93, 32.4]], TALL); yield;
  run([[-93, 32.4], [-84.7, 32.4], [-43.4, 32.1]], SOUTH); run([[-5.9, 33.2], [12.2, 33.2], [116.5, 33.8], [181.2, 33.9]], SOUTH); yield;
  // The edge of the storey above, a beam of concrete.
  const beam = (a: Spot2, b: Spot2, inward: Spot2): void => { tiled(m, a, b, SOFFIT, FIRST, 'concrete', 6, FIRST - SOFFIT); const c: Spot2 = [a[0] + inward[0], a[1] + inward[1]], d: Spot2 = [b[0] + inward[0], b[1] + inward[1]]; tiled(k.shade, d, c, SOFFIT, SLAB, 'concrete', 6, 0.75); k.shade.quad(pt(a, SOFFIT), pt(c, SOFFIT), pt(d, SOFFIT), pt(b, SOFFIT), WHITE, 255, cell('concrete')); };
  beam([-43.4, 0], [-98.3, 0], [0, 0.6]); beam([171.6, 0], [-5.9, 0], [0, 0.6]); beam([-98.3, 0], [-98.3, 10.8], [0.6, 0]); beam([-43.4, 32.1], [-43.4, 0], [-0.6, 0]); beam([-5.9, 0], [-5.9, 33.2], [0.6, 0]);
  for (const [a, b] of [[[-129.4, 34.9], [-115.5, 33.9]], [[-115.5, 33.9], [-107.2, 33.2]], [[-107.2, 33.2], [-93, 32.4]], [[-93, 32.4], [-43.4, 32.1]], [[-5.9, 33.2], [12.2, 33.2]], [[12.2, 33.2], [116.5, 33.8]], [[116.5, 33.8], [181.2, 33.9]]] as [Spot2, Spot2][]) beam(a, b, [0, -0.6]);
  yield;
  // The garage in the west, with round holes for its air, and its glass prow over the way in.
  const foot = (a: Spot2, b: Spot2, name: CellName = 'stone'): void => { const n = Math.max(1, Math.round(long(a, b) / BAY)); for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), y = land(...mix(p, q, 0.5)) - 0.4; sheet(m, p, q, y, y + STOREY, cell(name)); sheet(m, p, q, y + STOREY, FIRST, cell(name.startsWith('dusk') ? 'duskplain' : 'stone', [0, 0, 1, (FIRST - y - STOREY) / STOREY])); } };
  foot([-170.9, 35.7], [-136.3, 35.3], 'port'); foot([-136.3, 35.3], [-129.4, 34.9]); foot([-165.7, 19.5], [-179.6, 34.8]);
  { const a: Spot2 = [-179.6, 34.8], b: Spot2 = [-170.9, 35.7], y = land(-175, 35) - 0.4; sheet(m, a, b, y, 7.4, cell('gate')); tiled(m, a, b, 7.4, 8.6, 'coping', 3, 1.2); sheet(m, a, b, 8.6, 10.2, cell('flat'), rgb('#5a1d1c')); tiled(m, a, b, 10.2, TALL, 'vault', 2.9, 6.6); }
  const back: Pick = (_u, _v, s) => (s > 0 ? 'dusk' : 'duskplain'); front(m, [-165.7, 19.5], [-179.6, 34.8], TALL, back); front(m, [-144, 19.3], [-165.7, 19.5], TALL, back); foot([-144, 19.3], [-165.7, 19.5], 'duskplain');
  tiled(m, [-138.6, 19.2], [-144, 19.3], land(-141, 19) - 0.4, TALL, 'slats', 1.35, 3.27); yield;
  // Its inner side stands up over the vault and over the roof beside it.
  front(m, [-93, 20.6], [-138.6, 19.2], TALL, () => 'dusk', 26.6 - 1); for (const [a, b] of [[[-93, 32.4], [-93, 20.6]]] as [Spot2, Spot2][]) { plain(m, a, b, SOUTH, TALL, 'plain'); }
  yield* rounded(k, land); yield* wing(k, land);
  // Balconies of steel before the stairs, three half rounds with a grating between them, and bays of glass in the east.
  for (const u of [-77, 31, 99]) half(k, u, u < -43 ? 32.35 : 33.2 + (u / 116) * 0.6); for (const u of [159, 166.9]) oriel(k, u, 33.88);
  yield;
  // The walk along the first floor, on brackets: dark towards the yard, with a pale grid towards the street.
  const walk = (a: Spot2, b: Spot2, out: number, c: RGB): void => {
    const l = long(a, b), p: Spot2 = [a[0], a[1] + out], q: Spot2 = [b[0], b[1] + out], y = 8.45, n = Math.round(l / 3.35);
    k.front.quad(...(out < 0 ? [pt(a, y), pt(p, y), pt(q, y), pt(b, y)] as const : [pt(a, y), pt(p, y), pt(q, y), pt(b, y)] as const), DARK, 255, cell('grate')); k.shade.quad(pt(b, y - 0.04), pt(q, y - 0.04), pt(p, y - 0.04), pt(a, y - 0.04), WHITE, 255, cell('grate'));
    for (let i = 0; i < n; i++) sheet(k.web, mix(p, q, i / n), mix(p, q, (i + 1) / n), y - 0.15, y + 1.05, cell('mesh', [0, 0, 1, 0.5]), c);
    for (let i = 0; i <= n; i++) { const e = mix(a, b, i / n); bar(k.shade, pt(e, 7.95), pt([e[0], e[1] + out], y - 0.1), 0.11, DARK); }
  };
  walk([-43.4, 0], [-98.3, 0], -1.25, rgb('#565c62')); walk([171.6, 0], [-5.9, 0], -1.25, rgb('#565c62')); yield;
  walk([-93, 32.4], [-43.4, 32.1], 1.25, WHITE); walk([-115.5, 33.9], [-93, 32.4], 1.25, WHITE); walk([-5.9, 33.2], [12.2, 33.2], 1.25, WHITE); walk([12.2, 33.2], [116.5, 33.8], 1.25, WHITE); walk([116.5, 33.8], [172, 33.9], 1.25, WHITE);
  yield;
}

/** The three half-round balconies one over another at a stair, with doors behind them. */
function half(k: Kit, u: number, v: number): void {
  const m = k.front, r = 4.3, ring = Array.from({ length: 9 }, (_, i): Spot2 => { const a = Math.PI * (1 - i / 8); return [u + Math.cos(a) * r, v + Math.sin(a) * 2.6]; });
  sheet(m, [u - 4, v + 0.05], [u + 4, v + 0.05], FIRST + STOREY, FIRST + STOREY * 4, cell('plain', [0, 0, 1, 1])); for (const s of [-1, 1]) for (let f = 1; f < 4; f++) sheet(m, [u + s * 2.9 - 0.8, v + 0.1], [u + s * 2.9 + 0.8, v + 0.1], FIRST + STOREY * f + 0.5, FIRST + STOREY * f + 2.8, cell('tall', [0.25, 0.25, 0.75, 0.82]));
  for (let f = 1; f <= 4; f++) { const y = FIRST + STOREY * f + 0.25; lid(m, ring, y, 'grate', STEEL); lid(m, ring, y - 0.18, 'grate', DARK, true); for (let i = 1; i < 9; i++) { sheet(m, ring[i - 1], ring[i], y - 0.2, y + 0.02, cell('flat'), STEEL); if (f < 4) for (const h of [0.55, 1.05]) bar(m, pt(ring[i - 1], y + h), pt(ring[i], y + h), 0.03, STEEL); } }
  for (const s of [-0.75, 0.75]) bar(m, pt([u + s, v + 2.5], FIRST + STOREY - 0.6), pt([u + s, v + 2.5], SOUTH + 2.4), 0.07, STEEL); for (let i = 0; i < 16; i++) bar(m, pt([u - 0.75, v + 2.5], FIRST + STOREY + i * 0.85), pt([u + 0.75, v + 2.5], FIRST + STOREY + i * 0.85), 0.03, STEEL);
}
/** A bay of three storeys, glass over white plates, that hangs in front of the wall. */
function oriel(k: Kit, u: number, v: number): void {
  const m = k.front, p: Spot2[] = [[u - 2.6, v], [u - 2.2, v + 1.1], [u + 2.2, v + 1.1], [u + 2.6, v]], y0 = FIRST + STOREY + 0.2;
  for (let f = 0; f < 3; f++) for (let i = 1; i < 4; i++) { const y = y0 + f * STOREY; sheet(m, p[i - 1], p[i], y, y + 0.35 + 1.45, cell('flat'), rgb('#e2e4e2')); sheet(m, p[i - 1], p[i], y + 1.8, y + STOREY, cell('band', i === 2 ? [0, 0.22, 1, 0.68] : [0, 0.22, 0.2, 0.68])); }
  lid(m, p, y0 + 3 * STOREY, 'flat', PALE); lid(m, p, y0, 'flat', PALE, true);
}

/** The rounded house at Tøyenbekken: cream tiles below, and bands of glass that go round its corner. */
const CORNER: readonly Spot2[] = [[181.2, 33.9], [181.3, 37], [182.7, 40], [191.2, 44], [194.3, 45.2], [196.3, 45.6], [197.8, 45.4], [199, 45.2], [199.9, 44.7], [200.9, 43.6], [201.7, 42.5], [202.5, 40.6], [202.7, 33.4], [202.4, 20.9]];
function* rounded(k: Kit, land: Ground): Generator<void> {
  const m = k.front, out = (by: number): Spot2[] => CORNER.map((p, i) => { const a = CORNER[Math.max(0, i - 1)], b = CORNER[Math.min(CORNER.length - 1, i + 1)], l = long(a, b); return [p[0] - ((b[1] - a[1]) / l) * by, p[1] + ((b[0] - a[0]) / l) * by]; });
  const band = (y0: number, y1: number, name: CellName, wide: number, by = 0): void => { const p = out(by); for (let i = 1; i < p.length; i++) { tiled(m, p[i - 1], p[i], y0, y1, name, wide, y1 - y0); if (by) for (const [y, up] of [[y1, true], [y0, false]] as const) { const q = [CORNER[i - 1], CORNER[i], p[i], p[i - 1]], v = up ? [q[0], q[3], q[2], q[1]] : q; m.quad(pt(v[0], y), pt(v[1], y), pt(v[2], y), pt(v[3], y), PALE, 255, cell('flat')); } } };
  for (let i = 1; i < CORNER.length; i++) { const y = land(...mix(CORNER[i - 1], CORNER[i], 0.5)) - 0.5; tiled(m, CORNER[i - 1], CORNER[i], y, 7.4, 'cream', 2.7, 3.3); } sheet(m, mix(CORNER[2], CORNER[3], 0.35), mix(CORNER[2], CORNER[3], 0.98), land(187, 42), land(187, 42) + 3, cell('gate'));
  band(7.4, 9.9, 'grey', 2.8, 0.35); band(9.9, 13.9, 'high', 6, 0.75); band(13.9, 15.2, 'grey', 2.8, 0.2); band(15.2, 18.4, 'band', 6.4, 0.5); band(18.4, 21.6, 'band', 6.4, 0.5); band(21.6, 23.9, 'cream', 2.7); yield;
}
/** The wing along Tøyenbekken, down to the ground on the side of the yard as well, and the wall of tiles beside the lanes under the house. */
function* wing(k: Kit, land: Ground): Generator<void> {
  const m = k.front, ring: Spot2[] = [[202.4, 20.9], [197, 20.6], [197, 12.4], [202.5, 12.3], [202.3, -39.8], [190.8, -39.8], [190.8, -37], [183.7, -37], [183.7, -39.8], [171.6, -39.9], [171.6, 0]];
  for (let i = 1; i < ring.length; i++) { const [a, b] = [ring[i - 1], ring[i]], y = land(...mix(a, b, 0.5)) - 0.5; tiled(m, a, b, y, FIRST, 'stone', 2.7, 3.27); if (i > 1 && long(a, b) > 4) front(m, a, b, NORTH); else plain(m, a, b, FIRST, i < 3 ? SOUTH : NORTH); yield; }
  tiled(m, [171.6, -20], [171.6, -13], FIRST, NORTH, 'dark', 5, 9); // the dark stair tower in its corner by the yard
  const tiles = FEET[1].ring.slice(-6); for (let i = 1; i < tiles.length; i++) tiled(k.shade, tiles[i - 1], tiles[i], land(...tiles[i]) - 0.4, SLAB, 'tiles', 9, 5.6);
}

export function* roofs(k: Kit): Generator<void> {
  const m = k.front;
  for (const b of BLOCKS) { lid(m, b.ring, b.y1 - 0.12, 'roof', FELT); const q = outward(b.ring); q.forEach((a, i) => { const c = q[(i + 1) % q.length]; if (long(a, c) > 1) sheet(m, a, c, b.y1 - 0.12, b.y1 + 0.12, cell('coping'), WHITE); }); yield; }
  // The vault, a sheet of glass from the lower roof up and over, and down to the higher one; its gables beside Nylandsbrua and at both ends.
  const { runs, line } = VAULT;
  for (const [u0, u1] of runs) {
    const n = Math.round((u1 - u0) / 5.4);
    for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n; for (let j = 1; j < line.length; j++) { const [v0, y0] = line[j - 1], [v1, y1] = line[j]; m.quad(pt([b, v0], y0), pt([a, v0], y0), pt([a, v1], y1), pt([b, v1], y1), WHITE, 255, cell('vault', [0, ((j - 1) % 4) / 4, 1, ((j - 1) % 4) / 4 + 0.25])); } if (b > -93) sheet(m, [a, 20.6], [b, 20.6], SOUTH, 26.6, cell('vault', [0, 0, 1, 0.5])); }
    for (const [u, side] of [[u0, -1], [u1, 1]] as const) { const y = u < -130 ? 7.6 : SOFFIT; for (let j = 1; j < line.length; j++) { const [v0, y0] = line[j - 1], [v1, y1] = line[j]; const q = [pt([u, v0], y), pt([u, v1], y), pt([u, v1], y1), pt([u, v0], y0)] as const, uv = cell('vault', [0, 0, 0.5, 0.75]); if (side < 0) m.quad(...q, WHITE, 255, uv); else m.quad(q[1], q[0], q[3], q[2], WHITE, 255, uv); } }
    yield;
  }
  // Over Vaterland the storeys between the vault and the lanes are closed with plates of steel and strips of glass.
  tiled(m, [-98.3, 10.8], [-121.3, 10.8], SOFFIT, NORTH, 'rib', 3.8, 6.1); tiled(m, [-121.3, 10.8], [-138.6, 10.8], 14, NORTH, 'rib', 3.8, 6);
  // What stands on the roofs, where the survey has it: rooms for the air, white with dark openings, and the round glass room in the west.
  for (const [u, v, w, d, y, up] of [[-77.5, 27, 7.5, 9, SOUTH, 3.5], [30, 27, 7, 9, SOUTH, 3.4], [62, 27, 6, 7, SOUTH, 3.3], [98.7, 27, 6, 8.5, SOUTH, 2.8], [133, 27, 5, 7, SOUTH, 3.4], [165.5, 27.5, 9, 9, SOUTH, 4.6], [-77.5, 5.5, 5, 6, NORTH, 2.8], [30, 5, 7.5, 7, NORTH, 3.4], [99.5, 5, 6, 8, NORTH, 2.7], [165, 5, 7.5, 7, NORTH, 2.6], [186, -14, 5, 28, NORTH, 4.8], [194, -14, 4, 9, NORTH, 3.4]] as const) { block(m, u, v, y, w, d, up, 'flat', PALE); sheet(m, [u - w * 0.36, v + d / 2 + 0.03], [u + w * 0.36, v + d / 2 + 0.03], y + up * 0.35, y + up * 0.9, cell('flat'), DARK); }
  { const u0 = -164, u1 = -112, a: Spot2 = [u0, 31.5], b: Spot2 = [u1, 31.5]; tiled(m, a, b, TALL, TALL + 3.4, 'dusk', 2.7, 3.4); tiled(m, [u1, 23.5], [u0, 23.5], TALL, TALL + 3.4, 'dusk', 2.7, 3.4); tiled(m, [u0, 23.5], a, TALL, TALL + 3.4, 'duskplain', 2.7, 3.4); tiled(m, b, [u1, 23.5], TALL, TALL + 3.4, 'duskplain', 2.7, 3.4); lid(m, [[u0, 23.5], [u1, 23.5], b, a], TALL + 3.4, 'roof', FELT); }
  { const c: Spot2 = [-96, 24], r = 2.9, p = Array.from({ length: 13 }, (_, i): Spot2 => { const a = (-i / 12) * Math.PI * 2; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; }); for (let i = 1; i < 13; i++) sheet(m, p[i], p[i - 1], TALL, TALL + 3.2, cell('vault', [0, 0, 0.5, 0.5])); lid(m, p.slice(1), TALL + 3.2, 'flat', PALE); }
  yield;
}

/** The two lattice beams that go on in the lines of the roof across Nylandsbrua, from house to house: deep at the walls and slender in the middle. */
export function trusses(m: Mesher): void {
  const n = 14, u0 = -43.4, u1 = -5.9, c = rgb('#e3e6e4');
  for (const [v, top] of [[0.7, 20.2], [31.6, 23.4]] as const) {
    const q = (i: number): { a: ReturnType<typeof pt>; b: ReturnType<typeof pt>; low: ReturnType<typeof pt> } => { const u = u0 + ((u1 - u0) * i) / n, t = Math.abs((i / n) * 2 - 1), y = top - 1.7 - 3.4 * t ** 2.4; return { a: pt([u, v - 0.9], top), b: pt([u, v + 0.9], top), low: pt([u, v], y) }; };
    for (let i = 0; i <= n; i++) { const p = q(i); bar(m, p.a, p.b, 0.06, c); bar(m, p.a, p.low, 0.06, c); bar(m, p.b, p.low, 0.06, c); if (!i) continue; const o = q(i - 1); bar(m, o.a, p.a, 0.11, c); bar(m, o.b, p.b, 0.11, c); bar(m, o.low, p.low, 0.13, c); bar(m, i % 2 ? o.a : o.low, i % 2 ? p.low : p.a, 0.06, c); bar(m, i % 2 ? o.b : o.low, i % 2 ? p.low : p.b, 0.06, c); bar(m, o.a, p.b, 0.05, c); }
  }
}

/** The store over the yard, on its columns, with the wall of the ramp behind it. */
export function depot(k: Kit, land: Ground): void {
  const m = k.front, q = outward(DEPOT);
  q.forEach((a, i) => { const b = q[(i + 1) % q.length], south = Math.abs(a[1] - b[1]) < 0.6 && a[1] > -17; if (south) { const n = Math.round(long(a, b) / 5.4); for (let j = 0; j < n; j++) sheet(m, mix(a, b, j / n), mix(a, b, (j + 1) / n), STORE, DEPOT_TOP, cell('store')); } else tiled(m, a, b, STORE, DEPOT_TOP, 'dark', 5, 6.8); });
  lid(m, DEPOT, DEPOT_TOP, 'roof', FELT); lid(k.shade, DEPOT, STORE, 'concrete', rgb('#8d8a83'), true);
  // Windows in its slanting end, as in the photographs: one deep opening and two small ones.
  { const a: Spot2 = [68, -27.3], b: Spot2 = [77, -15.9]; for (const [s, e, y0, y1] of [[0.2, 0.55, 9.2, 12], [0.68, 0.76, 10.4, 11.6], [0.8, 0.88, 10.4, 11.6]] as const) { const o = (t: number): Spot2 => { const p = mix(a, b, t); return [p[0] - 0.12, p[1] + 0.09]; }; sheet(m, o(s), o(e), y0, y1, cell('wide', [0, 0, 0.6, 1])); } }
  for (const [a, b] of [[[60, -28.3], [95, -28.3]], [[95, -28.3], [131, -27.2]], [[131, -27.2], [140, -23.6]]] as [Spot2, Spot2][]) tiled(k.shade, a, b, land(...mix(a, b, 0.5)) - 0.6, STORE, 'concrete', 6, 4.6);
}
/** The bridge for people from the first floor over the yard to the store. */
export function footbridge(m: Mesher): void {
  const { u, half: w, v0, v1, y, top } = FOOT, n = 7, c = rgb('#7f878d'), s = (o: number, i: number, h: number) => pt([u + o * w, v0 + ((v1 - v0) * i) / n], h);
  block(m, u, (v0 + v1) / 2, y - 0.5, w * 2, v1 - v0, 0.42, 'flat', c); lid(m, [[u - w + 0.15, v0], [u + w - 0.15, v0], [u + w - 0.15, v1], [u - w + 0.15, v1]], y, 'flat', WOOD);
  for (const o of [-1, 1]) for (let i = 0; i <= n; i++) { bar(m, s(o, i, y - 0.3), s(o, i, top), 0.07, c); if (i) { bar(m, s(o, i - 1, top), s(o, i, top), 0.09, c); bar(m, s(o, i - 1, y - 0.2), s(o, i, top), 0.06, c); for (const h of [0.55, 1.05]) bar(m, s(o, i - 1, y + h), s(o, i, y + h), 0.035, WOOD); } }
  for (let i = 0; i <= n; i++) bar(m, s(-1, i, top), s(1, i, top), 0.06, c);
}
