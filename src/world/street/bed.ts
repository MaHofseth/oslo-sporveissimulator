/**
 * Car roads at heights of their own. The map gives each car road a profile (`h` of a road in a chunk, from tools/roadbed.mjs): smooth along
 * it, and agreeing where roads meet and where they cross rails. Here the road lies level across at that height, out over its shoulders, and
 * the land beside is cut or filled to meet it, so the 10 m grid no longer leans or creases it. Rails of street track keep their own height.
 * Where things made by hand stand on the land (bridges, decks, Majorstuen, Gaustad) the road comes back to the land as it was. land.ts
 * answers with it, for everyone who asks how high the ground is, and the worker draws the ground finer where it moves it (laid.ts). No graphics.
 */
import { PORTALS } from '../structures/town/portals';
import { atOnce, type Pieces } from '../../breath';
import { Filed } from '../../filed';
import type { ChunkData, NetworkData } from '../../map';
import type { Cut } from '../cuts/cut';
import { DECKS, streetHeight, verges } from '../decks';
import { bare, layered, paving, placeAt, SITES } from '../land';
import type { Platform } from '../stops/layout';
import { shelvesOf, type Shelves } from '../stops/shelf';
import { footways, type Footways } from './ledge';
import { passes } from './passes';
import { driven } from './roads';

type Road = Pick<ChunkData['roads'][number], 'w' | 'p' | 'h'> & Partial<ChunkData['roads'][number]> & { f?: Footways };

/** Metres: how far beyond its edges the land lies level with a road (under the sidewalks), and the least and most a bank beside it takes. */
export const SHOULDER = 3, BANK = 1.5, STEEPEST = 6;
/** Metres of bank for each metre that the road lies above or below the land. */
const SPREAD = 1.6;
/** No road reaches further from its middle than this: the margin the map clips the roads of each chunk with (tools/world.mjs). */
const REACH = 15;
/** Metres along a road over which it comes back to the land where something made by hand stands on it, and the step of its tables. */
const RETURN = 12, STEP = 1, MOUTH = 2;
/** Within these metres of the middle of a track in a street the land is at the rails' height, and from FREE on the road's own. */
const RAIL = 1.7, FREE = 3.5, BESIDE = 3;
/** Metres past its edge that a road still lies at its own height beside rails that lie lower, on top of a wall, so that the edge itself does not hang down over it; no more, for some platforms stand right against a street (Kastellet). */
const KERB = 0.06;
/** And how much lower the land there must lie for the ground to be cut along that edge. */
const DROP = 0.5;
/** Metres outside that edge where it is cut again, at the foot of the wall, so that the earth between them stays behind the wall. */
const FOOT = 0.1;
/** Rails further than this above or below the road are on something else: a bridge, or a cutting. */
const APART = 1;
/** STOPS: beside rails that lie lower a road raises the land no higher than they are within CLEAR metres of their middle, and from there by RISE metres for each metre out, as far as FAR. */
export const CLEAR = 2;
const RISE = 1.6, FAR = 5, /** And points of a track, some 2 m apart, for each piece of the line along which the land bends there. */ LONG = 5, /** And so many from a tunnel's mouth or a cutting the land is left to those. */ SHY = 7, PAST = 3, /** And so many past its end that the land is kept off them. */ JUST = 0.3;
/** Where the land is made by hand, and the roads come back to it as it was: x0, z0, x1, z1 (Gaustad's bridges, Majorstuen's squares and tracks). */
const HANDMADE: readonly (readonly [number, number, number, number])[] = [[-680, -3102, -500, -2968], [-1020, -1620, -520, -1050]];
/** Half the gauge, half the length of a sleeper, and how far over the land asked for by a track the ground may be drawn there: a tram's rails stand 5.5 cm over it, and the metro's sleepers BALLAST less 1 cm, so this leaves more than 1 cm to spare. */
const GAUGE = 0.72, SLEEPER = 1.25, SHOW = 0.03;
/** The metro's land lies so far under the height of its track (BED in tools/world.mjs and a little more), or it would hide the ballast tracks.ts lays there. */
const BALLAST = 0.055;
/** Where a footway belongs to a road (ledge.ts), a wall beside it stands so many metres past its outer edge, and the road's height holds as far as the wall's foot; for each metre along the road that edge moves so many at most. */
const TOP = 0.2, LEDGE = 0.36, EASE = 0.25, /** And a footway this wide or more counts as a whole one. */ FOOTED = 1;
/** Metres from a junction within which the one of two roads that run over each other goes with the other, all of it and none (Bed.part), and metres up or down for each along at which it goes back to its own height. */
const PART: readonly [number, number] = [9, 13], GRADE = 0.1;
/** Metres along the side of a square of the map. */
const SQUARE = 500;
/** And no street is brought to the height of another more steeply than this. */
const STEEP = 0.2;
const BORDER = 10; // metres outside them over which roads come back to the land
const CELL = 10;
/** How quickly a road counts for less beyond its edges, against another whose carriageway a place is on: by e for each so many metres. */
const FADE = 5;
/**
 * Against another that lies over its edge a road counts for less and less from so many metres inside that edge, or from its middle if that is less, to as many outside,
 * and at the edge itself for half: else the ground had a step along it, half as high as the two are apart. Further out it counts for hardly anything, but still for more than one further off.
 */
const HEM = 2, LEAST = 0.02;
/**
 * Inside a bend the nearest spot on a road jumps from before the bend to after it, and where the road climbs the ground made a step there. Where that is more than
 * `step` metres, seen over `near` metres either way, the height is a mean of the road's within `wide` metres of being the nearest: all of it as far as `full` metres
 * from there along the road, and none from `none`.
 */
const TURN = { step: 0.04, near: 5, full: 10, none: 16, look: 32, wide: 2.5 };
/** Two roads side by side this many metres apart in height, from none to all of it, share no ground: each keeps its own up to the line midway between their edges. */
const LEVELS: readonly [number, number] = [0.6, 1.2];
/** Across that line the ground goes from the one to the other over the metres they overlap, or that lie between them, where that is no steeper than this; the steeper, the more it does so in a wall so many metres thick. */
const TILT: readonly [number, number] = [0.3, 0.6], SHEER = 0.3;
/** So many metres past its edge such a line is looked for; and how far to each side of a sheer step the ground is cut: closer than NEAR in laid.ts two cuts would be one. */
const WALLED = 9, THIN = 0.07, /** And round the end of a road, every so many degrees. */ TURNS = 5, /** Round the outside of a corner, every so many radians at the most. */ CORNER = 0.15;
/** Metres along a road between the places at which that line is looked for. */
const LOOK = 1.5;
/** The land comes no higher than so far under a deck that carries a road, and beside it goes up no steeper than a bank. */
const LID = 0.03;
/** And past the end of that deck, so many heights of the table along the street, it goes up by so much for each metre; but less and less so towards the last of them, and the higher it stands over that, and not at all from STAND. Only where the deck goes BROADER metres or more past the street's edge: else the street itself comes down to it. */
const OFF = 6, OFFRAMP = 0.12, STAND = 1, BROADER = 2;
/** Numbers for each road in Bed.each. */
const EACH = 8;
/** A road with less than so much of its own height lies on the land as it is. */
const LITTLE = 0.25;
/** And for each piece of road in Bed.segs. */
const SEG = 8;
/** How wide the ground between two roads is on its way from the one's height to the other's: `apart` metres up, `gap` between their edges, below 0 where they overlap. With a footway, `foot` of a whole one, it is a wall already where they are half as far apart: a bank there lies in a heap under it. */
const between = (apart: number, gap: number, foot = 0): number => { const w = Math.abs(gap); return w <= SHEER ? SHEER : w + (SHEER - w) * smooth(((apart / w) * (1 + foot) - TILT[0]) / (TILT[1] - TILT[0])); };

/**
 * How far past the edge of a road, or of its footway, the ground goes over to another's, `apart` metres up or down, with `gap` metres between the two: midway, but
 * in a wall right beside a footway, or as near to it as the other lies level. `more` is how much more of a footway it has there than the other, from -1 to 1.
 */
const ledge = (apart: number, gap: number, more: number): number => {
  const mid = gap / 2, most = Math.max(TOP, gap - SHOULDER); if (!more || mid <= most) return mid;
  return mid + (most - mid) * smooth(((apart / gap) * (1 + Math.abs(more)) - TILT[0]) / (TILT[1] - TILT[0])) * more;
};
/** How far from a street's middle its deck goes to one side, at height number i and a bit more. */
const verge = (r: Lane, side: number, i: number, u: number): number => { const v = r.verge!, e = i * 2 + side; return Math.max(r.half, v[e] + (v[e + 2] - v[e]) * u); };
/** Whether a street lies on a deck at height number i, or within OFF of it. */
const bridged = ({ deck }: Lane, i: number): boolean => { if (deck) for (let k = Math.max(0, i - OFF); k <= Math.min(deck.length - 1, i + 1 + OFF); k++) if (deck[k] === deck[k]) return true; return false; };
const footed = (foot: number): number => Math.min(1, foot / FOOTED);

const key = (i: number, j: number): number => (i + 4096) * 8192 + j + 4096;
const smooth = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** Metres from a bridge of a street within which the streets away from the lines lie on the land as it is, and over which they come to their own height from there. */
const CLEAROF = 16, RAMP = 48, WIDE = 64;
/**
 * But one that passes so many metres under a bridge, from none of its own height to all of it, has nothing to do with the land at the bridge's ends. Not within so
 * many metres of the end of a bridge, from none of that to all of it: those ends were fitted to the land. An end so
 * much higher than the street as ABOVE, from some to none, does not count. And at the mouth of a tunnel the land is
 * that on top of it: within so many metres of one, from all of its own height to none, a street keeps that.
 */
const UNDER: readonly [number, number] = [2.5, 3.3], MEETS: readonly [number, number] = [12, 28], ABOVE: readonly [number, number] = [5, 5.4], MOUTHS: readonly [number, number] = [3, 11], /** As a cosine: a street that is on a bridge runs this nearly its way somewhere. */ ASKEW = 0.95;
/** Points along the bridges, by the squares of WIDE metres they count in: x, z, how far the bridge reaches to its sides, and its height. */
let bridges: Map<number, number[]> | undefined, ends: number[] = [];
/**
 * How much of its own height such a street has at a place, 0 to 1. The bridges were fitted to the land and to the streets by the lines, so those away from the lines
 * leave the land by them as it is. It goes by the way to the bridge and not along the street, of which a square knows no more than what is in it.
 */
function clearOf(x: number, z: number, /** Its own height there. */ y: number): number {
  if (!bridges) {
    bridges = new Map(); ends = DECKS.filter((d) => !d.plan.foot).flatMap((d) => [d.at(0), d.at(d.length)].flatMap((q) => [q.x, q.z, q.y]));
    for (const d of DECKS) for (let s = 0, n = Math.max(1, Math.ceil(d.length / 8)); s <= n; s++) {
      const q = d.at((d.length * s) / n), wide = Math.max(q.l, q.r), r = wide + CLEAROF + RAMP;
      for (let a = Math.floor((q.x - r) / WIDE); a <= Math.floor((q.x + r) / WIDE); a++) for (let b = Math.floor((q.z - r) / WIDE); b <= Math.floor((q.z + r) / WIDE); b++) { const l = bridges.get(key(a, b)); if (l) l.push(q.x, q.z, wide, q.y); else bridges.set(key(a, b), [q.x, q.z, wide, q.y]); }
    }
  }
  const l = bridges.get(key(Math.floor(x / WIDE), Math.floor(z / WIDE))); let f = 1, clear = 1;
  if (l) for (let i = 0; i < ends.length && clear > 0; i += 3) if (Math.abs(ends[i] - x) < MEETS[1] && Math.abs(ends[i + 1] - z) < MEETS[1]) clear = Math.min(clear, Math.max(smooth((ends[i + 2] - y - ABOVE[0]) / (ABOVE[1] - ABOVE[0])), smooth((Math.hypot(ends[i] - x, ends[i + 1] - z) - MEETS[0]) / (MEETS[1] - MEETS[0]))));
  if (l) for (let i = 0; i < l.length && f > 0; i += 4) {
    const own = Math.max(0, (Math.hypot(l[i] - x, l[i + 1] - z) - l[i + 2] - CLEAROF) / RAMP); if (own >= f) continue;
    f = Math.min(f, Math.max(own, clear * smooth((l[i + 3] - y - UNDER[0]) / (UNDER[1] - UNDER[0]))));
  }
  f = smooth(f);
  if (f < 1) for (const m of PORTALS) if (Math.abs(m.x - x) < MOUTHS[1] && Math.abs(m.z - z) < MOUTHS[1]) f = Math.max(f, smooth((MOUTHS[1] - Math.hypot(m.x - x, m.z - z)) / (MOUTHS[1] - MOUTHS[0])));
  return f;
}

/** How far from things made by hand a place is, from 0 inside them to 1 at BORDER metres and beyond. */
function free(x: number, z: number): number {
  let f = 1;
  for (let i = 0; i < HANDMADE.length; i++) {
    const b = HANDMADE[i], dx = Math.max(b[0] - x, 0, x - b[2]), dz = Math.max(b[1] - z, 0, z - b[3]); if (dx >= BORDER || dz >= BORDER) continue;
    const d = Math.hypot(dx, dz); if (d < BORDER) f = Math.min(f, d / BORDER);
  }
  return f;
}

