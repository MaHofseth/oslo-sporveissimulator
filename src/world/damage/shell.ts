/** What is seen in a hole in a house: the broken edge of the wall, and behind it a crater of brick or a dark room with rubble on its floor. In the hole's own measure: x to the right, y up, z out of the wall. */
import * as THREE from 'three';

export type Outline = readonly (readonly [number, number])[];
/** The room behind a hole that goes right through. */
export interface Room { x0: number; x1: number; floor: number; roof: number; deep: number }

/** The same numbers every time for the same seed, so that a hole looks the same when its street has been away. */
export function dice(seed: number): () => number { let s = Math.floor(seed * 2147483646) + 1; return () => ((s = (s * 48271) % 2147483647) / 2147483647); }

/** A ragged round hole, `r` metres from the middle to the edge. */
export function round(r: number, seed: number): Outline {
  const roll = dice(seed), n = 12; // as many for every size, so that a larger one always covers a smaller one
  return Array.from({ length: n }, (_, i) => { const a = ((i + roll() * 0.5) / n) * Math.PI * 2, d = r * (0.78 + 0.22 * roll()); return [Math.cos(a) * d, Math.sin(a) * d] as const; });
}
/** The hole something large has driven: straight sides down to the street at `low`, and a ragged top. The middle of it is (0, 0). */
export function gate(half: number, low: number, high: number, seed: number): Outline {
  const roll = dice(seed), out: [number, number][] = [[-half, low], [half, low]], steps = 3, tops = Math.max(4, Math.round(half * 2.2));
  for (let i = 1; i < steps; i++) out.push([half + roll() * 0.28, low + ((high * 0.72 - low) * i) / steps]);
  for (let i = 0; i <= tops; i++) { const f = i / tops, arch = Math.sin(f * Math.PI) ** 0.6; out.push([half * (1 - 2 * f) * (0.97 + roll() * 0.05), high * (0.72 + 0.28 * arch) - roll() * 0.45 * Math.min(1, high / 2)]); }
  for (let i = steps - 1; i > 0; i--) out.push([-half - roll() * 0.28, low + ((high * 0.72 - low) * i) / steps]);
  return out;
}

type V = readonly [number, number, number];
const BRICK: V = [0.36, 0.17, 0.115], PLASTER: V = [0.5, 0.46, 0.4], CONCRETE: V = [0.34, 0.33, 0.31], INSIDE: V = [0.27, 0.25, 0.22], WOOD: V = [0.3, 0.2, 0.11];
class Pile {
  readonly pos: number[] = []; readonly nor: number[] = []; readonly col: number[] = [];
  tri(a: V, b: V, c: V, ca: V, cb: V = ca, cc: V = ca): void {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-9) return;
    this.pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.nor.push(x / l, y / l, z / l); this.col.push(...ca, ...cb, ...cc);
  }
  quad(a: V, b: V, c: V, d: V, ca: V, cb: V = ca, cc: V = ca, cd: V = ca): void { this.tri(a, b, c, ca, cb, cc); this.tri(a, c, d, ca, cc, cd); }
  /** A block lying about, turned some way. */
  block(at: V, size: V, turn: THREE.Euler, c: V): void {
    M.makeRotationFromEuler(turn).setPosition(...at); const k = (x: number, y: number, z: number): V => { P.set(x * size[0], y * size[1], z * size[2]).applyMatrix4(M); return [P.x, P.y, P.z]; };
    for (const [u, v, w] of FACES) this.quad(k(...u), k(...v), k(...w), k(u[0] + w[0] - v[0], u[1] + w[1] - v[1], u[2] + w[2] - v[2]), c);
  }
  geometry(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', this.pos], ['normal', this.nor], ['color', this.col]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.computeBoundingSphere(); return g; }
}
const M = new THREE.Matrix4(), P = new THREE.Vector3();
const h = 0.5, FACES: readonly (readonly [V, V, V])[] = [[[-h, -h, h], [h, -h, h], [h, h, h]], [[h, -h, -h], [-h, -h, -h], [-h, h, -h]], [[h, -h, h], [h, -h, -h], [h, h, -h]], [[-h, -h, -h], [-h, -h, h], [-h, h, h]], [[-h, h, h], [h, h, h], [h, h, -h]], [[-h, -h, -h], [h, -h, -h], [h, -h, h]]];
const tone = (c: V, k: number): V => [c[0] * k, c[1] * k, c[2] * k];
/** Daylight does not get far in. */
const dim = (z: number): number => 0.16 + 0.84 / (1 + Math.max(0, -z) * 0.55);

/** A hole that stops in the wall: `deep` metres of broken brick. */
export function crater(ring: Outline, deep: number, seed: number): THREE.BufferGeometry {
  const o = new Pile(), roll = dice(seed + 0.37), n = ring.length, mid = ring.map(([x, y]): V => { const k = 0.5 + roll() * 0.25; return [x * k, y * k, -deep * (0.6 + roll() * 0.4)]; }), end: V = [0, 0, -deep];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a: V = [ring[i][0], ring[i][1], 0], b: V = [ring[j][0], ring[j][1], 0], c = tone(BRICK, 0.8 + roll() * 0.5), d = tone(PLASTER, 0.8 + roll() * 0.3);
    o.quad(a, b, mid[j], mid[i], d, d, c, c); o.tri(mid[i], mid[j], end, c, c, tone(BRICK, 0.45));
  }
  return o.geometry();
}

