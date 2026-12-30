/**
 * What the two older trams are put together from: sides with their windows and doors, a nose, bellows, door leaves, bogies and
 * seats. Sizes and colours come from sl79/model.ts and sl95/model.ts. As with the SL18, every section ends up as one mesh for
 * each material, and those materials are the SL18's own, so an older tram costs no more to draw.
 */
import * as THREE from 'three';
import type { Pieces } from '../../breath';
import type { Built, Model } from '../kinds';
import { lightRoom, type Saloon } from '../roomlight';
import { roomParts } from '../roommap';
import { Mesher, at, cell, loft, woven } from '../mesh';
import { coupledAfter, opens, SEAT_DEPTH, type Plan, type Seat } from '../plan';
import type { DeskPlan } from './desk';
import { inCab } from './shell';
import { panes } from '../panes';
import { sl18 } from '../sl18';
import type { Nose, Row } from './nose';

export interface Parts { paint: Mesher; glass: Mesher; lit: Mesher; signs: Mesher }
export const parts = (): Parts => ({ paint: new Mesher(), glass: new Mesher(), lit: new Mesher(true), signs: new Mesher() });
/** 'glass', 'hole' for nothing at all, or a colour. */
export type Skin = string;

/** The same rows with some more heights among them, so that a colour can change there. */
export function refine(rows: readonly Row[], ...ys: number[]): Row[] {
  const at = (y: number): Row => { let i = 1; while (i < rows.length - 1 && rows[i][0] < y) i++; const a = rows[i - 1], b = rows[i], t = (y - a[0]) / (b[0] - a[0]); return [y, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  return [...rows, ...ys.filter((y) => !rows.some((r) => Math.abs(r[0] - y) < 1e-3)).map(at)].sort((a, b) => a[0] - b[0]);
}
export const widthAt = (rows: readonly Row[], y: number): number => refine(rows, y).find((r) => Math.abs(r[0] - y) < 1e-3)![1];

export interface Wall {
  rows: readonly Row[]; half: number; z: (d: number) => number; from: number; to: number;
  /** Where colours change along the side, besides every half metre. */
  marks: (side: number) => number[];
  colour: (side: number, d: number, y: number) => Skin;
  /** The inside, from the floor to the ceiling. */
  lining: (d: number, y: number) => string | undefined;
  /** Ends that close towards bellows, and their colour if not black. */
  caps: number[]; collar?: string;
  /** Up to this height every column is kept, for a skirt that is bent afterwards. */
  bent?: number;
}
/** The parallel sides between two distances, outside and in. */
export function wall(p: Parts, { rows, half, z, from, to, marks, colour, lining, caps, collar = '#1b1e20', bent = 0 }: Wall): void {
  for (const side of [1, -1]) {
    const ds = [...new Set([from, to, ...marks(side)])].filter((d) => d >= from && d <= to).sort((a, b) => (a - b) * side);
    const grid = rows.map(([y, w]) => ds.map((d) => new THREE.Vector3(side * w * half, y, z(d))));
    const mid = (i: number, j: number) => [(ds[j] + ds[j + 1]) / 2, (rows[i][0] + rows[i + 1][0]) / 2] as const;
    skinned(p, grid, (i, j) => colour(side, ...mid(i, j)), (i, j) => lining(...mid(i, j)), (i) => rows[i][0] < bent);
    for (const d of caps) {
      const front = d === from, n = new THREE.Vector3(0, 0, front ? -1 : 1), v = (i: number, k: number) => new THREE.Vector3(side * rows[i][1] * half * k, 1.7 + (rows[i][0] - 1.7) * k, z(d));
      for (let i = 0; i < rows.length - 1; i++) {
        const ring = [v(i, 1), v(i, 0.86), v(i + 1, 0.86), v(i, 1), v(i + 1, 0.86), v(i + 1, 1)];
        if (side * n.z > 0) ring.reverse();
        for (const q of ring) p.paint.vertex(q, n, collar);
      }
    }
  }
}

/**
 * Draws a skin with as few triangles as its shape and its colours allow. Along each line of the grid only those corners are kept
 * where a colour changes or the line bends, and a line goes altogether where nothing happens at it. The strips on both sides of a
 * line use the same corners of it, so no cracks show. `whole` lines keep all of theirs, for what is bent afterwards.
 */
function skinned(p: Parts, grid: THREE.Vector3[][], colour: (i: number, j: number) => Skin, lining: (i: number, j: number) => string | undefined, whole: (i: number) => boolean): void {
  const high = grid.length - 1, end = grid[0].length - 1, skins = Array.from({ length: high }, (_, i) => Array.from({ length: end }, (_, j) => colour(i, j))), v = new THREE.Vector3(), chord = new THREE.Vector3();
  let normals: THREE.Vector3[][] = [];
  loft(grid, (i, j, ns) => {
    normals = ns; const c = skins[i][j], inner = c === 'hole' || c === 'glass' ? undefined : lining(i, j);
    if (c === 'glass') cell(p.glass, grid, ns, i, j, '#fff');
    if (inner) cell(p.lit, grid, ns, i, j, inner, 0.04);
  });
  /** Whether the corner at `b` lies on the way from `a` to `c`, and faces as they do. */
  const straight = ([a, na]: Corner, [b, nb]: Corner, [c, nc]: Corner): boolean => {
    const l = chord.copy(c).sub(a).lengthSq(), t = l ? v.copy(b).sub(a).dot(chord) / l : 0;
    return v.copy(a).addScaledVector(chord, t).distanceTo(b) < 1e-3 && v.copy(na).lerp(nc, t).normalize().dot(nb) > 0.9994;
  };
  const at = (i: number, j: number): Corner => [grid[i][j], normals[i][j]];
  const lines = Array.from({ length: high + 1 }, (_, i) => i).reduce<number[]>((kept, i) => {
    const a = kept.at(-1);
    if (a === undefined || i === high || whole(i) || grid[i + 1][0].y - grid[a][0].y > 0.4 || skins[i].some((c, j) => c !== skins[i - 1][j] || c === 'glass') || grid[i].some((_, j) => !straight(at(a, j), at(i, j), at(i + 1, j)))) kept.push(i);
    return kept;
  }, []);
  const keep = lines.map((i) => {
    const beside = [i - 1, i].filter((r) => r >= 0 && r < high).map((r) => skins[r]), out = [0];
    for (let j = 1; j <= end; j++) {
      const must = j === end || whole(i) || beside.some((r) => r[j - 1] !== r[j] || r[j] === 'glass');
      let bends = false; const a = out.at(-1)!;
      if (!must) for (let k = a + 1; k <= j && !bends; k++) bends = !straight(at(i, a), at(i, k), at(i, j + 1));
      if (must || bends) out.push(j);
    }
    return out;
  });
  for (let n = 1; n < lines.length; n++) {
    const low = lines[n - 1], up = lines[n], row = skins[low];
    for (let a = 0, b = 1; a < end; a = b, b++) {
      while (b < end && row[b] === row[a]) b++;
      const hex = row[a]; if (hex === 'glass' || hex === 'hole') continue;
      const [below, above] = [keep[n - 1], keep[n]].map((q) => q.filter((j) => j >= a && j <= b)), put = (i: number, j: number) => p.paint.vertex(grid[i][j], normals[i][j], hex);
      for (let k = 0, l = 0; k < below.length - 1 || l < above.length - 1;) {
        put(low, below[k]); put(up, above[l]);
        if (l < above.length - 1 && (k === below.length - 1 || above[l + 1] <= below[k + 1])) put(up, above[++l]); else put(low, below[++k]);
      }
    }
  }
}
type Corner = readonly [THREE.Vector3, THREE.Vector3];

/** The skin of an end. `on` takes the nose's own frame, with z as metres back from it, to that of the section. */
export function face(p: Parts, nose: Nose, on: THREE.Matrix4, columns: readonly number[], colour: (s: number, y: number) => Skin, lining?: (s: number, y: number) => string | undefined, bent = 0): void {
  const ss = [...new Set(columns)].sort((a, b) => a - b), { rows } = nose;
  const grid = rows.map(([y]) => ss.map((s) => nose.skin(s, y).applyMatrix4(on)));
  const mid = (i: number, j: number) => [(ss[j] + ss[j + 1]) / 2, (rows[i][0] + rows[i + 1][0]) / 2] as const;
  skinned(p, grid, (i, j) => colour(...mid(i, j)), (i, j) => lining?.(...mid(i, j)), (i) => rows[i][0] < bent);
}
/** A textured patch on an end, so far out from its skin. */
export function decal(to: Mesher, nose: Nose, on: THREE.Matrix4, [s0, s1]: readonly [number, number], [y0, y1]: readonly [number, number], uv: readonly number[], out = 0.008): void {
  const n = 8, grid = [y0, (y0 + y1) / 2, y1].map((y) => Array.from({ length: n + 1 }, (_, j) => nose.skin(s0 + ((s1 - s0) * j) / n, y, out).applyMatrix4(on)));
  loft(grid, (i, j, normals) => {
    for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]])
      to.vertex(grid[a][b], normals[a][b], '#fff', uv[2] - (b / n) * (uv[2] - uv[0]), uv[1] + (a / 2) * (uv[3] - uv[1])); // read by somebody in front, who has its right to their left
  });
}
/** Something lying on an end: a box in the frame of the skin there. */
export const stick = (to: Mesher, nose: Nose, on: THREE.Matrix4, s: number, y: number, [w, h, deep]: readonly [number, number, number], hex: string, out = 0): void => void to.add(new THREE.BoxGeometry(w, h, deep), hex, on.clone().multiply(nose.frame(s, y, out)));
export const dot = (to: Mesher, nose: Nose, on: THREE.Matrix4, s: number, y: number, r: number, hex: string, out = 0.02, sides = 16): void => void to.add(new THREE.CircleGeometry(r, sides), hex, on.clone().multiply(nose.frame(s, y, out)));

