/** Portals where the wide streets go down into tunnels that are not modelled: a dark opening in a concrete front, with the ground sloping down behind it. */
import { Mesher, rgb, type Vec } from './mesh';
import { drawEarth, drawWalls, rows, type Across, type Land, type Row } from './heap';
import { TURF } from './mound';

const CLEAR = 4.7, TOP = 5.8, PIER = 0.7, LONG = 24, DEEP = 1.2, ROUND = 6, LEAST = 8, BANK = 16, BESIDE = 4, RIM = 0.35, OUT = 8, SHUT = 1.8; // the opening, the front and its sides, how far back the slope goes, how far in the dark begins, within how far a bank is one it goes in under, and how much higher than the road the land at its sides may be and still count as what it stands on, and the edge on top
/** Where the earth begins, just behind the front's face; how far out a bank may go beside it; and the earth's crown over the lid, a wall's coping and how thick it is, as in heap.ts. */
const START = 0.2, BROAD = 15, CROWN = 0.55, COPING = 0.12, THICK = 0.25;
/** What lies so much higher than the road, a street or a railway, may lie on a lid. */
const UNDER = CLEAR + 0.4;
const CONCRETE = rgb('#a9a69d'), EDGE = rgb('#c3c0b6'), DARK = rgb('#0b0c0e'), GATE = rgb('#2f3337'), SHADE = rgb('#4b4a47'), PAVING = rgb('#a39d92');

export interface Mouth { x: number; z: number; dx: number; dz: number; w: number; /** How long the tunnel is. */ run: number; /** How high its road lies, where that is known (structures/town/portals.ts): it then gets a front whatever lies behind it. */ y?: number; /** Those with the same number are known to share a front. */ set?: number }
export interface Place { height(x: number, z: number): number; /** A house, a track or anything else that must stay free. */ taken(x: number, z: number): boolean; street(x: number, z: number): boolean; /** On a railway that is only painted: the lid of a wide street's tunnel may go through under it, but not over it. Over those of the town (y) it runs on, as the land there is as high on both sides. */ rail?(x: number, z: number): boolean; /** A house so low that its roof would stand up through a lid. A higher one may stand on that. */ house?(x: number, z: number): boolean; /** Any house: no bank beside the lid goes up to one. */ stands?(x: number, z: number): boolean; /** Within a street and its kerb, where the foot of a bank must not lie. */ edge?(x: number, z: number): boolean; /** Within a street and its kerb that runs in front of a mouth, and not in the round end of its own. */ ahead?(x: number, z: number, from: Mouth): boolean; /** In the middle of town, and no park: what lies over the tunnel is paved. */ town?(x: number, z: number): boolean }

export const mouthsOf = (rows: readonly number[] = []): Mouth[] =>
  Array.from({ length: rows.length / 6 }, (_, i) => { const [x, z, dx, dz, w, run] = rows.slice(i * 6, i * 6 + 6); return { x, z, dx, dz, w, run }; });

/**
 * How far back from the mouth there is room, in metres: 0 where something else stands there. Where the land rises over its front close behind, streets are not in the way:
 * they are its own street's round end, and the one it goes in under. It then goes as far back as that slope.
 */
export function room(m: Mouth, { taken: stands, street, height, rail, house }: Pick<Place, 'taken' | 'street' | 'height' | 'rail' | 'house'>): number {
  const half = m.w / 2 + PIER, most = Math.min(LONG, m.run / 2), at = (a: number, b: number): [number, number] => [m.x + m.dx * a - m.dz * b, m.z + m.dz * a + m.dx * b], least = height(...at(-1, 0)) + UNDER;
  const taken = (x: number, z: number): boolean => stands(x, z) || !!house?.(x, z) || (!!rail?.(x, z) && height(x, z) < least);
  const free = (a: number, streets: boolean): boolean => { for (let b = -half; b <= half + 0.01; b += half / 6) { const [x, z] = at(a, b); if (taken(x, z) || (streets && a > ROUND && street(x, z))) return false; } return true; }; // the street that goes in has a round end, which lies under the portal
  let a = 1; while (a <= most && free(a, true)) a++;
  if (a > LEAST) return Math.min(a - 1, most);
  const top = height(...at(-1, 0)) + TOP - 0.5; /* its edge may stand up a little, as a parapet */ let slope = 1; while (slope <= BANK && [-half, 0, half].some((b) => height(...at(slope, b)) < top)) slope++;
  const long = Math.max(LEAST, slope); if (slope > BANK || long > m.run / 2) return a - 1;
  for (let k = a; k <= long; k++) if (!free(k, false) && [-half, 0, half].some((b) => height(...at(k, b)) < top)) return a - 1;
  return long;
}

