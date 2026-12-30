/** Small pieces that break off a wall, fall, bounce once or twice and lie where they land. All of them are one draw call, and those that lie still cost no sums. No graphics but the one mesh. */
import * as THREE from 'three';
import { dice } from './shell';

/** So many fall at once, and so many there are in all. Then the oldest that lie there sink away. */
export const MANY = { moving: 260, all: 900 } as const;
const G = 9.81, FREE = 0, FALLS = 1, LIES = 2, ABOARD = 3, LEAVES = 4;
const FADE = 0.9, CELL = 0.22, HEAP = 0.32, SLOTS = 4096; // seconds, and metres: the squares a heap is measured in, and how high it gets

/** What there is under a piece, and what knocks it aside. */
export interface Under {
  /** The ground at a place, or what one could stand on there from the height `y`. */
  ground(x: number, z: number, y: number): number | undefined;
  /** The roof of a tram, if one stands there, and whether that tram moves. */
  roof?(x: number, z: number): number | undefined; readonly rolls?: boolean;
  /** Feet, wheels and trams: x, y, z, how wide, and how fast in x and z, one after the other. */
  readonly movers?: ArrayLike<number>; readonly many?: number;
}
export interface Burst {
  /** Where on the wall, and which way out of that. */ at: THREE.Vector3; out: THREE.Vector3;
  many: number; /** The largest, metres. */ big: number; /** Metres a second. */ go: number;
  /** From how far to each side they come, and how far up and down. */ wide: number; high: number;
  /** The colour of the wall, and how much of it is glass and wood, 0 to 1. */ tint: THREE.Color; glass?: number; wood?: number;
  /** These colours and no others, for what is no wall. */ mix?: readonly THREE.Color[];
  /** A tram goes this way through it. */ along?: THREE.Vector3;
  /** The room behind a hole a tram has made. */ room?: { half: number; deep: number; floor: number };
  /** Cubes of glass; how whatever they fall from moves; and the floor that they are gone on, as others lie there already (vehicle/glazing.ts). */ cubes?: boolean; drift?: THREE.Vector3; gone?: number;
  /** What sticks out under it, triangles that lie more or less level: nine numbers each. */ ledges?: Float32Array;
}
const BRICK = new THREE.Color('#7e4030'), STONE = new THREE.Color('#8b867b'), LIME = new THREE.Color('#b5ada0'), GLASS = new THREE.Color('#b9d2d6'), WOOD = new THREE.Color('#5f4326'), CUBE = new THREE.Color('#d3e8e8');

/** A lump whose corners are knocked off, but for those it lies on: as large as a box of 1 metre, and never larger. */
function lump(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position as THREE.BufferAttribute, roll = dice(0.41), at = new Map<string, readonly [number, number, number]>();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = `${x} ${y} ${z}`; let c = at.get(k); if (!c) at.set(k, c = [x * (0.62 + 0.38 * roll()), y < 0 ? y : y * (0.45 + 0.55 * roll()), z * (0.62 + 0.38 * roll())]);
    p.setXYZ(i, ...c);
  }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}

export class Bits {
  readonly mesh: THREE.InstancedMesh;
  private readonly p = new Float32Array(MANY.all * 3); private readonly v = new Float32Array(MANY.all * 3); private readonly q = new Float32Array(MANY.all * 4); private readonly w = new Float32Array(MANY.all * 3); private readonly s = new Float32Array(MANY.all * 3);
  private readonly state = new Uint8Array(MANY.all); private readonly age = new Float32Array(MANY.all); private readonly born = new Float64Array(MANY.all); private readonly raised = new Float32Array(MANY.all); private readonly cell = new Int32Array(MANY.all).fill(-1);
  private readonly from: (Burst | undefined)[] = Array.from({ length: MANY.all });
  /** How high it is heaped up, by squares on the ground. */
  private readonly heap = new Float32Array(SLOTS); private readonly whose = new Float64Array(SLOTS);
  private turn = 0; private moves = 0; private there = 0; private top = 0; private slow = 1 / 60;