/** Something round, `m`'s y its axis: rings of [radius, how far along, colour of what follows], each band flat with crisp edges, and smooth all round. */
export function spun(to: Mesher, m: THREE.Matrix4, rings: readonly (readonly [r: number, y: number, hex?: string])[], sides = 12): void {
  const turn = Array.from({ length: sides + 1 }, (_, k) => [Math.cos((2 * Math.PI * k) / sides), Math.sin((2 * Math.PI * k) / sides)] as const), hand = m.determinant() < 0;
  let hex = '#fff';
  for (let i = 1; i < rings.length; i++) {
    const [r0, y0, c] = rings[i - 1], [r1, y1] = rings[i], l = Math.hypot(r1 - r0, y1 - y0) || 1, out = (y1 - y0) / l, up = (r0 - r1) / l; hex = c ?? hex;
    const v = (k: number, end: number) => { const [a, b] = turn[k], r = end ? r1 : r0; to.vertex(new THREE.Vector3(a * r, end ? y1 : y0, b * r).applyMatrix4(m), new THREE.Vector3(a * out, up, b * out).transformDirection(m), hex); };
    for (let k = 0; k < sides; k++) {
      const [a, b] = hand ? [k + 1, k] : [k, k + 1];
      if (r0 > 1e-6) { v(a, 0); v(a, 1); v(b, 0); }
      if (r1 > 1e-6) { v(b, 0); v(a, 1); v(b, 1); }
    }
  }
}
/** A plate with round corners in the frame `m`, its face at z = 0 and its edge going `deep` back; `soft` is how wide its edge is turned over. */
export function plaque(to: Mesher, m: THREE.Matrix4, w: number, h: number, r: number, deep: number, hex: string, soft = 0, steps = 3): void {
  const ring = (by: number, z: number) => ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).flatMap(([sx, sy], q) => Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((q + i / steps) * Math.PI) / 2, k = r - by; return [new THREE.Vector3(sx * (w / 2 - r) + k * Math.cos(a), sy * (h / 2 - r) + k * Math.sin(a), z).applyMatrix4(m), new THREE.Vector3(Math.cos(a), Math.sin(a), 0).transformDirection(m)] as const;
  }));
  const n = new THREE.Vector3(0, 0, 1).transformDirection(m), rings = [ring(soft, 0), ...(soft ? [ring(0, -soft)] : []), ring(0, -deep)], face = rings[0], all = face.length;
  for (let i = 1; i < all - 1; i++) for (const k of [0, i, i + 1]) to.vertex(face[k][0], n, hex);
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < all; i++) {
    const j = (i + 1) % all, slope = soft && k === 1, v = (at: number, i: number) => { const [p, o] = rings[at][i]; to.vertex(p, slope && at === 0 ? n : slope ? o.clone().add(n).normalize() : o, hex); };
    v(k - 1, i); v(k, i); v(k, j); v(k - 1, i); v(k, j); v(k - 1, j);
  }
}
/** A strip along an end that stands out from its skin: rows of [height, how far out, colour of what is above it], through the places `ss` round it. `swell` is the share of that at each place, and its ends are closed. */
export function band(to: Mesher, nose: Nose, on: THREE.Matrix4, ss: readonly number[], rows: readonly (readonly [y: number, out: number, hex: string])[], swell: (s: number) => number = () => 1): void {
  const grid = rows.map(([y, out]) => ss.map((s) => nose.skin(s, y, out * swell(s)).applyMatrix4(on)));
  for (let i = 1; i < rows.length; i++) to.sheet([grid[i - 1], grid[i]], rows[i - 1][2]);
  for (const [j, side] of [[0, -1], [ss.length - 1, 1]] as const) {
    if (swell(ss[j]) < 0.05) continue;
    const n = new THREE.Vector3(side, 0, 0).transformDirection(nose.frame(ss[j], rows[0][0])).negate().transformDirection(on);
    for (let i = 1; i < rows.length - 1; i++) for (const k of side > 0 ? [0, i, i + 1] : [0, i + 1, i]) to.vertex(grid[k][j], n, rows[1][2]);
  }
}
/** Rounds off the corners of a window that is square in the skin: a piece of its rubber in each. `place` takes metres along and up to the outer face, and from u0 to u1 is leftwards for whoever stands outside. */
export function fillets(to: Mesher, place: (u: number, v: number) => THREE.Vector3, [u0, u1]: readonly [number, number], [v0, v1]: readonly [number, number], r: number, hex: string, steps = 3): void {
  const into = Math.sign(u1 - u0); // on one side of the body the metres run the other way
  for (const [u, du] of [[u0, 1], [u1, -1]] as const) for (const [v, dv] of [[v0, 1], [v1, -1]] as const) {
    const corner = place(u, v), arc = Array.from({ length: steps + 1 }, (_, i) => { const a = ((i / steps) * Math.PI) / 2; return place(u + du * into * r * (1 - Math.sin(a)), v + dv * r * (1 - Math.cos(a))); });
    const n = place(u0, v1).sub(place(u0, v0)).cross(place(u1, v0).sub(place(u0, v0))).normalize();
    for (let i = 1; i < arc.length; i++) for (const q of du * dv > 0 ? [corner, arc[i], arc[i - 1]] : [corner, arc[i - 1], arc[i]]) to.vertex(q, n, hex);
  }
}