/**
 * The mouth where its opening is clear. Where the wall of the street above runs slantwise over the road's end it would stand in the opening, so the front comes out
 * along the road, by OUT metres at most, to where the road is level over its whole width.
 */
export function clear(m: Mouth, height: Place['height'], beside = BESIDE): Mouth {
  const road = height(m.x - m.dx, m.z - m.dz), high = (a: number, by: number): boolean => { for (let b = -m.w / 2; b <= m.w / 2 + 0.01; b += m.w / 12) if (height(m.x + m.dx * a - m.dz * b, m.z + m.dz * a + m.dx * b) > road + by) return true; return false; };
  const shut = (back: number, by: number): boolean => { for (let a = DEEP + 0.8; a > 0; a -= 0.5) if (high(a - back, by)) return true; return false; };
  if (!shut(0, beside)) return m;
  for (let back = 0.5; back <= OUT; back += 0.5) if (!shut(back, 1)) return { ...m, x: m.x - m.dx * back, z: m.z - m.dz * back };
  return m;
}

/** One opening in a front: from where to where across it, in metres to the right of its middle, and the height of its road. */
interface Tube { from: number; to: number; g: number }
/** A front with one opening or several beside each other. */
export interface Front extends Mouth { tubes?: Tube[]; /** What it was put together from. */ of?: Mouth[] }

/** Whether a place is on one of these railways, with its stones. */
export const onRails = (tracks: readonly (readonly number[])[], x: number, z: number): boolean => tracks.some((p) => { for (let i = 2; i < p.length; i += 2) { const ux = p[i] - p[i - 2], uz = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - p[i - 2]) * ux + (z - p[i - 1]) * uz) / (ux * ux + uz * uz || 1))); if (Math.hypot(p[i - 2] + ux * t - x, p[i - 1] + uz * t - z) < RAILWAY) return true; } return false; });
const RAILWAY = 3.2;

/** Two tunnels beside each other share a front where their openings are no further apart than this, and their ends, their roads and their ways (as a cosine) no more different. */
const GAP = 4, STAGGER = 6, UNEVEN = 1.6, ALIKE = 0.84, /** The narrowest pier between two openings. */ THIN = 0.6;
/** Where a mouth ends a street, seen from another one: how far on, how far to the right, and half its width there. */
const seen = (m: Mouth, o: Mouth): [number, number, number] => [(o.x - m.x) * m.dx + (o.z - m.z) * m.dz, (o.z - m.z) * m.dx - (o.x - m.x) * m.dz, (o.w / 2) * Math.abs(m.dx * o.dx + m.dz * o.dz)];

