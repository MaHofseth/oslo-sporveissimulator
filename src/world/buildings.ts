import * as THREE from 'three';
import type { ChunkData } from '../map';
import { BLANK, FRONTS } from './houses/fronts';
import { FRAME, HOMES as OUTER } from './houses/homes';
import { Neighbours } from './houses/neighbours';
import { porch, type Step } from './houses/porch';
import { USE } from './houses/roofplan';
import { ROOFING } from './houses/roofing';
import { Roof } from './houses/roofs';
import { balconies, bay, bends, besides, hanging, lifted, topped, type Lift, type Storeys } from './houses/shape';
import { inQuad } from './areas/undergrounds/laid';
import { BURROWS, DOORWAYS, type Burrow } from './areas/undergrounds/plans';
import { GARAGE, GARAGES, streetfront } from './houses/streetfront';
import { Mesher, rgb, type Part, type RGB } from './mesh';

const BAY = 3.1, FLOOR = 3.3, SHOP = 4;
/** Layers of the facade texture, stored in the vertex colour's alpha. Those after `roof` are in houses/fronts.ts. */
export const LAYER = { home: 0, office: 1, shop: 2, plain: 3, roof: 4 } as const;
/** Plaster and brick tones seen along the line; offices get cooler ones, and villas are painted wood. */
const HOMES = ['#d9c7a3', '#e3d6b8', '#cfae84', '#c98f6b', '#b87a5c', '#d8cdbd', '#c5b59c', '#e0c48f', '#a9604a', '#cbb9b0', '#b9b4a6', '#dcb9a0'];
const OFFICES = ['#b9b6b0', '#c9c7c2', '#9fa3a6', '#a67a63', '#d4d0c8', '#8f9599'];
const VILLAS = ['#eceae4', '#e6e2d8', '#f0ede6', '#d9b968', '#e2cf9a', '#8c3f33', '#9d4a3a', '#7d8a86', '#c9c3b4', '#b9a27c', '#5f6f66', '#dfdcd3'];
/** From how near chimneys, dormers, gutters and whatever else is small on a roof is drawn, in metres from the square of the map it stands in. */
const FINE = 220;

type P = THREE.Vector2;
const STONE = rgb('#8f8c86');