/** A thin bar between two points whose ends are out of sight in what it joins: half the price of a rod. */
export function stay(to: Mesher, a: readonly [number, number, number], b: readonly [number, number, number], r: number, hex: string, sides = 4): void {
  const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), l = d.length();
  spun(to, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), [[r, 0, hex], [r, l]], sides);
}

const IRON = '#3d4245', UNDER = '#1b1e20', STEEL = '#7d8386';
/** A wheel, standing on the rail at y = 0: a dished disc, the tyre with its worn bright tread, and the flange inside the rail. */
export function wheel(to: Mesher, x: number, z: number, r: number, disc = IRON, sides = 24): void {
  const k = r / 0.34, s = Math.sign(x);
  spun(to, at(x, r, z, 0, 0, -s * (Math.PI / 2)), [[0, -0.075, UNDER], [0.365 * k, -0.075, STEEL], [0.342 * k, -0.045, '#8f9598'], [0.336 * k, 0.06, '#666c6f'], [0.268 * k, 0.06, disc], [0.09 * k, 0.025]], sides);
}
/**
 * A bogie of an older tram, `z` along its section: two axles with the motor lengthways between them, a side frame that reaches from
 * axle box to axle box outside the wheels, a bolster across with a spring at either end and the pivot in the middle, on which the
 * body rests, and a magnet brake that hangs from each side frame just over the rail. `up` is the underside of the body there.
 */
