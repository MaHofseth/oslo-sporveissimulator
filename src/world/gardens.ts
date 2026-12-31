import type { ChunkData } from '../map';
import { PIECE, type Piece } from './houses/streetfront';
import { What } from './knock/table';
import type { Notes } from './knock/things';
import { Mesher, rgb, type Part, type RGB, type Vec } from './mesh';
import { CLEAR } from './planting';

/** What stands round a place, asked of the map as it is now: streets may get another width, and the hedges then move. */
export interface Round { houses?: ChunkData['buildings']; height(x: number, z: number): number; /** Street or sidewalk. */ street(x: number, z: number): boolean; house(x: number, z: number): boolean; rails(x: number, z: number): number; platform(x: number, z: number): number }

const GREEN = ['#4d6a35', '#56733c', '#45602f', '#5f7a41', '#4a6638'], PLAIN = 3, ROOF = 4, STEP = 2.5, HALF = 0.45, MOVE = 4, DROP = 1.3, RAILS = 1.5, /** How far a hedge leans to one side at most. */ LEAN = 0.06;
/** A garden wall stands right behind the sidewalk, in front of the land it holds back: how far its middle keeps from that, and how finely the place is looked for. */
const WALLS = 0.25, FINE = 0.1;
/** Metres: no fence stands this close to a garden wall that hides it, as the wires would come out through the stone; and how much higher than the wall one may be that still does. */
const BEHIND = 1.2, OVER = 0.4;
/** What stands in place of a row of windows on a hedge's sides, so that materials.ts gives them leaves. */
export const HEDGE = -50;
const LEAFY = [0, HEDGE, 0, HEDGE] as const;
const hash = (a: number, b: number): number => { const v = Math.sin(a * 41.7 + b * 93.1) * 43758.5453; return v - Math.floor(v); };

/** The places along a hedge, moved away from the tracks until they are clear of street, sidewalk and platform. There is an opening where that takes too far, as at a side street. One set by hand, half `w` wide, stays where it is, open where something is in its way. */
export function placed(p: readonly number[], at: Round, w?: number, k?: number): ([number, number] | undefined)[] {
  const out: ([number, number] | undefined)[] = [];
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / STEP)); if (l < 0.1) continue;
    const s = at.rails(p[i] - (dz / l) * 2, p[i + 1] + (dx / l) * 2) > at.rails(p[i] + (dz / l) * 2, p[i + 1] - (dx / l) * 2) ? 1 : -1, ox = (-dz / l) * s, oz = (dx / l) * s;
    for (let q = i > 2 ? 1 : 0; q <= n; q++) {
      const x = p[i - 2] + (dx * q) / n, z = p[i - 1] + (dz * q) / n; let spot: [number, number] | undefined;
      if (w) { out.push(at.street(x, z) || at.house(x, z) || at.rails(x, z) < RAILS + w || at.platform(x, z) < 0.3 + w ? undefined : [x, z]); continue; }
      for (let o = 0; o <= MOVE && !spot; o += k === 1 ? FINE : 0.5) {
        const u = x + ox * o, v = z + oz * o;
        if (![0, k === 1 ? -WALLS : -HALF - 0.15].some((b) => at.street(u + ox * b, v + oz * b)) && !at.house(u, v) && at.rails(u, v) > 2.4 && at.platform(u, v) > 0.9) spot = [u, v];
      }
      out.push(spot);
    }
  }
  return out;
}

type Spot = [number, number] | undefined;

