/**
 * Trees, poles, signs and the like give in to a tram that is fast enough: they break off at the foot and fly (knock/flight.ts), and lie about until the next drive.
 * `knock` is for whoever wants to knock something over, `blast` for all of it round a place. What stands where is only looked up near a tram that is off its rails,
 * or where somebody asks. A thing that is a part of a larger mesh is taken out of that by moving its own corners to one place, and flies as a copy of them.
 */
import * as THREE from 'three';
import { KERBS } from '../car/ground';
import type { Contact, Ground } from '../car/physics';
import type { Walls } from '../car/walls';
import type { TramView } from './traffic/drivers';
import type { Bits } from './damage/bits';
import { Flight, formOf, type Round } from './knock/flight';
import { keeps, long, needs, sized, WEIGHTS, What, type Weight } from './knock/table';
import { named, type Finder, type Piece, type Place } from './knock/find';
import { stays } from './shapes';
import { ROW, type Row, type Square, type Wood } from './knock/things';

export { What } from './knock/table';

/** So many lie about at once, and so many fly. After that the oldest sink into the ground, and what is hit only breaks into pieces. */
export const MANY = { all: 60, flying: 16 } as const;
const CELL = 8, WIDE = 1.33, AIR = 0.12, SINKS = 1.2, SEEN = 500, WORK = 1.5, AHEAD = 1; // metres: of the squares things are looked up in, half a tram and some air beside it; seconds; metres; milliseconds in a picture for finding things, when somebody asks and ahead of that
const DOWN = 1e4; // metres under the town, for trees that are gone
const HEIGHTS: Record<string, number> = { leaf: 8.28, spruce: 9.6, small: 4.9, wild: 8 };

export interface Push { x: number; y: number; z: number }
/** Something that stands somewhere and can be knocked over. */
export interface Thing {
  readonly what: What; readonly weight: Weight;
  /** Its foot, how high it is, and half its length as a vector, 0 for a post. */
  readonly x: number; readonly y: number; readonly z: number; readonly high: number; readonly ex: number; readonly ez: number;
  readonly id: string; down: boolean;
}
interface Own extends Thing { square?: Square; wood?: Wood; row?: Row; /** What it is drawn as in a place modelled by hand. */ pieces?: readonly Piece[]; /** Which tree of the wood, or where in the notes. */ at: number }
/** Everything of one wood or one set of notes, by the squares it stands in. */
interface List { all: Own[]; cells: Map<number, Own[]> }
interface Gone { thing: Own; /** Puts it back. */ back: () => void }
interface Loose { flight: Flight; thing: Own; scale: THREE.Vector3; born: number; sinks: number; mesh?: THREE.Object3D; tree?: { kind: string; color: THREE.Color; wood: Wood } }
/** The town as this sees it. */
export interface Town {
  squares(x: number, z: number, r: number): Iterable<Square>; square(key: string): Square | undefined;
  /** What stands in the places modelled by hand. */ finder?: Finder;
  /** Lamp posts, which only stand there after dark. */ posts?: { near(x: number, z: number, r: number): Iterable<{ x: number; y: number; z: number; high: number; shape: THREE.BufferGeometry; turn: number }>; out(x: number, z: number, off: boolean): void; material: THREE.Material };
  /** The signal whose post stands there goes dark, or all are lit again. */ signal?(x: number, z: number, off: boolean): void;
  /** The light of a lamp or a shelter at a stop. */ dim?(t: Thing, off: boolean): void;
}

/** What stands on platforms, but not their edges (car/ground.ts). */
const stands = (owner: unknown): boolean => typeof owner === 'string' && owner.startsWith(KERBS) && owner !== KERBS;
const cell = (x: number, z: number): number => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
const listed = (all: Own[]): List => { const cells = new Map<number, Own[]>(); for (const t of all) { const n = Math.ceil(Math.hypot(t.ex, t.ez) / CELL), done = new Set<number>(); for (let k = -n; k <= n; k++) { const c = cell(t.x + (n && (t.ex * k) / n), t.z + (n && (t.ez * k) / n)); if (done.has(c)) continue; done.add(c); const l = cells.get(c); if (l) l.push(t); else cells.set(c, [t]); } } return { all, cells }; };
/** How far a place is from a thing, and which way out. */
function from(t: Thing, x: number, z: number): { d: number; nx: number; nz: number } {
  const l2 = t.ex * t.ex + t.ez * t.ez, f = l2 ? Math.max(-1, Math.min(1, ((x - t.x) * t.ex + (z - t.z) * t.ez) / l2)) : 0, ox = x - t.x - t.ex * f, oz = z - t.z - t.ez * f, d = Math.hypot(ox, oz);
  return d > 1e-4 ? { d, nx: ox / d, nz: oz / d } : { d, nx: 1, nz: 0 };
}
const BARK = new THREE.Color('#5a4a3c'), WOOD = new THREE.Color('#a98a5e'), STEEL = new THREE.Color('#7d8488'), RUST = new THREE.Color('#5d5148'), LEAF = [new THREE.Color('#6a8745'), new THREE.Color('#50693a'), new THREE.Color('#7a9150')];