/** Whether a track lies in a cutting with walls at its k-th point, the map's (metro/cutting.ts) or one of a place with land of its own (cuts/site.ts). */
const walled = (e: NetworkData['edges'][number], k: number): boolean => { const c = e.cut; if (c) for (let i = 0; i < c.length; i += 2) if (k >= c[i] && k <= c[i + 1]) return true; const x = e.p[k * 2], z = e.p[k * 2 + 1], f = placeAt(x, z)?.floor(x, z); return !!f && Math.abs(f.y - e.y[k]) < APART; };

/** The rails in the open, for the height of street track: segments of every edge but those in tunnels and on bridges. */
export class Rails {
  /** Each piece of track: ax, az, ay, bx, bz, by, and what kind it is. */
  private pieces = new Float64Array(0);
  private readonly cells = new Filed(); // the pieces within FREE metres
  private readonly low = new Filed(); // those within FAR metres, but not where walls hold up the land beside them (STOPS)
  /** The lines CLEAR metres out on either side, in pieces of LONG points: ax, az, bx, bz, by the squares their boxes touch (STOPS). */
  private lines = new Float64Array(0); private readonly sides = new Filed();
  constructor(net: Pick<NetworkData, 'edges'>, now = true) { if (now) atOnce(this.lay(net)); }
  /** Works them out, with a pause after every track. */
  *lay(net: Pick<NetworkData, 'edges'>): Pieces<void> {
    // How many tracks in the open end at a place: where one stops at a tunnel's mouth or a bridge, its lines go on PAST metres.
    const ends = new Map<string, number>(), end = (e: NetworkData['edges'][number], k: number): string => `${Math.round(e.p[k * 2] * 10)},${Math.round(e.p[k * 2 + 1] * 10)}`;
    for (const e of net.edges) if (!e.tunnel && !e.bridge) for (const k of [0, e.y.length - 1]) ends.set(end(e, k), (ends.get(end(e, k)) ?? 0) + 1);
    // Where a track comes out of a tunnel straight into a cutting of a place with land of its own, as at Røa, its first point lies on the edge between them, and has walls if the next one has.
    let own: (boolean | undefined)[] = []; const wall = (e: NetworkData['edges'][number], k: number): boolean => (own[k] ??= walled(e, k)); // of the track at hand: each point is asked for many times
    const held = (e: NetworkData['edges'][number], k: number): boolean => { if (wall(e, k)) return true; const n = e.y.length - 1; if ((k && k !== n) || n < 2 || !e.next?.[k ? 'b' : 'a']?.some((l) => net.edges[l.edge]?.tunnel)) return false; const q = k ? n - 1 : 1; return !!placeAt(e.p[q * 2], e.p[q * 2 + 1])?.floor(e.p[q * 2], e.p[q * 2 + 1]) && walled(e, q); };
    let some = 0, long = 0; for (const e of net.edges) if (!e.tunnel && !e.bridge) { some += e.y.length - 1; long += 2 * Math.ceil((e.y.length - 1) / LONG); }
    const pieces = this.pieces = new Float64Array(some * 7), lines = this.lines = new Float64Array(long * 4); let piece = 0, line = 0;
    for (const e of net.edges) {
      if (e.tunnel || e.bridge) continue;
      yield; own = [];
      const out = (k: number, o: number): [number, number] => { const a = Math.max(0, k - 1), b = Math.min(e.y.length - 1, k + 1), dx = e.p[b * 2] - e.p[a * 2], dz = e.p[b * 2 + 1] - e.p[a * 2 + 1], l = Math.hypot(dx, dz) || 1; return [e.p[k * 2] - (dz / l) * o, e.p[k * 2 + 1] + (dx / l) * o]; };
      for (let k = 0; k + 1 < e.y.length; k += LONG) { const q = Math.min(e.y.length - 1, k + LONG); if (held(e, k) && held(e, q)) continue; for (const o of [-CLEAR, CLEAR]) {
        const seg = [...out(k, o), ...out(q, o)], ux = seg[2] - seg[0], uz = seg[3] - seg[1], l = Math.hypot(ux, uz) || 1;
        if (k === 0 && ends.get(end(e, 0)) === 1) { seg[0] -= (ux / l) * PAST; seg[1] -= (uz / l) * PAST; }
        if (q === e.y.length - 1 && ends.get(end(e, q)) === 1) { seg[2] += (ux / l) * PAST; seg[3] += (uz / l) * PAST; }
        lines.set(seg, line * 4);
        for (let i = Math.floor(Math.min(seg[0], seg[2]) / CELL); i <= Math.floor(Math.max(seg[0], seg[2]) / CELL); i++) for (let j = Math.floor(Math.min(seg[1], seg[3]) / CELL); j <= Math.floor(Math.max(seg[1], seg[3]) / CELL); j++) this.sides.add(key(i, j), line);
        line++;
      } }
      const low = e.third ? BALLAST : 0;
      for (let k = 1; k < e.y.length; k++) {
        const seg = [e.p[k * 2 - 2], e.p[k * 2 - 1], e.y[k - 1] - low, e.p[k * 2], e.p[k * 2 + 1], e.y[k] - low];
        // 1 for the metro's, and 2 and 4 where the open track ends at its first and its second point: at a tunnel's mouth, or where walls begin.
        const kind = (e.third ? 1 : 0) + (k === 1 ? (ends.get(end(e, 0)) === 1 ? 2 : 0) : held(e, k - 1) ? 2 : 0) + (k === e.y.length - 1 ? (ends.get(end(e, k)) === 1 ? 4 : 0) : held(e, k) ? 4 : 0);
        // And 8 for the metro's within SHY points of such an end, or of walls.
        let shy = false; if (e.third) for (let q = Math.max(0, k - SHY); q <= Math.min(e.y.length - 1, k + SHY) && !shy; q++) shy = held(e, q) || ((q === 0 || q === e.y.length - 1) && ends.get(end(e, q)) === 1);
        pieces.set(seg, piece * 7); pieces[piece * 7 + 6] = kind + (shy ? 8 : 0);
        if (!held(e, k) || !held(e, k - 1)) for (let i = Math.floor((Math.min(seg[0], seg[3]) - FAR) / CELL); i <= Math.floor((Math.max(seg[0], seg[3]) + FAR) / CELL); i++)
          for (let j = Math.floor((Math.min(seg[1], seg[4]) - FAR) / CELL); j <= Math.floor((Math.max(seg[1], seg[4]) + FAR) / CELL); j++) this.low.add(key(i, j), piece);
        for (let i = Math.floor((Math.min(seg[0], seg[3]) - FREE) / CELL); i <= Math.floor((Math.max(seg[0], seg[3]) + FREE) / CELL); i++)
          for (let j = Math.floor((Math.min(seg[1], seg[4]) - FREE) / CELL); j <= Math.floor((Math.max(seg[1], seg[4]) + FREE) / CELL); j++) this.cells.add(key(i, j), piece);
        piece++;
      }
    }
    for (const f of [this.cells, this.low, this.sides]) f.close();
  }
  /** Whether any rails come within FAR metres of the square of CELL metres a place is in. */
  about(x: number, z: number): boolean { return this.low.has(key(Math.floor(x / CELL), Math.floor(z / CELL))); }
  /** The lines beside the rails that may cross a square of CELL metres (STOPS). */
  beside(i: number, j: number): readonly number[] { const out: number[] = [], { sides, lines } = this; for (let e = sides.from(key(i, j)); e >= 0; e = sides.after(e)) { const q = sides.thing(e) * 4; out.push(lines[q], lines[q + 1], lines[q + 2], lines[q + 3]); } return out; }
  /** The pieces of track that keep the land down in a square of CELL metres, by number, and the line of one so many metres to its right. Worked out each time: only who draws the ground asks. */
  pressing(i: number, j: number): number[] { const out: number[] = []; for (let e = this.low.from(key(i, j)); e >= 0; e = this.low.after(e)) out.push(this.low.thing(e)); return out; }
  aside(piece: number, o: number): [number, number, number, number] { const l = this.pieces, q = piece * 7, dx = l[q + 3] - l[q], dz = l[q + 4] - l[q + 1], d = Math.hypot(dx, dz) || 1, nx = (-dz / d) * o, nz = (dx / d) * o; return [l[q] + nx, l[q + 1] + nz, l[q + 3] + nx, l[q + 4] + nz]; }
  /** Places along both rails of the tracks in a square of CELL metres, each with the height the land drawn there must stay under and the way of the track, and how far it is from its middle: x, z, y, dx, dz, o. The metro's at the ends of its sleepers too. */
  tops(i: number, j: number): readonly number[] {
    const k = key(i, j); let out = this.rail.get(k);
    if (!out) {
      const l = this.pieces; out = [];
      for (let e = this.low.from(k); e >= 0; e = this.low.after(e)) {
        const q = this.low.thing(e) * 7;
        const dx = l[q + 3] - l[q], dz = l[q + 4] - l[q + 1], d = Math.hypot(dx, dz); if (d < 1e-6) continue;
        const ux = dx / d, uz = dz / d;
        for (const o of l[q + 6] & 1 ? [-SLEEPER, -GAUGE, GAUGE, SLEEPER] : [-GAUGE, GAUGE]) for (const t of [...(l[q + 6] & 2 ? [-JUST / d] : []), 0.02, 0.3, 0.58, 0.85, ...(l[q + 6] & 4 ? [1, 1 + JUST / d] : [])]) { const x = l[q] + dx * t - uz * o, z = l[q + 1] + dz * t + ux * o; if (Math.floor(x / CELL) === i && Math.floor(z / CELL) === j) out.push(x, z, l[q + 2] + (l[q + 5] - l[q + 2]) * t + SHOW, ux, uz, o); }
      }
      this.rail.set(k, out);
    }
    return out;
  }
  private readonly rail = new Map<number, number[]>();
  /** Whether the place cap() was last asked about lies by the rails, where the land drawn a little too high would hide them. */
  close = false;
  private lx = NaN; private lz = NaN; private top: number | undefined;
  /** The highest a road may raise the land at a place for the rails beside it, or nothing where there are none (STOPS). */
  cap(x: number, z: number): number | undefined {
    if (x === this.lx && z === this.lz) return this.top; // often asked twice about a place
    this.lx = x; this.lz = z; this.close = false;
    const l = this.pieces, { low } = this;
    let best: number | undefined;
    for (let e = low.from(key(Math.floor(x / CELL), Math.floor(z / CELL))); e >= 0; e = low.after(e)) {
      const i = low.thing(e) * 7;
      const ux = l[i + 3] - l[i], uz = l[i + 4] - l[i + 1], t = Math.max(0, Math.min(1, ((x - l[i]) * ux + (z - l[i + 1]) * uz) / (ux * ux + uz * uz || 1)));
      const ex = l[i] + ux * t - x, ez = l[i + 1] + uz * t - z, d = Math.sqrt(ex * ex + ez * ez); if (d >= FAR) continue; if (d < CLEAR + 0.3) this.close = true;
      const h = l[i + 2] + (l[i + 5] - l[i + 2]) * t + Math.max(0, d - CLEAR) * RISE; if (best === undefined || h < best) best = h;
    }
    return this.top = best;
  }
  /** How low the land about as high as rails in the open may be laid within FAR metres of them: a little less than that beside them, and lower further out. */
  least(x: number, z: number, y: number): number | undefined {
    const l = this.pieces, { low } = this; let best: number | undefined;
    for (let e = low.from(key(Math.floor(x / CELL), Math.floor(z / CELL))); e >= 0; e = low.after(e)) {
      const i = low.thing(e) * 7, ux = l[i + 3] - l[i], uz = l[i + 4] - l[i + 1], t = Math.max(0, Math.min(1, ((x - l[i]) * ux + (z - l[i + 1]) * uz) / (ux * ux + uz * uz || 1)));
      const d = Math.hypot(l[i] + ux * t - x, l[i + 1] + uz * t - z), h = l[i + 2] + (l[i + 5] - l[i + 2]) * t; if (d >= FAR || Math.abs(h - y) > 1.2) continue;
      const to = h - Math.max(0, d - CLEAR - 0.3) * 0.15; if (best === undefined || to > best) best = to;
    }
    return best;
  }
  /** Whether the metro's rails lie more than DROP metres under y within FAR metres of a place, by the mouth of a tunnel or in a cutting: those have walls of their own. Along open track a street's footway has one, as over a tram's. */
  metro(x: number, z: number, y: number): boolean {
    const l = this.pieces, { low } = this;
    for (let e = low.from(key(Math.floor(x / CELL), Math.floor(z / CELL))); e >= 0; e = low.after(e)) {
      const i = low.thing(e) * 7; if (!(l[i + 6] & 8)) continue;
      const ux = l[i + 3] - l[i], uz = l[i + 4] - l[i + 1], t = Math.max(0, Math.min(1, ((x - l[i]) * ux + (z - l[i + 1]) * uz) / (ux * ux + uz * uz || 1)));
      if (y - l[i + 2] - (l[i + 5] - l[i + 2]) * t > DROP && Math.hypot(l[i] + ux * t - x, l[i + 1] + uz * t - z) < FAR) return true;
    }
    return false;
  }
  /** The nearest rails within FREE metres about as high as y, or within `apart` of it: how far, and how high. */
  near(x: number, z: number, y: number, apart = APART): { d: number; y: number } | undefined {
    const l = this.pieces, { cells } = this;
    let best: { d: number; y: number } | undefined;
    for (let e = cells.from(key(Math.floor(x / CELL), Math.floor(z / CELL))); e >= 0; e = cells.after(e)) {
      const i = cells.thing(e) * 7;
      const ux = l[i + 3] - l[i], uz = l[i + 4] - l[i + 1], t = Math.max(0, Math.min(1, ((x - l[i]) * ux + (z - l[i + 1]) * uz) / (ux * ux + uz * uz || 1)));
      const ex = l[i] + ux * t - x, ez = l[i + 1] + uz * t - z, d = Math.sqrt(ex * ex + ez * ez), h = l[i + 2] + (l[i + 5] - l[i + 2]) * t; // not hypot, which is slow
      if (d < FREE && Math.abs(h - y) < apart && (!best || d < best.d)) best = { d, y: h };
    }
    return best;
  }
}

