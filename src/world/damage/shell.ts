/** What is seen in a hole in a house: the broken edge of the wall, and behind it a crater of brick or a dark room with rubble on its floor. In the hole's own measure: x to the right, y up, z out of the wall. */
import * as THREE from 'three';

export type Outline = readonly (readonly [number, number])[];
/** The room behind a hole that goes right through. */
export interface Room { x0: number; x1: number; floor: number; roof: number; /** In the middle, and how much more for each metre to the right, where the far wall does not lie as the near one. */ deep: number; slope?: number }

/** The same numbers every time for the same seed, so that a hole looks the same when its street has been away. */
export function dice(seed: number): () => number { let s = Math.floor(seed * 2147483646) + 1; return () => ((s = (s * 48271) % 2147483647) / 2147483647); }

/** Corners round a hole, at angles that are its own and stay as they are while it grows. */
const CORNERS = 22;
const angles = (seed: number): number[] => { const roll = dice(seed); return Array.from({ length: CORNERS }, (_, i) => ((i + roll() * 0.7) / CORNERS) * Math.PI * 2); };
/** How far a hole goes to each of its corners once a hit at (x, y) has knocked out as much as `r` metres round there. It never gets smaller, so what is cut already lies within it. `most` is how far it may go that way. */
export function grown(was: readonly number[] | undefined, seed: number, x: number, y: number, r: number, roll: () => number, most: (dx: number, dy: number) => number = () => Infinity): number[] {
  const lean = roll() * Math.PI, long = 0.12 + 0.2 * roll(), jag = Array.from({ length: CORNERS }, roll);
  return angles(seed).map((a, i) => {
    const dx = Math.cos(a), dy = Math.sin(a), b = r * (0.66 + 0.34 * (jag[i] * 0.5 + jag[(i + 1) % CORNERS] * 0.3 + jag[(i + CORNERS - 1) % CORNERS] * 0.2)) * (1 + long * Math.cos((a - lean) * 2)), along = x * dx + y * dy, off = x * x + y * y - along * along;
    const to = off < b * b ? along + Math.sqrt(b * b - off) : 0, old = was?.[i] ?? 0; return Math.max(old, Math.min(most(dx, dy), Math.max(to, old * (1 + 0.05 * roll()), was ? 0 : r * 0.4)));
  });
}
export const outline = (rays: readonly number[], seed: number): Outline => angles(seed).map((a, i) => [Math.cos(a) * rays[i], Math.sin(a) * rays[i]] as const);
/** A ragged hole, some `r` metres from the middle to the edge. */
export const round = (r: number, seed: number): Outline => outline(grown(undefined, seed, 0, 0, r, dice(seed + 0.19)), seed);
/**
 * The hole something large has driven, broken off along the courses: teeth at the sides, a top that is higher on one side than on the other, and no two alike. `core` is
 * half as wide as what came through, which has gone clean out up to `clear`; further out the wall has only come down some of the way. The middle of it is (0, 0), and its
 * corners go round that without ever turning back, as cutting needs.
 */
