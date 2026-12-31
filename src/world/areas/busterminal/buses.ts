/**
 * The buses at the terminal: some stand at their platforms, and a few drive round, in from Schweigaards gate, to a bay or a stop, and out again. They keep
 * to their lanes and wait for whoever is in the way. Cars, the van and people see them as they see trams (`views`). No graphics but in `Buses`.
 */
import * as THREE from 'three';
import { around } from '../../../lean';
import { lean } from '../../../phone';
import { moving } from '../../../shade/lamps';
import { rooms } from '../../../shade/rooms';
import { underAll } from '../../../shade/under';
import type { TramView } from '../../traffic/drivers';
import { BUILDS, HALF, bus, type Kind } from './busmodel';
import { LOOPS, ROUND, TURN, WAY, at, bay, type Spot2 } from './plan';

/** The red of the town's buses, the green of the region's, and coaches in dark grey, white and blue. */
const PAINT = { red: '#d3121c', green: '#86c020', dark: '#3a4147', white: '#e8e9e6', blue: '#27408a' } as const;
type Paint = keyof typeof PAINT;
type Model = 'town' | 'long' | 'bendy' | 'coach';
export const LENGTH: Record<Model, number> = { town: BUILDS.town.long, long: BUILDS.long.long, bendy: BUILDS.head.long + 1 + BUILDS.tail.long, coach: BUILDS.coach.long };