export function bogie(to: Mesher, z: number, up: number, covers?: { half: number; hex: string }): void {
  const top = Math.min(0.52, up - 0.03);
  for (const a of [-0.9, 0.9]) {
    for (const s of [1, -1]) { wheel(to, s * 0.735, z + a, 0.34); to.box(0.15, 0.22, 0.26, IRON, s * 0.862, 0.34, z + a); }
    stay(to, [-0.67, 0.34, z + a], [0.67, 0.34, z + a], 0.06, IRON, 8); to.box(0.36, 0.34, 0.3, UNDER, 0, 0.34, z + a);
  }
  to.box(0.44, 0.26, 1.5, UNDER, 0, 0.36, z).box(1.8, 0.12, 0.4, UNDER, 0, up - 0.16, z).box(0.5, 0.14, 0.5, UNDER, 0, up - 0.05, z);
  for (const s of [1, -1]) {
    to.slab([[z - 1.1, 0.4], [z - 1.1, top], [z + 1.1, top], [z + 1.1, 0.4], [z + 0.62, 0.4], [z + 0.48, 0.24], [z - 0.48, 0.24], [z - 0.62, 0.4]], 0.1, IRON, s * 0.89);
    spun(to, at(s * 0.76, up - 0.11, z), [[0.1, 0, '#2a2d2f'], [0.1, 0.12]], 8);
    to.box(0.1, 0.07, 1.0, '#33383b', s * 0.755, 0.125, z).box(0.07, 0.05, 0.94, STEEL, s * 0.755, 0.07, z);
    for (const a of [-0.36, 0.36]) to.box(0.14, 0.22, 0.14, IRON, s * 0.8, 0.23, z + a); // the brackets that hold it, wide enough to be seen from afar
  }
  // Pipes that let sand down on the rail in front of the first wheels.
  for (const s of [1, -1]) { stay(to, [s * 0.88, 0.45, z - 1.05], [s * 0.77, 0.38, z - 1.32], 0.024, UNDER); stay(to, [s * 0.77, 0.4, z - 1.32], [s * 0.752, 0.05, z - 1.27], 0.024, '#2a2d2f'); }
  if (covers) for (const s of [1, -1]) for (const e of [-1, 1]) to.face(0.09, 0.03, at(s * (covers.half + 0.033), 0.57, z + e * 0.95, 0, s * (Math.PI / 2)), undefined, UNDER); // its latches
  if (covers) for (const s of [1, -1]) to.slab([[z - 1.38, 0.26], [z - 1.46, 0.36], [z - 1.4, 0.56], [z - 1.2, 0.64], [z + 1.2, 0.64], [z + 1.4, 0.56], [z + 1.46, 0.36], [z + 1.38, 0.26]], 0.09, covers.hex, s * (covers.half - 0.015));
}