/** Cut the placed line, including crossings between samples. The leaves can reach 69 cm from it. */
function openings(spots: Spot[], fronts: Piece[]): void {
  let left = Infinity, right = -Infinity, near = Infinity, far = -Infinity;
  for (const a of spots) if (a) {
    left = Math.min(left, a[0]); right = Math.max(right, a[0]);
    near = Math.min(near, a[1]); far = Math.max(far, a[1]);
  }
  for (const [kind, x, z, bx, bz] of fronts) {
    if (Math.max(x, bx) < left - 7 || Math.min(x, bx) > right + 7 || Math.max(z, bz) < near - 7 || Math.min(z, bz) > far + 7) continue;
    const l = Math.hypot(bx - x, bz - z); if (l < 0.8) continue;
    const ux = (bx - x) / l, uz = (bz - z) / l, shop = kind === PIECE.shop;
    const end = shop ? 0 : 0.5, depth = shop ? 2.5 : 6;
    for (let i = spots.length - 1; i > 0; i--) {
      const a = spots[i - 1], b = spots[i]; if (!a || !b) continue;
      const dx = b[0] - a[0], dz = b[1] - a[1], along = dx * ux + dz * uz, out = dx * uz - dz * ux;
      // The cut ends are square to the hedge. Allow for their width across an oblique path.
      const pad = end + 0.7 * Math.abs(out) / (Math.hypot(dx, dz) || 1);
      let lo = 0, hi = 1;
      const clip = (start: number, change: number, min: number, max: number) => {
        if (!change) return start >= min && start <= max;
        const p = (min - start) / change, q = (max - start) / change;
        lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q));
        return lo < hi;
      };
      if (!clip((a[0] - x) * ux + (a[1] - z) * uz, along, -pad, l + pad) ||
          !clip((a[0] - x) * uz - (a[1] - z) * ux, out, -0.7, depth + 0.7)) continue;
      const at = (t: number): Spot => [a[0] + dx * t, a[1] + dz * t];
      const cut: Spot[] = [undefined];
      if (lo > 0.01) cut.unshift(at(lo));
      if (hi < 0.99) cut.push(at(hi));
      spots.splice(i, 0, ...cut);
    }
  }
}

/** Leaves out what of a fence stands close to a wall. */
function behind(spots: Spot[], walls: readonly { spots: Spot[] }[]): void {
  for (const { spots: w } of walls) for (let i = 1; i < w.length; i++) {
    const a = w[i - 1], b = w[i]; if (!a || !b) continue; const ux = b[0] - a[0], uz = b[1] - a[1], l = ux * ux + uz * uz || 1;
    spots.forEach((s, k) => { if (!s || Math.abs(s[0] - a[0]) > 5 || Math.abs(s[1] - a[1]) > 5) return; const t = Math.max(0, Math.min(1, ((s[0] - a[0]) * ux + (s[1] - a[1]) * uz) / l)); if (Math.hypot(a[0] + ux * t - s[0], a[1] + uz * t - s[1]) < BEHIND) spots[k] = undefined; });
  }
}