/** A line to drive along, evenly spaced, with rounded corners. */
export interface Line { p: readonly Spot2[]; length: number }
const STEP = 0.5;
export function line(points: readonly Spot2[], round = 5): Line {
  const fine: Spot2[] = [points[0]], long = (a: Spot2, b: Spot2): number => Math.hypot(b[0] - a[0], b[1] - a[1]), go = (a: Spot2, b: Spot2, d: number): Spot2 => { const l = long(a, b) || 1; return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l]; };
  for (let i = 1; i < points.length - 1; i++) { const [a, b, c] = [points[i - 1], points[i], points[i + 1]], r = Math.min(round, long(a, b) / 2, long(b, c) / 2), p = go(b, a, r), q = go(b, c, r); for (let k = 0; k <= 6; k++) { const t = k / 6, s = 1 - t; fine.push([p[0] * s * s + b[0] * 2 * s * t + q[0] * t * t, p[1] * s * s + b[1] * 2 * s * t + q[1] * t * t]); } }
  fine.push(points[points.length - 1]);
  const out: Spot2[] = [fine[0]]; let left = STEP;
  for (let i = 1; i < fine.length; i++) { let a = fine[i - 1]; const b = fine[i]; for (let l = long(a, b); l >= left; l = long(a, b)) { a = go(a, b, left); out.push(a); left = STEP; } left -= long(a, b); }
  return { p: out, length: (out.length - 1) * STEP };
}
export function on(l: Line, s: number): Spot2 { const k = Math.max(0, Math.min(l.p.length - 1.001, s / STEP)), i = Math.floor(k), f = k - i, [a, b] = [l.p[i], l.p[i + 1]]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
/** Metres along it nearest to a place. */
const nearest = (l: Line, [u, v]: Spot2): number => { let best = 0, d = Infinity; l.p.forEach((q, i) => { const e = Math.hypot(q[0] - u, q[1] - v); if (e < d) { d = e; best = i * STEP; } }); return best; };

/** One way through: along a line, forwards or back, as far as the front axle comes, and how long it stands there. */
export interface Leg { line: Line; from: number; to: number; wait: number }
const ring: Line = line([...ROUND, ...TURN.slice(1), ...ROUND.slice(1, 4)]);
/** Where the ring is closed: the end of the turn is where the round begins. */
const CLOSED = ring.length - (() => { const l = line(ROUND.slice(0, 4)); return l.length; })();
const part = (a: Spot2, b: Spot2): [number, number] => [nearest(ring, a), nearest(ring, b)];
/** Round to bay `n`, in, out again backwards, and on. */
export function toBay(n: number, wait = 26): Leg[] {
  const [s] = part(bay(n, -31), bay(n, -31)), a = on(ring, s), corner = bay(n, (a[1] - 0.1) / WAY[1]), start: Spot2 = [corner[0] - 26, a[1] + 0.3], from = nearest(ring, start), p = on(ring, from), way = line([on(ring, from - 14), p, [corner[0], p[1] - 0.35], bay(n, 0.3)], 11);
  return [{ line: ring, from: 0, to: from, wait: 0 }, { line: way, from: 14, to: way.length, wait }, { line: way, from: way.length, to: 14, wait: 3 }, { line: ring, from, to: CLOSED, wait: 0 }];
}
/** Round to one of the stops in the west, C1 to C3: `u` is where the front comes to stand. */
export function toStop(n: 1 | 2 | 3, u: number, wait = 22): Leg[] {
  const l = LOOPS[n - 1], from = nearest(ring, l[0]), till = nearest(ring, l[l.length - 1]) + 24, way = line([on(ring, from - 12), on(ring, from - 6), ...l, ...[-18, -12, -6, 0, 6].map((d) => on(ring, till + d))], 6), stop = nearest(way, [u - 2.7, on(way, nearest(way, [u, l[3][1]]))[1]]), end = nearest(way, on(ring, till)); // so far on that the last of it has left the loop as well
  return [{ line: ring, from: 0, to: from, wait: 0 }, { line: way, from: nearest(way, l[0]), to: stop, wait }, { line: way, from: stop, to: end, wait: 0 }, { line: ring, from: till, to: CLOSED, wait: 0 }];
}

interface Section { kind: Kind; /** The middle of its front, and the way it points, on the ground of the building. */ u: number; v: number; du: number; dv: number }
interface Standing { model: Model; paint: Paint; /** The middle of its front, and the way it points. */ front: Spot2; way: Spot2 }
const unit = (a: Spot2, b: Spot2): Spot2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
/** Beside a platform whose edge runs from a to b, in the way they drive, with their right side to it; the front at b. */
const beside = (a: Spot2, b: Spot2, back = 0): { front: Spot2; way: Spot2 } => { const [x, y] = unit(a, b), off = HALF + 0.22; return { front: [b[0] - x * back + y * off, b[1] - y * back - x * off], way: [x, y] }; };
const inBay = (n: number, model: Model, paint: Paint): Standing => ({ model, paint, front: bay(n, 3), way: WAY });
/** Those that stand: at the bays, along the street, in the west, and those that wait under the store. */
export const STANDS: readonly Standing[] = [
  inBay(2, 'coach', 'dark'), inBay(3, 'coach', 'white'), inBay(8, 'coach', 'dark'), inBay(10, 'coach', 'blue'), inBay(13, 'long', 'green'), inBay(16, 'long', 'green'), inBay(17, 'coach', 'white'), inBay(18, 'town', 'green'),
  { model: 'town', paint: 'green', ...beside([66.2, 24.6], [52.8, 22], 0.6) }, { model: 'long', paint: 'green', ...beside([-52, 22.4], [-84, 21.9], 9) }, { model: 'town', paint: 'red', ...beside([106.4, 24.7], [93.2, 22.1], 0.6) }, { model: 'long', paint: 'green', ...beside([-75.9, 6.7], [-62.6, 6.7], 0.4) },
  { model: 'coach', paint: 'dark', front: [92, -24.6], way: [1, 0.02] }, { model: 'coach', paint: 'white', front: [107.5, -24.4], way: [1, 0.02] }, { model: 'long', paint: 'green', front: [124.5, -23.6], way: [1, 0.05] },
];
const TRIPS: readonly { model: Model; paint: Paint; legs: Leg[]; at: number }[] = [
  { model: 'long', paint: 'green', legs: toBay(6), at: 0.05 }, { model: 'bendy', paint: 'red', legs: toStop(2, -63.4), at: 0.3 }, { model: 'coach', paint: 'dark', legs: toBay(11, 34), at: 0.55 }, { model: 'town', paint: 'green', legs: toStop(3, -52, 18), at: 0.8 },
];

const TOP = 6.2, LANE = 5, BACK = 1.5, GAIN = 0.9, BRAKE = 1.6, /** Metres kept to whoever is in the way. */ ROOM = 3.2, /** From the front to the front axle, and to the one it follows with. */ AXLE = 2.7;
/** One that drives. */
export class Bus {
  leg = 0; s: number; v = 0; wait = 0;
  constructor(readonly model: Model, readonly paint: Paint, readonly legs: readonly Leg[], share = 0) { let left = legs.slice(0, 1).reduce((n, l) => n + Math.abs(l.to - l.from), 0) * share; this.s = legs[0].from; for (const l of legs) { const d = Math.abs(l.to - l.from); if (left <= d) { this.s = l.from + Math.sign(l.to - l.from) * left; break; } left -= d; this.leg++; } }
  get long(): number { return LENGTH[this.model]; }
  get now(): Leg { return this.legs[this.leg]; }
  get back(): boolean { return this.now.to < this.now.from; }
  /** The place of something `d` metres behind the front axle. */
  spot(d: number): Spot2 { const { line, from } = this.now, s = this.s - d; if (s >= 0 || line !== ring) return s >= 0 ? on(line, s) : this.before(line, s, from); return on(ring, CLOSED + s); }
  private before(l: Line, s: number, _from: number): Spot2 { const a = on(l, 0), b = on(l, 1); return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]; }
  sections(): Section[] {
    const head = this.model === 'bendy' ? BUILDS.head : BUILDS[this.model], base = head.axles[1] - head.axles[0], f = this.spot(0), r = this.spot(base), [du, dv] = unit(r, f), front: Spot2 = [f[0] + du * AXLE, f[1] + dv * AXLE];
    const first: Section = { kind: this.model === 'bendy' ? 'head' : this.model, u: front[0], v: front[1], du, dv }; if (this.model !== 'bendy') return [first];
    const joint: Spot2 = [front[0] - du * (head.long + 0.5), front[1] - dv * (head.long + 0.5)], axle = this.spot(head.long + 1 + BUILDS.tail.axles[0] - AXLE), [tu, tv] = unit(axle, joint);
    return [first, { kind: 'tail', u: joint[0] - tu * 0.5, v: joint[1] - tv * 0.5, du: tu, dv: tv }];
  }
  /** One step. `blocked` tells whether somebody is within `room` metres of a place, other than itself. */
  step(dt: number, blocked: (p: Spot2, room: number) => boolean): void {
    if (this.wait > 0) { this.wait -= dt; this.v = 0; return; }
    const { line: l, to, wait } = this.now, dir = this.back ? -1 : 1, left = Math.abs(to - this.s), stops = wait > 0;
    let most = this.back ? BACK : l === ring ? TOP : LANE; if (stops) most = Math.min(most, Math.sqrt(2 * 0.7 * Math.max(0, left)) + 0.12);
    // Slower round corners: by how much the way turns over the next metres.
    const p = this.spot(0), q = this.spot(-dir * 5), r = this.spot(-dir * 10), turn = Math.abs(Math.atan2(q[0] - p[0], q[1] - p[1]) - Math.atan2(r[0] - q[0], r[1] - q[1])), bend = Math.min(turn, 2 * Math.PI - turn); if (!this.back && bend > 0.05) most = Math.min(most, Math.max(2, Math.sqrt(0.9 * (5 / bend))));
    const reach = this.v ** 2 / (2 * BRAKE) + ROOM, end = this.back ? this.long - AXLE : AXLE; for (let d = 1; d < reach; d += 1.2) if (blocked(this.spot(this.back ? end + d : -end - d), 1.75)) { most = d < ROOM ? 0 : Math.min(most, Math.sqrt(2 * BRAKE * 0.7 * Math.max(0, d - ROOM))); break; }
    this.v = most < this.v ? Math.max(most, this.v - BRAKE * dt) : Math.min(most, this.v + GAIN * dt); this.s += dir * Math.min(left, this.v * dt);
    if (Math.abs(to - this.s) < 0.06) { this.s = to; this.wait = wait; const last = this.leg; this.leg = (this.leg + 1) % this.legs.length; const next = this.now; this.s = next.from; if (next.line !== this.legs[last].line || next.from !== to) { /* the same place on another line */ } }
  }
}