/** A place at a wall beside a road: on its middle, the way out from there, and how far out the wall begins and ends. */
interface Brink { x: number; z: number; ux: number; uz: number; from: number; to: number; left: boolean }
/** A wall beside a footway, down from it or `up` to a street above: at every place its foot's edge, the way it faces, how high the ground is above and below, and how wide it goes up behind. `left`: whether it stands to the left of the way it is given in. */
export interface Terrace { up: boolean; left: boolean; at: { x: number; z: number; ux: number; uz: number; top: number; foot: number; wide: number }[] }
/** Metres: the least such wall, and how far beside one the ground is asked for; and as LEAST in laid.ts. */
const WALL = 0.8, CLOSE = 0.06, WORTH = 0.04, /** And from this width on it is a bank. */ BROAD = 2.2;

/** One car road of a chunk: its middle, and tables every STEP metres of its height and of how much it is its own (0 where it meets things made by hand). */
interface Lane { p: number[]; s: Float64Array; half: number; core: number; reach: number; weight: number; y: Float32Array; own: Float32Array; /** The height of the deck it lies on, or NaN; nothing where it lies on none. */ deck?: Float32Array; /** And how far the deck goes to its sides, two for each height, numbered as `foot`. */ verge?: Float32Array; /** How high the land may go past the deck's ends, or NaN, and how much that counts, two for each height. */ ramp?: Float32Array; /** Its box, x0, z0, x1, z1, once it is asked for. */ box?: readonly number[]; /** In a place with land of its own: which heights lie on the floor of a cutting, and how high the map has it. */ sunk?: Uint8Array; map?: Float32Array; /** Places on it, x and z for each height, and how much of a mean its height is there (TURN); nothing where it never is. */ turn?: { p: Float32Array; soft: Float32Array }; /** Metres past its edge that its footway goes, for each height, to the left and to the right; nothing where it has none. */ foot?: readonly (Float32Array | undefined)[] }
/** How far past the edge of a road its footway goes at height number i and a bit more, to one side (0 left, 1 right). */
const footOf = (r: Lane, side: number, i: number, u: number): number => { const f = r.foot?.[side]; return f ? f[i] + (f[i + 1] - f[i]) * u : 0; };
/** How far from its middle the ground is level with it. */
const coreOf = (r: Lane, foot: number): number => (foot > 0 ? Math.max(r.core, Math.min(r.reach - BANK, r.half + foot + LEDGE)) : r.core);

/** Where a road climbs round a bend (TURN). */
function turns({ p, s, y, half }: Lane): Lane['turn'] {
  const m = y.length, n = TURN.near / STEP; if (s.length < 3 || m < 3) return undefined;
  const at = new Float32Array(m * 2); for (let k = 0, i = 1; k < m; k++) { const t = Math.min(s[s.length - 1], k * STEP); while (i < s.length - 1 && s[i] < t) i++; const f = (t - s[i - 1]) / (s[i] - s[i - 1] || 1); for (const o of [0, 1]) at[k * 2 + o] = p[i * 2 - 2 + o] + (p[i * 2 + o] - p[i * 2 - 2 + o]) * f; }
  let soft: Float32Array | undefined;
  for (let k = 1; k < m - 1; k++) {
    const a = Math.max(0, k - n), b = Math.min(m - 1, k + n), ax = at[k * 2] - at[a * 2], az = at[k * 2 + 1] - at[a * 2 + 1], bx = at[b * 2] - at[k * 2], bz = at[b * 2 + 1] - at[k * 2 + 1], climb = Math.abs(y[b] - y[a]) / ((b - a) * STEP);
    const by = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)); if (climb * 2 * half * Math.tan(Math.min(2.6, by) / 2) < TURN.step) continue;
    soft ??= new Float32Array(m); for (let q = Math.max(0, k - TURN.none / STEP); q <= Math.min(m - 1, k + TURN.none / STEP); q++) soft[q] = Math.max(soft[q], smooth((TURN.none - Math.abs(q - k) * STEP) / (TURN.none - TURN.full)));
  }
  // Where it goes into a place with land of its own, a cutting for one, the two meet at the road's very own height.
  if (soft) for (let k = 0; k < m; k++) if (placeAt(at[k * 2], at[k * 2 + 1])) for (let q = Math.max(0, k - TURN.none / STEP); q <= Math.min(m - 1, k + TURN.none / STEP); q++) soft[q] = Math.min(soft[q], smooth((Math.abs(q - k) * STEP - TURN.near) / (TURN.none - TURN.near)));
  return soft && { p: at, soft };
}
/** The mean height of a road at a place `d` metres from it, the nearest at height number i. */
function round({ y }: Lane, { p }: NonNullable<Lane['turn']>, i: number, d: number, x: number, z: number, y0: number): number {
  let sum = 0, all = 0; const far = d + TURN.wide, to = Math.min(y.length - 1, i + TURN.look / STEP);
  for (let k = Math.max(0, i - TURN.look / STEP); k <= to; k++) { const u = p[k * 2] - x, v = p[k * 2 + 1] - z, q = u * u + v * v; if (q >= far * far) continue; const w = smooth((far - Math.sqrt(q)) / TURN.wide); sum += w * y[k]; all += w; }
  return all > 0 ? sum / all : y0;
}

const boxOf = (p: readonly number[]): readonly number[] => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } return b; };

/** The car roads of one chunk, as heights. */
export class Bed {
  private readonly lanes: Lane[] = [];
  private readonly cells = new Map<number, number[]>(); // lane, segment
  /** The pieces of all roads after each other: a corner, the way to the next, its square, metres along the road and of its own, and 1 and 2 for the first and the last. Where each road's begin; and those met by roads(). */
  private segs = new Float64Array(0); private first = new Int32Array(0); private used = new Int32Array(0);
  private seen = new Float64Array(0); private at = new Float64Array(0); /** Metres a place lies past the end of a road, 0 beside it. */ private past = new Float64Array(0); /** Whether it is to the right of it. */ private right = new Uint8Array(0);