export class Knock {
  readonly group = new THREE.Group();
  /** Something has been knocked over: what, where, how hard, m/s, and whether it has only met the ground. */
  onKnock: (thing: Thing, at: THREE.Vector3, hard: number, lands: boolean) => void = () => {};
  /** The walls people and cars run into, once there are any: what has fallen is no longer among them. */
  walls: () => Walls | undefined = () => undefined;
  /** All the shapes a mesh has at the moment, for one that has had holes cut into it. */
  shapes: (mesh: THREE.Mesh) => readonly THREE.BufferGeometry[] = (m) => [m.geometry];
  /** Whether lamp posts are drawn. */
  dark = false;
  private readonly lists = new WeakMap<object, List>();
  private near: List[] = [];
  private looked = { x: Infinity, z: 0 };
  private readonly gone = new Map<string, Gone>();
  private readonly loose: Loose[] = [];
  /** Whether people's way has been opened where something stood at a stop. */ private opened = false;
  private readonly ends = new Map<string, THREE.Mesh>();
  private readonly trees = new Map<string, THREE.InstancedMesh>(); private readonly forms = new Map<THREE.BufferGeometry, Float32Array>();
  private readonly stumps: THREE.InstancedMesh; private readonly feet: THREE.InstancedMesh;
  private turn = 0; private tick = 0; private asked = 0;