/** Buildings of a chunk in quarters, so that only nearby ones are drawn and tested for collisions. `around` has them and those near by, for the walls they share. */
export function buildings(list: ChunkData['buildings'], x0: number, z0: number, size: number, height: (x: number, z: number) => number, town: (x: number, z: number) => boolean, shop?: (wall: { ax: number; az: number; bx: number; bz: number; y: number }) => void, around: Iterable<Pick<ChunkData['buildings'][number], 'p' | 'h'>> = list, tubes: readonly Burrow[] = [], drive?: (x: number, z: number, by: number) => boolean, /** How far it is to a track's middle. */ rails?: (x: number, z: number) => number): Part[] {
  const quarters = Array.from({ length: 4 }, () => new Mesher(x0, z0, true)), small = quarters.map(() => new Mesher(x0, z0, true)), next = new Neighbours(around);
  for (const b of list) {
    const outer = orient(toPoints(b.p), true), holes = b.o.map((h) => orient(toPoints(h), false));
    if (outer.length < 3) continue;
    { const xs = outer.map((p) => p.x), zs = outer.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); under = tubes.filter(({ q }) => q.some((c) => c.x > x0 - 6 && c.x < x1 + 6 && c.z > z0 - 6 && c.z < z1 + 6)); }
    const at = (v: number, o: number) => (v - o > size / 2 ? 1 : 0), quarter = at(outer[0].x, x0) + 2 * at(outer[0].y, z0), out = quarters[quarter];
    const n = Math.abs(Math.round(b.p[0] * 13 + b.p[1] * 7)); // the same house gets the same colour every time
    const heights = outer.map((p) => height(p.x, p.y));
    const low = Math.min(...heights), street = Math.max(0, heights.reduce((a, h) => a + h, 0) / heights.length);
    const size2 = THREE.ShapeUtils.area(outer), villa = b.k === 0 && size2 < 330 && b.h < 11;
    const palette = b.k === 1 ? OFFICES : villa ? VILLAS : HOMES, tint = 0.92 + ((n * 31) % 17) / 100;
    const front = b.f ? FRONTS[b.f] : undefined, wallCss = b.c ?? palette[(n * 7919) % palette.length], color = rgb(wallCss, front ? 1 : tint);
    const painted = front ? rgb(wallCss, front.tone ** -2.2) : color, below = b.gc ? rgb(b.gc) : color; // a wall whose picture is grey is lit up again
    const roof = new Roof(b, next), top = street + b.h - roof.plan.lower;
    const shops = b.g ? b.g === 2 : (b.k === 1 || (b.k === 0 && !villa && b.h >= 9)) && town(b.p[0], b.p[1]), shop4 = front?.shop ?? SHOP, floor = front?.floor ?? FLOOR, rows = (from: number): number => Math.max(1, Math.round((top - from) / floor));

    const lifts = new Map<number, Lift>(); // of the outer walls
    const chance = (k: number): number => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, brown = front?.brown ?? 0, r = chance(1);
    frames = FRAME * (b.fr ?? (r < brown ? 1 : r < brown + (front?.dark ?? 0) ? 2 : 0));
    const lived = b.y && b.y % 10 ? b.y % 10 <= 2 : villa, entry: Step[] | undefined = front && front.layer >= OUTER && lived && b.k === 0 && !shops && size2 > 45 && b.h < 11 && !b.s?.length ? [] : undefined; // a home that no list has a door for
    for (const [ring, inner] of [[outer, false], ...holes.map((h) => [h, true] as const)] as [P[], boolean][]) {
      const hut = b.y ? b.y % 10 === USE.shed : b.k === 2, shared = hut ? undefined : bends(ring, front?.bay ?? BAY, 1.6);
      const doors = b.d && !inner ? gates(ring, drive) : undefined;
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length], len = p.distanceTo(q);
        if (len < 0.05) return;
        const curved = shared?.get(i), bays = curved?.[0] ?? (len < 1.6 ? 0 : Math.max(1, Math.round(len / (front?.bay ?? BAY)))), shift = curved?.[1] ?? (front && front.layer >= OUTER ? (bays === 1 ? (n + i) % 3 : (n + i * 3) % 4) / 4 : 0); // the new pictures begin at another window on each wall
        if (doors?.has(i)) { wall(out, p, q, low - 1, street, 1, 1, STONE, LAYER.plain); return wall(out, p, q, street, top, Math.max(1, Math.round(len / GARAGE)), 1, color, GARAGES); }
        if (hut && b.f === 5) return wall(out, p, q, low - 1, top, 0.6, (top - low + 1) / 2.9, color, front!.layer, 0.8); // sheds of boards: of the four bays of that picture the last has no window
        if (hut || (!bays && (inner || b.d || b.w?.includes(i))) || b.h < (b.f ? 2.4 : 4.5)) return wall(out, p, q, low - 1, top, 1, 1, color, LAYER.plain);
        const yard = !inner && !!b.w?.includes(i), base = !yard && front?.foot && !shops && top - street > shop4 + 2.4 ? shop4 : 0, split = shops && !yard ? street + shop4 : street + (base || 0.3), floors = rows(split), list: Storeys[] = []; // `base`: a ground floor with a picture of its own
        let u = bays, foot = STONE, bare = below;
        if (yard) { const { bay, floor: high, layer } = FRONTS[11]; u = len < 1.6 ? bays : Math.max(1, Math.round(len / bay)); bare = color; list.push({ y0: split, y1: top, rows: Math.max(1, Math.round((top - split) / high)), c: color, layer }); }
        else if (base) { // the houses of the 1890s: a ground floor like ashlar, one fine floor, and plainer ones; simpler towards the yard
          const ground = b.gc ? rgb(b.gc, front!.tone ** -2.2) : painted, one = floors > 2 && !inner ? split + (top - split) / floors : split;
          list.push({ y0: street, y1: split, rows: 1, c: ground, layer: front!.foot! }); if (one > split) list.push({ y0: split, y1: one, rows: 1, c: painted, layer: front!.first! });
          list.push({ y0: one, y1: top, rows: one > split ? floors - 1 : floors, c: painted, layer: front!.layer });
        } else {
          foot = below; if (shops) list.push({ y0: street, y1: split, rows: 1, c: below, layer: inner ? LAYER.plain : LAYER.shop });
          const layer = front?.layer ?? (b.k === 1 ? LAYER.office : LAYER.home), first = b.gc && !shops && floors > 1 ? split + (top - split) / floors : split; // a ground floor of another colour, with windows like the others
          if (first > split) list.push({ y0: split, y1: first, rows: 1, c: rgb(b.gc!, front ? front.tone ** -2.2 : 1), layer });
          list.push({ y0: first, y1: top, rows: first > split ? floors - 1 : floors, c: painted, layer });
        }
        if (!bays) { // A short step in the front keeps the same storeys, without glass.
          wall(out, p, q, low - 1, list[0].y0, 1, 1, foot, LAYER.plain);
          for (const { y0, y1, rows, c, layer } of list) {
            const [left, right, whole, strip] = BLANK[layer];
            wall(out, p, q, y0, y1, (right - left) / 256, rows, dim(c, whole / strip), right ? layer : LAYER.plain, left / 1024);
          }
          return;
        }
        // The foot goes down to sloping ground, and on the upper side as far up as the ground covers windows.
        const [nx, nz] = [(q.y - p.y) / len, (p.x - q.x) / len], hidden = (ax: number, az: number, bx: number, bz: number): boolean => next.shared(b, ax, az, bx, bz, nx, nz, 3) === 1, lift = lifted(p, q, u, list, height, hidden, inner ? undefined : Math.max(heights[i], heights[(i + 1) % ring.length])), from = list[0].y0, least = lift ? Math.min(...lift.map((r) => r[2])) : from;
        if (lift && !inner && !yard && !b.d) {
          const { c, layer } = list[0];
          bare = dim(c, BLANK[layer][2]);
        }
        wall(out, p, q, low - 1, least, 1, 1, least > from ? bare : foot, LAYER.plain);
        if (lift) { if (!inner) lifts.set(i, lift); for (const [t0, t1, y] of lift) if (y > least) wall(out, p, q, least, y, 1, 1, bare, LAYER.plain, 0, [[t0, t1, least]]); }
        if (entry && !yard && !inner && !lift && len > 3 && u === Math.round(u) && !hidden(p.x, p.y, q.x, q.y)) entry.push({ x: p.x, z: p.y, ux: (q.x - p.x) / len, uz: (q.y - p.y) / len, l: len, bays: u, y0: from, y1: from + (list[0].y1 - from) / list[0].rows, c: list[0].c, layer: list[0].layer });
        const hung = inner ? [] : hanging(p, q, list[0], u, shift, height, hidden, Math.min(heights[i], heights[(i + 1) % ring.length])); // on the lower side the bay beside it is drawn instead, without a door
        list.forEach(({ y0, y1, rows, c, layer }, k) => {
          if (k || !hung.length) return wall(out, p, q, y0, y1, u, rows, c, layer, shift, lift);
          wall(out, p, q, y0, y1, u, rows, c, layer, shift, besides(lift ?? [[0, len, y0]], hung)); wall(out, p, q, y0, y1, u, rows, c, layer, shift + 0.75, hung.map(([t0, t1]) => [t0, t1, y0]));
        });
        if (shops && !yard && !inner && len >= 1.6) for (const [t0, t1, y] of lift ?? [[0, len, street]]) if (y < split) shop?.(lift ? { ax: p.x - nz * t0, az: p.y + nx * t0, bx: p.x - nz * t1, bz: p.y + nx * t1, y: street } : { ax: p.x, az: p.y, bx: q.x, bz: q.y, y: street });
      });
    }
    if ((b.f === 9 || b.f === 10 || b.f === 12) && top - street > shop4 + 2.4) roof.crown(small[quarter], street + shop4 + 0.12, rgb(wallCss, 1.2), 0.24, 0.18); // between the ground floor and the first
    if (b.f === 4 || (roof.plan.old && b.f !== 13 && b.f !== 15)) roof.crown(b.f === 4 ? out : small[quarter], top, rgb(wallCss, 1.3));
    if (entry?.length) enter(small[quarter], entry, n, height, drive, rails);
    if (b.s) for (const s of b.s) streetfront(small[quarter], s, height, below);
    if (b.b) { const from = street + (shops ? shop4 : 0.3), n = rows(from); balconies(out, outer, b.b, front?.bay ?? BAY, from + (shops ? 0 : (top - from) / n), (top - from) / n, n - (shops ? 0 : 1), (i, s, y) => !!lifts.get(i)?.some(([t0, t1, up]) => s > t0 && s < t1 && y < up - 0.01)); }
    if (b.t) { topped(out, top, b.t); for (const t of b.t) if (t[0] === 5) { const c = rgb(t[5], front ? front.tone ** -2.2 : 1); bay(small[quarter], top, t, c, rgb(t[5]), front ? front.layer + frames : LAYER.home, floor); } }
    frames = 0; roof.turret(out, top, color);
    roof.draw(out, small[quarter], top, { color: front?.layer === 9 ? painted : color, layer: front?.layer ?? -1 });
  }
  return [...quarters.flatMap((q) => q.part() ?? []), ...small.flatMap((q) => { const p = q.part(); return p ? { ...p, to: FINE } : []; })];
}