  /** `rails` are those of street track. */
  constructor(roads: readonly Road[], private readonly rails?: Rails, /** STOPS: the land kept low round the metro's platforms. */ private readonly shelves?: Shelves, now = true) { if (now) atOnce(this.lay(roads)); }
  /** Lays the roads, with a pause after each: some squares take the page as long as several pictures. */
  *lay(roads: readonly Road[]): Pieces<void> {
    const walks = footways(roads);
    for (const r of [...roads, ...passes(roads)] as readonly Road[]) { // and the lanes over the mouths of tunnels
      if (!r.h || r.h.length < 4 || r.p.length < 4 || (r.t && !driven(r as ChunkData['roads'][number]))) continue; // the roads cars drive on, as the game has them (a chunk's streets are those already)
      const n = r.p.length / 2, s = new Float64Array(n);
      for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(r.p[i * 2] - r.p[i * 2 - 2], r.p[i * 2 + 1] - r.p[i * 2 - 1]);
      const length = s[n - 1], m = Math.max(2, Math.ceil(length / STEP) + 1), y = new Float32Array(m), own = new Float32Array(m);
      // The profile, between the heights stored.
      for (let k = 0, q = 0; k < m; k++) {
        const t = Math.min(length, k * STEP) * 10;
        while (q + 4 < r.h.length && r.h[q + 2] < t) q += 2;
        const a = r.h[q], b = r.h[q + 2] ?? a, f = b > a ? Math.max(0, Math.min(1, (t - a) / (b - a))) : 0;
        y[k] = (r.h[q + 1] + ((r.h[q + 3] ?? r.h[q + 1]) - r.h[q + 1]) * f) / 100;
      }
      // Where it runs onto a deck or into things made by hand, it comes back to the land over RETURN metres.
      const point = (k: number): [number, number, number, number] => {
        const t = Math.min(length, k * STEP); let i = 1; while (i < n - 1 && s[i] < t) i++;
        const f = (t - s[i - 1]) / (s[i] - s[i - 1] || 1), dx = r.p[i * 2] - r.p[i * 2 - 2], dz = r.p[i * 2 + 1] - r.p[i * 2 - 1];
        return [r.p[i * 2 - 2] + dx * f, r.p[i * 2 - 1] + dz * f, dx, dz];
      };
      const half = r.w / 2, map = Float32Array.from(y), sunk = placed(y, m, point, half);
      const mine = new Float32Array(m); let deck: Float32Array | undefined, ramp: Float32Array | undefined, verge: Float32Array | undefined, clear: Float32Array | undefined;
      const ups = Array.from({ length: m }, (_, k) => streetHeight(...point(k)));
      // A street that passes slantwise under a bridge, and never runs its way, is not on it: it was lifted up there by as much as 10 m.
      for (let a = 0; a < m; a++) { if (ups[a] === undefined) continue; let b = a, off = true; for (; b < m && ups[b] !== undefined; b++) if (ups[b]! - y[b] < UNDER[0] || streetHeight(...point(b), ASKEW) !== undefined) off = false; if (off) ups.fill(undefined, a, b); a = b; }
      for (let k = 0; k < m; k++) { const [x, z] = point(k), up = ups[k]; mine[k] = up !== undefined ? 0 : free(x, z); if (r.far && up === undefined) (clear ??= new Float32Array(m).fill(1))[k] = clearOf(x, z, y[k]); if (up !== undefined) { (deck ??= new Float32Array(m).fill(NaN))[k] = up; (verge ??= new Float32Array(m * 2)).set(verges(...point(k)) ?? [0, 0], k * 2); } }
      // Past the end of a deck that is broader than the street the land goes up from there as a ramp, or it would stand in teeth along that end (Sinsen).
      if (deck) for (const way of [1, -1]) for (let k = way > 0 ? 0 : m - 1, n = OFF, up = 0; k >= 0 && k < m; k += way) {
        if (ups[k] !== undefined) { n = Math.max(verge![k * 2], verge![k * 2 + 1]) > half + BROADER ? 0 : OFF; up = Math.max(0, ups[k]! - (ups[k - way] ?? ups[k]!)); continue; } if (++n > OFF) continue;
        const r = (ramp ??= new Float32Array(m * 2).fill(NaN)), last = k - way; if (n === 1) { r[last * 2] = ups[last]!; r[last * 2 + 1] = 1; }
        const y = r[last * 2] + (n > 1 ? Math.max(up, OFFRAMP * STEP) : up); if (!(r[k * 2] <= y)) { r[k * 2] = y; r[k * 2 + 1] = 1 - smooth((n - 1) / (OFF - 1)); verge!.copyWithin(k * 2, last * 2, last * 2 + 2); }
      }
      const back = RETURN / STEP;
      if (mine.every((v) => v === 1)) own.fill(1);
      else for (let k = 0; k < m; k++) {
        let o = mine[k];
        for (let j = Math.max(0, k - back); j <= Math.min(m - 1, k + back) && o > 0; j++) o = Math.min(o, Math.max(mine[j], Math.abs(j - k) / back));
        own[k] = o;
      }
      if (clear) for (let k = 0; k < m; k++) own[k] = Math.min(own[k], clear[k]); // this comes and goes slowly already
      // STOPS: on the floor of a cutting, whose walls hold up the land beside it; but by its ends the road keeps its bed for MOUTH metres more, or the bank would come out over its edges there.
      if (sunk) for (let k = 0; k < m; k++) if (sunk[k] && [-MOUTH, MOUTH].every((d) => sunk[Math.max(0, Math.min(m - 1, k + d / STEP))])) own[k] = 0;
      const core = half + SHOULDER, reach = Math.min(REACH, core + STEEPEST);
      const lane = this.lanes.length, foot = this.kerbside(r.f ?? walks.get(r), half, y, own, point);
      this.lanes.push({ p: r.p, s, half, core, reach, weight: (r.w / 6) ** 4, y, own, deck, verge, ramp, sunk, map: sunk && map, foot });
      for (let i = 1; i < n; i++) {
        const ax = r.p[i * 2 - 2], az = r.p[i * 2 - 1], bx = r.p[i * 2], bz = r.p[i * 2 + 1];
        for (let a = Math.floor((Math.min(ax, bx) - reach) / CELL); a <= Math.floor((Math.max(ax, bx) + reach) / CELL); a++)
          for (let b = Math.floor((Math.min(az, bz) - reach) / CELL); b <= Math.floor((Math.max(az, bz) + reach) / CELL); b++) {
            const cx = (a + 0.5) * CELL, cz = (b + 0.5) * CELL, ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((cx - ax) * ux + (cz - az) * uz) / (ux * ux + uz * uz || 1)));
            if (Math.hypot(ax + ux * t - cx, az + uz * t - cz) >= reach + CELL * 0.75) continue; // it reaches no place in there
            const l = this.cells.get(key(a, b)); if (l) l.push(lane, i); else this.cells.set(key(a, b), [lane, i]);
          }
      }
      yield;
    }
    this.meet(); this.part(); for (const r of this.lanes) if (r.foot) { this.clear(r); yield; }
    for (const r of this.lanes) { r.turn = turns(r); if (r.turn) yield; }
    this.used = new Int32Array(this.lanes.length); this.first = new Int32Array(this.lanes.length);
    let many = 0; this.lanes.forEach((r, k) => { this.first[k] = (many - 1) * SEG; many += r.s.length - 1; });
    const segs = this.segs = new Float64Array(many * SEG); let o = 0;
    for (const { p, s } of this.lanes) for (let q = 1; q < s.length; q++, o += SEG) { const ux = p[q * 2] - p[q * 2 - 2], uz = p[q * 2 + 1] - p[q * 2 - 1]; segs[o] = p[q * 2 - 2]; segs[o + 1] = p[q * 2 - 1]; segs[o + 2] = ux; segs[o + 3] = uz; segs[o + 4] = ux * ux + uz * uz || 1; segs[o + 5] = s[q - 1]; segs[o + 6] = s[q] - s[q - 1]; segs[o + 7] = (q === 1 ? 1 : 0) + (q === s.length - 1 ? 2 : 0); }
    this.seen = new Float64Array(this.lanes.length).fill(Infinity); this.at = new Float64Array(this.lanes.length); this.past = new Float64Array(this.lanes.length); this.right = new Uint8Array(this.lanes.length);
  }

  /** How far a road's footways go past its edges where they can lie at its height: not on what is made by hand, by a platform or over rails that lie lower. */
  private kerbside(f: Footways | undefined, half: number, y: Float32Array, own: Float32Array, point: (k: number) => readonly number[]): Lane['foot'] {
    if (!f) return undefined; let any = false;
    const out = f.map((side, n) => {
      if (!side) return undefined; const e = new Float32Array(y.length);
      for (let k = 0; k < e.length; k++) {
        let far = (side[k] ?? 0) / 100; if (far <= 0 || own[k] < 1) continue;
        const [x, z, dx, dz] = point(k), l = (Math.hypot(dx, dz) || 1) * (n ? -1 : 1), at = (o: number): [number, number] => [x - (dz / l) * (half + o), z + (dx / l) * (half + o)];
        if (placeAt(...at(far)) || placeAt(...at(0)) || this.shelves?.cap(...at(far)) !== undefined) continue;
        for (; far > 0; far -= 0.2) { const c = this.rails?.cap(...at(far + LEDGE)); if (c === undefined || ((!this.rails!.close || y[k] - c < DROP) && !this.rails!.metro(...at(far + LEDGE), y[k]))) break; }
        e[k] = Math.max(0, far); any ||= far > 0;
      }
      return e;
    });
    return any ? out : undefined;
  }
  /** And they end before other roads. Their edges move evenly along the road. */
  private clear(r: Lane): void {
    const others = this.lanes.filter((o) => o !== r).map(({ p, half }) => ({ p, half }));
    r.foot!.forEach((e, n) => {
      if (!e) return; const m = e.length, length = r.s[r.s.length - 1];
      for (let k = 0, i = 1; k < m; k++) {
        const t = Math.min(length, k * STEP); while (i < r.s.length - 1 && r.s[i] < t) i++; if (e[k] <= 0) continue;
        const f = (t - r.s[i - 1]) / (r.s[i] - r.s[i - 1] || 1), ux = r.p[i * 2] - r.p[i * 2 - 2], uz = r.p[i * 2 + 1] - r.p[i * 2 - 1], l = (Math.hypot(ux, uz) || 1) * (n ? -1 : 1), x = r.p[i * 2 - 2] + ux * f, z = r.p[i * 2 - 1] + uz * f, far = r.half + e[k] + LEDGE, px = x - (uz / l) * far, pz = z + (ux / l) * far;
        for (const { p, half } of others) for (let q = 2; q < p.length; q += 2) {
          const ax = p[q - 2], az = p[q - 1], bx = p[q], bz = p[q + 1]; if (Math.min(ax, bx) - half > px || Math.max(ax, bx) + half < px || Math.min(az, bz) - half > pz || Math.max(az, bz) + half < pz) continue;
          const vx = bx - ax, vz = bz - az, u = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1))), d = Math.hypot(ax + vx * u - px, az + vz * u - pz);
          if (d < half) e[k] = Math.max(0, Math.min(e[k], r.half + e[k] - (half - d) - r.half));
        }
      }
      for (let k = 1; k < m; k++) e[k] = Math.min(e[k], e[k - 1] + EASE * STEP); for (let k = m - 2; k >= 0; k--) e[k] = Math.min(e[k], e[k + 1] + EASE * STEP);
    });
  }

  /**
   * Where roads go on from each other in a place with land of its own, each was laid on that land by itself (placed): here they are brought to one height
   * where they meet, the floor of a cutting's if one lies on it, over so many metres of each.
   */
  private meet(): void {
    const ends = new Map<number, { r: Lane; last: boolean }[]>();
    for (const r of this.lanes) for (const last of [false, true]) { const i = last ? r.s.length - 1 : 0, k = key(Math.round(r.p[i * 2]), Math.round(r.p[i * 2 + 1])), l = ends.get(k); if (l) l.push({ r, last }); else ends.set(k, [{ r, last }]); }
    for (const l of ends.values()) {
      if (l.length < 2 || !l.some(({ r }) => r.sunk)) continue;
      const at = l.map(({ r, last }) => (last ? r.y.length - 1 : 0)), pins = l.map(({ r }, i) => (r.sunk?.[at[i]] ? 1 : 0)), any = pins.some(Boolean); let sum = 0, many = 0;
      l.forEach(({ r }, i) => { const w = any ? pins[i] : 1; sum += r.y[at[i]] * w; many += w; });
      const y = sum / many; if (l.some(({ r }, i) => Math.abs(r.y[at[i]] - y) > APART * 3)) continue; // one over the other
      l.forEach(({ r, last }, i) => { const off = y - r.y[at[i]], m = r.y.length, far = Math.min(RETURN / STEP, m - 1); for (let k = 0; k < far; k++) { const q = last ? m - 1 - k : k; if (r.sunk?.[q] && k) break; r.y[q] += off * (1 - smooth(k / far)); } });
    }
    // One that ends out on another comes up or down to that, if the map has the two at one height there: else it goes over or under it.
    for (const r of this.lanes) for (const last of [false, true]) {
      const n = r.s.length - 1, m = r.y.length, at = last ? m - 1 : 0, x = r.p[last ? n * 2 : 0], z = r.p[last ? n * 2 + 1 : 1]; if (r.sunk?.[at] || (r.deck && r.deck[at] === r.deck[at])) continue;
      let best: { off: number; d: number } | undefined;
      for (const o of this.lanes) {
        if (o === r || !(r.sunk || o.sunk)) continue; const b = o.box ??= boxOf(o.p); if (x < b[0] - 1 || z < b[1] - 1 || x > b[2] + 1 || z > b[3] + 1) continue;
        const there = this.spot(o, x, z); if (there.d > 0.5 || there.end || (best && best.d <= there.d)) continue;
        const k = Math.min(o.y.length - 1, Math.round(there.at / STEP)); if (Math.abs((o.map ?? o.y)[k] - (r.map ?? r.y)[at]) > LEVELS[0]) continue;
        best = { off: there.y - r.y[at], d: there.d };
      }
      if (!best || Math.abs(best.off) < 0.02 || Math.abs(best.off) > APART * 3) continue;
      const far = Math.min(m - 1, Math.max(RETURN, this.inland(r, last, Math.abs(best.off) / GRADE)) / STEP); if (Math.abs(best.off) > far * STEP * STEEP) continue;
      for (let k = 0; k < far; k++) { const q = last ? m - 1 - k : k; if (r.sunk?.[q] && k) break; r.y[q] += best.off * (1 - smooth(k / far)); }
    }
  }

  /** The nearest spot of a road beside a place: how far, how high the road is there, where along it, and whether the place is past an end of it. */
  private spot(r: Lane, x: number, z: number): { d: number; y: number; at: number; end: boolean } {
    let d = Infinity, at = 0, end = true; const { p, s, y } = r, n = s.length;
    for (let q = 1; q < n; q++) { const ax = p[q * 2 - 2], az = p[q * 2 - 1], ux = p[q * 2] - ax, uz = p[q * 2 + 1] - az, f = ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), t = Math.max(0, Math.min(1, f)), e = Math.hypot(ax + ux * t - x, az + uz * t - z); if (e < d) { d = e; at = s[q - 1] + (s[q] - s[q - 1]) * t; end = (q === 1 && f < 0) || (q === n - 1 && f > 1); } }
    const f = at / STEP, k = Math.min(y.length - 2, Math.floor(f)); return { d, y: y[k] + (y[k + 1] - y[k]) * Math.min(1, f - k), at, end };
  }
  /** So many metres along a road from one of its ends, or RETURN if it comes near the edge of its square on that way: the next square knows nothing of what it meets there, and has to lay the same. */
  private inland(r: Lane, last: boolean, far: number): number {
    const n = r.s.length - 1, e = last ? n : 0, x = r.p[e * 2], z = r.p[e * 2 + 1], near = (a: number, b: number): boolean => { const c = Math.floor(a / SQUARE) * SQUARE; return b < c + REACH || b > c + SQUARE - REACH; };
    for (let i = 0; i <= n; i++) { const q = last ? n - i : i; if (near(x, r.p[q * 2]) || near(z, r.p[q * 2 + 1])) return RETURN; if (Math.abs(r.s[q] - r.s[e]) >= far) break; }
    return far;
  }

  /**
   * Two roads that leave a junction side by side are one roadway until their edges part. Where the one climbs so much faster that they would lie at two
   * heights before that, with a wall across the junction (LEVELS), the narrower goes with the wider as long as it runs over it, and the steeper with the
   * other of two as wide. Not further from the junction than a neighbouring square knows of it (PART).
   */
  private part(): void {
    const place = ({ p, s }: Lane, at: number): [number, number] => { let i = 1; while (i < s.length - 1 && s[i] < at) i++; const t = (at - s[i - 1]) / (s[i] - s[i - 1] || 1); return [p[i * 2 - 2] + (p[i * 2] - p[i * 2 - 2]) * t, p[i * 2 - 1] + (p[i * 2 + 1] - p[i * 2 - 1]) * t]; };
    const shifts: [Lane, Float32Array][] = [];
    for (const r of this.lanes) for (const last of [false, true]) {
      if (r.sunk) continue; const n = r.s.length - 1, m = r.y.length, x = r.p[last ? n * 2 : 0], z = r.p[last ? n * 2 + 1 : 1], top = r.y[last ? m - 1 : 0]; let all: Float32Array | undefined;
      for (const o of this.lanes) {
        if (o === r || o.sunk || o.half < r.half - 0.01) continue; const b = o.box ??= boxOf(o.p); if (x < b[0] - 1 || z < b[1] - 1 || x > b[2] + 1 || z > b[3] + 1) continue;
        const there = this.spot(o, x, z); if (there.d > 0.5 || Math.abs(there.y - top) > LEVELS[0] / 2) continue;
        const off = new Float32Array(m); let most = 0, rise = 0, other = 0;
        for (let k = 1; k < m; k++) {
          const at = last ? m - 1 - k : k, [u, v] = place(r, Math.min(r.s[n], at * STEP)), far = Math.hypot(u - x, v - z); if (far > PART[1]) break;
          const near = this.spot(o, u, v), on = near.end ? 0 : smooth((o.half + r.half - near.d) / r.half), d = near.y - r.y[at]; if (on > 0) { most = Math.max(most, Math.abs(d)); rise = Math.max(rise, Math.abs(r.y[at] - top)); other = Math.max(other, Math.abs(near.y - top)); }
          // Off the other again it comes back to its own height no faster than GRADE.
          const was = off[last ? at + 1 : k - 1], keep = Math.sign(was) * Math.max(0, Math.abs(was) - GRADE * STEP), own = d * on;
          off[at] = (Math.abs(own) > Math.abs(keep) ? own : keep) * (1 - smooth((far - PART[0]) / (PART[1] - PART[0])));
        }
        if (most > LEVELS[0] * 0.75 && (o.half > r.half + 0.01 || rise > other)) { if (all) for (let k = 0; k < m; k++) { if (Math.abs(off[k]) > Math.abs(all[k])) all[k] = off[k]; } else all = off; }
      }
      if (all) shifts.push([r, all]);
    }
    for (const [r, off] of shifts) for (let k = 0; k < off.length; k++) r.y[k] += off[k];
  }

  /** The roads near a place: how wide, how far, and how high each wants to be there. */
  near(x: number, z: number): { w: number; d: number; y: number; own: number }[] {
    const out: { w: number; d: number; y: number; own: number }[] = [];
    this.lanes.forEach((r) => {
      let d = Infinity, at = 0;
      for (let q = 1; q < r.s.length; q++) { const ax = r.p[q * 2 - 2], az = r.p[q * 2 - 1], ux = r.p[q * 2] - ax, uz = r.p[q * 2 + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), e = Math.hypot(ax + ux * t - x, az + uz * t - z); if (e < d) { d = e; at = r.s[q - 1] + (r.s[q] - r.s[q - 1]) * t; } }
      if (d >= r.reach) return;
      const f = at / STEP, i = Math.min(r.y.length - 2, Math.floor(f)), u = Math.min(1, f - i);
      out.push({ w: r.half * 2, d, y: r.y[i] + (r.y[i + 1] - r.y[i]) * u, own: r.own[i] + (r.own[i + 1] - r.own[i]) * u });
    });
    return out;
  }

  private folds: { cells: Map<number, number[]>; segs: number[]; /** Where walls stand beside the footways of roads: for terraces(). */ walls: Brink[][] } | undefined;
  private stamp = 0;
  private stamps = new Uint32Array(0);
  /** Whether any road reaches the square of CELL metres a place is in. */
  reaches(x: number, z: number): boolean { return this.cells.has(key(Math.floor(x / CELL), Math.floor(z / CELL))) || !!this.shelves?.reaches(x, z); }
  /**
   * The lines along which the land bends where the roads cut or fill it more than `least` metres: the edges of each road's shoulders, round
   * its ends, and the foot of its banks where they are high, as segments ax, az, bx, bz that cross the box x0, z0, x1, z1. `grid(x, z)` is the
   * land without the roads. The same segments for everyone who asks, so that squares of ground cut along them meet (street/laid.ts).
   */
  creases(x0: number, z0: number, x1: number, z1: number, grid: (x: number, z: number) => number, least: number): number[] {
    // In a place with finer land of its own the roads lie on that (placed), and bend that.
    const under = (x: number, z: number): number => bare(x, z, grid(x, z));
    if (!this.folds) {
      const cells = new Map<number, number[]>(), segs: number[] = [], walls: Brink[][] = [];
      const put = (line: number[], stray = KINK): void => {
        const l = simplify(line, stray);
        for (let i = 2; i < l.length; i += 2) {
          const ax = l[i - 2], az = l[i - 1], bx = l[i], bz = l[i + 1], q = segs.length;
          segs.push(ax, az, bx, bz);
          for (let a = Math.floor(Math.min(ax, bx) / CELL); a <= Math.floor(Math.max(ax, bx) / CELL); a++) for (let b = Math.floor(Math.min(az, bz) / CELL); b <= Math.floor(Math.max(az, bz) / CELL); b++) { const c = cells.get(key(a, b)); if (c) c.push(q); else cells.set(key(a, b), [q]); }
        }
      };
      // Where roads meet end to end, neither ends there.
      const ends = new Map<number, number>(), end = (x: number, z: number): number => key(Math.round(x), Math.round(z));
      for (const r of this.lanes) for (const i of [0, r.s.length - 1]) { const k = end(r.p[i * 2], r.p[i * 2 + 1]); ends.set(k, (ends.get(k) ?? 0) + 1); }
      const joined = (x: number, z: number): boolean => { let c = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) c += ends.get(end(x + a, z + b)) ?? 0; return c > 1; };
      for (const r of this.lanes) {
        const n = r.s.length; if (n < 2) continue;
        const at = (t: number, k: Float32Array): number => { const f = Math.min(t, r.s[n - 1]) / STEP, i = Math.min(k.length - 2, Math.floor(f)); return k[i] + (k[i + 1] - k[i]) * Math.min(1, Math.max(0, f - i)); };
        // Each piece's way across, and how far the road lies from the land on either side at each point and halfway along each piece.
        const nx = new Float64Array(n), nz = new Float64Array(n), off = [new Float64Array(n), new Float64Array(n)], mid = [new Float64Array(n), new Float64Array(n)];
        for (let i = 1; i < n; i++) { const dx = r.p[i * 2] - r.p[i * 2 - 2], dz = r.p[i * 2 + 1] - r.p[i * 2 - 1], l = Math.hypot(dx, dz) || 1; nx[i] = -dz / l; nz[i] = dx / l; }
        nx[0] = nx[1]; nz[0] = nz[1];
        const gap = (x: number, z: number, ux: number, uz: number, y: number, own: number, k: number): number => {
          let o = 0; for (const d of [0, r.half, r.core]) o = Math.max(o, Math.abs(y - under(x + ux * d * (k ? -1 : 1), z + uz * d * (k ? -1 : 1))));
          return o * own;
        };
        for (let i = 0; i < n; i++) {
          const ux = nx[Math.max(1, i)], uz = nz[Math.max(1, i)], y = at(r.s[i], r.y), own = at(r.s[i], r.own);
          for (const k of [0, 1]) off[k][i] = gap(r.p[i * 2], r.p[i * 2 + 1], ux, uz, y, own, k);
          if (i) { const t = (r.s[i - 1] + r.s[i]) / 2, ym = at(t, r.y), om = at(t, r.own), mx = (r.p[i * 2 - 2] + r.p[i * 2]) / 2, mz = (r.p[i * 2 - 1] + r.p[i * 2 + 1]) / 2; for (const k of [0, 1]) mid[k][i] = gap(mx, mz, ux, uz, ym, om, k); }
        }
        // The pieces that move the land enough, and a piece more either way.
        const pieceOff = (i: number, k: number): number => Math.max(off[k][i - 1], off[k][i], mid[k][i]);
        const runs = (more: number, k: number[]): [number, number][] => {
          const on = new Uint8Array(n + 1), out: [number, number][] = [];
          for (let i = 1; i < n; i++) if (k.some((q) => pieceOff(i, q) > more)) for (let j = Math.max(1, i - 1); j <= Math.min(n - 1, i + 1); j++) on[j] = 1;
          for (let i = 1; i < n; i++) { if (!on[i]) continue; let j = i; while (j + 1 < n && on[j + 1]) j++; out.push([i - 1, j]); i = j; }
          return out;
        };
        /** The line at o metres to one side (1 left, -1 right) from point a to b, its corners mitred. */
        const side = (a: number, b: number, o: (i: number) => number, sign: number): number[] => {
          const l: number[] = [];
          for (let i = a; i <= b; i++) {
            let mx: number, mz: number;
            if (i === a || i === b) { const q = i === a ? a + 1 : b; mx = nx[q]; mz = nz[q]; } // the piece it ends
            else { const sx = nx[i] + nx[i + 1], sz = nz[i] + nz[i + 1], sl = Math.hypot(sx, sz) || 1, c = Math.max(0.5, (sx * nx[i] + sz * nz[i]) / sl); mx = sx / sl / c; mz = sz / sl / c; }
            l.push(r.p[i * 2] + mx * o(i) * sign, r.p[i * 2 + 1] + mz * o(i) * sign);
          }
          return l;
        };
        /** Round the end at point i, at o metres, from one side to the other; `out` is 1 past the last point, -1 before the first. */
        const cap = (i: number, o: number, out: number): number[] => {
          const q = out > 0 ? i : i + 1, ux = nz[q] * out, uz = -nx[q] * out, l: number[] = []; // along the road, outwards
          for (let a = 0; a <= 4; a++) { const t = (Math.PI / 4) * a, c = Math.cos(t), sn = Math.sin(t); l.push(r.p[i * 2] + (nx[q] * c + ux * sn) * o, r.p[i * 2 + 1] + (nz[q] * c + uz * sn) * o); }
          return l;
        };
        for (const [a, b] of runs(least, [0, 1])) {
          for (const k of [0, 1]) if (!r.foot?.[k]) put(side(a, b, () => r.core, k ? -1 : 1)); else this.edging(r, k, a, b, nx, nz, (o, y, h) => { const c = coreOf(r, o); return Math.abs(h(c) - y) < LEVELS[0] ? [c] : undefined; }, under, (l) => put(l));
          for (const [i, out] of [[a, -1], [b, 1]] as const) if ((i === 0 || i === n - 1) && !joined(r.p[i * 2], r.p[i * 2 + 1])) put(cap(i, r.core, out));
        }
        // Beside rails that lie lower it has no shoulder: the land goes down from the very edge of the carriageway, which would else hang down with it (Voksenlia).
        if (this.rails) for (const k of [0, 1]) {
          // With a footway, from the edge of that.
          if (r.foot?.[k]) { this.edging(r, k, 0, n - 1, nx, nz, (o, y, h) => { const e = r.half + o + KERB + (LEDGE - KERB) * footed(o); const top = h(e - KERB / 2); return y - top < DROP && top - h(e + FOOT) > DROP / 2 ? [e - KERB / 2, e + FOOT] : undefined; }, under, (l) => put(l, EXACT)); continue; }
          const low = (i: number, x: number, z: number, y: number): boolean => { const q = Math.max(1, i), o = (r.half + 0.2) * (k ? -1 : 1), c = this.rails!.cap(x + nx[q] * o, z + nz[q] * o); return c !== undefined && y - c > DROP; };
          const on = new Uint8Array(n + 1);
          for (let i = 1; i < n; i++) if (low(i, r.p[i * 2 - 2], r.p[i * 2 - 1], at(r.s[i - 1], r.y)) || low(i, (r.p[i * 2 - 2] + r.p[i * 2]) / 2, (r.p[i * 2 - 1] + r.p[i * 2 + 1]) / 2, at((r.s[i - 1] + r.s[i]) / 2, r.y)) || low(i, r.p[i * 2], r.p[i * 2 + 1], at(r.s[i], r.y))) for (let q = Math.max(1, i - 1); q <= Math.min(n - 1, i + 1); q++) on[q] = 1;
          for (let i = 1; i < n; i++) { if (!on[i]) continue; const a = i - 1; while (on[i + 1]) i++; for (const out of [KERB / 2, KERB + FOOT]) put(side(a, i, () => r.half + out, k ? -1 : 1)); }
        }
        // Beside a road at another height the ground is cut along both sides of what goes up or down between the two.
        for (const sign of [1, -1]) {
          const foot = r.foot?.[sign > 0 ? 0 : 1]; let row: Brink[] = [];
          let inner: number[] = [], outer: number[] = []; const done = (): void => { if (inner.length > 2) { put(inner, EXACT); put(outer, EXACT); } if (row.length > 1) walls.push(row); row = []; inner = []; outer = []; };
          for (let i = 1; i < n; i++) {
            const parts = Math.max(1, Math.ceil((r.s[i] - r.s[i - 1]) / LOOK));
            for (let q = i > 1 ? 1 : 0; q <= parts; q++) {
              const f = q / parts, t = r.s[i - 1] + (r.s[i] - r.s[i - 1]) * f, x = r.p[i * 2 - 2] + (r.p[i * 2] - r.p[i * 2 - 2]) * f, z = r.p[i * 2 - 1] + (r.p[i * 2 + 1] - r.p[i * 2 - 1]) * f, own = at(t, r.own) > 0.5;
              // Outside a sharp corner it is looked for all the way round, or the wall would be cut straight across there and the ground go down in heaps.
              const ways: [number, number][] = [[nx[i] * sign, nz[i] * sign]], cross = i + 1 < n && q === parts ? (nx[i] * nz[i + 1] - nz[i] * nx[i + 1]) : 0, bend = cross * sign < 0 ? Math.atan2(cross, nx[i] * nx[i + 1] + nz[i] * nz[i + 1]) : 0;
              if (Math.abs(bend) > CORNER) for (let m = Math.ceil(Math.abs(bend) / CORNER), v = 1; v < m; v++) { const c = Math.cos((bend * v) / m), sn = Math.sin((bend * v) / m), [ux, uz] = ways[0]; ways.push([ux * c - uz * sn, ux * sn + uz * c]); }
              for (const [ux, uz] of ways) {
                const l = own && this.line(this.lanes.indexOf(r), x, z, ux, uz, at(t, r.y), under);
                if (!l) { done(); continue; }
                inner.push(x + ux * l[0], z + uz * l[0]); outer.push(x + ux * l[1], z + uz * l[1]);
                if (foot) row.push({ x, z, ux, uz, from: l[0], to: l[1], left: sign > 0 });
              }
            }
          }
          done();
        }
        // Round an end where it goes on under ground, as at the mouth of a tunnel, or stops below another: along the wall that stands there, looked for outwards from the end.
        for (const [i, out] of [[0, -1], [n - 1, 1]] as const) if (!joined(r.p[i * 2], r.p[i * 2 + 1])) {
          let inner: number[] = [], outer: number[] = []; const done = (): void => { if (inner.length > 2) { put(inner, EXACT); put(outer, EXACT); } inner = []; outer = []; };
          const q = Math.max(1, i), x = r.p[i * 2], z = r.p[i * 2 + 1], turn = Math.atan2(-nx[q] * out, nz[q] * out); let last = 0;
          for (let a = -110; a <= 110; a += TURNS) {
            const t = turn + (a * Math.PI) / 180, ux = Math.cos(t), uz = Math.sin(t), w = this.wall(x, z, ux, uz, r.reach + 2, under);
            if (!w || Math.abs(w[0] - last) > FAR / 2) done(); if (!w) continue;
            last = w[0]; inner.push(x + ux * w[0], z + uz * w[0]); outer.push(x + ux * w[1], z + uz * w[1]);
          }
          done();
        }
        // The widest reach no further than their shoulders (REACH), and the land beside them stands as a wall there: cut along its top and its foot.
        if (r.reach - r.core < BANK) for (const k of [0, 1]) for (const [a, b] of runs(LEVELS[0], [k])) for (const by of [-THIN, THIN]) {
          put(side(a, b, () => r.reach + by, k ? -1 : 1), EXACT);
          if (!k) for (const [i, out] of [[a, -1], [b, 1]] as const) if ((i === 0 || i === n - 1) && !joined(r.p[i * 2], r.p[i * 2 + 1])) put(cap(i, r.reach + by, out), EXACT);
        }
        // The foot of a bank, where a plane from the shoulder to the land would miss it by more than a little.
        for (const k of [0, 1]) for (const [a, b] of runs(TALL, [k])) put(side(a, b, (i) => r.core + Math.max(BANK, Math.min(r.reach - r.core, off[k][i] * SPREAD)), k ? -1 : 1));
      }
      this.folds = { cells, segs, walls };
    }
    const { cells, segs } = this.folds, out: number[] = this.shelves?.creases(x0, z0, x1, z1) ?? [], stamp = ++this.stamp;
    if (this.stamps.length < segs.length / 4) this.stamps = new Uint32Array(segs.length / 4);
    for (let a = Math.floor(x0 / CELL - 1e-9); a <= Math.floor(x1 / CELL + 1e-9); a++) for (let b = Math.floor(z0 / CELL - 1e-9); b <= Math.floor(z1 / CELL + 1e-9); b++) {
      const c = cells.get(key(a, b)); if (!c) continue;
      for (const q of c) {
        if (this.stamps[q / 4] === stamp) continue; this.stamps[q / 4] = stamp;
        if (crosses(segs[q], segs[q + 1], segs[q + 2], segs[q + 3], x0, z0, x1, z1)) out.push(segs[q], segs[q + 1], segs[q + 2], segs[q + 3]);
      }
    }
    // STOPS: and beside rails that a road's bank would have buried.
    if (this.rails) for (let a = Math.floor(x0 / CELL - 1e-9); a <= Math.floor(x1 / CELL + 1e-9); a++) for (let b = Math.floor(z0 / CELL - 1e-9); b <= Math.floor(z1 / CELL + 1e-9); b++) {
      const l = this.rails.beside(a, b);
      for (let i = 0; i < l.length; i += 4) {
        const [ax, az, bx, bz] = [l[i], l[i + 1], l[i + 2], l[i + 3]]; if (!crosses(ax, az, bx, bz, x0, z0, x1, z1)) continue;
        const id = `${ax},${az},${bx}`; let on = this.held.get(id);
        if (on === undefined) { on = false; for (const f of [0, 0.5, 1]) { const x = ax + (bx - ax) * f, z = az + (bz - az) * f; this.roads(x, z, under(x, z)); on ||= this.kept > least; } this.held.set(id, on); }
        if (on && !out.some((v, q) => q % 4 === 0 && v === ax && out[q + 1] === az && out[q + 2] === bx)) out.push(ax, az, bx, bz);
      }
      // FAR metres out they keep it down no longer: where it is higher than that it stands as a wall there.
      for (const piece of this.rails.pressing(a, b)) for (const side of [-1, 1]) {
        const id = piece * 2 + (side > 0 ? 1 : 0); let on = this.brow.get(id);
        if (on === undefined) { const [ax, az, bx, bz] = this.rails.aside(piece, side * (FAR - THIN)), [cx, cz, dx, dz] = this.rails.aside(piece, side * (FAR + THIN)), at = (x: number, z: number): number => this.roads(x, z, under(x, z)); this.brow.set(id, on = Math.abs(at((ax + bx) / 2, (az + bz) / 2) - at((cx + dx) / 2, (cz + dz) / 2)) > LEVELS[0]); }
        if (on) for (const by of [-THIN, THIN]) { const [ax, az, bx, bz] = this.rails.aside(piece, side * (FAR + by)); if (crosses(ax, az, bx, bz, x0, z0, x1, z1) && !out.some((v, q) => q % 4 === 0 && v === ax && out[q + 1] === az && out[q + 2] === bx)) out.push(ax, az, bx, bz); }
      }
    }
    return out;
  }
  /** The walls beside the footways of roads, as places along each: x and z of its upper and its lower edge, and how high the ground is there. `grid` is as for creases(), which finds them. */
  terraces(grid: (x: number, z: number) => number): Terrace[] {
    this.creases(0, 0, 0, 0, grid, WORTH); const out: Terrace[] = [], at = (x: number, z: number): number => this.roads(x, z, bare(x, z, grid(x, z)));
    for (const row of this.folds!.walls) {
      let run: Terrace | undefined;
      for (const { x, z, ux, uz, from, to, left } of row) {
        const ax = x + ux * from, az = z + uz * from, bx = x + ux * to, bz = z + uz * to, a = at(ax - ux * CLOSE, az - uz * CLOSE), b = at(bx + ux * CLOSE, bz + uz * CLOSE), up = b > a;
        // One that rises beside a footway may be the edge of a street above with as much of a footway of its own, and is found from there.
        const most = (y: number): number => { let m = 0; for (let i = 0; i < this.each.length; i += EACH) if (Math.abs(this.each[i] - y) < LEVELS[0]) m = Math.max(m, this.each[i + 5]); return m; }, other = up && most(b) > 0 && most(b) >= most(a);
        // Nor may stone stand in another street, where the map has the two one over the other.
        const into = [-0.4, 0, (to - from) / 2, to - from, to - from + 0.2].some((o) => this.near(ax + ux * o, az + uz * o).some((r) => r.d < r.w / 2 + 0.05));
        if (Math.abs(a - b) < WALL || other || into || to - from > BROAD) { run = undefined; continue; }
        if (run?.up !== up) out.push(run = { up, left, at: [] });
        run.at.push(up ? { x: ax, z: az, ux: -ux, uz: -uz, top: b, foot: a, wide: to - from } : { x: bx, z: bz, ux, uz, top: a, foot: b, wide: to - from });
      }
    }
    return out.filter((t) => t.at.length > 1);
  }
  /** Lines along one side of a road (0 left, 1 right) from point a to point b, as far out as `where` says every LOOK metres: it is told how far the footway goes, the road's height, and can ask for the ground's at so many metres out. */
  private edging(r: Lane, k: number, a: number, b: number, nx: Float64Array, nz: Float64Array, where: (foot: number, y: number, h: (o: number) => number) => number[] | undefined, under: (x: number, z: number) => number, put: (line: number[]) => void): void {
    let lines: number[][] = []; const sign = k ? -1 : 1, done = (): void => { for (const l of lines) if (l.length > 2) put(l); lines = []; };
    for (let i = a + 1; i <= b; i++) {
      const parts = Math.max(1, Math.ceil((r.s[i] - r.s[i - 1]) / LOOK));
      for (let q = i > a + 1 ? 1 : 0; q <= parts; q++) {
        const f = q / parts, t = (r.s[i - 1] + (r.s[i] - r.s[i - 1]) * f) / STEP, c = Math.min(r.y.length - 2, Math.floor(t)), u = Math.min(1, t - c), x = r.p[i * 2 - 2] + (r.p[i * 2] - r.p[i * 2 - 2]) * f, z = r.p[i * 2 - 1] + (r.p[i * 2 + 1] - r.p[i * 2 - 1]) * f, ux = nx[i] * sign, uz = nz[i] * sign;
        const l = where(footOf(r, k, c, u), r.y[c] + (r.y[c + 1] - r.y[c]) * u, (o) => { const px = x + ux * o, pz = z + uz * o; return this.roads(px, pz, under(px, pz)); });
        if (!l) { done(); continue; } l.forEach((o, n) => (lines[n] ??= []).push(x + ux * o, z + uz * o));
      }
    }
    done();
  }
  /** Whether rails lie so near a box that they may keep the land in it down. */
  track(x0: number, z0: number, x1: number, z1: number): boolean { return !!this.rails && [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].some(([x, z]) => this.rails!.about(x, z)); }
  /** The lines CLEAR metres to either side of the rails that cross a box, and the places along the rails in it (Rails.tops). */
  flanks(x0: number, z0: number, x1: number, z1: number): number[] {
    const out: number[] = [];
    if (this.rails) for (let a = Math.floor(x0 / CELL - 1e-9); a <= Math.floor(x1 / CELL + 1e-9); a++) for (let b = Math.floor(z0 / CELL - 1e-9); b <= Math.floor(z1 / CELL + 1e-9); b++) {
      const l = this.rails.beside(a, b); for (let i = 0; i < l.length; i += 4) if (crosses(l[i], l[i + 1], l[i + 2], l[i + 3], x0, z0, x1, z1)) out.push(l[i], l[i + 1], l[i + 2], l[i + 3]);
    }
    return out;
  }
  tops(x0: number, z0: number, x1: number, z1: number): number[] {
    const out: number[] = [];
    if (this.rails) for (let a = Math.floor(x0 / CELL + 1e-9); a <= Math.floor(x1 / CELL - 1e-9); a++) for (let b = Math.floor(z0 / CELL + 1e-9); b <= Math.floor(z1 / CELL - 1e-9); b++) {
      const l = this.rails.tops(a, b); for (let i = 0; i < l.length; i += 6) if (l[i] > x0 && l[i] < x1 && l[i + 1] > z0 && l[i + 1] < z1) out.push(l[i], l[i + 1], l[i + 2], l[i + 3], l[i + 4], l[i + 5]);
    }
    return out;
  }
  /** STOPS: which of those lines matter, and by how much the rails kept the land down at the place last asked for the height of. */
  private readonly held = new Map<string, boolean>(); /** And at which pieces of track the land stands as a wall further out. */ private readonly brow = new Map<number, boolean>();
  private kept = 0;

  /** Whether the place last asked for the height of lies on a road or its shoulders, where the road is all its own. */
  inside = false;
  /** STOPS: whether that place lies under a metro platform or within the wall behind it, where the land goes straight up. */
  get sheer(): boolean { return this.capped && !!this.shelves?.close; }
  private capped = false;
  /** STOPS: whether a metro platform's land reaches the square a place is in. */
  station(x: number, z: number): boolean { return !!this.shelves?.reaches(x, z); }
  /** STOPS: the lines along which the land beside platforms bends that touch a box. */
  shelf(x0: number, z0: number, x1: number, z1: number): readonly number[] { return this.shelves?.creases(x0, z0, x1, z1) ?? []; }
  /** How far out to one side of a road's middle the ground begins to go up or down to another road at another height, and where it is there; nothing where none lies beside it. */
  private line(me: number, x: number, z: number, ux: number, uz: number, y: number, under: (x: number, z: number) => number): [number, number] | undefined {
    const { half } = this.lanes[me], { each } = this; let o = half, up = 0, gap = 0, foot = 0, met = false;
    for (let turn = 0; turn < 4; turn++) {
      const px = x + ux * o, pz = z + uz * o; this.roads(px, pz, under(px, pz));
      let mine = NaN, best = Infinity, own = 0, its = 0, above = false; for (let i = 0; i < each.length; i += EACH) if (each[i + 4] === me) { mine = each[i + 3]; own = each[i + 5]; } else if (Math.abs(each[i] - y) > LEVELS[0] && each[i + 2] > 0.005 && each[i + 3] < best) { best = each[i + 3]; up = Math.abs(each[i] - y); its = each[i + 5]; above = each[i] > y; }
      // The other may not reach as far as this one's edge.
      if (!(best < 2 * WALLED) || Number.isNaN(mine)) { if (met || Number.isNaN(mine) || o > half + WALLED - 1) return met ? undefined : this.fold(me, x, z, ux, uz, y); o++; turn--; continue; } met = true;
      if (its > own || (its && its === own && above)) return undefined; // it is looked for from the road whose footway stands on it, and only from the upper one where both have one
      gap = mine + best; foot = Math.max(own, its); o += ledge(up, gap, own - its) - mine;
      if (o < 0.3 || o > half + WALLED) return undefined;
    }
    const w = between(up, gap, foot) / 2; return w > SHOULDER ? undefined : [o - w, o + w];
  }
  /** How far from a place, in a direction, the ground first stands as a wall: where that begins and where it ends. */
  private wall(x: number, z: number, ux: number, uz: number, far: number, under: (x: number, z: number) => number): [number, number] | undefined {
    const at = (o: number): number => { const px = x + ux * o, pz = z + uz * o; return this.roads(px, pz, under(px, pz)); }; let h = at(1);
    for (let o = 1; o < far; o += SHEER) {
      const next = at(o + SHEER); if (Math.abs(next - h) < LEVELS[0]) { h = next; continue; }
      // From where it is within a hand's breadth of the ground before it, to where it is so near the ground behind.
      const end = at(o + 3 * SHEER), edge = (a: number, b: number, there: (h: number) => boolean): number => { for (let k = 0; k < 5; k++) { const m = (a + b) / 2; if (there(at(m))) b = m; else a = m; } return (a + b) / 2; };
      const from = edge(Math.max(0, o - SHEER), o + SHEER, (v) => Math.abs(v - h) > 0.1), to = edge(from, o + 3 * SHEER, (v) => Math.abs(v - end) < 0.1), mid = (from + to) / 2, half = Math.max(THIN, (to - from) / 2); return [mid - half, mid + half];
    }
    return undefined;
  }
  /** The same where it is this road itself that lies there at another height, on the other leg of a hairpin bend: the ground goes from the one to the other where that comes closer. */
  private fold(me: number, x: number, z: number, ux: number, uz: number, y: number): [number, number] | undefined {
    const { lanes, segs, first } = this, r = lanes[me];
    /** Whether the nearest spot on the road is on another leg. */
    const other = (o: number): boolean => {
      const px = x + ux * o, pz = z + uz * o, l = this.cells.get(key(Math.floor(px / CELL), Math.floor(pz / CELL))); let near = Infinity, s = 0;
      for (let i = 0; l && i < l.length; i += 2) {
        if (l[i] !== me) continue; const q = first[me] + l[i + 1] * SEG, t = Math.max(0, Math.min(1, ((px - segs[q]) * segs[q + 2] + (pz - segs[q + 1]) * segs[q + 3]) / segs[q + 4])), d = (segs[q] + segs[q + 2] * t - px) ** 2 + (segs[q + 1] + segs[q + 3] * t - pz) ** 2;
        if (d < near) { near = d; s = segs[q + 5] + segs[q + 6] * t; }
      }
      const f = s / STEP, k = Math.min(r.y.length - 2, Math.floor(f)); return near < (r.half + WALLED + 1) ** 2 && Math.abs(r.y[k] + (r.y[k + 1] - r.y[k]) * Math.min(1, f - k) - y) > LEVELS[0];
    };
    let a = 0, b = r.half + WALLED; if (!other(b)) return undefined;
    for (let turn = 0; turn < 8; turn++) { const m = (a + b) / 2; if (other(m)) b = m; else a = m; }
    return b < 0.3 ? undefined : [b - THIN, b + THIN];
  }
  /** The height of the land at a place with the roads in it, where `land` is its height without them. */
  height(x: number, z: number, land: number): number {
    const h = this.roads(x, z, land), cap = this.shelves?.cap(x, z);
    this.capped = cap !== undefined;
    if (cap === undefined) return h;
    // STOPS: a platform keeps the land down, but a road keeps its own height, and beside the platform the land it runs on up to a bridge too.
    const under = this.shelves!.under, own = under ? this.paved : Math.max(this.most, this.beside); // under it only a road's own carriageway counts, not its shoulders: a wall holds them up (build.ts)
    this.inside ||= under;
    return h > cap ? cap + (h - cap) * own : h;
  }
  /** How much of the place last asked for the height of is a road's, 0 to 1. */
  private most = 0;
  /** The same, but also where the road gives way to a bridge or to things made by hand. */
  private beside = 0;
  /** The same on a carriageway, and nothing beside it. */
  get carriageway(): boolean { return this.paved > 0; }
  /** How low the land may be laid beside rails in the open, or they would hang in the air; nothing where there are none. */
  least(x: number, z: number, y: number): number | undefined { return this.rails?.least(x, z, y); }
  private paved = 0;
  /** Of each road that reaches the place last asked for: its height, how much it counts, how much of the place is its, metres past its edge, or its footway's (under 0 on it), which it is, how much of a footway of its lies on that side, 0 to 1, metres past its end, and how much its height is its own, or 1 for one on a bridge or within OFF metres of it: by its ends the land is as the bridge was fitted to. */
  private readonly each: number[] = [];
  /** Of the roads in `each`: how far a place by road `b` lies between that and another at about its height, 0 to 1, as seen from `i`, which lies lower or higher than both and no nearer: what is between the two is theirs. */
  private amid(b: number, i: number): number {
    const { each } = this, up = Math.abs(each[i] - each[b]); let most = 0;
    for (let j = 0; j < each.length && most < 1; j += EACH) if (j !== b && j !== i) most = Math.max(most, smooth((0.6 - Math.abs(each[j] - each[b]) / up) / 0.2) * smooth(each[i + 3] - Math.max(each[j + 3], each[b + 3]) + 0.5));
    return most;
  }
  private roads(x: number, z: number, land: number): number {
    this.most = 0; this.beside = 0; this.paved = 0; this.kept = 0;
    const l = this.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    this.inside = false;
    // By the rails the land lies no higher than a bank would: its squares, 5 or 10 m wide, may slope over them.
    if (this.rails) { const c = this.rails.cap(x, z); if (c !== undefined && land > c) land = c; this.inside = this.rails.close; }
    if (!l) { this.each.length = 0; return land; }
    let low = false, met = 0; const { lanes, seen, at, past, right, used, segs, first } = this, each = this.each; each.length = 0;
    for (let i = 0; i < l.length; i += 2) {
      const k = l[i], o = first[k] + l[i + 1] * SEG, ax = segs[o], az = segs[o + 1], ux = segs[o + 2], uz = segs[o + 3];
      const f = ((x - ax) * ux + (z - az) * uz) / segs[o + 4], t = Math.max(0, Math.min(1, f)), ex = ax + ux * t - x, ez = az + uz * t - z, d = Math.sqrt(ex * ex + ez * ez);
      if (seen[k] === Infinity) used[met++] = k;
      if (d < seen[k]) { seen[k] = d; at[k] = segs[o + 5] + segs[o + 6] * t; past[k] = (f < 0 && segs[o + 7] & 1) || (f > 1 && segs[o + 7] & 2) ? Math.abs(f - t) * segs[o + 6] : 0; right[k] = (z - az) * ux < (x - ax) * uz ? 1 : 0; }
    }
    // Each road wants its own height out to its shoulders, and less so down its bank; where several do, the wider and the nearer count most.
    let sum = 0, weights = 0, most = 0, under = Infinity, soft = Infinity, held = 0;
    for (let n = 0; n < met; n++) {
      const k = used[n], r = lanes[k], d = seen[k]; seen[k] = Infinity;
      if (d >= r.reach) continue;
      const f = at[k] / STEP, i = Math.min(r.y.length - 2, Math.floor(f)), u = Math.min(1, f - i); if (r.deck && !past[k]) { const top = r.deck[i] + (r.deck[i + 1] - r.deck[i]) * u; if (top === top) under = Math.min(under, top - LID + Math.max(0, d - verge(r, right[k], i, u) - KERB) * RISE); else if (r.ramp) { const top = r.ramp[i * 2] + (r.ramp[i * 2 + 2] - r.ramp[i * 2]) * u, y = top - LID + Math.max(0, d - verge(r, right[k], i, u) - KERB) * RISE; if (y < soft) { soft = y; held = r.ramp[i * 2 + 1] + (r.ramp[i * 2 + 3] - r.ramp[i * 2 + 1]) * u; } } }
      const y0 = r.y[i] + (r.y[i + 1] - r.y[i]) * u, y = r.turn && r.turn.soft[i] ? y0 + (round(r, r.turn, i, d, x, z, y0) - y0) * r.turn.soft[i] : y0, own = r.own[i] + (r.own[i + 1] - r.own[i]) * u;
      const foot = r.foot ? footOf(r, right[k], i, u) : 0, core = coreOf(r, foot), bank = Math.max(BANK, Math.min(r.reach - core, Math.abs(y - land) * SPREAD)), full = smooth((core + bank - d) / bank), w = full * own; this.beside = Math.max(this.beside, full);
      if (w <= 0) continue;
      // Past its end it is off the road: the end of a wide road, level all round, made a step in a narrower one that goes on from there.
      const e = Math.max(0, d - r.half - foot, past[k]), hem = Math.min(r.half, HEM), on = smooth((r.half - d + hem) / 2 / hem) * smooth(1 - past[k] / HEM), v = w * (LEAST * Math.exp(-FADE * e) + (1 - LEAST) * on) * (1 + (r.weight - 1) * on);
      sum += v * y; weights += v; most = Math.max(most, w); if (d < r.half + foot + KERB + (LEDGE - KERB) * footed(foot)) this.paved = Math.max(this.paved, w);
      each.push(y, v, w, past[k] > 0 ? Math.max(d - r.half - foot, past[k]) : d - r.half - foot, k, footed(foot), past[k], bridged(r, i) ? 1 : own);
    }
    let slope = 0, blend = 0;
    if (each.length > EACH) {
      // The one whose road the place is on, or closest to; one at another height only counts across the line midway between the two.
      let b = 0; for (let i = EACH; i < each.length; i += EACH) if (each[i + 3] < each[b + 3]) b = i;
      let apart = 0, feet = 0; for (let i = 0; i < each.length; i += EACH) { apart = Math.max(apart, Math.abs(each[i] - each[b])); feet = Math.max(feet, each[i + 5]); }
      const [from, to] = [LEVELS[0] * (1 - feet / 2), LEVELS[1] * (1 - feet / 2)]; // by a footway already where they are half as far apart: the line between is not midway there
      if (apart > from) {
        // Where one lane barely shapes the land, the bank rises to the land itself,
        // not to a wall between the two lane heights (Teleplan). Not on a lane itself, which keeps the height that wheels drive at.
        if (each.length === 2 * EACH && !feet) {
          const a = each[7] > each[EACH + 7] ? 0 : EACH, b = EACH - a;
          const gap = each[a + 3] + each[b + 3];
          if (gap > 2 && each[a] < each[b] && each[b + 7] < LITTLE) {
            slope = (each[a] - land) * each[a + 2];
            blend = smooth((LITTLE - each[b + 7]) / 0.15) * smooth((gap - 2) / 2) * smooth((apart - from) / (to - from)) * smooth(Math.min(each[a + 3], each[b + 3]));
          }
        }
        // Past the wall beside its footway a place is the other's, though that is further off.
        if (each[b + 5] > 0) { let o = -1; for (let i = 0; i < each.length; i += EACH) if (i !== b && each[i + 5] < each[b + 5] && (o < 0 || each[i + 3] < each[o + 3]) && this.amid(b, i) < 0.5) { const up = Math.abs(each[i] - each[b]); if (up > from && each[b + 3] > ledge(up, each[i + 3] + each[b + 3], each[b + 5] - each[i + 5])) o = i; } if (o >= 0) b = o; }
        sum = 0; weights = 0; let own = 0;
        for (let i = 0; i < each.length; i += EACH) {
          const up = Math.abs(each[i] - each[b]), far = smooth((up - from) / (to - from)); let v = each[i + 1];
          if (far > 0) { const gap = each[i + 3] + each[b + 3], more = each[i + 5] - each[b + 5], mid = more >= 0 ? ledge(up, gap, more) : gap - ledge(up, gap, -more), share = Math.min(0.5, Math.max(0, 0.5 - (each[i + 3] - mid) / between(up, gap, Math.max(each[i + 5], each[b + 5])))); v += ((each[b + 1] * each[i + 2] / Math.max(0.01, each[b + 2]) * share) / (1 - share) - v) * far; }
          if (far > 0) v *= 1 - this.amid(b, i) * far;
          // Past its end, where another goes on from it at the same height, only that one counts: the line to the lower road lies further out from this one's end, and the ground went up to it before the wall (Rådhusgata by Kontraskjæret).
          if (each[i + 6] > 0 && far > 0) for (let j = 0; j < each.length; j += EACH) if (j !== i && !each[j + 6] && each[j + 3] < each[i + 3] && Math.abs(each[j] - each[i]) < LEVELS[0] / 2) { v *= 1 - smooth(each[i + 6] / HEM); break; }
          sum += v * each[i]; weights += v; own += v * each[i + 7];
        }
        // And no more is done to the land than the road whose height it gets asks for, if that is next to nothing: a lane on the land as it is, above another, stood up in a ridge along the wall between them (Teleplan).
        if (weights) most += (Math.min(most, own / weights) - most) * smooth((apart - from) / (to - from)) * smooth((LITTLE - own / weights) / 0.15);
      }
    }
    if (land > under) { land = under; low = true; }
    if (!weights) { this.inside = low; if (low) return land; this.rails?.cap(x, z); this.inside = !!this.rails?.close; return land; } // by the rails the land is drawn as closely as on a road
    this.inside = most > 0.999; this.most = most;
    const rise = (sum / weights - land) * most;
    let h = land + (rise + (slope - rise) * blend) * free(x, z);
    // Street track keeps its own height, and the road meets it.
    const rail = this.rails?.near(x, z, h, this.paved > 0 ? APART : BESIDE); // beside the carriageway also where the road dives under the rails further on (Bestumveien at Furulund)
    if (rail) {
      // But not one that lies on top of a wall with its footway, over another that has those rails.
      let off = 0; for (let i = 0; i < each.length; i += EACH) if (each[i + 5] > off && Math.abs(each[i] - rail.y) > LEVELS[0]) for (let o = 0; o < each.length; o += EACH) if (o !== i && Math.abs(each[o] - rail.y) < LEVELS[0] / 2) off = each[i + 5];
      h += (rail.y - h) * smooth((FREE - rail.d) / (FREE - RAIL)) * most * (off ? 1 - off * smooth((Math.abs(h - rail.y) - LEVELS[0]) / (APART - LEVELS[0])) : 1);
    }
    // STOPS: and beside its carriageway it does not bury rails that lie lower.
    if (this.paved < 1) { const c = this.rails?.cap(x, z); this.inside ||= !!this.rails?.close; if (h > land && c !== undefined && h > c) { const t = Math.max(land, c), was = h; h = t + (h - t) * this.paved; this.kept = was - h; } }
    if (h > soft) { h -= (h - soft) * held * smooth((STAND - h + soft) / STAND / 0.8); this.inside = true; }
    if (h > under) { h = under; this.inside = true; }
    return h;
  }
}