  constructor(private readonly town: Town, private readonly ground: Round['ground'], private readonly bits?: Bits) {
    this.group.name = 'knocked'; if (town.finder) town.finder.onFound = () => { this.looked.x = Infinity; };
    const stump = new THREE.CylinderGeometry(0.17, 0.25, 0.42, 7).translate(0, 0.16, 0), foot = new THREE.CylinderGeometry(0.75, 1, 0.34, 6).translate(0, 0.17, 0), rough = (color: THREE.Color, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness });
    const make = (g: THREE.BufferGeometry, m: THREE.Material): THREE.InstancedMesh => { const o = new THREE.InstancedMesh(g, m, MANY.all * 2); o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; this.group.add(o); return o; };
    this.stumps = make(stump, rough(BARK.clone().lerp(WOOD, 0.35))); this.feet = make(foot, rough(STEEL, 0.05));
  }
  /** How many have fallen, and how many are in the air or still roll. */
  get count(): number { return this.gone.size; }
  get moving(): number { return this.loose.reduce((n, l) => n + +!l.flight.rests, 0); }
  /** Where they are, for the tests. */
  get flights(): readonly Flight[] { return this.loose.map((l) => l.flight); }

  /** All stands again. */
  clear(): void {
    if (this.opened) this.walls()?.mend(); this.opened = false;
    for (const { back } of this.gone.values()) back(); this.gone.clear(); this.unblank();
    for (const l of this.loose.splice(0)) this.scrap(l);
    for (const m of this.trees.values()) m.count = 0; this.stumps.count = this.feet.count = 0; this.near = []; this.looked.x = Infinity;
    for (const o of this.ends.values()) { o.removeFromParent(); o.geometry.dispose(); } this.ends.clear();
  }

  // ---------- what stands where ----------

  private listOf(wood: Wood, square: Square): List {
    let l = this.lists.get(wood); if (l) return l; const { mesh, kind, tall } = wood, m = mesh.instanceMatrix.array, all: Own[] = [];
    for (let i = 0; i < mesh.count; i++) {
      const k = i * 16, bush = i >= tall, wide = Math.hypot(m[k], m[k + 2]), up = m[k + 5]; if (!up) continue;
      const x = square.x + m[k + 12], z = square.z + m[k + 14], what = bush ? What.bush : What.tree; all.push({ what, weight: sized(WEIGHTS[what], up * wide * wide * (bush ? 4 : kind === 'small' ? 0.45 : 1)), x, y: m[k + 13] + 0.1, z, high: (HEIGHTS[kind] ?? 8) * up - (bush ? 3 * up : 0), ex: 0, ez: 0, id: named(what, x, z), down: false, square, wood, at: i });
    }
    this.lists.set(wood, (l = listed(all))); return l;
  }
  private listOfRow(row: Row, square: Square): List {
    let l = this.lists.get(row); if (l) return l; const r = row.rows, all: Own[] = [];
    for (let i = 0; i + ROW <= r.length; i += ROW) { const what = r[i] as What; all.push({ what, weight: long(WEIGHTS[what], 2 * Math.hypot(r[i + 5], r[i + 6])), x: r[i + 1], y: r[i + 2], z: r[i + 3], high: r[i + 4], ex: r[i + 5], ez: r[i + 6], id: named(what, r[i + 1], r[i + 3]), down: false, square, row, at: i }); }
    this.lists.set(row, (l = listed(all))); return l;
  }
  private listOfPlace(p: Place): List { let l = this.lists.get(p); if (!l) this.lists.set(p, (l = listed(p.found))); return l; }
  private squareOf(key: string): Square | undefined { return this.town.square(key) ?? this.town.finder?.square(key); }
  private lamps(x: number, z: number, r: number): Own[] {
    const { posts } = this.town; if (!posts || !this.dark) return []; const out: Own[] = [];
    for (const p of posts.near(x, z, r)) { const id = named(What.lamp, p.x, p.z); if (!this.gone.has(id)) out.push({ what: What.lamp, weight: WEIGHTS[What.lamp], x: p.x, y: p.y, z: p.z, high: p.high, ex: 0, ez: 0, id, down: false, at: 0 }); }
    return out;
  }
  /** Looks up what stands within 130 m of a place, when it is `far` from the last one. */
  gather(x: number, z: number, far = 90): void {
    this.wants = 120;
    if (Math.hypot(x - this.looked.x, z - this.looked.z) < far) return; this.looked = { x, z }; const R = 130, near: List[] = [];
    for (const s of this.town.squares(x, z, R)) {
      for (const w of s.woods) { const b = w.mesh.boundingSphere; if (!b || Math.hypot(b.center.x + s.x - x, b.center.z + s.z - z) < b.radius + R) near.push(this.listOf(w, s)); }
      for (const r of s.rows) near.push(this.listOfRow(r, s));
    }
    const { finder } = this.town; if (finder) { finder.look(x, z); for (const p of finder.squares(x, z, R)) near.push(this.listOfPlace(p)); }
    const lit = this.lamps(x, z, R); if (lit.length) near.push(listed(lit)); this.near = near;
  }
  /** For how many pictures yet it reads whether there is time or not, as somebody has asked. */
  private wants = 0;
  private read = { x: Infinity, z: 0, n: 0 };
  /** Reads what stands round the player before anybody asks. For pictures with time to spare. */
  ahead(x: number, z: number): void {
    const { finder } = this.town, { read } = this; if (!finder) return;
    if (Math.hypot(x - read.x, z - read.z) > 25 || ++read.n % 120 === 0) { read.x = x; read.z = z; finder.look(x, z); } else finder.work(AHEAD);
  }
  /** What stands within `r` metres of a place. */
  *around(x: number, z: number, r: number): Iterable<Thing> {
    this.gather(x, z); const seen = new Set<Own>();
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const l of this.near) for (const t of l.cells.get(i * 65536 + j) ?? []) {
      if (t.down || t.square && this.squareOf(t.square.key) !== t.square || seen.has(t)) continue; if (t.ex || t.ez) seen.add(t);
      if (from(t, x, z).d < r + t.weight.r) yield t;
    }
  }
  /** The post deepest inside a circle, and the way out, for a tram that is too slow to break it. Fences and hedges by the way are among the walls of the town anyway. */
  touch(x: number, z: number, r: number, low: number, high: number): Contact | undefined {
    let best: Contact | undefined;
    for (const t of this.around(x, z, r)) { if (!t.weight.solid || (t as Own).row?.walls || t.y > high || t.y + t.high < low) continue; const { d, nx, nz } = from(t, x, z), depth = r + t.weight.r - d; if (depth > 0 && !(best && best.depth >= depth)) best = { nx, nz, depth }; }
    return best;
  }
  /** Some ground with all that stands on it. */
  solid(ground: Ground): Ground {
    return { ...ground, height: (x, z, y) => ground.height(x, z, y), touch: (x, z, r, low, high) => { const a = ground.touch(x, z, r, low, high), b = this.touch(x, z, r, low, high); return a && b ? (a.depth > b.depth ? a : b) : a ?? b; } };
  }

  // ---------- knocking over ----------

  /** A tram or a van of so many kilos goes through what is in its way in the next `dt` seconds, if it is fast enough. Says how fast it goes on. */
  plough({ body, dx, dz, v }: TramView, dt: number, mass: number, half = WIDE): number {
    const speed = Math.abs(v); if (speed < 1 || !body.length) return v; const way = Math.sign(v), n = body.length, end = way > 0 ? body[0] : body[n - 1], ahead = speed * dt + 0.25 + Math.min(0.5, speed * 0.04) + (n > 2 ? 1.2 : 0); let left = v; // its body ends 1.2 m before it does (viewOf in trams.ts)
    const mid = body[n >> 1]; this.gather(mid.x, mid.z, ++this.asked % 90 ? 25 : 0); // and now and then for squares that have only come since
    const back = way > 0 ? 1 : n - 2, on = n > 1 ? unit(end.x - body[back].x, end.z - body[back].z) : { x: dx * way, z: dz * way }, nose = { x: end.x + on.x * ahead, y: end.y, z: end.z + on.z * ahead };
    const list = way > 0 ? [nose, ...body] : [...body, nose];
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1], b = list[i], l = Math.hypot(a.x - b.x, a.z - b.z); if (l < 1e-3) continue; const ux = (a.x - b.x) / l, uz = (a.z - b.z) / l, reach = l / 2 + half + 0.6;
      for (const t of this.around((a.x + b.x) / 2, (a.z + b.z) / 2, reach)) {
        if (Math.abs(t.y - a.y) > 2.5) continue; const x = t.x - b.x, z = t.z - b.z, r = t.weight.r, off = within(z * ux - x * uz, t.ez * ux - t.ex * uz, half + r + AIR, x * ux + z * uz - l / 2, t.ex * ux + t.ez * uz, l / 2 + r);
        if (off === undefined || Math.abs(left) < needs(t.weight, mass)) continue;
        const go = left, front = a === nose || b === nose, side = Math.sign(off * way) * Math.min(1, Math.abs(off) / half);
        // Its sides only brush things away.
        left = keeps(t.weight, mass, left); const k = front ? 1 : 0.55; this.fell(t as Own, { x: ux * go * k, y: 0, z: uz * go * k }, side * (front ? 1 : 2.2));
      }
    }
    return left;
  }
  /**
   * Knocks something over: a thing from `around`, or whatever stands nearest to a place, no more than `r` metres away. `push` is how fast what strikes it goes, m/s, and which
   * way: a heavy tree takes on less of it than a sign. Says what it was, or nothing if there is nothing, or the push is too weak.
   */
  knock(what: Thing | { x: number; y: number; z: number; r?: number }, push: Push): Thing | undefined {
    let t = 'what' in what ? (what as Own) : undefined;
    if (!t) { let best = Infinity; for (const o of this.around(what.x, what.z, (what as { r?: number }).r ?? 1)) { const d = from(o, what.x, what.z).d; if (d < best && what.y > o.y - 2 && what.y < o.y + o.high + 2) { best = d; t = o as Own; } } }
    if (!t || t.down || Math.hypot(push.x, push.y, push.z) < t.weight.least) return undefined;
    this.fell(t, push, 0); return t;
  }
  /** All that stands within `r` metres of a place is thrown away from it: at `speed` m/s close by, and less further out. */
  blast(at: { x: number; y: number; z: number }, r: number, speed: number): Thing[] {
    const out: Thing[] = []; for (const t of [...this.around(at.x, at.z, r)]) { if (at.y < t.y - r || at.y > t.y + t.high + r) continue; const { d, nx, nz } = from(t, at.x, at.z), k = speed * Math.max(0.25, 1 - d / (r + 0.5)); if (this.knock(t, { x: -nx * k, y: k * 0.35, z: -nz * k })) out.push(t); }
    return out;
  }

  private fell(t: Own, push: Push, off: number): void {
    const hard = Math.hypot(push.x, push.z), made = this.moving < MANY.flying ? this.copy(t) : undefined; if (t.what === What.hedge && t.row) this.clip(t); this.hide(t);
    const at = new THREE.Vector3(t.x, t.y, t.z);
    if (made) { made.flight.strike(push.x, push.y, push.z, t.weight.kg, off); this.loose.push(made); if (this.loose.length > MANY.all) { const old = this.loose.find((l) => l.flight.rests && !l.sinks) ?? this.loose[0]; old.sinks ||= 1e-3; } }
    this.remains(t, push, hard); this.onKnock(t, at.setY(t.y + 1), hard, false);
  }
  /** Closes a hedge on both sides of a piece that goes, which was open there: one saw into it. */
  private clip(t: Own): void {
    const { rows, shapes: [{ mesh, geometry }] } = t.row!, v0 = rows[t.at + 7], p = geometry.attributes.position;
    for (const end of ENDS) {
      const [l, r] = [end[0], end[5]].map((i) => [p.getX(v0 + i) + t.square!.x, p.getZ(v0 + i) + t.square!.z]), x = (l[0] + r[0]) / 2, z = (l[1] + r[1]) / 2, id = `${Math.round(x * 10)} ${Math.round(z * 10)}`, had = this.ends.get(id);
      if (had) { had.removeFromParent(); had.geometry.dispose(); this.ends.delete(id); continue; }
      if (![...this.around(x, z, 0.2)].some((o) => o !== t && o.what === What.hedge && Math.min(Math.hypot(o.x - o.ex - x, o.z - o.ez - z), Math.hypot(o.x + o.ex - x, o.z + o.ez - z)) < 0.3)) continue;
      const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(geometry.attributes) as [string, THREE.BufferAttribute][]) { const n = a.itemSize, to = a.array.slice(0, n * end.length); end.forEach((v, k) => to.set(a.array.subarray((v0 + v) * n, (v0 + v + 1) * n), k * n)); g.setAttribute(name, new THREE.BufferAttribute(to, n, a.normalized)); }
      g.setIndex(FAN); const o = new THREE.Mesh(g, mesh.material); o.position.set(t.square!.x, 0, t.square!.z); o.castShadow = o.receiveShadow = true; this.group.add(o); this.ends.set(id, o);
    }
  }
  /** What is left at the foot, and what comes off it. */
  private remains(t: Own, push: Push, hard: number): void {
    const { metal, r } = t.weight, green = !metal, l = hard || 1, way = new THREE.Vector3(push.x / l, 0, push.z / l), turn = Math.atan2(way.x, way.z);
    if (!t.ex && !t.ez && t.what !== What.bush && t.what !== What.bin) { const m = metal ? this.feet : this.stumps, k = m.count < MANY.all * 2 ? m.count++ : this.turn++ % (MANY.all * 2), s = metal ? r * 1.15 : r / 0.22; Q.setFromEuler(E.set(metal ? 0.5 : 0.08, turn, 0, 'YXZ')); m.setMatrixAt(k, M.compose(P.set(t.x, t.y - 0.04, t.z), Q, S.set(s, metal ? 1 : 0.8 + 0.3 * Math.random(), s))); m.instanceMatrix.needsUpdate = true; }
    if (!this.bits) return; const size = Math.min(1, t.weight.kg / 500), base = { at: new THREE.Vector3(t.x, t.y + 0.5, t.z), out: way, along: way, wide: r + 0.1, high: 0.4, go: 2 + hard * 0.45, tint: green ? BARK : STEEL };
    this.bits.burst({ ...base, many: green ? 8 + 22 * size : 5, big: green ? 0.16 : 0.05, mix: green ? [BARK, WOOD, WOOD] : [STEEL, RUST] });
    if (green) this.bits.burst({ ...base, at: new THREE.Vector3(t.x, t.y + Math.max(0.6, t.high * 0.45), t.z), many: 10 + 26 * size, big: 0.07, wide: 0.5 + size, high: Math.min(2, t.high * 0.25), go: 1.5 + hard * 0.3, mix: LEAF });
  }

  /** The thing as something that can fly. */
  private copy(t: Own): Loose | undefined {
    if (t.wood) {
      const { mesh, kind } = t.wood, g = mesh.geometry; let at = this.forms.get(g); if (!at) this.forms.set(g, (at = g.attributes.position.array as Float32Array)); // the same for all trees of a kind
      mesh.getMatrixAt(t.at, M); const scale = new THREE.Vector3(); M.decompose(P, Q, scale); const color = new THREE.Color(1, 1, 1); if (mesh.instanceColor) mesh.getColorAt(t.at, color);
      return { flight: new Flight(formOf(at, scale, 0.18), { x: t.x, y: P.y, z: t.z }, Q, 0.12), thing: t, scale, born: ++this.turn, sinks: 0, tree: { kind, color, wood: t.wood } };
    }
    const posts = this.town.posts, parts: { g: THREE.BufferGeometry; m: THREE.Material | THREE.Material[]; one?: THREE.InstancedMesh }[] = []; let turn = 0;
    if (t.pieces) parts.push(...pieces(t.pieces, t));
    else if (t.row) { const { rows, shapes } = t.row; shapes.forEach((s, i) => { if (!s) return; const k = t.at + 7 + i * 4, g = part(s.geometry, rows[k], rows[k + 1], rows[k + 2], rows[k + 3], t.square!, t); if (g && t.what === What.hedge) g.setIndex([...g.index!.array, ...ENDS.flatMap((e) => FAN.map((i) => e[i])), ...UNDER]); if (g) parts.push({ g, m: s.mesh.material }); }); }
    else if (posts) for (const p of posts.near(t.x, t.z, 0.1)) { parts.push({ g: p.shape, m: posts.material }); turn = p.turn; break; }
    if (!parts.length) return undefined;
    const o = new THREE.Group(); for (const { g, m, one } of parts) { const x = one ?? new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; x.matrixAutoUpdate = false; x.frustumCulled = false; o.add(x); }
    o.matrixAutoUpdate = false; this.group.add(o); const at = parts.length > 1 || parts[0].one ? Float32Array.from(parts.flatMap(({ g, one }) => (one ? corners(one) : [...g.attributes.position.array]))) : (parts[0].g.attributes.position.array as Float32Array);
    return { flight: new Flight(formOf(at), t, Q.setFromAxisAngle(UP, turn), t.weight.metal ? 0.32 : 0.1), thing: t, scale: new THREE.Vector3(1, 1, 1), born: ++this.turn, sinks: 0, mesh: o };
  }

  /** Takes it out of all it is drawn in, and out of the way. */
  private hide(t: Own): void {
    t.down = true; const backs: (() => void)[] = [() => { t.down = false; }];
    if (t.wood) {
      const { mesh, far, from: first, tall } = t.wood, out = (m: THREE.InstancedMesh, i: number): void => {
        const a = m.instanceMatrix.array as Float32Array, k = i * 16, was = a.slice(k, k + 16), tell = () => { m.instanceMatrix.addUpdateRange(k, 16); m.instanceMatrix.needsUpdate = true; };
        for (let j = 0; j < 12; j++) a[k + j] = 0; a[k + 13] -= DOWN; tell(); backs.push(() => { a.set(was, k); tell(); });
      };
      out(mesh, t.at); if (far && t.at < tall) out(far, first + t.at);
      const walls = this.walls(); if (walls) { walls.lose(mesh, t.x, t.z); backs.push(() => walls.remove(mesh)); } // they are taken in again the next time somebody looks
    } else if (t.pieces) {
      for (const p of t.pieces) {
        if (!('copy' in p)) { for (const g of new Set([p.geometry, ...this.shapes(p.mesh)])) backs.push(shut(g, p.corners)); continue; }
        for (const m of p.mesh.parent?.children ?? []) if (m instanceof THREE.InstancedMesh) { let l = this.spots.get(m); if (!l) this.spots.set(m, (l = { list: [], version: -1 })); l.list.push({ x: p.x, z: p.z }); this.blank(m, p.x, p.z); l.version = m.instanceMatrix.version; }
      }
      const l = Math.hypot(t.ex, t.ez), by = t.weight.r + 0.6; this.walls()?.open({ x: t.x, z: t.z, ux: l ? t.ex / l : 1, uz: l ? t.ez / l : 0, half: l + (l ? 0.1 : by), out: by, inn: by, low: t.y + 0.3, high: t.y + t.high + 1, most: t.y + (t.what === What.tree ? 6 : t.high + 0.6), whose: (o) => typeof o !== 'string' && !(o instanceof THREE.InstancedMesh) }); this.opened = true;
      if (t.what === What.lamp || t.what === What.mast) { this.town.dim?.(t, true); backs.push(() => this.town.dim?.(t, false)); }
    } else if (t.row) {
      const { rows, shapes } = t.row;
      shapes.forEach((s, i) => { if (s) for (const g of new Set([s.geometry, ...this.shapes(s.mesh)])) backs.push(collapse(g, rows[t.at + 7 + i * 4], rows[t.at + 8 + i * 4])); });
      const walls = this.walls(), { mesh } = shapes[0]; if (walls && t.row.walls) { walls.lose(mesh, t.x, t.z, t.ex, t.ez); backs.push(() => walls.remove(mesh)); }
      else if (walls && t.square!.y !== undefined) { const l = Math.hypot(t.ex, t.ez), by = t.weight.r + 0.7; walls.open({ x: t.x, z: t.z, ux: l ? t.ex / l : 1, uz: l ? t.ez / l : 0, half: l + 0.3, out: by, inn: by, low: t.y + 0.3, high: t.y + 5, whose: stands }); this.opened = true; }
      if (t.what === What.lamp || t.what === What.shelter) { this.town.dim?.(t, true); backs.push(() => this.town.dim?.(t, false)); }
      if (t.what === What.signal) { this.town.signal?.(t.x, t.z, true); backs.push(() => this.town.signal?.(t.x, t.z, false)); }
    } else { this.town.posts?.out(t.x, t.z, true); backs.push(() => this.town.posts?.out(t.x, t.z, false)); }
    this.gone.set(t.id, { thing: t, back: () => { for (const b of backs) b(); } });
  }
  /** Copies that are gone from instanced meshes, by where they stood: a mesh may be filled anew at any time, and then they are taken out again. */
  private readonly spots = new Map<THREE.InstancedMesh, { list: { x: number; z: number }[]; version: number }>();
  private readonly blanks: { mesh: THREE.InstancedMesh; at: number; was: Float32Array }[] = [];
  private blank(mesh: THREE.InstancedMesh, x: number, z: number): void {
    const m = mesh.instanceMatrix, a = m.array as Float32Array;
    for (let i = 0; i < mesh.count; i++) { const k = i * 16; if (Math.abs(a[k + 12] - x) > 0.01 || Math.abs(a[k + 14] - z) > 0.01 || !a.subarray(k, k + 12).some((v) => v)) continue; this.blanks.push({ mesh, at: k, was: a.slice(k, k + 16) }); a.fill(0, k, k + 12); m.needsUpdate = true; }
  }
  private unblank(): void {
    for (const { mesh: { instanceMatrix: m }, at, was } of this.blanks.splice(0)) if (m.array[at + 12] === was[12] && m.array[at + 14] === was[14]) { m.array.set(was, at); m.needsUpdate = true; } this.spots.clear();
  }
  /** Squares that have been away come back whole: what had fallen there is taken out once more. */
  private again(): void {
    for (const { thing } of [...this.gone.values()]) {
      if (!thing.square) continue; const now = this.squareOf(thing.square.key); if (!now || now === thing.square) continue;
      for (const l of 'found' in now ? [this.listOfPlace(now as Place)] : [...now.woods.map((w) => this.listOf(w, now)), ...now.rows.map((r) => this.listOfRow(r, now))]) for (const t of l.cells.get(cell(thing.x, thing.z)) ?? []) if (t.id === thing.id && !t.down) { if (t.pieces) this.gone.get(t.id)!.back(); this.hide(t); }
      if (this.gone.get(thing.id)!.thing === thing) { if (thing.pieces) thing.square = now; else this.gone.delete(thing.id); } // it no longer stands there; what an area draws is only read anew, and is still to be put back
      return; // one for each picture
    }
  }

  // ---------- each picture ----------

  /** Call every frame, with the trams that are near. */
  update(eye: THREE.Vector3, dt: number, trams: () => readonly TramView[]): void {
    if (this.wants > 0) { this.wants--; this.town.finder?.work(WORK); } for (const [mesh, l] of this.spots) if (mesh.instanceMatrix.version !== l.version) { for (const { x, z } of l.list) this.blank(mesh, x, z); l.version = mesh.instanceMatrix.version; } if (this.gone.size && ++this.tick % 6 === 0) this.again();
    if (!this.loose.length) return; const walls = this.walls(), round: Round = { ground: this.ground, trams: dt ? trams() : [], wall: walls && ((x, z, r, low, high) => walls.touch(x, z, r, low, high, (o: unknown) => o instanceof THREE.InstancedMesh || typeof o === 'string')) };
    let moved = false;
    for (const l of [...this.loose]) {
      const { flight } = l, was = flight.rests; if (dt) flight.step(dt, round, (hard) => this.onKnock(l.thing, flight.p, hard, true));
      if (l.sinks) { l.sinks += dt; flight.p.y -= (dt / SINKS) * 2.5; if (l.sinks > SINKS) { this.loose.splice(this.loose.indexOf(l), 1); this.scrap(l); moved = true; continue; } }
      if (l.mesh) { l.mesh.visible = Math.hypot(flight.p.x - eye.x, flight.p.z - eye.z) < SEEN; if (was && flight.rests && !l.sinks && l.mesh.userData.laid) continue; flight.place(l.mesh.matrix, l.scale); l.mesh.updateMatrixWorld(true); l.mesh.userData.laid = true; }
      else if (!was || !flight.rests || l.sinks) moved = true;
    }
    if (moved || this.fresh) this.plant();
  }
  private fresh = false;
  /** The trees that fly and lie, all of a kind in one mesh. */
  private plant(): void {
    this.fresh = false; for (const m of this.trees.values()) m.count = 0;
    for (const l of this.loose) {
      if (!l.tree) continue; const { kind, color, wood } = l.tree; let m = this.trees.get(kind);
      if (!m) { m = new THREE.InstancedMesh(wood.mesh.geometry, wood.mesh.material, MANY.all + 1); m.count = 0; m.setColorAt(0, color); m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.trees.set(kind, m); this.group.add(m); }
      m.setMatrixAt(m.count, l.flight.place(M, l.scale)); m.setColorAt(m.count, color); m.count++; m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = true;
    }
  }
  private scrap(l: Loose): void { if (l.mesh) { l.mesh.removeFromParent(); if (l.thing.row || l.thing.pieces) for (const c of l.mesh.children) { if (c instanceof THREE.InstancedMesh) c.dispose(); else (c as THREE.Mesh).geometry.dispose(); } } this.fresh = true; }
}