/** Points along the middle of one, front first, as cars see a tram. */
const points = (s: readonly Section[]): Spot2[] => s.flatMap(({ kind, u, v, du, dv }) => { const { long } = BUILDS[kind], n = Math.ceil((long - 2.4) / 1.5); return Array.from({ length: n + 1 }, (_, i): Spot2 => { const d = 1.2 + ((long - 2.4) * i) / n; return [u - du * d, v - dv * d]; }); });
const still = ({ model, front, way }: Standing): Section[] => { const [u, v] = front, [du, dv] = unit([0, 0], way); if (model !== 'bendy') return [{ kind: model, u, v, du, dv }]; const d = BUILDS.head.long + 1; return [{ kind: 'head', u, v, du, dv }, { kind: 'tail', u: u - du * d, v: v - dv * d, du, dv }]; };

/** So near, in metres, that they move and are met; so near that they are drawn. */
const AWAKE = 320, SEEN = 420;
const m4 = new THREE.Matrix4(), dir = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), tint = new THREE.Color();
export class Buses {
  readonly group = new THREE.Group();
  /** Everybody else who may be in their way: cars, the van, people. Said by whoever knows. */
  others: () => Iterable<{ x: number; z: number }> = () => [];
  readonly driving: readonly Bus[] = TRIPS.slice(0, lean ? 2 : 4).map((t) => new Bus(t.model, t.paint, t.legs, t.at));
  private readonly standing = STANDS.filter((_, i) => !lean || i % 2 === 0).map((s) => ({ paint: s.paint, parts: still(s) }));
  private readonly meshes = new Map<Kind, THREE.InstancedMesh[]>();
  private stood?: TramView[];
  private seen = false;