/** A seat on a floor `y` high. `facing` is -1 towards the front, 1 towards the back. */
export function seat(lit: Mesher, { x, z, facing, low }: Seat, y: number, cloth: string, shell: string, stripe: string): void {
  const lean = -facing * 0.12, back = z - facing * 0.22; woven.add(cloth).add(stripe);
  if (low) return void lit.box(0.44, 0.1, SEAT_DEPTH, cloth, x, y + 0.435, z).box(0.43, 0.27, 0.06, cloth, x, y + 0.6, z - facing * 0.185, lean).box(0.06, 0.274, 0.064, stripe, x, y + 0.6, z - facing * 0.185, lean).box(0.06, 0.104, SEAT_DEPTH + 0.004, stripe, x, y + 0.435, z).box(0.4, 0.38, 0.3, '#8b9093', x, y + 0.19, z - facing * 0.05);
  lit.box(0.44, 0.07, SEAT_DEPTH, cloth, x, y + 0.45, z).box(0.43, 0.6, 0.05, cloth, x, y + 0.78, back + facing * 0.012, lean).box(0.44, 0.62, 0.03, shell, x, y + 0.78, back - facing * 0.022, lean);
  lit.box(0.06, 0.604, 0.054, stripe, x + 0.06, y + 0.78, back + facing * 0.012, lean).box(0.06, 0.074, SEAT_DEPTH + 0.004, stripe, x + 0.06, y + 0.451, z);
  lit.box(0.36, 0.4, 0.28, '#8b9093', x, y + 0.2, z - facing * 0.04);
}
/** One that tips up along the side: its back, and the cushion folded up before it, which springs up as soon as nobody sits there. */
export function tipUp(lit: Mesher, { x, z }: Seat, y: number, cloth: string, shell: string, stripe: string): void {
  const s = Math.sign(x), at = Math.abs(x) + 0.2; woven.add(cloth).add(stripe);
  lit.box(0.05, 0.44, 0.41, cloth, s * at, y + 0.74, z).box(0.054, 0.444, 0.06, stripe, s * at, y + 0.74, z);
  lit.box(0.06, 0.4, 0.4, cloth, s * (at - 0.062), y + 0.66, z).box(0.064, 0.404, 0.06, stripe, s * (at - 0.062), y + 0.66, z).box(0.02, 0.4, 0.41, shell, s * (at - 0.102), y + 0.65, z);
}
/** The cushion of such a seat with somebody on it. */
export function tipped(lit: Mesher, { x, z }: Seat, y: number, cloth: string, shell: string, stripe: string): void {
  lit.box(SEAT_DEPTH, 0.07, 0.41, cloth, x, y + 0.45, z).box(SEAT_DEPTH + 0.004, 0.074, 0.06, stripe, x, y + 0.451, z).box(SEAT_DEPTH - 0.02, 0.02, 0.4, shell, x, y + 0.405, z);
}
export function poles(lit: Mesher, plan: Plan, section: number, ceiling: number): void {
  for (const p of plan.poles) if (p.section === section) { const z = p.d - plan.sections[section].centre; lit.rod([p.x, plan.floor(0, p.d), z], [p.x, ceiling, z], 0.018, '#f2c21c', 6); }
}
/** A strip of floor between two distances, level or sloping, `half` wide to each side. */
export function floor(lit: Mesher, z: (d: number) => number, half: number, [a, ya]: readonly [number, number], [b, yb]: readonly [number, number], hex: string): void {
  const v = (x: number, d: number, y: number) => new THREE.Vector3(x, y, z(d)), n = new THREE.Vector3(0, b - a, ya - yb).normalize();
  for (const q of [v(-half, a, ya), v(-half, b, yb), v(half, b, yb), v(-half, a, ya), v(half, b, yb), v(half, a, ya)]) lit.vertex(q, n, hex);
}