export function gate(half: number, low: number, high: number, seed: number, core = half * 0.8, clear = Math.min(high - 0.2, low + 3.75)): Outline {
  const roll = dice(seed), pts: [number, number][] = [[half, low]], slack = Math.max(0.12, half - core), peak = (roll() - 0.5) * 1.3 * core, ends = [0, 1].map(() => low + (clear - low) * (0.45 + 0.5 * roll()));
  const over = (x: number): number => { const past = Math.max(0, Math.abs(x) - core) / slack; return past > 0 ? clear + (ends[x > 0 ? 0 : 1] - clear) * Math.min(1, past) : clear + (high - clear) * Math.max(0, 1 - Math.abs(x - peak) / (core * (0.7 + 0.5 * roll()))) ** 0.7; };
  /** A side, from the street up: x for each step of it. */
  const side = (top: number): [number, number][] => { const l: [number, number][] = []; let y = low; while (y < top) { const to = Math.min(top, y + 0.2 + roll() * 0.45), up = (to - low) / (clear - low); l.push([half - slack * Math.min(1, roll() * (0.35 + 0.65 * up)), to]); y = to; } return l; };
  const right = side(ends[0]), left = side(ends[1]); let y = low;
  for (const [x, to] of right) { pts.push([x, y], [x, to]); y = to; }
  for (let x = right.at(-1)![0], end = -left.at(-1)![0]; x > end + 0.1;) { const to = Math.max(end, x - 0.22 - roll() * 0.5), m = (x + to) / 2, up = Math.min(high, Math.max(Math.min(Math.abs(x), Math.abs(to)) < core ? clear : low + 1, over(m) + (roll() - 0.4) * 0.4)); pts.push([x, up], [to, up]); x = to; }
  for (let i = left.length - 1; i >= 0; i--) pts.push([-left[i][0], left[i][1]], [-left[i][0], i ? left[i - 1][1] : low]);
  const first = Math.atan2(low, half), last = Math.PI * 2 + Math.atan2(low, -half); let was = first; const out: [number, number][] = [[-half, low], [half, low]];
  for (const [x, v] of pts.slice(1)) { let a = Math.atan2(v, x); if (a < first - 0.5) a += Math.PI * 2; const back = a < was + 0.004; if (back) a = was + 0.004; if (a > last - 0.004) break; was = a; const r = !back ? Math.hypot(x, v) : Math.abs(x) > core - 0.05 ? Math.abs(x / Math.cos(a)) : Math.abs(v / Math.sin(a)); // a corner that would turn back goes on along its own edge
    out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return out;
}

type V = readonly [number, number, number];
const BRICK: V = [0.36, 0.17, 0.115], PLASTER: V = [0.5, 0.46, 0.4], CONCRETE: V = [0.34, 0.33, 0.31], INSIDE: V = [0.27, 0.25, 0.22], WOOD: V = [0.3, 0.2, 0.11], CRACK: V = [0.035, 0.03, 0.027];
class Pile {
  readonly pos: number[] = []; readonly nor: number[] = []; readonly col: number[] = []; private readonly within: number[] = [];
  /** What is made while this is set is only seen from the side it faces: the walls of a room, from inside. */ inner = false;
  tri(a: V, b: V, c: V, ca: V, cb: V = ca, cc: V = ca): void {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-9) return;
    this.pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.nor.push(x / l, y / l, z / l); this.col.push(...ca, ...cb, ...cc); const k = this.inner ? 1 : 0; this.within.push(k, k, k);
  }
  quad(a: V, b: V, c: V, d: V, ca: V, cb: V = ca, cc: V = ca, cd: V = ca): void { this.tri(a, b, c, ca, cb, cc); this.tri(a, c, d, ca, cc, cd); }
  /** A block lying about, turned some way. */
  block(at: V, size: V, turn: THREE.Euler, c: V): void {
    M.makeRotationFromEuler(turn).setPosition(...at); const k = (x: number, y: number, z: number): V => { P.set(x * size[0], y * size[1], z * size[2]).applyMatrix4(M); return [P.x, P.y, P.z]; };
    for (const [u, v, w] of FACES) this.quad(k(...u), k(...v), k(...w), k(u[0] + w[0] - v[0], u[1] + w[1] - v[1], u[2] + w[2] - v[2]), c);
  }
  geometry(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', this.pos], ['normal', this.nor], ['color', this.col]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('aInner', new THREE.Float32BufferAttribute(this.within, 1)); g.computeBoundingSphere(); return g; }
}
const M = new THREE.Matrix4(), P = new THREE.Vector3();
const h = 0.5, FACES: readonly (readonly [V, V, V])[] = [[[-h, -h, h], [h, -h, h], [h, h, h]], [[h, -h, -h], [-h, -h, -h], [-h, h, -h]], [[h, -h, h], [h, -h, -h], [h, h, -h]], [[-h, -h, -h], [-h, -h, h], [-h, h, h]], [[-h, h, h], [h, h, h], [h, h, -h]], [[-h, -h, -h], [h, -h, -h], [h, -h, h]]];
const tone = (c: V, k: number): V => [c[0] * k, c[1] * k, c[2] * k];
/** Daylight does not get far in. */
const dim = (z: number): number => 0.16 + 0.84 / (1 + Math.max(0, -z) * 0.55);

/** The edge of a hole: plaster has come off a little further than the brick behind it, wherever there `is` a wall. Gives the corners it ends in, `deep` metres in. */
function rim(o: Pile, ring: Outline, deep: number, seed: number, wide: number, is: (x: number, y: number) => boolean = () => true): V[] {
  const roll = dice(seed + 0.53), n = ring.length, long = ring.map(([x, y]) => Math.hypot(x, y)), size = long.reduce((s, l) => s + l, 0) / n;
  const step = (far: number, z: number, uneven: number): V[] => ring.map(([x, y], i): V => { const k = Math.max(0.3, 1 - (far * (0.25 + 1.2 * roll())) / Math.max(0.05, long[i])); return [x * k, y * k, -z * (1 - uneven / 2 + uneven * roll())]; });
  const shelf = step(Math.min(0.13, size * wide), Math.min(0.045, deep * 0.25), 0.9), lip = shelf.map(([x, y, z]): V => [x * 0.985, y * 0.985, z - Math.min(0.05, deep * 0.2) * (0.5 + roll())]), back = step(Math.min(0.24, size * wide * 1.7), deep, 0.25);
  /** No brick reaches further than the hole does, as the house may end there. */
  const ends = [0, 1].map((k) => [Math.min(...ring.map((p) => p[k])), Math.max(...ring.map((p) => p[k]))]), within = (v: number, half: number, k: number): number => Math.max(ends[k][0] + half, Math.min(ends[k][1] - half, v));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a: V = [ring[i][0], ring[i][1], 0], b: V = [ring[j][0], ring[j][1], 0], c = tone(BRICK, 0.8 + roll() * 0.7), d = tone(PLASTER, 0.85 + roll() * 0.4), e = tone(roll() < 0.3 ? CONCRETE : BRICK, 0.55 + roll() * 0.6);
    if (!is((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
    o.quad(a, b, shelf[j], shelf[i], d); o.quad(shelf[i], shelf[j], lip[j], lip[i], tone(PLASTER, 0.6)); o.quad(lip[i], lip[j], back[j], back[i], c, c, tone(e, 0.5), tone(e, 0.5));
    // Half a brick sticks out here and there.
    if (size > 0.28 && roll() < 0.3) {
      const [x, y] = lip[i], a = Math.atan2(y, x), z = -deep * (0.3 + 0.4 * roll()), long = 0.1 + 0.1 * roll(), turn = (Math.abs(Math.cos(a)) > 0.7 ? 0.1 : 0.3) * (roll() - 0.5), c = Math.abs(Math.cos(turn)) / 2, s = Math.abs(Math.sin(turn)) / 2;
      o.block([within(x * 0.97, long * c + 0.065 * s, 0), within(y * 0.97, long * s + 0.065 * c, 1), z], [long, 0.065, 0.11], new THREE.Euler(0, 0, turn), tone(BRICK, 0.8 + roll() * 0.7));
    }
  }
  return back;
}
/** A hole that stops in the wall: `deep` metres of broken brick, dark at the bottom. */
export function crater(ring: Outline, deep: number, seed: number): THREE.BufferGeometry {
  const o = new Pile(), roll = dice(seed + 0.37), n = ring.length, mid = rim(o, ring, deep * 0.6, seed, 0.42), low = mid.map(([x, y]): V => { const k = 0.35 + roll() * 0.4; return [x * k, y * k, -deep * (0.75 + roll() * 0.25)]; }), end: V = [0, 0, -deep];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = tone(BRICK, 0.22 + roll() * 0.3), dark = tone(BRICK, 0.1); o.quad(mid[i], mid[j], low[j], low[i], c, c, dark, dark); o.tri(low[i], low[j], end, dark); }
  return o.geometry();
}

/** How far out the masonry of a wall is at a place, or nothing where there is none, as in a window. */
export type Skin = (x: number, y: number) => number | undefined;
/** What the blow has done to the wall round the opening: the plaster is off here and there, single bricks stick out of the edge, and cracks run away from it. */
function scars(o: Pile, ring: Outline, skin: Skin, thick: number, seed: number, is: (x: number, y: number) => boolean): void {
  const roll = dice(seed + 0.29), LONG = 0.3, TALL = 0.115, low = Math.min(...ring.map((p) => p[1])), top = Math.max(...ring.map((p) => p[1])) + 1, wide = Math.max(...ring.map((p) => Math.abs(p[0]))) + 1;
  const turn = ring.map(([x, y]) => Math.atan2(y, x)), s1 = seed * 40, s2 = seed * 90;
  /** How far it is to the edge that way. */
  const edge = (a: number): number => { for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length; let d = turn[j] - turn[i], e = a - turn[i]; if (d < -1e-9) d += Math.PI * 2; if (e < 0) e += Math.PI * 2; if (e > d) continue; const [px, py] = ring[i], [qx, qy] = ring[j], c = Math.cos(a), s = Math.sin(a), k = c * (qy - py) - s * (qx - px); return Math.abs(k) < 1e-9 ? Math.hypot(px, py) : (px * (qy - py) - py * (qx - px)) / k; } return Infinity; };
  for (let row = 0; low + row * TALL < top; row++) for (let x = -wide + (row % 2) * LONG / 2; x < wide; x += LONG) {
    const y = low + (row + 0.5) * TALL + 0.02, a = Math.atan2(y, x), off = Math.hypot(x, y) - edge(a), bare = 0.1 + 0.75 * Math.max(0, 0.45 + 0.4 * Math.sin(a * 3 + s1) + 0.35 * Math.sin(a * 7 + s2)) ** 1.5; if (off < -0.17 || off > bare + 0.12 * (roll() - 0.5)) continue;
    const c = tone(BRICK, 0.75 + roll() * 0.75), u = LONG / 2 - 0.008, v = TALL / 2 - 0.008;
    if (off < 0.02) { if (roll() < 0.45 && is(x, y)) for (const z of [-0.06, -thick + 0.07]) if (roll() < 0.8) o.block([x + (roll() - 0.5) * 0.06, y, z], [LONG * (0.6 + 0.4 * roll()), TALL - 0.015, 0.12], new THREE.Euler((roll() - 0.5) * 0.12, (roll() - 0.5) * 0.25, (roll() - 0.5) * 0.12), c); continue; }
    const z = [skin(x - u, y - v), skin(x + u, y - v), skin(x + u, y + v), skin(x - u, y + v)]; if (z.some((q) => q === undefined) || Math.max(...(z as number[])) - Math.min(...(z as number[])) > 0.03) continue;
    const at = (z[0] as number) + 0.012; o.quad([x - u, y - v, at], [x + u, y - v, at], [x + u, y + v, at], [x - u, y + v, at], c);
  }
  const crack = (x: number, y: number, way: number, long: number, wide: number): void => {
    let was = skin(x, y), side: V | undefined, other: V | undefined; const all = long;
    while (long > 0 && was !== undefined) {
      const step = 0.1 + roll() * 0.22, a = way + (roll() - 0.5) * 1.5, nx = x + Math.cos(a) * step, ny = y + Math.sin(a) * step, z = skin(nx, ny); if (z === undefined || Math.abs(z - was) > 0.05 || ny < low + 0.05) return;
      const half = (wide * Math.max(0, long - step)) / all / 2 + 0.003, sx = -Math.sin(a) * half, sy = Math.cos(a) * half, p: V = [nx - sx, ny - sy, z + 0.017], q: V = [nx + sx, ny + sy, z + 0.017];
      if (side && other) o.quad(side, p, q, other, CRACK); else o.quad([x - sx, y - sy, was + 0.017], p, q, [x + sx, y + sy, was + 0.017], CRACK);
      side = p; other = q; x = nx; y = ny; was = z; long -= step; if (all > 0.9 && roll() < 0.16) crack(x, y, way + (roll() < 0.5 ? 1 : -1) * (0.5 + roll() * 0.5), all * 0.35, wide * 0.6);
    }
  };
  for (let i = 0, n = 11 + Math.floor(roll() * 5); i < n; i++) { const [x, y] = ring[2 + Math.floor(roll() * (ring.length - 2))], a = Math.atan2(y, x), r = 1 + 0.03 / Math.hypot(x, y); if (y > low + 0.3) crack(x * r, y * r, a + (roll() - 0.5) * 0.7, 0.7 + roll() * 2.2, 0.02 + 0.03 * roll()); }
}

/** A hole right through, with the `room` behind it. Without one it is only an edge, as in a fence: the other side is seen through it. */
function hollow(ring: Outline, thick: number, room: Room | undefined, seed: number, rubble = 1, skin?: Skin): THREE.BufferGeometry {
  const o = new Pile(), roll = dice(seed + 0.71), n = ring.length, high = Math.max(...ring.map((p) => p[1])), big = high - Math.min(...ring.map((p) => p[1]));
  // What has no room behind it may be no more than a stall or a fence: no bricks hang in the air beside or over that.
  const is = (x: number, y: number): boolean => !!room || !skin || [0.1, 0.35, 0.7].some((d) => { const k = 1 + d / Math.max(0.1, Math.hypot(x, y)); return skin(x * k, y * k) !== undefined; });
  const back = rim(o, ring, thick, seed, big < 3 ? 0.36 : 0.1, is); if (skin) scars(o, ring, skin, thick, seed, is);
  if (!room) return o.geometry();
  const { x0, x1, floor, roof, deep } = room, z0 = -thick, z1 = -deep, steps = Math.max(1, Math.ceil((z0 - z1) / 1.5));
  const at = (k: number): number => z0 + ((z1 - z0) * k) / steps, side = (a: (z: number) => V, b: (z: number) => V, c: V): void => { for (let k = 0; k < steps; k++) { const u = at(k), v = at(k + 1), p = tone(c, dim(u)), q = tone(c, dim(v)); o.quad(a(u), b(u), b(v), a(v), p, p, q, q); } };
  o.inner = true; side((z) => [x0, floor, z], (z) => [x1, floor, z], WOOD); side((z) => [x1, roof, z], (z) => [x0, roof, z], INSIDE);
  side((z) => [x1, floor, z], (z) => [x1, roof, z], INSIDE); side((z) => [x0, roof, z], (z) => [x0, floor, z], INSIDE);
  const far = tone(INSIDE, dim(z1)); o.quad([x0, floor, z1], [x1, floor, z1], [x1, roof, z1], [x0, roof, z1], far); o.inner = false;
  // The wall from inside, round the hole.
  const edge = ([x, y]: readonly [number, number, ...number[]]): V => { const kx = x > 0 ? x1 / x : x < 0 ? x0 / x : Infinity, ky = y > 0 ? roof / y : y < 0 ? floor / y : Infinity, k = Math.max(1, Math.min(kx, ky)); return [x * k, y * k, z0]; }, wall = tone(INSIDE, 0.7);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = edge(back[i]), b = edge(back[j]), on = (p: V, q: V, f: number): V => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
    // Not behind a shop window that stands further in than the wall is thick: it would hang in front of that.
    for (let f = 0; f < 4; f++) { const p = on(back[i], a, f / 4), q = on(back[j], b, f / 4), r = on(back[j], b, (f + 1) / 4), s = on(back[i], a, (f + 1) / 4), x = (p[0] + r[0]) / 2, y = (p[1] + r[1]) / 2; if (!skin || y > high + 0.9 || skin(x, y) !== undefined) o.quad(p, q, r, s, wall); }
    if (Math.abs(a[0] - b[0]) > 1e-3 && Math.abs(a[1] - b[1]) > 1e-3) o.tri(a, b, [Math.abs(a[0]) > Math.abs(b[0]) ? a[0] : b[0], Math.abs(a[1]) > Math.abs(b[1]) ? a[1] : b[1], z0], wall); // the corner between them
  }
  // Floors of the storeys that are broken into stick out, torn, with their beams at all lengths.
  for (let y = floor + (rubble ? 3.76 : 3.3); y < roof - 0.6; y += 3.3) for (let x = x0; x < x1 - 0.02;) {
    const w = Math.min(x1 - x, 0.3 + roll() * 0.6), l = thick + 0.1 + roll() * 0.9 + 0.7 * Math.abs(Math.sin((x - x0) * 1.1 + seed * 9)), m = x + w / 2; x += w;
    o.block([m, y, (z1 - l) / 2], [w, 0.2, -z1 - l], STILL, tone(CONCRETE, 0.42 + roll() * 0.16));
    if (roll() < 0.75) { const far = Math.max(thick, l - 0.15 - roll() * 0.9), droop = roll() < 0.3 ? 0.1 + roll() * 0.12 : 0, long = l - far + 1.2; o.block([m, y - 0.13 - (droop * long) / 2, -far - long / 2], [0.09, 0.14, long], new THREE.Euler(-droop, 0, 0), tone(WOOD, 0.75)); }
    if (roll() < 0.5) for (const u of [-0.12, 0.1]) { const bar = 0.15 + roll() * 0.35; o.block([m + u, y - bar * 0.25, -l + bar * 0.4], [0.018, 0.018, bar], new THREE.Euler(0.5 + roll() * 0.6, (roll() - 0.5) * 0.8, 0), tone(CONCRETE, 0.25)); }
  }
  if (big < 1.6 || !rubble) return o.geometry();
  const xs = ring.map((p) => p[0]), w0 = Math.min(...xs), w1 = Math.max(...xs), many = Math.min(60, Math.round((w1 - w0) * 7 * rubble));
  /** So far from the sides that nothing sticks out of the house there. */
  const held = (x: number, half: number): number => Math.max(x0 + half, Math.min(x1 - half, x));
  for (let i = 0; i < many; i++) {
    const s = 0.09 + roll() ** 3 * 0.5, z = 1.1 - roll() * Math.min(deep, 4.5), kind = roll(), x = held(w0 - 0.3 + roll() * (w1 - w0 + 0.6), s), aside = Math.abs(x) / Math.max(w1, -w0); // most of it at the sides, as whatever came through has swept the middle
    if (roll() > 0.25 + aside * 0.8) continue;
    o.block([x, floor + s * 0.22, z], [s * (1 + roll()), s * 0.6, s], new THREE.Euler(roll() * 0.7, roll() * 6, roll() * 0.7), tone(kind < 0.55 ? BRICK : kind < 0.85 ? CONCRETE : PLASTER, (0.7 + roll() * 0.5) * dim(z)));
  }
  for (let i = 0; i < 3; i++) { const l = 1 + roll() * 1.6; o.block([held(w0 + roll() * (w1 - w0), l / 2), floor + 0.25, -0.4 - roll() * 1.5], [0.12, 0.1, l], new THREE.Euler(roll() * 0.5, roll() * 6, 0), tone(WOOD, 0.8)); }
  return o.geometry();
}
/** The same, with a far end that lies askew if it has to. */
export function breach(ring: Outline, thick: number, room: Room | undefined, seed: number, rubble = 1, skin?: Skin): THREE.BufferGeometry {
  const g = hollow(ring, thick, room, seed, rubble, skin); if (!room?.slope) return g;
  const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + thick; if (z < 0) p.setZ(i, (z * (depthOf(room, p.getX(i)) - thick)) / (room.deep - thick) - thick); }
  g.computeBoundingSphere(); g.boundingBox = null; return g;
}
/** How deep a room is so far to the right of its middle. */
export const depthOf = (r: Room, x: number): number => Math.max(0.5, r.deep + (r.slope ?? 0) * Math.max(r.x0, Math.min(r.x1, x)));
const STILL = new THREE.Euler();