/** Metres either way that a road is smoothed over in a place with land of its own, as tools/roadbed.mjs does with the map's, and how much more a spot on the floor of a cutting counts. */
const HALF = 24, PIN = 40, EDGE = 10, /** And metres of a cutting that the ends of a deck may leave open under a road that goes over it. */ AJAR = 3, /** And how much higher or lower the floor of a cutting beside a road may lie that this is still running out of. */ LEVEL = 0.6, /** And how far out of a cutting the end of a street may lie that goes on in it. */ SPLIT = 0.4;
/** Whether a road goes over a path in a cutting, and not down into it: more across than along it, and well above its floor. */
const across = ({ cut, s, y }: { cut: Cut; s: number; y: number }, [, , dx, dz]: readonly number[], road: number): boolean => {
  if (cut.plan.kind !== 'path' || road - y < 1) return false;
  const q = cut.deck.at(s); return Math.abs(q.dx * dx + q.dz * dz) < 0.75 * Math.hypot(dx, dz);
};
/**
 * Where a road runs through a place with finer land of its own (land.ts), it lies on that land, smoothed along it, and on the floor of any
 * cutting it runs into, but where a deck takes it over the cutting it lies as high as the deck, so that the land meets the bridge (STOPS). The map's profile is for the map's land. It changes from one to the other over the EDGE metres in which that land
 * meets the map's. It gives back which heights lie on such a floor. `y` is the profile every STEP metres, m long, `point(k)` where its k-th height is.
 */
