/** Draws the road bridges of decks.ts, with one mesh per material. */
import { lamps } from '../../shade/lamps';
import * as THREE from 'three';
import type { Weather } from '../../sim/tram';
import { KERB, footing, out, type Deck, type DeckPlan, type Rail, type Station } from '../decks';
import { Mesher, rgb, type Part, type RGB, type Vec } from '../mesh';
import { PALETTES } from '../palette';
import type { Under } from './tracks';
import { letters } from '../street/letters';
import { street } from '../street/look';

export const CONCRETE = rgb('#a9a69e'), SHADE = rgb('#8c8982'), /** Undersides get little but the light the street throws back. */ UNDER = rgb('#cfcdc6'), STEEL = rgb('#8f979b'), PAINT = rgb('#e9e9e4'), BLACK = rgb('#2b2e31'), PLAIN = rgb('#ffffff'), GLASS = rgb('#7f9a96');
export const SKINS = ['road', 'stone', 'steel', 'paint', 'lamp'] as const;
export type Skin = (typeof SKINS)[number];

/** Shapes by material. Positions go in as world coordinates and are kept relative to (x0, z0), which should be near. */
export class Works {
  readonly road: Mesher; readonly stone: Mesher; readonly steel: Mesher; readonly paint: Mesher; readonly lamp: Mesher;
  constructor(readonly x0: number, readonly z0: number) { const m = (): Mesher => new Mesher(x0, z0); this.road = m(); this.stone = m(); this.steel = m(); this.paint = m(); this.lamp = m(); }
}

/** Half the width of a tunnel with its walls, how far under its road a wall over one goes (into the lid, which lies close under the land there), and its lowest roof over the rails (../tracks.ts). */
const TUBE = 3, LID = 0.5, ROOF = 4.4, /** Half a train and a little: no end wall stands so near the middle of a track in the open. */ CLEAR = 1.6;