/** The corners round either end of a piece of hedge, as gardens.ts draws them, and triangles between those, seen from both sides; and those of its underside. */
const ENDS = [[0, 3, 8, 11, 6, 5], [1, 2, 9, 10, 7, 4]] as const, FAN = [1, 2, 3, 4].flatMap((i) => [0, i, i + 1, 0, i + 1, i]), UNDER = [0, 4, 1, 0, 5, 4, 0, 1, 4, 0, 4, 5];
const UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
const unit = (x: number, z: number): { x: number; z: number } => { const l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; };
/** How far to the side the part of a thing lies that is within a stretch of a tram, or nothing if none of it is. The middle of the thing and half its length, first to the side and then along, each with how far the tram reaches there. */
function within(off: number, eo: number, wide: number, along: number, ea: number, far: number): number | undefined {
  let from = -1, to = 1;
  for (const [m, e, most] of [[off, eo, wide], [along, ea, far]]) { if (Math.abs(e) < 1e-6) { if (Math.abs(m) > most) return undefined; continue; } const p = (-most - m) / e, q = (most - m) / e; from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q)); }
  return from > to ? undefined : off + (eo * (from + to)) / 2;
}
/** Moves the corners of a thing to one place, so that nothing of it is drawn. What comes back undoes it. */
function collapse(g: THREE.BufferGeometry, from: number, to: number): () => void {
  const a = g.attributes.position as THREE.BufferAttribute, p = a.array as Float32Array, was = p.slice(from * 3, to * 3), tell = () => { a.addUpdateRange(from * 3, (to - from) * 3); a.needsUpdate = true; }; if (to <= from) return () => {};
  stays(g); // what is written in stays in the page
  for (let i = from + 1; i < to; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = p[from * 3 + k]; tell();
  return () => { p.set(was, from * 3); tell(); };
}
/** A thing as a shape of its own, with its foot at 0. */
function part(g: THREE.BufferGeometry, v0: number, v1: number, i0: number, i1: number, square: Square, foot: Thing): THREE.BufferGeometry | undefined {
  if (v1 <= v0 || i1 <= i0) return undefined; const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) out.setAttribute(name, new THREE.BufferAttribute(a.array.slice(v0 * a.itemSize, v1 * a.itemSize), a.itemSize, a.normalized));
  const p = out.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + square.x - foot.x, p.getY(i) + (square.y ?? 0) - foot.y, p.getZ(i) + square.z - foot.z);
  out.setIndex(new THREE.BufferAttribute(Uint16Array.from(g.index!.array.subarray(i0, i1), (i) => i - v0), 1)); return out;
}
/** The same for corners here and there in a mesh. */
function shut(g: THREE.BufferGeometry, corners: Uint32Array): () => void {
  const a = g.attributes.position as THREE.BufferAttribute, n = corners.length, [x, y, z] = [a.getX(corners[0]), a.getY(corners[0]), a.getZ(corners[0])], was = new Float32Array(n * 3), first = corners[0] * 3, tell = () => { a.addUpdateRange(first, corners[n - 1] * 3 + 3 - first); a.needsUpdate = true; };
  corners.forEach((v, i) => { was[i * 3] = a.getX(v); was[i * 3 + 1] = a.getY(v); was[i * 3 + 2] = a.getZ(v); a.setXYZ(v, x, y, z); }); tell();
  return () => { corners.forEach((v, i) => a.setXYZ(v, was[i * 3], was[i * 3 + 1], was[i * 3 + 2])); tell(); };
}
/** The pieces of a thing as shapes of their own with its foot at 0, one for each mesh. A copy in an instanced mesh stays one, as its colour may be its own. */
function pieces(list: readonly Piece[], foot: Thing): { g: THREE.BufferGeometry; m: THREE.Material | THREE.Material[]; one?: THREE.InstancedMesh }[] {
  const by = new Map<THREE.Mesh, Exclude<Piece, { copy: number }>[]>(), out: { g: THREE.BufferGeometry; m: THREE.Material | THREE.Material[]; one?: THREE.InstancedMesh }[] = [];
  for (const p of list) {
    if (!('copy' in p)) { const l = by.get(p.mesh); if (l) l.push(p); else by.set(p.mesh, [p]); continue; }
    const one = new THREE.InstancedMesh(p.mesh.geometry, p.mesh.material, 1); p.mesh.getMatrixAt(copyOf(p), M); M.premultiply(p.mesh.matrixWorld); M.elements[12] -= foot.x; M.elements[13] -= foot.y; M.elements[14] -= foot.z; one.setMatrixAt(0, M); if (p.mesh.instanceColor) { const c = new THREE.Color(); p.mesh.getColorAt(copyOf(p), c); one.setColorAt(0, c); } out.push({ g: one.geometry, m: one.material, one });
  }
  for (const [mesh, l] of by) {
    const g = new THREE.BufferGeometry(), corners = l.flatMap((p) => [...p.corners]), at = new Map(corners.map((v, i) => [v, i]));
    for (const [name, a] of Object.entries(l[0].geometry.attributes) as [string, THREE.BufferAttribute][]) { const n = a.itemSize, to = a.array.slice(0, corners.length * n), b = new THREE.BufferAttribute(to, n, a.normalized); corners.forEach((v, i) => { for (let k = 0; k < n; k++) b.setComponent(i, k, a.getComponent(v, k)); }); g.setAttribute(name, b); }
    g.setIndex(l.flatMap((p) => Array.from(p.triangles, (v) => at.get(v)!))); M.copy(mesh.matrixWorld); M.elements[12] -= foot.x; M.elements[13] -= foot.y; M.elements[14] -= foot.z; out.push({ g: g.applyMatrix4(M), m: mesh.material });
  }
  return out;
}
/** Its number in the mesh now. */
function copyOf({ mesh, copy, x, z }: Extract<Piece, { copy: number }>): number { const a = mesh.instanceMatrix.array, is = (i: number): boolean => Math.abs(a[i * 16 + 12] - x) < 0.01 && Math.abs(a[i * 16 + 14] - z) < 0.01; if (copy < mesh.count && is(copy)) return copy; for (let i = 0; i < mesh.count; i++) if (is(i)) return i; return copy; }
/** Where the corners of the only copy in an instanced mesh are. */
function corners(one: THREE.InstancedMesh): number[] { one.getMatrixAt(0, M); const p = one.geometry.attributes.position, out: number[] = []; for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i).applyMatrix4(M); out.push(P.x, P.y, P.z); } return out; }