  constructor() {
    this.mesh = new THREE.InstancedMesh(lump(), new THREE.MeshStandardMaterial({ roughness: 0.95 }), MANY.all);
    this.mesh.setColorAt(0, STONE); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.name = 'bits'; this.mesh.userData.flesh = true; // no shot stops at them
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  get count(): number { return this.there; }
  get moving(): number { return this.moves; }
  /** Where each of them is, for the tests. */
  *each(): Iterable<{ x: number; y: number; z: number; low: number; lies: boolean }> { for (let i = 0; i < this.top; i++) if (this.state[i]) yield { x: this.p[i * 3], y: this.p[i * 3 + 1], z: this.p[i * 3 + 2], low: this.p[i * 3 + 1] - this.tall(i) * (this.state[i] === LEAVES ? Math.max(0, 1 - this.age[i] / FADE) : 1), lies: this.state[i] === LIES || this.state[i] === ABOARD }; }

  clear(): void { this.state.fill(FREE); this.from.fill(undefined); this.cell.fill(-1); this.heap.fill(0); this.whose.fill(0); this.moves = this.there = this.top = this.mesh.count = 0; }

  /** Breaks them off. There are fewer far from the `eye`, and where pictures take long. */
  burst(b: Burst, eye?: THREE.Vector3): void {
    const far = eye ? eye.distanceTo(b.at) : 0, many = Math.round(b.many * Math.min(1, Math.max(0.3, 1.25 - far / 90)) * (this.slow > 1 / 32 ? 0.55 : 1)), roll = Math.random, ux = b.out.z, uz = -b.out.x;
    for (let n = 0; n < many && this.moves < MANY.moving; n++) {
      const i = this.slot(); if (i < 0) return; const j = i * 3, kind = roll(), glass = b.glass ?? 0, wood = b.wood ?? 0;
      const size = 0.022 + Math.random() * 0.03 + b.big * roll() ** (n < many * 0.12 ? 1 : 4);
      let c: THREE.Color, sx = size * (0.8 + roll() * 0.7), sy = size * (0.4 + roll() * 0.35), sz = size * (0.6 + roll() * 0.5);
      if (b.mix) { c = b.mix[Math.floor(roll() * b.mix.length)]; if (roll() < 0.6) { sx *= 1.8; sz *= 0.5; sy = Math.min(sy, sz); } } // long and thin ones, as splinters are
      else if (kind < glass) { c = GLASS; sy = 0.008; sx = Math.min(0.2, sx * 1.3); sz = Math.min(0.14, sz); }
      else if (kind < glass + wood) { c = WOOD; sx *= 2.2; sz *= 0.45; sy = Math.min(sy, sz); }
      else { const k = roll(); if (k < 0.45) { c = b.tint; sy = Math.min(sy, 0.012 + size * 0.2); } else c = k < 0.75 ? BRICK : k < 0.9 ? STONE : LIME; }
      if (b.cubes) { c = CUBE; sx = sy = sz = 0.011 + 0.013 * roll(); }
      this.s[j] = sx; this.s[j + 1] = sy; this.s[j + 2] = sz;
      const across = (roll() * 2 - 1) * b.wide, up = (roll() * 2 - 1) * b.high, off = Math.max(sx, sz) * 0.6 + 0.02, k = b.go * (0.25 + 0.75 * roll()) * Math.min(1, 0.09 / size + 0.45), inside = !!b.along && roll() < 0.55; // the heavy ones do not fly as far
      this.p[j] = b.at.x + ux * across + b.out.x * (inside ? -0.3 : off); this.p[j + 1] = b.at.y + up; this.p[j + 2] = b.at.z + uz * across + b.out.z * (inside ? -0.3 : off);
      const side = (roll() * 2 - 1) * (0.35 * k + 0.5) + across * 0.5, to = inside ? b.along! : b.out;
      this.v[j] = to.x * k + ux * side; this.v[j + 1] = roll() * 0.55 * k + up * 0.4; this.v[j + 2] = to.z * k + uz * side; if (b.drift) { this.v[j] += b.drift.x; this.v[j + 1] -= 0.2 * k; this.v[j + 2] += b.drift.z; }
      for (let a = 0; a < 3; a++) this.w[j + a] = (roll() * 2 - 1) * Math.min(16, 0.6 / size + 3);
      Q.set(roll() - 0.5, roll() - 0.5, roll() - 0.5, roll() - 0.5).normalize().toArray(this.q, i * 4);
      this.state[i] = FALLS; this.age[i] = 0; this.born[i] = ++this.turn; this.from[i] = b; this.moves++; this.there++; this.top = Math.max(this.top, i + 1);
      this.mesh.setColorAt(i, C.copy(c).multiplyScalar(0.72 + roll() * 0.5)); this.write(i, 1);
    }
    this.mesh.instanceColor!.needsUpdate = true; this.show();
  }
  /** A place for one more: a free one, or else that of the oldest one lying there. */
  private slot(): number {
    let oldest = -1; for (let i = 0; i < MANY.all; i++) { if (this.state[i] === FREE) return i; if (this.state[i] !== FALLS && (oldest < 0 || this.born[i] < this.born[oldest])) oldest = i; }
    if (oldest >= 0) this.gone(oldest); return oldest;
  }
  private gone(i: number): void { this.lift(i); if (this.state[i] === FALLS) this.moves--; this.state[i] = FREE; this.from[i] = undefined; this.there--; this.write(i, 0); }

  /** How far it reaches down from its middle, as it is turned now. */
  private tall(i: number): number {
    const { q, s } = this, a = i * 4, j = i * 3, x = q[a], y = q[a + 1], z = q[a + 2], w = q[a + 3];
    return (Math.abs(2 * (x * y + z * w)) * s[j] + Math.abs(1 - 2 * (x * x + z * z)) * s[j + 1] + Math.abs(2 * (y * z - x * w)) * s[j + 2]) / 2;
  }
  private square(x: number, z: number, make: boolean): number {
    const a = Math.floor(x / CELL), b = Math.floor(z / CELL), id = (a + 65536) * 131072 + b + 65536 + 1; let k = Math.abs(Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) % SLOTS;
    for (let n = 0; n < 8; n++, k = (k + 1) % SLOTS) { if (this.whose[k] === id) return k; if (make && this.heap[k] <= 1e-4) { this.whose[k] = id; this.heap[k] = 0; return k; } }
    return -1;
  }
  /** Lets go of its share of the heap, and lets those fall that lay on it. */
  private lift(i: number): void {
    const k = this.cell[i]; if (k < 0) return; this.cell[i] = -1; this.heap[k] = Math.max(0, this.heap[k] - this.raised[i]);
    for (let o = 0; o < this.top; o++) if (this.cell[o] === k && this.born[o] > this.born[i] && this.state[o] === LIES && this.moves < MANY.moving) this.wake(o);
  }
  private wake(i: number): void { if (this.state[i] === LIES || this.state[i] === ABOARD) { this.state[i] = FALLS; this.age[i] = 0; this.moves++; this.lift(i); } }

  /** What it would land on at a place, and whether that is a tram. */
  private floor(i: number, under: Under): number {
    const j = i * 3, { p } = this, x = p[j], y = p[j + 1], z = p[j + 2], b = this.from[i]!; onTram = false;
    const d = (x - b.at.x) * b.out.x + (z - b.at.z) * b.out.z; if (b.gone !== undefined) return b.gone; if (b.room && d < 0) return this.heaped(x, z, b.room.floor);
    let f = under.ground(x, z, y + 0.3) ?? -Infinity; const l = b.ledges;
    if (l) for (let k = 0; k < l.length; k += 9) {
      const ax = l[k], az = l[k + 2], ex = l[k + 3] - ax, ez = l[k + 5] - az, gx = l[k + 6] - ax, gz = l[k + 8] - az, det = ex * gz - ez * gx, u = ((x - ax) * gz - (z - az) * gx) / det, v = (ex * (z - az) - ez * (x - ax)) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) { const h = l[k + 1] + (l[k + 4] - l[k + 1]) * u + (l[k + 7] - l[k + 1]) * v; if (h > f && h < y + 0.12) f = h; }
    }
    f = this.heaped(x, z, f);
    const r = under.roof?.(x, z); if (r !== undefined && r > f && y > r - 0.35) { onTram = true; return r; }
    return f;
  }
  private heaped(x: number, z: number, f: number): number { const k = this.square(x, z, false); return k < 0 ? f : f + this.heap[k]; }

