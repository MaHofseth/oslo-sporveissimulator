/**
 * The shape of the earth over a tunnel that the land does not cover: a soft bank over the tube's lid that runs out into the land, both to its sides and where the land rises
 * over the tube again. Everywhere it is as high as the bank or as the land, whichever is higher, so that no edge of it stands up. Where a track, a platform, a street or a
 * house leaves no room for its foot, a low wall of concrete with a coping holds it. tracks.ts says where tunnels need it; mound.ts lays it into the ground. No graphics.
 */
import type { Mesher, RGB, Vec } from './mesh';
import { TURF } from './mound';
import type { Pose } from './wire';

/** A cross-section of a tube. Heights are metres over its rails, and sides to the right of its middle. */
export interface Across {
  p: Pose;
  /** How far the tube reaches to the left and right with its walls, and whether it ends there: else the next track's tube goes on. */
  left: { w: number; end: boolean }; right: { w: number; end: boolean };
  /** The top of its lid. */
  lid: number;
  /** Whether the land is cut away over the piece of tube that ends here. */
  cut: boolean;
  /** The land is never cut away under it, as over the streets' tunnels (mouths.ts): where that is the higher one the earth goes straight on into it. */
  whole?: boolean;
  /** Nothing is to be heaped on the piece that ends here: it lies whole under a street, or a house stands on it. */
  not: boolean;
  /** Whether a street runs over it. */
  street: boolean;
  /** How high earth may lie under the tracks that pass over. */
  under(o: number): number;
  /** How far past the tube there is room for earth on either side, and whether it is the earth on another tube that it meets there, which needs no wall. */
  room: [left: number, right: number]; against: [left: boolean, right: boolean];
}
export interface Land { /** As it is drawn. */ (p: Pose, o: number): number }

/** So high the earth lies over the middle of a lid, at least so high over its edges, and so high over the land where the two meet, for a soft foot. */
const CROWN = 0.55, THIN = 0.06, FOOT = 0.5;
/** How steep a bank is, as metres down for each metre out: where there is room, and where there is little; and how round its shoulder is. */
const SLOPE = 0.5, STEEP = 0.85, ROUND = 1.2;
/** Most metres a bank goes out. With less room than LEAST there is none, and the wall of the tube is what one sees. */
const FAR = 15, LEAST = 1;
/** So far past the tube the land is cut away, and so deep a foot goes under the land. */
const HOLE = 0.35, DEEP = 0.25;
/** Over so many cross-sections it runs out along the track. */
const OUT = 5;
/** A bank that ends less than this over the land needs no wall. A wall's coping over the earth behind it, how thick it is, and how deep it stands in the land. */
const LITTLE = 0.45, COPING = 0.12, THICK = 0.25, SUNK = 0.4;
/** Where the points of a bank lie, as parts of its way out; and on the lid, metres in from its edge. */
const PARTS = [0.1, 0.24, 0.42, 0.64, 1], /** Its foot moves no further out than this from one cross-section to the next, and where the land over a lid is as steep as a wall it goes up to that no steeper. */ SHIFT = 2, CLIMB = 2, INNER = [1.7, 0.5], /** And the one by the middle, a little beside it. */ MID = 0.1;

/** How far down a shoulder has come, `d` metres out from the edge of the lid. */
const fall = (d: number, s: number): number => (s / 2) * (d + Math.hypot(d, ROUND));
const at = (p: Pose, o: number, up: number): Vec => [p.x - p.dz * o, p.y + up, p.z + p.dx * o];

interface Side { /** Metres out and up, from the edge of the lid on. */ o: number[]; y: number[]; /** Whether a wall holds its foot. */ wall: boolean; foot: number }
export interface Row { c: Across; sides: [Side, Side]; mid: number }