/** Everything of one deck. `ground` gives the height under it, for columns and end walls, and `tracks` the rails there, which no wall may stand on. */
export function drawDeck(to: Works, d: Deck, ground: (x: number, z: number) => number, tracks?: Under): void {
  const { plan, thick, beam } = d, l = d.stations, bridge = (i: number): boolean => d.open(l[i - 1].s) && d.open(l[i].s), rails = plan.rails ?? ['guard', 'guard'];
  for (let i = 1; i < l.length; i++) {
    const a = l[i - 1], b = l[i];
    if (!plan.foot || !sunken(to, a, b)) to.road.quad(out(a, -a.l), out(a, a.r), out(b, b.r), out(b, -b.l), PLAIN);
    if (bridge(i)) to.stone.quad(out(a, a.r - 1.4, -thick), out(a, 1.4 - a.l, -thick), out(b, 1.4 - b.l, -thick), out(b, b.r - 1.4, -thick), UNDER);
  }
  for (const side of [-1, 1] as const) {
    const rail = rails[side < 0 ? 0 : 1], w = (q: Station): number => (side < 0 ? q.l : q.r) * side, o = beam * side, low = Math.min(0.5, thick);
    // The edge beam: a kerb inside, a top and a face outside, but not where another road carries on beside it. Seen from outside, `a` is on the left.
    for (const run of d.runs(side < 0 ? 0 : 1)) for (let i = 1; i < run.length; i++) {
      if (!(d.open(run[i - 1].s) && d.open(run[i].s)) && rail === 'none') continue;
      const [a, b] = side > 0 ? [run[i - 1], run[i]] : [run[i], run[i - 1]];
      to.stone.quad(out(b, w(b), -0.05), out(a, w(a), -0.05), out(a, w(a), KERB), out(b, w(b), KERB), CONCRETE);
      to.stone.quad(out(a, w(a) + o, KERB), out(b, w(b) + o, KERB), out(b, w(b), KERB), out(a, w(a), KERB), CONCRETE);
      to.stone.quad(out(a, w(a) + o, -low), out(b, w(b) + o, -low), out(b, w(b) + o, KERB), out(a, w(a) + o, KERB), CONCRETE);
    }
    // The slope under the cantilever.
    for (let i = 1; i < l.length; i++) {
      if (!bridge(i)) continue;
      const [a, b] = side > 0 ? [l[i - 1], l[i]] : [l[i], l[i - 1]], deep = Math.min(0.62, thick);
      to.stone.quad(out(a, w(a) - 1.1 * side, -deep), out(b, w(b) - 1.1 * side, -deep), out(b, w(b) + o, -low), out(a, w(a) + o, -low), UNDER);
      to.stone.quad(out(a, w(a) - 1.4 * side, -thick), out(b, w(b) - 1.4 * side, -thick), out(b, w(b) - 1.1 * side, -deep), out(a, w(a) - 1.1 * side, -deep), UNDER);
    }
    railing(to, d, rail, (q) => w(q) + o / 2, 0, d.length, side < 0 ? 0 : 1);
  }
  for (const [from, till] of plan.solid ?? []) for (let i = 1; i < l.length; i++) if (l[i].s > from + 0.01 && l[i].s <= till + 0.01) for (const side of [-1, 1] as const) {
    const at = (q: Station, y = 0): Vec => out(q, (side < 0 ? -q.l - beam : q.r + beam) * 0.995, y), tube = (q: Station): number | undefined => { const [x, , z] = at(q), r = tracks?.(x, z, q.y, TUBE); return r?.tunnel ? r.y : undefined; };
    // Down to the ground, but over a tunnel only into its lid: the map's land may lie as low as the rails there (Mortensrud).
    const foot = (q: Station, over?: number): Vec => { const p = at(q), y = Math.min(q.y, ground(p[0], p[2])) - 0.6; return [p[0], over === undefined ? y : Math.max(y, over + ROOF, q.y - thick - LID), p[2]]; };
    for (const [p, q, over] of parted(d, l[i - 1], l[i], tube)) { const [a, b] = side > 0 ? [p, q] : [q, p]; to.stone.quad(foot(a, over), foot(b, over), at(b, -0.4), at(a, -0.4), SHADE); }
  }
  if (plan.stepped) steps(to, d);
  (plan.shut ?? []).forEach((shut, k) => {
    if (!shut) return;
    const q = d.at(k ? d.length : 0), at = (side: number, y: number): Vec => out(q, side, y), n = Math.ceil((q.l + q.r) / 0.6);
    for (const y of [0.26, 1.18]) { const [x, h, z] = at((q.r - q.l) / 2, y); to.steel.box(x, h, z, q.dx, q.dz, q.l + q.r, y > 1 ? 0.07 : 0.05, 0.05, STEEL); }
    for (let i = 0; i <= n; i++) { const [x, y, z] = at(-q.l + ((q.l + q.r) * i) / n, 0); to.steel.post(x, y, z, 0.018, 1.2, STEEL, 3); }
  });
  for (const m of plan.marks ?? []) mark(to, d, m);
  pavements(to, d);
  for (const p of plan.piers ?? []) {
    const q = d.at(p.s), top = q.y - thick + 0.05, head = p.head ?? 0, [wide, deep] = typeof p.size === 'number' ? [p.size * 2, p.size * 2] : p.size;
    for (const o of p.at) { const [x, , z] = out(q, o), y = ground(x, z) - 1; if (typeof p.size === 'number') to.stone.post(x, y, z, p.size, top - head - y, SHADE, 14); else to.stone.box(x, y, z, q.dx, q.dz, wide, top - head - y, deep, SHADE); }
    if (head) { const lo = Math.min(...p.at) - wide * 0.9, hi = Math.max(...p.at) + wide * 0.9, [x, , z] = out(q, (lo + hi) / 2); to.stone.box(x, top - head, z, q.dx, q.dz, hi - lo, head, deep * 1.25, SHADE); }
  }
  const [from, till] = plan.span === undefined ? [0, d.length] : plan.span ?? [0, 0];
  if (till > from) [from, till].forEach((s, k) => {
    if (!(plan.abut?.[k] ?? true)) return;
    const q = d.at(s), face = k ? -1 : 1, left = out(q, -q.l - beam + 0.02), right = out(q, q.r + beam - 0.02), [a, b] = k ? [left, right] : [right, left], low = Math.min(...[a, b].flatMap((c) => [0, 2].map((f) => ground(c[0] + q.dx * face * f, c[2] + q.dz * face * f)))) - 1.5;
    // None across a track: there the deck ends on another one, which carries it (Traktorveien at Manglerud, the cycleway at Brynseng).
    if (tracks) for (let t = 0, n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.5); t <= n; t++) { const r = tracks(a[0] + ((b[0] - a[0]) * t) / n, a[2] + ((b[2] - a[2]) * t) / n, q.y, CLEAR); if (r && !r.tunnel) return; }
    to.stone.quad([a[0], low, a[2]], [b[0], low, b[2]], [b[0], q.y - 0.1, b[2]], [a[0], q.y - 0.1, a[2]], SHADE);
  });
  for (const [s, side] of plan.lamps ?? []) lamp(to, d.at(s), side);
}