/** Both feet and both upper edges of one end of a piece, and a hedge's shoulders, below its top. */
type Cut = { l: Vec; r: Vec; tl: Vec; tr: Vec; sl?: Vec; sr?: Vec };
/** What a fence looks like by default: a wall, pickets with gaps between them, boards, wire mesh. The last is dark, or one does not see it before grass in the sun. */
const EDGE = { 1: '#96918a', 2: '#e9e7e1', 3: '#6b4a39', 4: '#1f2523' } as const;
/** A wall as high as this shuts off a yard in the town, as at Prindsen in Storgata: plaster like that of the houses beside it, under a coping that stands out a little. */
const HIGH = 2, PLASTER = '#e2d2a4', COPING = '#8f8a82', CAP = 0.14, OUT = 0.07;
/** The hedges of one chunk: as walls of leaves, a little uneven and round at the top, which nobody gets through. Walls and fences (`k`) are straight. Only what lies within the chunk, as its neighbour draws the rest. */
export function hedges(list: readonly { p: number[]; h: number; w?: number; k?: 1 | 2 | 3 | 4; c?: string }[], x0: number, z0: number, size: number, at: Round, notes?: Notes): Part | undefined {
  const out = new Mesher(x0, z0, true), own = (x: number, z: number): boolean => x >= x0 && z >= z0 && x < x0 + size && z < z0 + size;
  const fronts: Piece[] = [];
  for (const house of at.houses ?? []) for (const s of house.s ?? []) {
    if (Math.max(s[1], s[3]) >= x0 - 15 && Math.min(s[1], s[3]) <= x0 + size + 15 &&
        Math.max(s[2], s[4]) >= z0 - 15 && Math.min(s[2], s[4]) <= z0 + size + 15) fronts.push(s);
  }
  const walls: { h: number; spots: Spot[] }[] = list.some((l) => l.k && l.k !== 1) ? list.flatMap((l) => (l.k === 1 ? [{ h: l.h, spots: placed(l.p, at, l.w, 1) }] : [])) : [];
  for (const { p, h, w: half, k, c: css } of list) {
    const spots = placed(p, at, half, k);
    if (k && k !== 1) behind(spots, walls.filter((w) => h < w.h + OVER));
    if (!half && !k && fronts.length) openings(spots, fronts);
    // A bush or two left over between openings would look like a block somebody forgot there.
    if (!k) for (let i = 0, from = 0; i <= spots.length; i++) if (!spots[i]) { if (i - from < Math.min(4, spots.length)) spots.fill(undefined, from, i); from = i + 1; }
    const high = k === 1 && h >= HIGH, tone = css ?? (high ? PLASTER : k ? EDGE[k] : GREEN[Math.floor(hash(p[0], p[1]) * GREEN.length)]), thick = k ? (k === 1 ? 0.17 : 0.035) : half ?? HALF, rough = k ? 0 : 1, sides = k ? PLAIN : ROOF; // leaves hold the snow on their sides too, as trees do
    const cut = (i: number): Cut | undefined => {
      const a = spots[i]; if (!a) return undefined;
      const b = spots[i + 1] ?? a, c = spots[i - 1] ?? a, ux = b[0] - c[0], uz = b[1] - c[1], l = Math.hypot(ux, uz) || 1, nx = -uz / l, nz = ux / l, grown = thick + hash(a[0], a[1]) * Math.min(0.18, thick * 0.4) * rough, w = k || half ? grown : Math.min(grown, at.rails(a[0], a[1]) - CLEAR - LEAN), y = at.height(a[0], a[1]), t = y + h + (hash(a[1], a[0]) - 0.5) * 0.22 * rough;
      const off = (o: number, up: number): Vec => [a[0] + nx * o, up, a[1] + nz * o];
      if (k) return { l: off(-w, y - 0.5), r: off(w, y - 0.5), tl: off(-w, t), tr: off(w, t) };
      const lean = (hash(a[0] * 1.3, a[1]) - 0.5) * 2 * LEAN, s = t - Math.min(0.3, h * 0.24); // it is clipped by hand
      return { l: off(-w * 0.94, y - 0.5), r: off(w * 0.94, y - 0.5), sl: off(lean - w, s), sr: off(lean + w, s), tl: off(lean - w * 0.55, t), tr: off(lean + w * 0.55, t) };
    };
    const piece = (a: Cut, b: Cut, c: RGB, top: RGB, first: boolean, last: boolean): void => {
      if (k === 2) { pickets(out, a, b, h, c, first, last); return; }
      if (k === 4) { mesh(out, a, b, h, c, last); return; }
      if (a.sl && a.sr && b.sl && b.sr) {
        const turn = c.map((v, i) => (v + top[i]) / 2) as unknown as RGB; // the shoulders
        // Keep the first three quads in step: ENDS and UNDER in knock.ts use their corner numbers.
        out.quad(b.l, a.l, a.sl, b.sl, c, ROOF, LEAFY); out.quad(a.r, b.r, b.sr, a.sr, c, ROOF, LEAFY); out.quad(b.tl, a.tl, a.tr, b.tr, top, ROOF, LEAFY);
        out.quad(b.sl, a.sl, a.tl, b.tl, turn, ROOF, LEAFY); out.quad(a.sr, b.sr, b.tr, a.tr, turn, ROOF, LEAFY);
        const end = (q: Cut, way: boolean): void => { const [l, r, sl, sr, tl, tr] = way ? [q.r, q.l, q.sr!, q.sl!, q.tr, q.tl] : [q.l, q.r, q.sl!, q.sr!, q.tl, q.tr]; out.quad(l, r, sr, sl, c, ROOF, LEAFY); out.quad(sl, sr, tr, tl, turn, ROOF, LEAFY); };
        if (first) end(a, false);
        if (last) end(b, true);
        return;
      }
      out.quad(b.l, a.l, a.tl, b.tl, c, sides); out.quad(a.r, b.r, b.tr, a.tr, c, sides); out.quad(b.tl, a.tl, a.tr, b.tr, top, ROOF);
      if (high) { coping(out, a, b, first, last); }
      if (first) out.quad(a.l, a.r, a.tr, a.tl, c, sides);
      if (last) out.quad(b.r, b.l, b.tl, b.tr, c, sides);
    };
    let last: Cut | undefined, at0 = -1; // the end of the piece before, which is where this one begins
    for (let i = 1; i < spots.length; i++) {
      const m = spots[i], f = spots[i - 1]; if (!m || !f || !own(m[0], m[1])) continue;
      const a = (at0 === i - 1 ? last : cut(i - 1))!, b = cut(i)!; last = b; at0 = i;
      const c = rgb(tone, k ? 1 : 1.12 + hash(m[0] * 3, m[1]) * 0.3), top = rgb(tone, k === 1 ? 1.1 : k ? 1 : 1.4);
      const ex = (m[0] - f[0]) / 2, ez = (m[1] - f[1]) / 2, x = f[0] + ex, z = f[1] + ez, y = at.height(x, z), done = notes && k !== 1 && !(k && brink(at, x, z, ex, ez, y)) ? notes.begin(out) : undefined;
      piece(a, b, c, top, !spots[i - 2], !spots[i + 1]); done?.(k ? What.fence : What.hedge, x, y, z, h, ex, ez);
    }
  }
  return out.part();
}