/** The rows of points of the earth over a tube, one for each of its cross-sections, or nothing where no earth lies. */
export function rows(all: readonly Across[], land: Land): (Row | undefined)[] {
  const n = all.length, heaped = all.map((c, k) => k > 0 && c.cut && !c.not);
  // How far it is from each section to the next piece with earth on it, in sections: the earth runs out over those, unless a street or a house stands in the way.
  const off = all.map((_, k) => (heaped[k] || heaped[k + 1] ? 0 : Infinity));
  for (let k = 1; k < n; k++) if (!all[k].not && !all[k].street) off[k] = Math.min(off[k], off[k - 1] + 1);
  for (let k = n - 2; k >= 0; k--) if (!all[k + 1].not && !all[k].street) off[k] = Math.min(off[k], off[k + 1] + 1);
  // The room on each side changes gently along the track.
  const room = [0, 1].map((i) => { const r = all.map((c) => Math.min(FAR, c.room[i])); for (let k = 1; k < n; k++) r[k] = Math.min(r[k], r[k - 1] + 1.5); for (let k = n - 2; k >= 0; k--) r[k] = Math.min(r[k], r[k + 1] + 1.5); return r.map((v) => (v < LEAST ? 0 : v)); });
  const steep = [0, 1].map((i) => {
    const s = all.map((c, k) => { if (off[k] > OUT) return 0; const [side, way] = i ? [c.right, 1] : [c.left, -1]; if (!side.end || !room[i][k]) return SLOPE; let v = SLOPE; while (v < STEEP && reach(c, side.w, way, v, room[i][k], land, 0) > room[i][k]) v += 0.05; return v; });
    return s.map((v, k) => Math.max(v, ((s[k - 1] || v) + v + (s[k + 1] || v)) / 3));
  });
  // How far out its foot lies: changing gently too, as far as there is room.
  const far = [0, 1].map((i) => {
    const d = all.map((c, k) => { const [q, way] = i ? [c.right, 1] : [c.left, -1]; return off[k] > OUT || !q.end || !room[i][k] ? 0 : Math.min(room[i][k], reach(c, q.w, way, steep[i][k], room[i][k], land, off[k] * 0.35)); });
    for (let k = 1; k < n; k++) d[k] = Math.max(d[k], Math.min(room[i][k], d[k - 1] - SHIFT)); for (let k = n - 2; k >= 0; k--) d[k] = Math.max(d[k], Math.min(room[i][k], d[k + 1] - SHIFT)); return d;
  });
  const out = all.map((c, k): Row | undefined => {
    if (off[k] > OUT) return undefined; const less = off[k] * 0.35, lift = (o: number, y: number): number => over(c, o, y, land, !off[k] );
    const side = (i: 0 | 1): Side => {
      const [q, way] = i ? [c.right, 1] : [c.left, -1]; if (!q.end) { const y = lift(q.w * way, c.lid + CROWN - less), o = q.w * way; return { o: [...INNER, 0, ...PARTS].map(() => o), y: [...INNER, 0, ...PARTS].map(() => y), wall: false, foot: 0 }; }
      const s = steep[i][k], most = room[i][k], r = most ? reach(c, q.w, way, s, most, land, less) : 0, far_ = far[i][k], /** How much would stand up at its foot: a little is rounded off. */ stands = c.lid + CROWN - less - fall(far_, s) - land(c.p, (q.w + far_) * way), wall = (r > most || !most) && !c.street && !c.against[i] && stands > LITTLE;
      const o = [...INNER.map((v) => Math.max(0.2, q.w - v)), q.w, ...PARTS.map((v) => q.w + far_ * v)].map((v) => v * way);
      const y = o.map((v, j) => { const d = v * way - q.w, bank = c.lid + CROWN - less - fall(d, s); if (d <= HOLE) return lift(v, j <= INNER.length && !off[k] ? Math.max(bank, c.lid + THIN) : bank); const h = land(c.p, v), b = Math.min(bank, c.under(v)); return c.whole && b <= h ? b : b > h ? b + Math.max(0, FOOT - (b - h)) ** 2 / (4 * FOOT) : Math.max(b, h - DEEP); });
      // A street that crosses goes down evenly, as there is little room for it.
      if (c.street && far_) { const top = y[INNER.length], low = land(c.p, o[o.length - 1]) - 0.05; PARTS.forEach((v, j) => { const i = INNER.length + 1 + j; y[i] = Math.max(far_ * v <= HOLE ? land(c.p, o[i]) + 0.02 : -Infinity, top + (low - top) * v); }); }
      else if (!wall && far_ && !c.against[i]) y[y.length - 1] = Math.min(y[y.length - 1], land(c.p, o[o.length - 1]) - DEEP);
      return { o, y, wall: wall && !off[k], foot: land(c.p, (q.w + far_) * way) };
    };
    return { c, sides: [side(0), side(1)], mid: lift(MID, c.lid + CROWN - less) };
  });
  // Where the land that was cut away is as steep as a wall, the earth beside that is heaped up against it; and past the cut it dives under the land rather than follow it up.
  for (let turn = 0; turn < 3; turn++) for (let k = 0; k < n; k++) for (const i of [0, 1] as const) {
    const a = out[k], s = a?.sides[i]; if (!a || !s || off[k] || a.c.whole || !(i ? a.c.right : a.c.left).end) continue; const top = INNER.length, w = Math.abs(s.o[top]);
    const up = (j: number, by: number): void => { if (by > s.y[j]) s.y[j] = Math.max(s.y[j], Math.min(by, a.c.under(s.o[j]))); };
    for (const q of [out[k - 1], out[k + 1]]) if (q) { const d = Math.hypot(q.c.p.x - a.c.p.x, q.c.p.z - a.c.p.z) * CLIMB; for (let j = 0; j <= top; j++) up(j, q.sides[i].y[j] - d); a.mid = Math.max(a.mid, Math.min(q.mid - d, a.c.under(MID))); }
    let last = top; while (last + 1 < s.o.length && Math.abs(s.o[last + 1]) - w <= HOLE) last++; for (let j = last - 1; j >= 0; j--) up(j, s.y[j + 1] - Math.abs(s.o[j + 1] - s.o[j]) * CLIMB); for (let j = 1; j < s.o.length; j++) up(j, Math.abs(s.o[j]) - w <= HOLE || !s.wall ? s.y[j - 1] - Math.abs(s.o[j] - s.o[j - 1]) * CLIMB : -Infinity);
    for (let j = top + 1; j < s.o.length; j++) if (Math.abs(s.o[j]) - w > HOLE) s.y[j] = Math.min(s.y[j], s.y[j - 1] + Math.abs(s.o[j] - s.o[j - 1]) * CLIMB);
  }
  return out;
}
/** How high the earth lies over the lid: never under the land as it was, which is cut away there; and past the last piece that is cut away it goes down into the land. */
function over(c: Across, o: number, bank: number, land: Land, cut: boolean): number {
  const h = land(c.p, o), b = Math.min(bank, c.under(o)); if (c.whole) return b; if (!cut) return b > h ? b : Math.max(b, h - DEEP);
  return Math.max(b, h + 0.02, c.lid + THIN);
}
/** How far past the edge of the lid a bank meets the land. */
function reach(c: Across, w: number, way: number, s: number, most: number, land: Land, less: number): number {
  for (let d = 0.8; d <= most + 0.01; d += 0.4) if (c.lid + CROWN - less - fall(d, s) < land(c.p, (w + d) * way) - DEEP) return Math.min(d, most);
  return Infinity;
}