/**
 * The walls of a garage that have the doors. A small one has them in the wall nearest to where cars drive, a row of them in the long wall that
 * has that before it, or in both if the row is deep enough for cars from either side. The outline runs as `orient` turns it.
 */
export function gates(ring: readonly P[], drive?: (x: number, z: number, by: number) => boolean): Set<number> {
  const walls = ring.map((p, i) => { const q = ring[(i + 1) % ring.length], l = p.distanceTo(q) || 1; return { i, l, x: (p.x + q.x) / 2, z: (p.y + q.y) / 2, ux: (q.x - p.x) / l, uz: (q.y - p.y) / l }; }).filter((w) => w.l > 2.2);
  if (!walls.length) return new Set();
  // How far it is straight out from a wall to where cars drive; 20 if nobody does.
  const out = (w: (typeof walls)[number]): number => { for (let d = 1; d < 14; d += 1.5) if ([-0.3, 0, 0.3].some((t) => drive?.(w.x + w.ux * w.l * t + w.uz * d, w.z + w.uz * w.l * t - w.ux * d, 0.5))) return d; return 20; };
  const nearest = <T>(list: readonly T[], far: (t: T) => number): T => list.reduce((a, b) => (far(b) < far(a) ? b : a)), long = nearest(walls, (w) => -w.l);
  if (long.l < 9) return new Set([nearest(walls, (w) => out(w) + w.l * 0.1).i]); // with nothing to tell, under the gable
  const deep = Math.max(...ring.map((p) => Math.abs((p.x - long.x) * long.uz - (p.y - long.z) * long.ux))), sides = [1, -1].map((k) => walls.filter((w) => (w.ux * long.ux + w.uz * long.uz) * k > 0.9)).filter((l) => l.length);
  return new Set((deep > 9.5 ? sides.flat() : nearest(sides, (l) => Math.min(...l.map(out)))).map((w) => w.i));
}