/** The fronts of all mouths: those beside each other have one together. */
export function fronts(all: readonly Mouth[], height: Place['height']): Front[] {
  const left = [...all], out: Front[] = [], road = (m: Mouth): number => m.y ?? height(m.x - m.dx, m.z - m.dz);
  const beside = (m: Mouth, o: Mouth): boolean => { if (m.set !== undefined && m.set === o.set) return true; if (m.dx * o.dx + m.dz * o.dz < ALIKE) return false; const [f, side, half] = seen(m, o); return Math.abs(f) < STAGGER && Math.abs(side) - half - m.w / 2 < GAP && Math.abs(road(m) - road(o)) < UNEVEN; };
  while (left.length) {
    const set = [left.shift()!]; for (let i = 0; i < set.length; i++) for (let k = left.length - 1; k >= 0; k--) if (beside(set[i], left[k])) set.push(...left.splice(k, 1));
    out.push(set.length < 2 ? set[0] : together(set, road));
  }
  return out;
}
/** One front for several: across their mean way, at the foremost corner of a road's end, with each opening where its tunnel's sides pass through it. */
function together(set: readonly Mouth[], road: (m: Mouth) => number): Front {
  let dx = 0, dz = 0, x = 0, z = 0; for (const m of set) { dx += m.dx * m.w; dz += m.dz * m.w; x += m.x / set.length; z += m.z / set.length; } const l = Math.hypot(dx, dz); dx /= l; dz /= l;
  const ends = set.map((m) => [-1, 1].map((s) => { const cx = m.x - m.dz * s * (m.w / 2) - x, cz = m.z + m.dx * s * (m.w / 2) - z; return [cx * dx + cz * dz, cz * dx - cx * dz]; })), a0 = Math.min(...ends.flat().map(([a]) => a));
  const tubes = set.map((m, i): Tube => { const on = m.dx * dx + m.dz * dz, across = m.dz * dx - m.dx * dz, [from, to] = ends[i].map(([a, b]) => b + ((a0 - a) * across) / on); return { from, to, g: road(m) }; }).sort((p, q) => p.from + p.to - q.from - q.to);
  for (let i = 1; i < tubes.length; i++) { const p = tubes[i - 1], q = tubes[i], lack = THIN - (q.from - p.to); if (lack > 0) { const mid = (p.to + q.from) / 2; p.to = mid - THIN / 2; q.from = mid + THIN / 2; } }
  const lo = Math.min(...tubes.map((t) => t.from)), hi = Math.max(...tubes.map((t) => t.to)), mid = (lo + hi) / 2; for (const t of tubes) { t.from -= mid; t.to -= mid; }
  const known = set.every((m) => m.y !== undefined);
  return { x: x + dx * a0 - dz * mid, z: z + dz * a0 + dx * mid, dx, dz, w: hi - lo, run: Math.min(...set.map((m) => m.run)), tubes, of: [...set], ...(known && { y: Math.max(...tubes.map((t) => t.g)) }) };
}

/** Where its own street's round end lies under the earth, as an outline: there the ground is painted as the land is beside it. And where no tree may stand: in front of the opening, and on the lid unless the land is as high as `least`. */
export type Cover = (ring: number[] | undefined, bare?: { ring: number[]; least: number }) => void;
/** So far in the earth over it is laid at the most, and no less, where its street is known to end at a tunnel. */
const FAR = 30, SHORT = 3;
/** The earth on top lies so much under the top of the front, a bank goes down as steeply as this behind it, and cross-sections are so far apart. */
const /** How far past the round end of a street its kerb and pavement lie. */ EDGES = 2.6, /** No tree stands so near in front of an opening, nor on a lid with less earth than that on it. */ OPEN = 9, SOIL = 0.9, LOW = 0.4, FALL = 0.6, STEP = 1, /** Metres from a bank's foot to a house, a track or the edge of a street. */ FREE = 0.3;