/** The points of a row from left to right. */
const line = ({ c, sides: [l, r], mid }: Row): Vec[] => [...l.o.map((o, i) => at(c.p, o, l.y[i])).reverse(), at(c.p, MID, mid), ...r.o.map((o, i) => at(c.p, o, r.y[i]))];

/** Draws the earth between rows, lit as one soft shape. */
export function drawEarth(out: Mesher, list: readonly (Row | undefined)[], holds: (k: number) => boolean): void {
  const pts = list.map((r) => r && line(r)), sum = pts.map((l) => l?.map((): [number, number, number] => [0, 0, 0])), faces: [number, number, number, number, number, number][] = [];
  for (let k = 1; k < pts.length; k++) {
    const A = pts[k - 1], B = pts[k]; if (!A || !B || !holds(k)) continue;
    for (let i = 1; i < A.length; i++) for (const t of [[k - 1, i - 1, k - 1, i, k, i], [k - 1, i - 1, k, i, k, i - 1]] as const) {
      const [a, b, c] = [pts[t[0]]![t[1]], pts[t[2]]![t[3]], pts[t[4]]![t[5]]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (m[1] < 0.004) continue; // no wider than a hand: where two points of a row are one
      faces.push([...t]); for (const [r, q] of [[t[0], t[1]], [t[2], t[3]], [t[4], t[5]]]) for (let x = 0; x < 3; x++) sum[r]![q][x] += m[x];
    }
  }
  const known = new Map<number, number>(), put = (r: number, q: number): number => { const id = r * 100 + q; let v = known.get(id); if (v === undefined) { const [x, y, z] = sum[r]![q], l = Math.hypot(x, y, z) || 1; known.set(id, v = out.vertex(...pts[r]![q], x / l, y / l, z / l, TURF)); } return v; };
  for (const [a, b, c, d, e, f] of faces) out.idx.three(put(a, b), put(c, d), put(e, f));
}

/** Draws the walls that hold it, of the pieces asked for; and where the tube opens into the daylight a wing on either side, which goes down with the earth behind it. */
export function drawWalls(out: Mesher, list: readonly (Row | undefined)[], holds: (k: number) => boolean, mouths: readonly number[], first: number, land: Land, c: RGB): void {
  for (let k = 1; k < list.length; k++) {
    const a = list[k - 1], b = list[k]; if (!a || !b || !holds(k)) continue;
    for (const i of [0, 1] as const) {
      const s = a.sides[i], t = b.sides[i], way = i ? 1 : -1, sa = i ? a.c.right : a.c.left, sb = i ? b.c.right : b.c.left; if ((!s.wall && !t.wall) || !sa.end || !sb.end) continue;
      // Where only one end of a piece has a wall it goes down into the land at the other, as far out from the tube.
      const oa = s.wall ? s.o.at(-1)! : way * sa.w + t.o.at(-1)! - way * sb.w, ob = t.wall ? t.o.at(-1)! : way * sb.w + s.o.at(-1)! - way * sa.w;
      const ends = (r: Row, q: Side, o: number): [Vec, Vec, Vec] => { const h = land(r.c.p, o), top = q.wall ? q.y.at(-1)! + COPING : h - 0.05; return [at(r.c.p, o, Math.min(q.wall ? q.foot : h, r.c.lid) - SUNK), at(r.c.p, o, top), at(r.c.p, o - way * THICK, top)]; };
      const [P0, P1, p1] = ends(a, s, oa), [Q0, Q1, q1] = ends(b, t, ob), P = [P0, P1], Q = [Q0, Q1], p = [P0, p1], q = [Q0, q1];
      if (way > 0) { out.quad(P[0], Q[0], Q[1], P[1], c); out.quad(P[1], Q[1], q[1], p[1], c); out.quad(q[1], [q[1][0], q[1][1] - 0.3, q[1][2]], [p[1][0], p[1][1] - 0.3, p[1][2]], p[1], c); }
      else { out.quad(Q[0], P[0], P[1], Q[1], c); out.quad(Q[1], P[1], p[1], q[1], c); out.quad(p[1], [p[1][0], p[1][1] - 0.3, p[1][2]], [q[1][0], q[1][1] - 0.3, q[1][2]], q[1], c); }
    }
  }
  // Just inside the front of the portal, which stands in the same plane.
  for (const k of mouths) for (const i of [0, 1] as const) {
    const r = list[k], way = i ? 1 : -1, inn = k + first ? -1 : 1, q = r?.sides[i]; if (!r || !q || !(i ? r.c.right : r.c.left).end) continue;
    const from = INNER.length, p = (j: number, by: number, up: number): Vec => { const [x, y, z] = at(r.c.p, q.o[j], up); return [x + r.c.p.dx * by * inn, y, z + r.c.p.dz * by * inn]; }, top = (j: number): number => q.y[j] + (j === q.o.length - 1 && !q.wall ? 0 : COPING), foot = (j: number): number => Math.min(land(r.c.p, q.o[j]), q.y[j]) - SUNK;
    for (let j = from + 1; j < q.o.length; j++) {
      if (Math.abs(q.o[j] - q.o[j - 1]) < 0.01) continue; const [u, v] = way * inn > 0 ? [j - 1, j] : [j, j - 1], near = 0.06, back = near + THICK;
      out.quad(p(u, near, foot(u)), p(v, near, foot(v)), p(v, near, top(v)), p(u, near, top(u)), c); out.quad(p(v, back, foot(v)), p(u, back, foot(u)), p(u, back, top(u)), p(v, back, top(v)), c); out.quad(p(u, near, top(u)), p(v, near, top(v)), p(v, back, top(v)), p(u, back, top(u)), c);
    }
  }
}