function dim([r, g, b]: RGB, k: number): RGB {
  return [Math.round(r * k), Math.round(g * k), Math.round(b * k)];
}

function toPoints(p: number[]): P[] {
  const out: P[] = [];
  for (let i = 0; i < p.length; i += 2) out.push(new THREE.Vector2(p[i], p[i + 1]));
  return out;
}
export const orient = (p: P[], positive: boolean) => (THREE.ShapeUtils.area(p) > 0 === positive ? p : p.reverse());

/** Puts the door in one of the walls that may have it: one with a street or a drive before it if there is any, or else any of them, at a window where the ground is level with the floor. */
function enter(out: Mesher, walls: readonly Step[], n: number, height: (x: number, z: number) => number, drive?: (x: number, z: number, by: number) => boolean, rails?: (x: number, z: number) => number): void {
  const far = (w: Step): number => { for (let d = 2; d < 15; d += 3) if (drive?.(w.x + w.ux * w.l * 0.5 + w.uz * d, w.z + w.uz * w.l * 0.5 - w.ux * d, 0.5)) return d; return 20; };
  for (const { w } of walls.map((w, i) => ({ w, d: far(w) * 10 + ((n + i * 7) % 9) })).sort((a, b) => a.d - b.d)) for (let j = 0; j < w.bays; j++) {
    const k = (Math.floor(w.bays / 2) + (n % 3) - 1 + j + w.bays) % w.bays, s = ((k + 0.5) * w.l) / w.bays, g = height(w.x + w.ux * s + w.uz * 0.8, w.z + w.uz * s - w.ux * 0.8);
    if (rails && rails(w.x + w.ux * s + w.uz, w.z + w.uz * s - w.ux) < 3) continue; // its steps would reach into the trains' way
    if (w.l / w.bays > 1.8 && g > w.y0 - 0.9 && g < w.y0 + 0.15) return porch(out, w, k, g, n);
  }
}