function placed(y: Float32Array, m: number, point: (k: number) => readonly number[], half: number): Uint8Array | undefined {
  const raw = Float64Array.from(y), pin = new Uint8Array(m), aside = new Uint8Array(m), part = new Float32Array(m), /** Whose floor it lies on there. */ of: (Cut | undefined)[] = [];
  let first = -1, last = -1;
  // How high the deck is where one takes it all the way over a cutting, and as far as that deck goes on either side, where a bank falls away
  // under it. A road that also runs on the floor beside the deck goes under it.
  const deck = new Float32Array(m).fill(NaN), high = (k: number): number => { const [x, z, dx, dz] = point(k); return streetHeight(x, z, dx, dz) ?? NaN; }, dug = (k: number): boolean => { const [x, z] = point(k); return !!placeAt(x, z)?.floor(x, z); };
  for (let k = 0; k < m; k++) {
    if (!dug(k)) continue;
    const a = k; let on = 0, last = NaN; while (k < m && dug(k)) { const y = high(k); if (y === y) on++; deck[k++] = y; }
    // A side road may end out on a deck that runs another way: up there if a deck lies over every bit of it.
    if (!on && (a === 0 || k === m)) for (let i = a; i < k; i++) { const [x, z] = point(i), y = streetHeight(x, z, 1, 0) ?? streetHeight(x, z, 0, 1) ?? streetHeight(x, z, 1, 1) ?? streetHeight(x, z, 1, -1); if (y !== undefined) { deck[i] = y; on++; } }
    if (!on || k - a - on > AJAR) { deck.fill(NaN, a, k); continue; }
    for (let i = a; i < k; i++) if (deck[i] === deck[i]) last = deck[i]; else deck[i] = last;
    for (let i = k - 1; i >= a; i--) if (deck[i] === deck[i]) last = deck[i]; else deck[i] = last;
    for (let i = a - 1, y; i >= 0 && (y = high(i)) === y; i--) deck[i] = y;
    for (let i = k, y; i < m && (y = high(i)) === y; i++) deck[i] = y;
  }
  for (let k = 0; k < m; k++) {
    const [x, z] = point(k), place = placeAt(x, z); if (!place) continue;
    const over = deck[k], cut = Number.isNaN(over) ? place.floor(x, z) : undefined, f = !cut ? (over === over ? { y: over } : undefined) : across(cut, point(k), y[k]) ? undefined : cut;
    for (const { box: b } of SITES) part[k] = Math.max(part[k], Math.min(EDGE, x - b[0], b[2] - x, z - b[1], b[3] - z) / EDGE); // where two such places overlap, a road out of the one is still in the other (STOPS)
    if (f) { raw[k] = f.y; pin[k] = 1; part[k] = 1; if (cut) of[k] = cut.cut; } else raw[k] = cut ? y[k] : layered(x, z, y[k]);
    if (first < 0) first = k; last = k;
  }
  if (first < 0) return undefined;
  // A street that the map divides where the cutting ends begins a hand's breadth outside the floor, and is on it all the same.
  for (const [k, on] of [[0, 1], [m - 1, -1]]) {
    if (pin[k] || Number.isFinite(deck[k])) continue; const [x, z, dx, dz] = point(k), l = (Math.hypot(dx, dz) || 1) * on, e = placeAt(x, z)?.floor(x - (dx / l) * SPLIT, z - (dz / l) * SPLIT);
    if (e && Math.abs(e.y - y[k]) < LEVEL * 2 && !across(e, point(k), y[k])) { raw[k] = e.y; aside[k] = 1; part[k] = 1; of[k] = e.cut; }
  }
  // On its way out of a cutting at a slant it stays as high as the floor till all of its width is off that.
  for (const way of [1, -1]) for (let k = way > 0 ? 1 : m - 2; k >= 0 && k < m; k += way) {
    if (pin[k] || !(pin[k - way] || aside[k - way])) continue;
    const [x, z, dx, dz] = point(k), place = placeAt(x, z), l = Math.hypot(dx, dz) || 1; if (!place || place.floor(x, z)) continue;
    for (const o of [-half, half]) { const e = place.floor(x - (dz / l) * o, z + (dx / l) * o); if (e && (!of[k - way] || e.cut === of[k - way]) && Math.abs(e.y - raw[k]) < LEVEL && !across(e, point(k), y[k])) { raw[k] = e.y; aside[k] = 1; part[k] = 1; of[k] = e.cut; } }
  }
  const h = Math.round(HALF / STEP), from = Math.max(0, first - h), to = Math.min(m - 1, last + h), out = new Float64Array(m), weight = new Float64Array(m);
  for (let k = from; k <= to; k++) weight[k] = pin[k] || aside[k] ? PIN : 1;
  for (let round = 0; round < 3; round++) {
    for (let i = from; i <= to; i++) {
      let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, lo = Infinity, hi = -Infinity;
      for (let j = Math.max(from, i - h + 1); j <= Math.min(to, i + h - 1); j++) {
        const d = (j - i) * STEP, t = 1 - (Math.abs(d) / HALF) ** 3, v = t * t * t * weight[j];
        lo = Math.min(lo, raw[j]); hi = Math.max(hi, raw[j]); sw += v; sx += v * d; sy += v * raw[j]; sxx += v * d * d; sxy += v * d * raw[j];
      }
      const den = sw * sxx - sx * sx;
      out[i] = sw < 1e-3 ? raw[i] : Math.max(lo, Math.min(hi, den < sw * sw * 4 ? sy / sw : (sy * sxx - sx * sxy) / den));
    }
    // Kerbs, walls and cars count less the further they lie off the line, as in tools/roadbed.mjs.
    const r: number[] = []; for (let k = from; k <= to; k++) r.push(Math.abs(raw[k] - out[k])); r.sort((a, b) => a - b);
    const scale = Math.max(0.15, 6 * (r[Math.floor(r.length / 2)] ?? 0));
    for (let k = from; k <= to; k++) { const u = Math.abs(raw[k] - out[k]) / scale; weight[k] = pin[k] || aside[k] ? PIN : u < 1 ? (1 - u * u) ** 2 : 0; }
  }
  // Off the floor it goes on from the floor's very height, and comes to its own over RETURN metres: no step across the street where the cutting ends.
  const held = (k: number): boolean => !!(pin[k] || aside[k]), far = Math.round(RETURN / STEP), ease = new Float64Array(m);
  for (const way of [1, -1]) for (let k = way > 0 ? from : to, off = 0, on = far; k >= from && k <= to; k += way) { if (held(k)) { off = raw[k] - out[k]; on = 0; } else if (++on < far) ease[k] += off * (1 - smooth(on / far)); }
  for (let k = first; k <= last; k++) { const v = Math.min(1, part[k] * 2); y[k] = y[k] + ((held(k) ? raw[k] : out[k] + ease[k]) - y[k]) * v; }
  return pin.map((v, k) => (v && Number.isNaN(deck[k]) ? 1 : 0));
}