/** A hole right through, with the `room` behind it. Without one it is only an edge, as in a fence: the other side is seen through it. */
export function breach(ring: Outline, thick: number, room: Room | undefined, seed: number, rubble = 1): THREE.BufferGeometry {
  const o = new Pile(), roll = dice(seed + 0.71), n = ring.length, big = Math.max(...ring.map((p) => p[1])) - Math.min(...ring.map((p) => p[1]));
  // The edge of the wall, ragged further in, with brick behind the plaster.
  const back = ring.map(([x, y]): V => { const k = 1 + (roll() - 0.35) * Math.min(0.16, 0.12 / Math.max(0.3, Math.hypot(x, y))); return [x * k, y * k, -thick]; }), half = ring.map(([x, y], i): V => [(x + back[i][0]) / 2 + (roll() - 0.5) * 0.06, (y + back[i][1]) / 2 + (roll() - 0.5) * 0.06, -thick * 0.25]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a: V = [ring[i][0], ring[i][1], 0], b: V = [ring[j][0], ring[j][1], 0], c = tone(BRICK, 0.75 + roll() * 0.5);
    o.quad(a, b, half[j], half[i], PLASTER, PLASTER, PLASTER, PLASTER); o.quad(half[i], half[j], back[j], back[i], c);
  }
  if (!room) return o.geometry();
  const { x0, x1, floor, roof, deep } = room, z0 = -thick, z1 = -deep, steps = Math.max(1, Math.ceil((z0 - z1) / 1.5));
  const at = (k: number): number => z0 + ((z1 - z0) * k) / steps, side = (a: (z: number) => V, b: (z: number) => V, c: V): void => { for (let k = 0; k < steps; k++) { const u = at(k), v = at(k + 1), p = tone(c, dim(u)), q = tone(c, dim(v)); o.quad(a(u), b(u), b(v), a(v), p, p, q, q); } };
  side((z) => [x0, floor, z], (z) => [x1, floor, z], WOOD); side((z) => [x1, roof, z], (z) => [x0, roof, z], INSIDE);
  side((z) => [x1, floor, z], (z) => [x1, roof, z], INSIDE); side((z) => [x0, roof, z], (z) => [x0, floor, z], INSIDE);
  const far = tone(INSIDE, dim(z1)); o.quad([x0, floor, z1], [x1, floor, z1], [x1, roof, z1], [x0, roof, z1], far);
  // The wall from inside, round the hole.
  const edge = ([x, y]: readonly [number, number, ...number[]]): V => { const kx = x > 0 ? x1 / x : x < 0 ? x0 / x : Infinity, ky = y > 0 ? roof / y : y < 0 ? floor / y : Infinity, k = Math.max(1, Math.min(kx, ky)); return [x * k, y * k, z0]; }, wall = tone(INSIDE, 0.7);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = edge(back[i]), b = edge(back[j]); o.quad(back[i], back[j], b, a, wall);
    if (Math.abs(a[0] - b[0]) > 1e-3 && Math.abs(a[1] - b[1]) > 1e-3) o.tri(a, b, [Math.abs(a[0]) > Math.abs(b[0]) ? a[0] : b[0], Math.abs(a[1]) > Math.abs(b[1]) ? a[1] : b[1], z0], wall); // the corner between them
  }
  // Floors of the storeys that are broken into stick out.
  for (let y = floor + 3.3; y < roof - 0.6; y += 3.3) { const l = 0.5 + roll() * 0.6, w = x1 - x0; o.block([(x0 + x1) / 2, y, (z1 - l) / 2], [w, 0.26, -z1 - l], STILL, tone(CONCRETE, 0.5)); }
  if (big < 1.6 || !rubble) return o.geometry();
  const xs = ring.map((p) => p[0]), w0 = Math.min(...xs), w1 = Math.max(...xs), many = Math.min(60, Math.round((w1 - w0) * 7 * rubble));
  for (let i = 0; i < many; i++) {
    const s = 0.09 + roll() ** 3 * 0.5, z = 1.1 - roll() * Math.min(deep, 4.5), kind = roll(), x = w0 - 0.3 + roll() * (w1 - w0 + 0.6), aside = Math.abs(x) / Math.max(w1, -w0); // most of it at the sides, as whatever came through has swept the middle
    if (roll() > 0.25 + aside * 0.8) continue;
    o.block([x, floor + s * 0.22, z], [s * (1 + roll()), s * 0.6, s], new THREE.Euler(roll() * 0.7, roll() * 6, roll() * 0.7), tone(kind < 0.55 ? BRICK : kind < 0.85 ? CONCRETE : PLASTER, (0.7 + roll() * 0.5) * dim(z)));
  }
  for (let i = 0; i < 3; i++) { const l = 1 + roll() * 1.6; o.block([w0 + roll() * (w1 - w0), floor + 0.25, -0.4 - roll() * 1.5], [0.12, 0.1, l], new THREE.Euler(roll() * 0.5, roll() * 6, 0), tone(WOOD, 0.8)); }
  return o.geometry();
}
const STILL = new THREE.Euler();