/** The edge of a door is 0.8 m from its end here; narrower ones are scaled. */
export const WIDE = 0.8;
/** A door leaf for the right-hand side, from its edge at z = 0 in direction `dir`. */
export function leaf(dir: number, rows: readonly Row[], half: number, o: { sill: number; head: number; pane: readonly [number, number]; rim: number; hex: string; edge: string; inner: string; knob?: string; /** Of this colour, a seal round the pane with rounded corners, and rubber along both edges. */ seal?: string }): { paint: Mesher; glass: Mesher } {
  const paint = new Mesher(), glass = new Mesher(), zs = [0, 0.03, o.rim, WIDE - o.rim, ...(o.seal ? [WIDE - 0.025] : []), WIDE].map((v) => v * dir), ys = [o.sill, o.pane[0], (o.pane[0] + o.pane[1]) / 2, o.pane[1], o.head];
  if (dir < 0) zs.reverse();
  const grid = ys.map((y) => zs.map((v) => new THREE.Vector3(widthAt(rows, y) * half + 0.004, y, v)));
  loft(grid, (i, j, normals) => {
    const a = Math.abs(zs[j] + zs[j + 1]) / 2, y = (ys[i] + ys[i + 1]) / 2;
    if (a > o.rim && a < WIDE - o.rim && y > o.pane[0] && y < o.pane[1]) return cell(glass, grid, normals, i, j, '#fff');
    const rubber = a < 0.03 || (!!o.seal && a > WIDE - 0.025);
    cell(paint, grid, normals, i, j, rubber ? o.edge : o.hex);
    cell(paint, grid, normals, i, j, rubber ? o.edge : o.inner, 0.035);
  });
  if (o.seal) sealed(paint, (y) => { const k = Math.max(1, ys.findIndex((q) => q >= y)), t = (y - ys[k - 1]) / (ys[k] - ys[k - 1]); return grid[k - 1][0].x + (grid[k][0].x - grid[k - 1][0].x) * t; }, dir, o.pane, o.rim, o.seal);
  for (const v of [0.002, WIDE - 0.002]) paint.box(0.035, o.head - o.sill, 0.004, v < 0.1 || o.seal ? o.edge : o.hex, half - 0.016, (o.head + o.sill) / 2, v * dir);
  if (o.knob && dir > 0) paint.add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12), o.knob, at(half + 0.012, 1.15, 0.09, 0, 0, Math.PI / 2));
  return { paint, glass };
}

/** The seal round a leaf's pane, inside and out: its corners are round, and it covers the square ones of the hole. `face` is the leaf's outer face by height. */
function sealed(m: Mesher, face: (y: number) => number, dir: number, [low, high]: readonly [number, number], rim: number, hex: string): void {
  // Round the pane, `by` metres in from the hole's edge (out from it if less than 0), with corners of radius r.
  const ring = (by: number, r: number) => ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).flatMap(([sz, sy], k) => [0, 1, 2, 3, 4].map((i) => {
    const a = ((k + i / 4) * Math.PI) / 2, cz = WIDE / 2 + sz * (WIDE / 2 - rim - by - r), cy = (low + high) / 2 + sy * ((high - low) / 2 - by - r);
    return [(cz + r * Math.cos(a)) * dir, cy + r * Math.sin(a)] as const;
  }));
  const out = ring(-0.018, 0.08), into = ring(0.016, 0.075), n = out.length;
  for (const side of [1, -1]) {
    const v = ([z, y]: readonly [number, number]) => new THREE.Vector3(face(y) + (side > 0 ? 0.005 : -0.04), y, z), normal = new THREE.Vector3(side, 0, 0);
    for (let i = 0; i < n; i++) {
      const a = v(out[i]), b = v(out[(i + 1) % n]), c = v(into[(i + 1) % n]), d = v(into[i]);
      for (const q of side * dir > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) m.vertex(q, normal, hex);
    }
  }
}