const SLABS = rgb('#b9b2a6'), STONE = rgb('#c9c5bb'), RIM = 0.3;
/** The raised pavements: slabs on top and a kerb of granite towards the road, as along the streets. */
export function pavements(to: Works, d: Deck): void {
  for (const c of d.curbs) {
    const way = c.side ? 1 : -1, s0 = c.at[0][0], s1 = c.at[c.at.length - 1][0];
    const cuts = [...new Set([...d.stations.map((q) => q.s), ...c.at.map(([s]) => s), s0 + 1.5, s1 - 1.5, ...d.gaps[c.side].flat()])].filter((s) => s >= s0 && s <= s1).sort((a, b) => a - b).filter((s, i, l) => !i || s - l[i - 1] > 0.02);
    for (let i = 1; i < cuts.length; i++) {
      const mid = (cuts[i - 1] + cuts[i]) / 2; if (!d.raised(mid, way * (d.half(mid)[c.side] - 0.01))) continue;
      const pair = [cuts[i - 1], cuts[i]].map((s) => { const q = d.at(s), k = d.kerb(c, s)!; return { q, k: k.at, up: k.up, far: way * (c.side ? q.r : q.l) }; }), [a, b] = way > 0 ? pair : [pair[1], pair[0]];
      to.stone.quad(out(a.q, a.k + way * RIM, a.up), out(a.q, a.far, a.up), out(b.q, b.far, b.up), out(b.q, b.k + way * RIM, b.up), SLABS);
      to.stone.quad(out(a.q, a.k, a.up), out(a.q, a.k + way * RIM, a.up), out(b.q, b.k + way * RIM, b.up), out(b.q, b.k, b.up), STONE);
      to.stone.quad(out(b.q, b.k, -0.02), out(a.q, a.k, -0.02), out(a.q, a.k, a.up), out(b.q, b.k, b.up), STONE);
      if (d.gaps[c.side].length) to.stone.quad(out(a.q, a.far, -0.05), out(b.q, b.far, -0.05), out(b.q, b.far, b.up), out(a.q, a.far, a.up), STONE);
    }
  }
}

/** Metres that the surface of a bridge for people lies under the pavement of a road bridge it runs on, and the size of its pieces there. */
const SUNK = 0.04, CELL = 0.5;
/** Draws it between two stations if it lies on one: two at nearly the same height showed in patches. Nothing, and false, where it lies on none. */
function sunken(to: Works, a: Station, b: Station): boolean {
  const wide = Math.ceil((a.l + a.r) / CELL), long = Math.ceil((b.s - a.s) / CELL); let any = false;
  const rows = Array.from({ length: long + 1 }, (_, i) => Array.from({ length: wide + 1 }, (_, j): Vec => {
    const t = i / long, u = j / wide, p = out(a, -a.l + (a.l + a.r) * u), q = out(b, -b.l + (b.l + b.r) * u), m = (k: 0 | 1 | 2): number => p[k] + (q[k] - p[k]) * t, y = footing(m(0), m(2), m(1));
    any ||= y !== undefined; return [m(0), y === undefined ? m(1) : Math.min(m(1), y - SUNK), m(2)];
  }));
  if (any) for (let i = 1; i <= long; i++) for (let j = 1; j <= wide; j++) to.road.quad(rows[i - 1][j - 1], rows[i - 1][j], rows[i][j], rows[i][j - 1], PLAIN);
  return any;
}

/** A piece of a deck between two stations, parted where a tunnel begins and ends to pass under its edge: the rails in that, if there is one. */
function parted(d: Deck, a: Station, b: Station, tube: (q: Station) => number | undefined): [Station, Station, number | undefined][] {
  const n = Math.max(1, Math.ceil((b.s - a.s) / 0.25)), at = (k: number): Station => (k === 0 ? a : k === n ? b : d.at(a.s + ((b.s - a.s) * k) / n)), under = Array.from({ length: n }, (_, k) => tube(at(k + 0.5))), out: ReturnType<typeof parted> = [];
  for (let k = 0, from = 0; k < n; k++) if (k === n - 1 || (under[k] === undefined) !== (under[k + 1] === undefined)) { out.push([at(from), at(k + 1), under[k]]); from = k + 1; }
  return out;
}