/** Draws one portal, or a shut gate where the land is too low for one; false where there is room for neither. Tunnels beside each other (fronts) get theirs one by one where there is no room for one together. */
export function portal(to: Mesher, mouth: Front, place: Place, /** Takes the grass over it, for the ground (mound.ts). */ turf = to, cover?: Cover): boolean {
  const m: Front = { ...mouth, ...clear(mouth, place.height) }, { height, street } = place, known = m.y !== undefined, least = (m.y ?? height(m.x - m.dx, m.z - m.dz)) + UNDER;
  const taken = (x: number, z: number): boolean => place.taken(x, z) || !!place.house?.(x, z) || (!known && !!place.rail?.(x, z) && height(x, z) < least), built = (x: number, z: number): boolean => taken(x, z) || !!place.rail?.(x, z) || !!place.stands?.(x, z);
  const half = m.w / 2, out = half + PIER, at = (a: number, b: number, y: number): Vec => [m.x + m.dx * a - m.dz * b, y, m.z + m.dz * a + m.dx * b], land = (a: number, b: number): number => { const p = at(a, b, 0); return height(p[0], p[2]); };
  const over = Array.from({ length: Math.max(2, Math.ceil(out / 1.5)) * 2 + 1 }, (_, i, l = Math.max(2, Math.ceil(out / 1.5)) * 2) => -out + (2 * out * i) / l); // places across it
  const road = m.y ?? height(m.x - m.dx, m.z - m.dz), g = known ? road : Math.max(road, ...[-half, 0, half].map((b) => land(0, b)).filter((h) => h < road + BESIDE));
  /** Whether something stands in the way so far in: a house or a track, or a street on top, and not the round end of its own. */
  const shut = (a: number): boolean => over.some((b) => { const [x, , z] = at(a, b, 0); return taken(x, z) || (a > ROUND && street(x, z) && height(x, z) > g + 2 && height(x, z) < least); });
  let long: number, end = 0; while (end < FAR && !shut(end + 1)) end++;
  if (known) long = Math.max(SHORT, end); else { long = room(m, place); if (long < LEAST) { if (!mouth.of) return gate(to, mouth, place, turf); let some = false; for (const o of mouth.of) some = portal(to, o, place, turf, cover) || some; return some; } }
  const low = (a: number): number => Math.min(...over.map((b) => land(a, b)));
  // Its top is level with a street or a yard close behind, where that lies no higher than a front must be and not much lower, and no higher than a street or a railway on the lid.
  const back = low(long) - g - RIM, on = known || place.rail ? Math.min(...Array.from({ length: Math.floor(long) }, (_, i) => i + 1).flatMap((a) => over.map((b) => { const [x, , z] = at(a, b, 0), h = height(x, z); return h >= least && (place.rail?.(x, z) || (known && a > ROUND && street(x, z))) ? h - g - RIM / 2 : Infinity; }))) : Infinity, high = Math.max(CLEAR + 0.3, Math.min(on, back > CLEAR + 0.3 && back < TOP ? back : TOP)), top = g + high;
  // The land behind rises over it somewhere, and its roof goes on to there; or it runs out on a bank down to the land.
  let meets = 1; while (meets <= long && Math.min(low(meets), low(meets + 1), low(meets + 2)) < top - LOW) meets++;
  const met = meets <= long, drop = top - low(long), flat = met ? meets : Math.min(DEEP + 2, long - 1), fall = met ? FALL : Math.min(FALL, drop / (long - flat)), lid = (a: number): number => top - LOW - Math.max(0, a - flat) * fall;
  // The front: piers and the beam over them, and the dark in each opening.
  const tubes = m.tubes ?? [{ from: -half, to: half, g }], box = (from: number, to_: number, low_: number, up: number): void => { if (to_ - from > 0.02) to.box(...at(DEEP / 2, (from + to_) / 2, low_), m.dx, m.dz, to_ - from, up, DEEP, CONCRETE); };
  tubes.forEach((t, i) => { box(i ? tubes[i - 1].to : -out, t.from, g - 1.5, high + 1.5); to.quad(at(DEEP, t.from, t.g - 1), at(DEEP, t.to, t.g - 1), at(DEEP, t.to, g + CLEAR), at(DEEP, t.from, g + CLEAR), DARK); }); box(tubes.at(-1)!.to, out, g - 1.5, high + 1.5); box(tubes[0].from, tubes.at(-1)!.to, g + CLEAR, high - CLEAR);
  to.box(...at(DEEP / 2 - 0.1, 0, top), m.dx, m.dz, out * 2 + 0.3, RIM, DEEP + 0.3, EDGE);
  // The earth over it and beside it, in the shape of that over the tracks' tunnels (heap.ts).
  const list: Across[] = [], beside = (a: number, s: 1 | -1): number => { let d = 0; while (d < BROAD) { const [x, , z] = at(a, s * (out + d + 0.5), 0); if (built(x, z) || street(x, z) || place.edge?.(x, z)) break; d += 0.5; } return Math.max(0, d - FREE); };
  const last = Math.min(long, meets + 2);
  const final = long + (met && !shut(Math.ceil(long) + 1) ? 4 : 0), steps = Math.ceil((final - START) / STEP);
  for (let i = 0; i <= steps; i++) {
    const a = START + ((final - START) * i) / steps, bare = a <= last && (a < SHORT || low(a) < lid(a)), [x, , z] = at(a, 0, 0);
    list.push({ p: { x, y: g, z, dx: m.dx, dz: m.dz }, left: { w: out, end: true }, right: { w: out, end: true }, lid: lid(a) - g - CROWN + 0.1, cut: bare, whole: true, not: false, street: false, under: () => Infinity, room: [beside(a, -1), beside(a, 1)], against: [false, false] });
  }
  const ground: Land = (p, o) => height(p.x - p.dz * o, p.z + p.dx * o) - p.y, earth = rows(list, ground);
  drawEarth(turf, earth, () => true); drawWalls(to, earth, () => true, [0], 0, ground, CONCRETE);
  // Where there is no room for a bank the tunnel's own side stands bare, with a coping on it; and so does its end where the earth stops short of something.
  const wall = (p: Vec, q: Vec, footP: number, footQ: number): void => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / l * THICK, nz = (q[0] - p[0]) / l * THICK, up = (v: Vec, y: number, k = 0): Vec => [v[0] + nx * k, y, v[2] + nz * k]; to.quad(up(q, footQ), up(p, footP), up(p, p[1]), up(q, q[1]), CONCRETE); to.quad(up(q, q[1]), up(p, p[1]), up(p, p[1], 1), up(q, q[1], 1), EDGE); to.quad(up(p, p[1] - 0.3, 1), up(q, q[1] - 0.3, 1), up(q, q[1], 1), up(p, p[1], 1), EDGE); };
  const edge = (r: Row, i: 0 | 1): { o: number; y: number; h: number } => { const s = r.sides[i], o = s.o.at(-1)!; return { o, y: s.y.at(-1)!, h: ground(r.c.p, o) }; };
  const spot = (r: Row, o: number, y: number): Vec => [r.c.p.x - r.c.p.dz * o, r.c.p.y + y, r.c.p.z + r.c.p.dx * o];
  for (let k = 1; k < earth.length; k++) for (const i of [0, 1] as const) {
    const r = earth[k - 1], q = earth[k]; if (!r || !q) continue; const e = edge(r, i), f = edge(q, i); if (r.sides[i].wall || q.sides[i].wall) continue;
    // Where one line goes far out and the next one not, as beside a cliff, the edge between them is looked at as well.
    const least = Math.abs(e.o) > out + 0.01 && Math.abs(f.o) > out + 0.01 ? 0.3 : 0.1, A = spot(r, e.o, e.y), B = spot(q, f.o, f.y), n = Math.abs(e.o - f.o) > 0.5 ? 5 : 1;
    const on = Array.from({ length: n + 1 }, (_, j) => { const [x, y, z] = [0, 1, 2].map((c) => A[c] + ((B[c] - A[c]) * j) / n); return { x, y, z, h: j === 0 ? g + e.h : j === n ? g + f.h : height(x, z) }; });
    for (let j = 1; j <= n; j++) {
      const s = on[j - 1], t = on[j]; if (Math.max(s.y - s.h, t.y - t.h) < least) continue;
      const P: Vec = [s.x, Math.max(s.y + COPING, s.h - 0.05), s.z], Q: Vec = [t.x, Math.max(t.y + COPING, t.h - 0.05), t.z], a = Math.min(s.h, s.y) - 0.5, b = Math.min(t.h, t.y) - 0.5; if (i) wall(Q, P, b, a); else wall(P, Q, a, b);
    }
  }
  const r = earth.filter(Boolean).at(-1); if (r) {
    const pts = [...r.sides[0].o.map((o, i) => [o, r.sides[0].y[i]]).reverse(), ...r.sides[1].o.map((o, i) => [o, r.sides[1].y[i]])].filter(([o], i, l) => !i || o > l[i - 1][0] + 0.01);
    for (let i = 1; i < pts.length; i++) { const [o, y] = pts[i - 1], [u, v] = pts[i], h = ground(r.c.p, o), k = ground(r.c.p, u); if (Math.max(y - h, v - k) < 0.1) continue; wall(spot(r, o, Math.max(y + COPING, h - 0.05)), spot(r, u, Math.max(v + COPING, k - 0.05)), g + Math.min(h, y) - 0.5, g + Math.min(k, v) - 0.5); }
  }
  // The round ends of its streets, as far in as there is no other street: under the earth, and where they lie on the land over it.
  if (cover) {
    const own = mouth.of ?? [mouth], ahead = (x: number, z: number): boolean => !!place.ahead && own.every((o) => place.ahead!(x, z, o)) && height(x, z) > g + 1.5; /* one as low as the road is under the lid */ for (const o of own) { const r = o.w / 2, ring: number[] = []; for (let k = 0; k <= 24; k++) { const t = (k / 24 - 0.5) * Math.PI, ux = o.dx * Math.cos(t) - o.dz * Math.sin(t), uz = o.dz * Math.cos(t) + o.dx * Math.sin(t); let d = 0; while (d < r + EDGES && !ahead(o.x + ux * (d + 0.2), o.z + uz * (d + 0.2))) d += 0.2; const x = o.x + ux * d, z = o.z + uz * d, short = Math.max(0, DEEP / 2 - (x - m.x) * m.dx - (z - m.z) * m.dz); /* none before the front */ ring.push(x + m.dx * short, z + m.dz * short); } /* and from the front on, where it ends further in */ for (const i of [48, 0]) { const a = (ring[i] - m.x) * m.dx + (ring[i + 1] - m.z) * m.dz - DEEP / 2; ring.push(ring[i] - m.dx * a, ring[i + 1] - m.dz * a); } cover(ring); }
    let far = DEEP; while (far < Math.min(long, Math.max(ROUND, half + 1))) { const a = far + 0.5; if (over.some((b) => { const [x, , z] = at(a, b, 0); return ahead(x, z) || (a > ROUND && street(x, z) && height(x, z) > g + 2); })) break; far = a; } const ring = (a: number, c: number, o: number): number[] => [[a, -o], [a, o], [c, o], [c, -o]].flatMap(([p, q]) => { const v = at(p, q, 0); return [v[0], v[2]]; }); if (far > DEEP) cover(ring(DEEP / 2, far, out)); cover(undefined, { ring: ring(-OPEN, final, out + 0.5), least: top + SOIL }); }
  return true;
}