/** Whether the land falls away on either side of a fence, as at a quay or over a road: that one is put up to hold. */
function brink(at: Round, x: number, z: number, ex: number, ez: number, y: number): boolean { const l = Math.hypot(ex, ez) || 1; return [-2, -1, 1, 2].some((o) => at.height(x - (ez / l) * o, z + (ex / l) * o) < y - DROP); }
/** What lies on top of a high wall: a slab a little wider than it. */
function coping(out: Mesher, a: Cut, b: Cut, first: boolean, last: boolean): void {
  const c = rgb(COPING), wide = ({ tl, tr }: Cut): [Vec, Vec] => { const l = Math.hypot(tr[0] - tl[0], tr[2] - tl[2]) || 1, x = ((tr[0] - tl[0]) / l) * OUT, z = ((tr[2] - tl[2]) / l) * OUT; return [[tl[0] - x, tl[1], tl[2] - z], [tr[0] + x, tr[1], tr[2] + z]]; }, up = (v: Vec): Vec => [v[0], v[1] + CAP, v[2]];
  const [al, ar] = wide(a), [bl, br] = wide(b);
  out.quad(bl, al, up(al), up(bl), c, PLAIN); out.quad(ar, br, up(br), up(ar), c, PLAIN); out.quad(up(bl), up(al), up(ar), up(br), c, ROOF); out.quad(al, bl, br, ar, c, PLAIN);
  if (first) out.quad(al, ar, up(ar), up(al), c, PLAIN);
  if (last) out.quad(br, bl, up(bl), up(br), c, PLAIN);
}
/** Two rails with upright boards before them, seen from both sides. */
function pickets(out: Mesher, a: Cut, b: Cut, h: number, c: RGB, first: boolean, last: boolean): void {
  const at = (t: number, right: boolean, up: number): Vec => { const p = right ? a.r : a.l, q = right ? b.r : b.l; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + 0.5 + up, p[2] + (q[2] - p[2]) * t]; };
  const strip = (t0: number, t1: number, y0: number, y1: number): void => { for (const s of [true, false]) { const [p, q] = s ? [t1, t0] : [t0, t1]; out.quad(at(p, s, y0), at(q, s, y0), at(q, s, y1), at(p, s, y1), c, PLAIN); } };
  strip(0, 1, h * 0.22, h * 0.3); strip(0, 1, h * 0.74, h * 0.82);
  const n = Math.max(2, Math.round(Math.hypot(b.l[0] - a.l[0], b.l[2] - a.l[2]) / 0.28));
  for (let i = 0; i < n; i++) {
    const start = first && !i ? 0 : last && i === n - 1 ? n - 0.42 : i + 0.2;
    strip(start / n, (start + 0.42) / n, 0, h);
  }
}
/** Wire mesh as it looks from a train: a post every piece, a rail on top, one below and two wires between, and through it one sees the land. */
function mesh(out: Mesher, a: Cut, b: Cut, h: number, c: RGB, last: boolean): void {
  const at = (t: number, up: number): Vec => [a.l[0] + (b.l[0] - a.l[0]) * t, a.l[1] + (b.l[1] - a.l[1]) * t + 0.5 + up, a.l[2] + (b.l[2] - a.l[2]) * t], l = Math.hypot(b.l[0] - a.l[0], b.l[2] - a.l[2]) || 1;
  const strip = (t0: number, t1: number, y0: number, y1: number): void => { const p = [at(t0, y0), at(t1, y0), at(t1, y1), at(t0, y1)]; out.quad(p[0], p[1], p[2], p[3], c, PLAIN); out.quad(p[1], p[0], p[3], p[2], c, PLAIN); };
  const post = Math.min(0.075 / l, 0.5);
  strip(0, post, -0.3, h);
  if (last) strip(1 - post, 1, -0.3, h);
  for (const [y, w] of [[0.08, 0.03], [h * 0.36, 0.024], [h * 0.68, 0.024], [h - 0.055, 0.055]]) strip(0, 1, y, y + w);
}