/** Metres a line along a road may stray from its curve, and how high a bank must be before its foot is a line of its own. */
const KINK = 0.15, TALL = 1, /** And so little along a wall of earth between two roads, which is hardly thicker than SHEER: a line that wanders across it leaves it with teeth. */ EXACT = 0.02;

/** A line x, z, x, z, … with the points that lie within `tolerance` of the line through their neighbours left out (Douglas–Peucker). */
function simplify(l: number[], tolerance: number): number[] {
  const n = l.length / 2; if (n < 3) return l;
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!, ax = l[a * 2], az = l[a * 2 + 1], dx = l[b * 2] - ax, dz = l[b * 2 + 1] - az, d = Math.hypot(dx, dz);
    let far = -1, most = tolerance;
    for (let i = a + 1; i < b; i++) { const e = d < 1e-9 ? Math.hypot(l[i * 2] - ax, l[i * 2 + 1] - az) : Math.abs((l[i * 2] - ax) * dz - (l[i * 2 + 1] - az) * dx) / d; if (e > most) { most = e; far = i; } }
    if (far >= 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  const out: number[] = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(l[i * 2], l[i * 2 + 1]);
  return out;
}

/** Whether the segment from (ax, az) to (bx, bz) touches the box x0, z0, x1, z1 (Liang–Barsky). */
function crosses(ax: number, az: number, bx: number, bz: number, x0: number, z0: number, x1: number, z1: number): boolean {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az, e = 1e-9;
  for (const [p, q] of [[-dx, ax - x0 + e], [dx, x1 - ax + e], [-dz, az - z0 + e], [dz, z1 - az + e]]) {
    if (Math.abs(p) < 1e-12) { if (q < 0) return false; continue; }
    const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}

let current: ((x: number, z: number) => Bed | undefined) | undefined;
/** The bed of the chunk a place is in, once pave() has been called (for street/laid.ts). */
export const bedAt = (x: number, z: number): Bed | undefined => current?.(x, z);

/** The beds of the chunks, made when first asked for. */
const beds = new WeakMap<readonly Road[], Bed>();
/** Those begun ahead (bedAhead), and what is left to do of them. */
const begun = new WeakMap<readonly Road[], { bed: Bed; rest: Pieces<void> }>();
let begin: ((list: readonly Road[]) => Bed) | undefined;
/** Works on the bed of a chunk before anybody asks for a height there, as long as `time` says there is some. Whether it is done. */
export function bedAhead(list: readonly Road[], time: () => boolean): boolean {
  if (beds.has(list)) return true; if (!begin) return false;
  let b = begun.get(list); if (!b) { const bed = begin(list); begun.set(list, b = { bed, rest: bed.lay(list) }); }
  while (time()) if (b.rest.next().done) { beds.set(list, b.bed); begun.delete(list); return true; }
  return false;
}
/** The rest of one begun, at once. */
function finished(list: readonly Road[]): Bed | undefined { const b = begun.get(list); if (!b) return undefined; atOnce(b.rest); begun.delete(list); return b.bed; }
let rails: Rails | undefined;
/** The roads of chunks further off than the world has any, for the walls that are built there before it comes (metro/structures.ts): their tops lie on the land with the roads in it. */
const further: ((key: string) => readonly Road[] | undefined)[] = [];
export function lend(roads: (key: string) => readonly Road[] | undefined): void { further.push(roads); }
let listed: ((key: string) => readonly Road[] | undefined) | undefined;
/** Makes the beds of some chunks, a little at a time, for who is about to ask for many heights there. */
export function* layAhead(keys: Iterable<string>): Pieces<void> {
  for (const k of keys) { const list = listed?.(k); if (!list || !begin) continue; for (let more = true; more;) { const until = performance.now() + 3; more = !bedAhead(list, () => performance.now() < until); yield; } }
}
/**
 * Lays the roads into the land that land.ts gives: `roads(key)` is the list of roads of a chunk, as long as it is loaded.
 * The main thread, the worker that makes the ground and the tests each call it once.
 */
/** The rails that pave() needs, worked out ahead of it with pauses for the page. */
export function* railsSoon(net: Pick<NetworkData, 'edges'>): Pieces<void> { if (rails) return; const own = new Rails(net, false); yield* own.lay(net); rails ??= own; }
export function pave(net: Pick<NetworkData, 'edges' | 'chunkSize'>, roads: (key: string) => readonly Road[] | undefined, platforms?: readonly Platform[]): (x: number, z: number) => Bed | undefined {
  rails ??= new Rails(net); const shelves = shelvesOf(net, platforms);
  let li = NaN, lj = NaN, lb: Bed | undefined; // the last asked for, as most asks come from the chunk before
  const find = (k: string): readonly Road[] | undefined => { let list = roads(k); for (let n = 0; !list && n < further.length; n++) list = further[n](k); return list; }; listed = find;
  const size = net.chunkSize, of = (x: number, z: number): Bed | undefined => {
    const i = Math.floor(x / size), j = Math.floor(z / size); if (i === li && j === lj && lb) return lb;
    const k = `${i}_${j}`; let list = find(k);
    // The very edge of the map is that of the square inside it.
    const a = x === i * size ? 1 : 0, c = z === j * size ? 1 : 0; if (!list && (a || c)) list = (a ? roads(`${i - 1}_${j}`) : undefined) ?? (c ? roads(`${i}_${j - 1}`) : undefined) ?? (a && c ? roads(`${i - 1}_${j - 1}`) : undefined);
    if (!list) return undefined;
    let b = beds.get(list); if (!b) beds.set(list, b = finished(list) ?? new Bed(list, rails, shelves));
    li = i; lj = j; lb = b;
    return b;
  };
  begin = (list) => new Bed(list, rails, shelves, false);
  paving((x, z, h) => of(x, z)?.height(x, z, h) ?? h);
  current = of;
  return of;
}