/** Steps on a deck as steep as stairs, each a tread level with its upper end and the riser before it, a hand's breadth over the slope at the most. */
const RISER = 0.165, NOSING = rgb('#d9d6cd');
function steps(to: Works, d: Deck): void {
  const steep = (s: number): boolean => Math.abs(d.at(Math.min(d.length, s + 0.15)).y - d.at(Math.max(0, s - 0.15)).y) > 0.075;
  for (let s = 0; s < d.length - 0.05;) {
    if (!steep(s + 0.05)) { s += 0.1; continue; }
    let e = s + 0.12; const y0 = d.at(s).y;
    while (e < d.length && Math.abs(d.at(e).y - y0) < RISER) e += 0.02;
    const a = d.at(s), b = d.at(Math.min(e, d.length)), top = Math.max(a.y, b.y), up = b.y > a.y, foot = up ? a : b, l = 0.02, v = (q: Station, side: number, y: number): Vec => { const [x, , z] = out(q, side); return [x, y, z]; };
    to.stone.quad(v(a, -a.l + l, top), v(a, a.r - l, top), v(b, b.r - l, top), v(b, -b.l + l, top), CONCRETE);
    const [p, q] = up ? [foot.r - l, -foot.l + l] : [-foot.l + l, foot.r - l];
    to.stone.quad(v(foot, p, Math.min(a.y, b.y)), v(foot, q, Math.min(a.y, b.y)), v(foot, q, top), v(foot, p, top), NOSING);
    s = Math.min(e, d.length);
  }
}

/** A railing along a deck, `at` so many metres to the right of its line. With a `side`, it stops at the gaps in the railing of that side. */
export function railing(to: Works, d: Deck, kind: Rail, at: (q: Station) => number, from = 0, till = d.length, side?: 0 | 1): void {
  if (kind === 'none') return;
  for (const run of d.runs(side, from, till)) rails(to, d, kind, at, run);
}
function rails(to: Works, d: Deck, kind: Rail, at: (q: Station) => number, l: readonly Station[]): void {
  // On a deck the posts stand on the kerb of its edge beam; along a line of its own, as on the wall of a cutting, that line is what they stand on.
  const foot = d.beam ? KERB : 0;
  const ink = (d.plan.tint ?? STEEL) as RGB, bar = (m: Mesher, a: Station, b: Station, low: number, high: number, half: number, c: RGB): void => {
    const p = (q: Station, o: number, y: number): Vec => out(q, at(q) + o, y);
    m.quad(p(a, half, low), p(b, half, low), p(b, half, high), p(a, half, high), c);
    m.quad(p(b, -half, low), p(a, -half, low), p(a, -half, high), p(b, -half, high), c);
    m.quad(p(a, -half, high), p(a, half, high), p(b, half, high), p(b, -half, high), c);
  };
  for (let i = 1; i < l.length; i++) {
    const a = l[i - 1], b = l[i];
    if (kind === 'wall') { bar(to.stone, a, b, 0, 0.95, 0.16, CONCRETE); continue; }
    if (kind === 'screen') { bar(to.stone, a, b, 0, 0.8, 0.16, CONCRETE); bar(to.steel, a, b, 0.8, 2.5, 0.03, GLASS); bar(to.steel, a, b, 2.45, 2.55, 0.05, STEEL); }
    else if (kind === 'guard') { bar(to.steel, a, b, 0.55, 0.85, 0.05, STEEL); bar(to.steel, a, b, 1.08, 1.16, 0.04, STEEL); }
    else { bar(to.steel, a, b, 1.15, 1.22, 0.035, ink); bar(to.steel, a, b, 0.24, 0.29, 0.02, ink); }
    const thin = kind === 'bars', n = Math.max(1, Math.round((b.s - a.s) / (thin ? 0.6 : 2)));
    for (let k = 0; k < n; k++) { const q = d.at(a.s + ((b.s - a.s) * k) / n), [x, y, z] = out(q, at(q), foot); if (thin) to.steel.post(x, y, z, 0.018, 1.15 - foot, ink, 3); else to.steel.box(x, y, z, q.dx, q.dz, 0.08, (kind === 'screen' ? 2.5 : 1.12) - foot, 0.06, STEEL); }
  }
}

export function mark(to: Works, d: Deck, { at, dash, from = 0, to: till = d.length, w = 0.12, lift = 0.015 }: NonNullable<DeckPlan['marks']>[number] & { lift?: number }): void {
  const piece = (a: number, b: number): void => {
    const cuts = [a, ...d.stations.map((q) => q.s).filter((s) => s > a + 0.1 && s < b - 0.1), b].map((s) => d.at(s));
    for (let i = 1; i < cuts.length; i++) to.paint.quad(out(cuts[i - 1], at - w / 2, lift), out(cuts[i - 1], at + w / 2, lift), out(cuts[i], at + w / 2, lift), out(cuts[i], at - w / 2, lift), PAINT);
  };
  if (!dash) piece(from, till); else for (let s = from; s + dash[0] < till; s += dash[0] + dash[1]) piece(s, s + dash[0]);
}