  step(dt: number, under: Under): void {
    this.slow += (Math.min(0.1, dt) - this.slow) * 0.02; if (!this.there || !dt) return;
    const { movers, many = 0 } = under; if (movers) for (let m = 0; m < many; m++) this.knock(movers, m * 6);
    let any = this.moves > 0;
    for (let i = 0; i < this.top; i++) {
      const how = this.state[i]; if (how === FREE || how === LIES) continue;
      if (how === ABOARD) { const j = i * 3, r = under.roof?.(this.p[j], this.p[j + 2]); if (under.rolls || r === undefined || Math.abs(r - (this.p[j + 1] - this.s[j + 1] / 2)) > 0.06) this.wake(i); continue; }
      if (how === LEAVES) { any = true; this.age[i] += dt; if (this.age[i] > FADE) this.gone(i); else { this.p[i * 3 + 1] -= this.s[i * 3 + 1] * dt / FADE / 2; this.write(i, 1 - this.age[i] / FADE); } continue; }
      for (let left = Math.min(dt, 0.1); left > 1e-6 && this.state[i] === FALLS; left -= 1 / 50) this.fall(i, Math.min(left, 1 / 50), under);
      this.write(i, 1);
    }
    // Near the most there may be, the oldest go before there is need, so that none is seen to vanish.
    if (this.there > MANY.all * 0.93) { let o = -1; for (let i = 0; i < this.top; i++) if (this.state[i] === LIES && (o < 0 || this.born[i] < this.born[o])) o = i; if (o >= 0) { this.lift(o); this.state[o] = LEAVES; this.age[o] = 0; any = true; } }
    if (any) this.show();
  }
  private fall(i: number, dt: number, under: Under): void {
    const { p, v, w, q, s } = this, j = i * 3, a = i * 4, b = this.from[i]!; this.age[i] += dt;
    v[j + 1] -= G * dt; const air = Math.exp(-dt * 0.25); v[j] *= air; v[j + 2] *= air;
    p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
    const hx = w[j] * dt / 2, hy = w[j + 1] * dt / 2, hz = w[j + 2] * dt / 2, x = q[a], y = q[a + 1], z = q[a + 2], o = q[a + 3];
    Q.set(x + hx * o + hy * z - hz * y, y + hy * o + hz * x - hx * z, z + hz * o + hx * y - hy * x, o - hx * x - hy * y - hz * z).normalize().toArray(q, a);
    // Never back through the wall it came from, but in the hole of a tram, and there no further than the room goes.
    const wide = Math.max(s[j], s[j + 2]) / 2, dx = p[j] - b.at.x, dz = p[j + 2] - b.at.z, d = dx * b.out.x + dz * b.out.z, u = dx * b.out.z - dz * b.out.x, { room } = b;
    let least = wide * 0.6; if (room && Math.abs(u) < room.half - (d < 0 ? 0 : wide)) least = wide - room.deep;
    if (room && d < 0 && Math.abs(u) > room.half - wide) { const k = Math.sign(u) * (room.half - wide) - u; if (d < -0.05) { p[j] += b.out.z * k; p[j + 2] -= b.out.x * k; const side = v[j] * b.out.z - v[j + 2] * b.out.x; v[j] -= b.out.z * side * 1.3; v[j + 2] += b.out.x * side * 1.3; least = wide - room.deep; } }
    if (d < least && !b.drift) { const n = v[j] * b.out.x + v[j + 2] * b.out.z; p[j] += b.out.x * (least - d); p[j + 2] += b.out.z * (least - d); if (n < 0) { v[j] -= b.out.x * n * 1.3; v[j + 2] -= b.out.z * n * 1.3; } }
    const f = this.floor(i, under), h = this.tall(i); if (f === -Infinity) { if (this.age[i] > 6) this.gone(i); return; }
    if (p[j + 1] - h > f) return;
    if (b.gone !== undefined) return this.gone(i);
    p[j + 1] = f + h; const hard = -v[j + 1];
    if (hard > 0.7) { v[j + 1] = hard * (0.14 + 0.22 * Math.random()); v[j] = v[j] * 0.62 + (Math.random() - 0.5) * hard * 0.16; v[j + 2] = v[j + 2] * 0.62 + (Math.random() - 0.5) * hard * 0.16; for (let k = 0; k < 3; k++) w[j + k] = w[j + k] * 0.5 + (Math.random() - 0.5) * Math.min(8, hard * 2); return; }
    // It slides, and tips over on its flat side.
    v[j + 1] = 0; const slide = Math.hypot(v[j], v[j + 2]), slower = Math.max(0, 1 - (5.5 * dt) / Math.max(1e-4, slide)); v[j] *= slower; v[j + 2] *= slower; const calm = Math.exp(-dt * 14); for (let k = 0; k < 3; k++) w[j + k] *= calm;
    Q.fromArray(q, a); UP.set(0, 1, 0).applyQuaternion(Q); const flip = UP.y < 0 ? -1 : 1, lean = Math.acos(Math.min(1, Math.abs(UP.y)));
    if (lean > 0.02) { UP.multiplyScalar(flip); AX.set(-UP.z, 0, UP.x); if (AX.lengthSq() < 1e-10) AX.set(1, 0, 0); T.setFromAxisAngle(AX.normalize(), Math.min(lean, dt * 9)); Q.premultiply(T).normalize().toArray(q, a); p[j + 1] = f + this.tall(i); }
    if (lean > 0.02 || slower > 0 || (onTram && under.rolls)) return;
    this.state[i] = onTram ? ABOARD : LIES; this.moves--; v[j] = v[j + 2] = 0; p[j + 1] = f + this.tall(i);
    if (onTram) return;
    const k = this.square(p[j], p[j + 2], true); if (k < 0) return; // the next one there lies on it
    const more = Math.min(Math.max(0, HEAP - this.heap[k]), s[j + 1] * Math.min(1, (s[j] * s[j + 2] * 1.6) / (CELL * CELL))); this.cell[i] = k; this.raised[i] = more; this.heap[k] += more;
  }
  /** Something goes through them. */
  private knock(m: ArrayLike<number>, k: number): void {
    const x = m[k], y = m[k + 1], z = m[k + 2], r = m[k + 3], vx = m[k + 4], vz = m[k + 5], fast = Math.hypot(vx, vz), { p, v } = this; if (fast < 0.2) return;
    for (let i = 0; i < this.top; i++) {
      if (this.state[i] === FREE || this.state[i] === LEAVES) continue; const j = i * 3, dx = p[j] - x, dz = p[j + 2] - z, d2 = dx * dx + dz * dz; if (d2 > r * r || p[j + 1] < y - 0.4 || p[j + 1] > y + 1.2) continue;
      if (this.state[i] !== FALLS) { if (this.moves >= MANY.moving) continue; this.wake(i); }
      const d = Math.sqrt(d2) || 1, push = Math.min(3, fast * 0.45) + 0.3; v[j] = vx * 0.45 + (dx / d) * push; v[j + 2] = vz * 0.45 + (dz / d) * push; v[j + 1] = Math.max(v[j + 1], Math.min(1.6, fast * 0.25) * Math.random()); this.w[j] = vz * 2; this.w[j + 2] = -vx * 2;
    }
  }
  private write(i: number, k: number): void {
    const j = i * 3; M.compose(P.fromArray(this.p, j), Q.fromArray(this.q, i * 4), S.fromArray(this.s, j).multiplyScalar(k)); M.toArray(this.mesh.instanceMatrix.array, i * 16);
  }
  private show(): void { while (this.top && this.state[this.top - 1] === FREE) this.top--; this.mesh.count = this.top; this.mesh.instanceMatrix.needsUpdate = true; }
}
let onTram = false;
const Q = new THREE.Quaternion(), T = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(), AX = new THREE.Vector3(), M = new THREE.Matrix4(), C = new THREE.Color();