/** The folds between the sections, on a straight tram from the nose back and skinned to the section on either side. */
export function bellows(plan: Plan, rows: readonly Row[], ceiling: number, hex: { fold: string; groove: string; floor: string }, rings = 17): THREE.BufferGeometry {
  const m = new Mesher(), joints: number[] = [], weights: number[] = [], loop = rows.filter((_, i) => i % 2 === 0 || i === rows.length - 1).map(([y, w]) => [w * plan.half, y]), { sections } = plan;
  for (let k = 0; k < sections.length - 1; k++) {
    if (coupledAfter(plan, k)) continue; // two units, cab to cab: no gangway
    const a = sections[k].to - 0.03, b = sections[k + 1].from + 0.03;
    const put = (p: THREE.Vector3, n: THREE.Vector3, c: string, t: number) => { m.vertex(p, n, c); joints.push(k, k + 1, 0, 0); weights.push(1 - t, t, 0, 0); };
    const point = (side: number, i: number, r: number) => new THREE.Vector3(side * loop[i][0] * (r % 2 ? 0.97 : 0.92), 1.7 + (loop[i][1] - 1.7) * (r % 2 ? 0.985 : 0.955), a + ((b - a) * r) / (rings - 1));
    for (const side of [1, -1]) for (let r = 0; r < rings - 1; r++) for (let i = 0; i < loop.length - 1; i++) {
      const q = [point(side, i, r), point(side, i + 1, r), point(side, i + 1, r + 1), point(side, i, r + 1)], n = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).multiplyScalar(side).normalize();
      for (const v of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const ring = v > 1 ? r + 1 : r; put(q[v], n, ring % 2 ? hex.fold : hex.groove, ring / (rings - 1)); }
    }
    for (const [y, up, c] of [[plan.floor(0, (a + b) / 2), 1, hex.floor], [ceiling - 0.15, -1, '#fff']] as const) {
      const v = (x: number, t: number) => put(new THREE.Vector3(x * (plan.half - 0.15), y, a + (b - a) * t), new THREE.Vector3(0, up, 0), c, t);
      for (const [x, t] of up > 0 ? [[-1, 0], [-1, 1], [1, 1], [-1, 0], [1, 1], [1, 0]] : [[-1, 0], [1, 1], [-1, 1], [-1, 0], [1, 0], [1, 1]]) v(x, t);
    }
    // A board from that ceiling up to the roof at either end, or one would see out over the next section.
    const over = loop.filter(([, y]) => y > ceiling - 0.15);
    for (const t of [0, 1]) { const z = a + (b - a) * t, v = (side: number, i: number) => put(new THREE.Vector3(side * over[i][0] * 0.91, 1.7 + (over[i][1] - 1.7) * 0.95, z), new THREE.Vector3(0, 0, t ? 1 : -1), '#b9bdbb', t); for (let i = 1; i < over.length; i++) { v(-1, i - 1); v(1, i - 1); v(1, i); v(-1, i - 1); v(1, i); v(-1, i); } }
  }
  const g = m.build();
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  return g;
}

/**
 * Light baked into the paint, as the SL18 gets it from its rounded sides: sides darken towards the skirt, and what faces down
 * is in shadow. Without it a flat-sided tram is lit evenly from top to bottom and looks washed out next to the SL18.
 */
export type Light = (p: THREE.Vector3, n: THREE.Vector3) => number;
const depth: Light = (p, n) => (n.y > 0.7 ? 1 : n.y < -0.5 ? 0.6 : 0.7 + 0.3 * Math.min(1, Math.max(0, (p.y - 0.3) / 2)) ** 0.7);
/**
 * The same, stronger, for the SL79 and SL95, whose light blue sides are flat from end to end: more shade low down, where the
 * street sees little sky, a shadow under the bend of the roof, and a roof that is not new. The light they are in is the same as
 * the SL18's; only the paint has its shade drawn in.
 */