  constructor(private readonly land: (u: number, v: number) => number) {
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.12 }), trim = rooms(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.15 }), { many: 0.97, strength: 0.2 }), lit = new THREE.MeshBasicMaterial({ vertexColors: true }), many = new Map<Kind, number>();
    for (const { parts } of [...this.standing, ...this.driving.map((b) => ({ parts: b.sections() }))]) for (const p of parts) many.set(p.kind, (many.get(p.kind) ?? 0) + 1);
    for (const [kind, n] of many) {
      const g = bus(kind), list = [new THREE.InstancedMesh(g.paint, paint, n), new THREE.InstancedMesh(g.trim, trim, n), new THREE.InstancedMesh(g.lit, lit, n)]; underAll(list[0], HALF * 2, BUILDS[kind].long, 0.5);
      list.forEach((m, i) => { around(m, 16); m.frustumCulled = false; m.castShadow = i < 2; m.receiveShadow = i < 2; m.count = 0; this.group.add(m); }); list[0].setColorAt(0, tint); this.meshes.set(kind, list);
    }
  }

  private view(parts: readonly Section[], v: number, ahead: Spot2[] = []): TramView { const lift = ([u, w]: Spot2): { x: number; y: number; z: number } => { const [x, z] = at(u, w); return { x, y: this.land(u, w), z }; }, [a, b] = [at(0, 0), at(parts[0].du, parts[0].dv)]; return { body: points(parts).map(lift), ahead: ahead.map(lift), dx: b[0] - a[0], dz: b[1] - a[1], v, bus: true }; }
  /** Those with a part within `r` metres of a place. */
  views(x: number, z: number, r: number): TramView[] {
    if (!this.seen) return [];
    this.stood ??= this.standing.map((s) => this.view(s.parts, 0));
    const near = (t: TramView): boolean => t.body.some((p) => Math.hypot(p.x - x, p.z - z) < r);
    return [...this.stood.filter(near), ...this.driving.map((b) => this.view(b.sections(), b.back ? -b.v : b.v, b.back ? [] : Array.from({ length: Math.ceil((8 + b.v * 3) / 2.5) }, (_, i) => b.spot(-AXLE - 2 - i * 2.5)))).filter(near)];
  }

  update(camera: THREE.Vector3, dt: number, away: number): void {
    this.seen = away < AWAKE; this.group.visible = away < SEEN; if (!this.group.visible) return;
    if (dt > 0 && this.seen) {
      const all: Spot2[] = [], o = at(0, 0); for (const p of this.others()) { if (Math.abs(p.x - camera.x) > 400 || Math.abs(p.z - camera.z) > 400) continue; const x = p.x - o[0], z = p.z - o[1], [e, f] = [at(1, 0)[0] - o[0], at(1, 0)[1] - o[1]]; all.push([x * e + z * f, z * e - x * f]); }
      const bodies = this.driving.map((b) => points(b.sections()));
      for (let t = Math.min(dt, 0.25); t > 1e-6; t -= 0.05) this.driving.forEach((b, i) => { const near = (p: Spot2, r: number): boolean => all.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < r) || bodies.some((l, j) => j !== i && l.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < r + 0.9)); b.step(Math.min(t, 0.05), near); bodies[i] = points(b.sections()); });
    }
    const count = new Map<Kind, number>();
    const put = ({ kind, u, v, du, dv }: Section, paint: Paint): void => {
      const list = this.meshes.get(kind)!, n = count.get(kind) ?? 0, { long, axles } = BUILDS[kind], a: Spot2 = [u - du * axles[0], v - dv * axles[0]], last = axles[axles.length - 1] === axles[0] ? 0 : axles[axles.length - 1], b: Spot2 = [u - du * last, v - dv * last], ya = this.land(...a), yb = this.land(...b), run = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, slope = (ya - yb) / run, [x, z] = at(u, v), [x1, z1] = at(u + du, v + dv);
      dir.set(x1 - x, slope, z1 - z).normalize(); side.crossVectors(dir, up.set(0, 1, 0)).normalize(); up.crossVectors(side, dir); m4.makeBasis(side, up, dir.negate()).setPosition(x, ya + slope * axles[0], z);
      list.forEach((m) => m.setMatrixAt(n, m4)); list[0].setColorAt(n, tint.set(PAINT[paint])); count.set(kind, n + 1); void long;
    };
    for (const s of this.standing) for (const p of s.parts) put(p, s.paint);
    for (const b of this.driving) { const parts = b.sections(); for (const p of parts) put(p, b.paint); if (moving.dark) { const { u, v, du, dv } = parts[0], { long } = BUILDS[parts[0].kind], [x, z] = at(u - (du * long) / 2, v - (dv * long) / 2), [a, c] = [at(0, 0), at(du, dv)]; moving.car(x, this.land(u, v), z, c[0] - a[0], c[1] - a[1], long, 0.95, 0.75); } }
    for (const [kind, list] of this.meshes) for (const m of list) { m.count = count.get(kind) ?? 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}