/**
 * Where a street ends at a bank or a wall too low to go in under: a front as high as the land behind it with a shut gate in it, and walls back to where that land begins,
 * over the whole width. False where there is no such bank, or something stands there.
 */
function gate(to: Mesher, mouth: Mouth, place: Place, turf: Mesher): boolean {
  const m = clear(mouth, place.height, 1), half = m.w / 2, out = half + PIER, g = place.height(m.x - m.dx, m.z - m.dz), sides = [-1, -0.5, 0, 0.5, 1].map((k) => k * out);
  const at = (a: number, b: number, y: number): Vec => [m.x + m.dx * a - m.dz * b, y, m.z + m.dz * a + m.dx * b], land = (a: number, b: number): number => { const p = at(a, b, 0); return place.height(p[0], p[2]); };
  let long = 0, top = 0;
  for (let a = 1; a <= BANK && !long; a++) {
    if (sides.some((b) => { const p = at(a, b, 0); return place.taken(p[0], p[2]) || !!place.house?.(p[0], p[2]) || !!place.rail?.(p[0], p[2]); })) return false;
    const l = sides.map((b) => land(a, b)); if (Math.min(...l) > g + SHUT && Math.max(...l) - Math.min(...l) < 0.4) { long = a; top = Math.min(...l); }
  }
  if (!long || top > g + TOP) return false;
  const high = top - g - RIM, leaf = Math.min(high - 0.3, 3.2), foot = (a: number, b: number): number => Math.min(land(a, b), g) - 0.4;
  for (const s of [-1, 1]) to.box(...at(DEEP / 2, s * (half + PIER / 2), g - 0.5), m.dx, m.dz, PIER, high + 0.5, DEEP, CONCRETE);
  to.box(...at(DEEP / 2, 0, g + leaf), m.dx, m.dz, m.w, high - leaf, DEEP, CONCRETE);
  to.box(...at(DEEP / 2 - 0.1, 0, g + high), m.dx, m.dz, m.w + PIER * 2 + 0.3, RIM, DEEP + 0.3, EDGE);
  // The gate: two leaves a little way in, each of three boards with a dark line between.
  to.quad(at(0.5, -half, g - 0.4), at(0.5, half, g - 0.4), at(0.5, half, g + leaf), at(0.5, -half, g + leaf), DARK);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) to.box(...at(0.42, s * (half / 2 + 0.02), g + 0.08 + (k * (leaf - 0.08)) / 3), m.dx, m.dz, half - 0.1, (leaf - 0.08) / 3 - 0.05, 0.1, GATE);
  if (long <= DEEP) return true;
  const stony = !!place.town?.(m.x + m.dx * long, m.z + m.dz * long); (stony ? to : turf).quad(at(DEEP, -out, top - RIM), at(DEEP, out, top - RIM), at(long, out, top), at(long, -out, top), stony ? PAVING : TURF);
  to.quad(at(long, -out, foot(long, -out)), at(DEEP, -out, foot(DEEP, -out)), at(DEEP, -out, top - RIM), at(long, -out, top), SHADE);
  to.quad(at(DEEP, out, foot(DEEP, out)), at(long, out, foot(long, out)), at(long, out, top), at(DEEP, out, top - RIM), SHADE);
  return true;
}