export const weathered: Light = (p, n) => {
  if (n.y > 0.7) return 0.84; // the roof: grey with years of grime, and not a glare over the sides
  if (n.y < -0.5) return 0.5;
  const low = 0.56 + 0.44 * Math.min(1, Math.max(0, (p.y - 0.25) / 2.4)) ** 0.85;
  const under = n.y < 0.15 && p.y > 3.05 && p.y < 3.32 ? 0.88 : 1; // the gutter's shadow along the top of the side
  return low * under * (1 + 0.1 * Math.max(0, n.y)); // what turns up to the sky gets more of it
};
/** What a saloon's light depends on besides its plan. `wall` is the inner face of the sides, `lamp` how far out the lines of lamps hang, `door` the panes of its leaves, and `entry` how far from the nose the room begins where one gets on beside the driver. */
export interface Inside { ceiling: number; wall: number; lamp: number; door: { pane: readonly [number, number]; rim: number }; entry?: number; /** Its own floor and cloth. */ grain?: Saloon['grain']; /** Its own lamplight. */ light?: Saloon['light']; /** Its last section goes on beyond the room, to so far from the tail, and is lit there too. */ stern?: number; steps?: Saloon['steps'] }
/** The saloon of section i, for the light in it: all of it but a cab. */
export function saloonOf(plan: Plan, i: number, { ceiling, wall, lamp, door, entry, grain, light, stern, steps }: Inside): Saloon {
  const { from, to, centre } = plan.sections[i], cab = i === plan.sections.length - 1 && !plan.oneWay;
  const lights = plan.doors.filter((d) => d.section === i).flatMap((d) => {
    const leaves = d.single ? [[d.d - d.leaf, d.d + d.leaf]] : [[d.d - d.leaf, d.d], [d.d, d.d + d.leaf]];
    return leaves.flatMap(([a, b]) => { const rim = ((b - a) * door.rim) / WIDE; return [1, -1].filter((s) => opens(d, s)).map((side) => ({ side, z: [a + rim - centre, b - rim - centre] as const, y: door.pane })); });
  });
  return {
    plan, section: i, ceiling, wall, lamp, panes: lights, grain, light, steps, stern: stern && i === plan.sections.length - 1 ? to - centre - stern : undefined, poles: plan.poles.filter((p) => p.section === i).map(({ x, d }) => ({ x, z: d - centre })),
    from: (i ? from : entry ?? plan.cab - 0.05) - centre, to: (cab ? to - plan.cab + 0.05 : i === plan.sections.length - 1 && entry ? to - entry : to) - centre, back: (z) => z + centre,
  };
}
/** A finished section. The windows of the cab, where `cab` says so by z, are clearer than the tinted ones of the saloon. `tint`: panes inside, that let no daylight in, with so much (`much`) of the tint of a window. */
export function* finish(p: Parts, cab: (z: number) => boolean = () => false, light: Light = depth, room?: Saloon, tint?: Mesher, much = 1): Pieces<Built> {
  yield; const lit = (room ? lightRoom(p.lit, room) : p.lit).build();
  yield; const own = room && roomParts(room, p.glass.corners, p.lit.corners);
  yield; const paint = p.paint.shade(light).build(), windows = p.glass.corners.length / 3;
  yield; return { paint, lit, glass: clear((tint ? p.glass.and(tint) : p.glass).build(), cab, windows, much), signs: p.signs.triangles ? p.signs.build() : undefined, ...own };
}
/** Only the first `clearest` corners can be clearer. The others have so much of the tint (`much`). */
export function clear(g: THREE.BufferGeometry, cab: (z: number) => boolean = () => false, clearest = Infinity, much = 1): THREE.BufferGeometry {
  const { position, color } = g.attributes, rgba = new Float32Array(position.count * 4);
  for (let i = 0; i < position.count; i++) rgba.set([color.getX(i), color.getY(i), color.getZ(i), i >= clearest ? much : cab(position.getZ(i)) ? 0.42 : 1], i * 4);
  g.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  return panes(g);
}
/**
 * A tram put together. With `desk` it is one of the older ones, and its cab gets less of the sun than the rest: from the
 * driver's seat the first section is not drawn, so nothing else keeps the sun off the walls round the desk.
 */
export function model(built: Built[], folds: THREE.BufferGeometry, leaves: { paint: Mesher; glass: Mesher }[], trim: Mesher, light?: Light, desk?: DeskPlan): Model {
  const { material } = sl18();
  return { behind: desk?.partition && { back: desk.back, right: desk.right, floor: desk.floor }, parts: built, bellows: folds, leaves: leaves.map((l) => ({ paint: l.paint.shade(light ?? depth).build(), glass: clear(l.glass.build(), () => false) })), wide: WIDE, trim: trim.build(), material: desk ? { ...material, trim: cabMaterial(desk) } : material };
}
/** The share of the sun that gets into an older tram's cab, through its windows, more than into the MX3000's with its smaller glass; and of the sky, which its roof keeps off the walls. */
export const CAB_SUN = 0.42, CAB_SKY = 0.62;
/** As the SL18's trim, whose colour the cab light turns up, but indoors. */
const cabMaterial = (p: DeskPlan) => inCab(Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { color: sl18().material.trim.color }), p, CAB_SUN, CAB_SKY);