/** An arrow five metres long in a lane whose middle is `at` metres to the right, for those who drive along the line; `way` is 1 for left, 2 ahead and 4 right, as in street/marks.ts. */
export function arrow(to: Works, d: Deck, s: number, at: number, way: number): void {
  const p = (u: number, v: number): Vec => out(d.at(s + u), at + v, 0.015), four = (q: readonly (readonly [number, number])[]): void => { const [a, b, c, e = c] = q; to.paint.quad(p(...a), p(...b), p(...c), p(...e), PAINT); };
  const end = way & 2 ? 1.1 : 0.68, bend = way & 2 ? -0.6 : 0.6;
  four([[-2.5, -0.08], [-2.5, 0.08], [end, 0.08], [end, -0.08]]);
  if (way & 2) four([[1.1, -0.36], [1.1, 0.36], [2.5, 0]]);
  for (const k of [-1, 1]) if (way & (k < 0 ? 1 : 4)) for (const q of [[[bend - 0.12, 0.08], [bend + 0.22, 0.42], [bend + 0.42, 0.42], [bend + 0.08, 0.08]], [[bend - 0.12, 0.42], [bend + 0.44, 1.05], [bend + 0.76, 0.42]]] as [number, number][][]) { const side = q.map(([u, v]): [number, number] => [u, v * k]); four(k > 0 ? side : side.reverse()); }
}

/** A word on the road, in the lane `at` metres to the right. */
export function word(to: Works, d: Deck, s: number, at: number, text: string): void {
  for (const q of letters(text)) { const [a, b, c, e] = q.map(([u, v]) => out(d.at(s + u), at + v, 0.016)); to.paint.quad(a, b, c, e, PAINT); }
}

/** A tall street lamp beside the road, reaching in over it. */
export function lamp(to: Works, q: Station, side: number, up = 10): void {
  const [x, y, z] = out(q, side, 0.05), arm = -Math.sign(side) * 1.8, [ex, , ez] = out(q, side + arm);
  to.steel.post(x, y, z, 0.08, up, STEEL, 8);
  to.steel.box((x + ex) / 2, y + up - 0.05, (z + ez) / 2, q.dx, q.dz, Math.abs(arm), 0.07, 0.07, STEEL);
  to.steel.box(ex, y + up - 0.06, ez, q.dx, q.dz, 0.75, 0.1, 0.3, BLACK);
  to.lamp.box(ex, y + up - 0.09, ez, q.dx, q.dz, 0.6, 0.04, 0.22, PLAIN); lamps.add(ex, y + up - 0.1, ez, { power: 1.2, reach: 1.8 });
}

/** The materials, which change with the weather like the painted streets around. Make one per part of town. */
export class DeckLook {
  readonly mats: Record<Skin, THREE.MeshStandardMaterial | THREE.MeshBasicMaterial>;
  constructor() {
    const m = (o: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, ...o });
    this.mats = { road: street(m({}), true), stone: m({}), steel: m({ roughness: 0.55, metalness: 0.25 }), paint: m({ roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), lamp: new THREE.MeshBasicMaterial({ color: '#fff1cf' }) };
    this.setWeather('clear');
  }
  setWeather(w: Weather): void {
    const { road, stone, paint } = this.mats as Record<Skin, THREE.MeshStandardMaterial>;
    road.color.set(PALETTES[w].road); road.roughness = w === 'rain' ? 0.45 : 1;
    stone.color.set(w === 'rain' ? '#b9b9b7' : '#ffffff'); paint.color.set(w === 'snow' ? '#b9bec2' : '#ffffff');
  }
  /** What has been drawn. Lamps and white lines cast no shadow. */
  meshes(w: Works): THREE.Mesh[] {
    return SKINS.flatMap((k) => {
      const part = w[k].part();
      if (!part) return [];
      const m = new THREE.Mesh(geometry(part), this.mats[k]);
      m.position.set(w.x0, 0, w.z0); m.updateMatrix(); m.matrixAutoUpdate = false; m.castShadow = k !== 'lamp' && k !== 'paint'; m.receiveShadow = k !== 'lamp';
      return [m];
    });
  }
}

export function geometry(p: Part): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3));
  if (p.nor) g.setAttribute('normal', new THREE.BufferAttribute(p.nor, 4, true));
  if (p.col) g.setAttribute('color', new THREE.BufferAttribute(p.col, 4, true));
  if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
  if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(p.sphere[0], p.sphere[1], p.sphere[2]), p.sphere[3]);
  return g;
}