/** What the window frames of the house that is being drawn add to the layers of its pictures (FRAME in houses/homes.ts). */
let frames = 0;
/** The pieces of tunnel under the house that is being drawn: its walls stop over them. */
let under: readonly Burrow[] = [];

/** Each facade texture is four bays wide by one floor, hence u / 4. With `lift` only what of it lies higher than that is drawn, with the picture where it was. */
function wall(m: Mesher, p: P, q: P, y0: number, y1: number, u: number, v: number, c: RGB, layer: number, shift = 0, lift?: Lift): void {
  if (y1 - y0 < 0.02) return;
  // STNW2, doorways down to the metro and passages through foundations: the wall is drawn round them, with the same picture on it.
  const l = p.distanceTo(q), ux = (q.x - p.x) / l, uz = (q.y - p.y) / l, cuts: [s0: number, s1: number, low: number, high: number][] = [];
  for (const d of DOORWAYS) { const s = (d.x - p.x) * ux + (d.z - p.y) * uz; if (Math.abs((d.z - p.y) * ux - (d.x - p.x) * uz) < 0.3 && s > 0 && s < l) cuts.push([s - d.half, s + d.half, d.y, d.y + d.high]); }
  for (const b of [...BURROWS, ...under]) if (b.high > y0 && b.low < y1 && Math.abs(b.q[0].x - p.x) < l + 60 && Math.abs(b.q[0].z - p.y) < l + 60) { const t = inQuad({ x: p.x, z: p.y }, { x: q.x, z: q.y }, b.q); if (t) cuts.push([t[0] * l, t[1] * l, b.low, b.high]); }
  let parts: [t0: number, t1: number, a: number, b: number][] = lift ? [] : [[0, l, y0, y1]];
  for (const [t0, t1, y] of lift ?? []) { const a = Math.max(y0, y), last = parts[parts.length - 1]; if (y1 - a < 0.02) continue; if (last && last[1] === t0 && last[2] === a) last[1] = t1; else parts.push([t0, t1, a, y1]); }
  for (const [s0, s1, low, high] of cuts) parts = parts.flatMap((r) => {
    const [t0, t1, a, b] = r, u0 = Math.max(t0, s0), u1 = Math.min(t1, s1), v0 = Math.max(a, low), v1 = Math.min(b, high); if (u1 - u0 < 1e-3 || v1 - v0 < 1e-3) return [r];
    return ([[t0, u0, a, b], [u1, t1, a, b], [u0, u1, a, v0], [u0, u1, v1, b]] as typeof parts).filter((k) => k[1] - k[0] > 1e-3 && k[3] - k[2] > 0.01);
  });
  const h = (y: number): number => (v * (y - y0)) / (y1 - y0), look = layer > LAYER.roof && (layer < ROOFING || layer >= OUTER) ? layer + frames : layer;
  for (const [t0, t1, a, b] of parts) m.quad([p.x + ux * t1, a, p.y + uz * t1], [p.x + ux * t0, a, p.y + uz * t0], [p.x + ux * t0, b, p.y + uz * t0], [p.x + ux * t1, b, p.y + uz * t1], c, look, [shift + (u / 4) * (1 - t1 / l), h(a), shift + (u / 4) * (1 - t0 / l), h(b)]);
}
