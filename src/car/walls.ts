/**
 * Walls seen from above, as line segments in a grid. Testing triangles from every building for every step of the car
 * would be slow, and only walls matter to a car. No graphics here: shapes come in as plain arrays.
 */
import { Filed } from '../filed';
import type { Contact } from './physics';

const CELL = 8, BLOCK = 16;
const key = (i: number, j: number) => i * 65536 + j;

interface Line { ax: number; az: number; bx: number; bz: number; low: number; high: number; /** Which side of a to b its front is on, if it is known: 1 for (dz, -dx). */ front?: 1 | -1 }
export interface Wall extends Line { owner: unknown; /** Counts questions, as one wall lies in several cells. */ seen: number; /** The whole one this is a piece of. */ readonly of?: Wall }
/** A hole broken in the walls: a box seen from above, with its middle, the way along the wall, half its width, how far it goes to either side of the wall, and from what height to what height it is open. */
export interface Gap { x: number; z: number; ux: number; uz: number; half: number; out: number; inn: number; low: number; high: number; /** Goes through those of the rooms behind other gaps, too, as they are now. */ rooms?: boolean; /** Whose walls it opens, or else all. */ whose?: (owner: unknown) => boolean; /** Leaves alone those that reach higher than this. */ most?: number }

export class Walls {
  private readonly cells = new Map<number, Wall[]>();
  private readonly owned = new Map<unknown, number[]>();
  private turn = 0;
  /**
   * Walls that are there but have not been asked for: those of the whole town are twenty megabytes as things of their own. As plain numbers, seven each with
   * the owner's last, they take one. The first question about a block of BLOCK by BLOCK cells makes real walls of what touches it.
   */
  private asleep?: { rows: Float64Array; owners: unknown[]; blocks: Filed; up: Uint8Array; seen: Set<number> };
  private going?: { rows: number[]; owners: unknown[] };
  /** All walls added from now on sleep, until `settle`. */
  rest(): void { this.going = { rows: [], owners: [] }; }
  settle(): void {
    const g = this.going; if (!g) return; this.going = undefined;
    const rows = Float64Array.from(g.rows), blocks = new Filed(), n = rows.length / 7, size = CELL * BLOCK, b = (v: number): number => Math.floor(v / size);
    for (let k = 0; k < n; k++) { const [ax, az, bx, bz] = rows.subarray(k * 7, k * 7 + 4); for (let i = b(Math.min(ax, bx) - 1); i <= b(Math.max(ax, bx) + 1); i++) for (let j = b(Math.min(az, bz) - 1); j <= b(Math.max(az, bz) + 1); j++) blocks.add(key(i, j), k); }
    blocks.close(); this.asleep = { rows, owners: g.owners, blocks, up: new Uint8Array(n), seen: new Set() };
  }
  /** Somebody asks about a cell. */
  private wake(i: number, j: number): void {
    const a = this.asleep; if (!a) return; const k = key(Math.floor(i / BLOCK), Math.floor(j / BLOCK)); if (a.seen.has(k)) return; a.seen.add(k);
    for (let e = a.blocks.from(k); e >= 0; e = a.blocks.after(e)) { const n = a.blocks.thing(e); if (a.up[n]) continue; a.up[n] = 1; const [ax, az, bx, bz, low, high, o] = a.rows.subarray(n * 7, n * 7 + 7); this.put(a.owners[o], { ax, az, bx, bz, low, high }); }
  }
  private readonly gaps: Gap[] = [];
  /** The walls that gaps go through as they were, what is left of each, and by which gaps, in their order. */
  private readonly broken = new Map<Wall, { left: Wall[]; by: Gap[] }>();

  has(owner: unknown): boolean { return this.owned.has(owner); }
  owners(): Iterable<unknown> { return this.owned.keys(); }

  /**
   * Adds the upright parts of a shape made of triangles. `m` is its place in the world: a 4 x 4 matrix, column by column.
   * Floors, roofs and anything leaning more than 45 degrees are left out. `from` and `to` take a part of it, counted in corners.
   */
  addShape(owner: unknown, pos: ArrayLike<number>, index: ArrayLike<number> | undefined, m: ArrayLike<number>, from = 0, to = Infinity): void {
    const n = index ? index.length : pos.length / 3, p = new Float64Array(9), turned = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) < 0 ? -1 : 1;
    let last: Line | undefined;
    if (!this.owned.has(owner)) this.owned.set(owner, []); // known, even if it has no walls
    for (let i = from; i + 2 < n && i < to; i += 3) {
      for (let k = 0; k < 3; k++) {
        const v = (index ? index[i + k] : i + k) * 3, x = pos[v], y = pos[v + 1], z = pos[v + 2];
        p[k * 3] = m[0] * x + m[4] * y + m[8] * z + m[12];
        p[k * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        p[k * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      }
      const ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, flat = Math.hypot(nx, nz);
      if (flat < 1e-6 || Math.abs(ny) > flat) continue;
      // Its widest side, seen from above.
      let a = 0, b = 1, far = -1;
      for (const [q, r] of [[0, 1], [1, 2], [2, 0]]) {
        const d = (p[q * 3] - p[r * 3]) ** 2 + (p[q * 3 + 2] - p[r * 3 + 2]) ** 2;
        if (d > far) { far = d; a = q; b = r; }
      }
      const w: Line = { ax: p[a * 3], az: p[a * 3 + 2], bx: p[b * 3], bz: p[b * 3 + 2], low: Math.min(p[1], p[4], p[7]), high: Math.max(p[1], p[4], p[7]) }; w.front = ((w.bz - w.az) * nx - (w.bx - w.ax) * nz) * turned > 0 ? 1 : -1;
      // The other half of the same rectangle.
      if (last && w.low === last.low && w.high === last.high && ((near(w.ax, last.ax) && near(w.az, last.az) && near(w.bx, last.bx) && near(w.bz, last.bz)) || (near(w.ax, last.bx) && near(w.az, last.bz) && near(w.bx, last.ax) && near(w.bz, last.az)))) continue;
      last = w;
      this.put(owner, w);
    }
  }

  add(owner: unknown, ax: number, az: number, bx: number, bz: number, low: number, high: number): void {
    const g = this.going; if (!g) { this.raise(owner, ax, az, bx, bz, low, high); return; }
    let o = g.owners.indexOf(owner); if (o < 0) o = g.owners.push(owner) - 1; g.rows.push(ax, az, bx, bz, low, high, o);
  }
  /** The same for one that is to be taken away again by itself (`take`). */
  raise(owner: unknown, ax: number, az: number, bx: number, bz: number, low: number, high: number): Wall { return this.put(owner, { ax, az, bx, bz, low, high }); }

  /** Something thin and upright, such as the trunk of a tree. */
  addPost(owner: unknown, x: number, z: number, low: number, high: number): void { this.enter(key(Math.floor(x / CELL), Math.floor(z / CELL)), { ax: x, az: z, bx: x, bz: z, low, high, owner, seen: 0 }); }

  /** Takes away the thin things of an owner that stand at a place. */
  lose(owner: unknown, x: number, z: number, ex = 0, ez = 0): void {
    const half = Math.hypot(ex, ez); if (half) { // those of something long, with half of it as a vector: all that lies within it
      for (const w of [...this.around(x - half, z - half, x + half, z + half)]) if (w.owner === owner && [[w.ax, w.az], [w.bx, w.bz]].every(([a, b]) => Math.abs((a - x) * ex + (b - z) * ez) < half * (half + 0.3) && Math.abs((a - x) * ez - (b - z) * ex) < half * 0.7)) this.drop(w);
      return;
    }
    this.wake(Math.floor(x / CELL), Math.floor(z / CELL)); const k = key(Math.floor(x / CELL), Math.floor(z / CELL)), l = this.cells.get(k); if (l) this.cells.set(k, l.filter((w) => w.owner !== owner || w.ax !== w.bx || w.az !== w.bz || Math.hypot(w.ax - x, w.az - z) > 0.05)); }

  remove(owner: unknown): void {
    const used = this.owned.get(owner);
    if (!used) return;
    this.owned.delete(owner);
    for (const wall of this.broken.keys()) if (wall.owner === owner) this.broken.delete(wall);
    for (const k of new Set(used)) {
      const left = (this.cells.get(k) ?? []).filter((w) => w.owner !== owner);
      if (left.length) this.cells.set(k, left); else this.cells.delete(k);
    }
  }

  /** Opens a gap in all walls there are and all that come, but for those of the rooms behind the gaps, unless it says so. */
  open(gap: Gap): Gap {
    this.gaps.push(gap);
    const far = gap.half + gap.out + gap.inn, hit = [...this.around(gap.x - far, gap.z - far, gap.x + far, gap.z + far)];
    for (const w of hit) { const left = (w.owner === ROOM && !gap.rooms) || (gap.whose && !gap.whose(w.owner)) ? undefined : beyond(w, gap); if (left) { this.drop(w); this.leave(w, left, [gap]); } }
    return gap;
  }
  /** Shuts one gap again. What others have opened stays open. */
  shut(gap: Gap): void {
    const i = this.gaps.indexOf(gap); if (i >= 0) this.gaps.splice(i, 1);
    for (const [wall, { by }] of [...this.broken]) {
      if (!by.includes(gap)) continue;
      this.take(wall); const still = by.filter((g) => g !== gap), left = still.reduce<Line[]>((l, g) => l.flatMap((p) => beyond(p, g) ?? [p]), [wall]);
      if (still.length) this.leave(wall, left, still); else this.lay(wall);
    }
  }
  /** Takes one wall away, or what is left of it. */
  take(wall: Wall): void { for (const w of this.broken.get(wall)?.left ?? [wall]) this.drop(w); this.broken.delete(wall); }
  /** Shuts all gaps again. */
  mend(): void {
    this.gaps.length = 0;
    this.remove(ROOM);
    for (const wall of [...this.broken.keys()]) { this.take(wall); this.lay(wall); }
  }
  private leave(wall: Wall, left: readonly Line[], by: readonly Gap[]): void {
    const whole = wall.of ?? wall, now: Wall[] = left.map(({ ax, az, bx, bz, low, high, front }) => ({ ax, az, bx, bz, low, high, front, owner: whole.owner, seen: 0, of: whole })), b = this.broken.get(whole);
    if (b) { b.left = b.left.filter((w) => w !== wall).concat(now); for (const g of by) if (!b.by.includes(g)) b.by.push(g); } else this.broken.set(whole, { left: now, by: [...by] });
    for (const w of now) this.lay(w);
  }
  private drop(wall: Wall): void {
    const r = CELL + 1;
    for (let i = Math.floor((Math.min(wall.ax, wall.bx) - r) / CELL); i <= Math.floor((Math.max(wall.ax, wall.bx) + r) / CELL); i++) for (let j = Math.floor((Math.min(wall.az, wall.bz) - r) / CELL); j <= Math.floor((Math.max(wall.az, wall.bz) + r) / CELL); j++) {
      const l = this.cells.get(key(i, j)), k = l?.indexOf(wall) ?? -1; if (k >= 0) l!.splice(k, 1);
    }
  }

  private put(owner: unknown, w: Line): Wall {
    const wall: Wall = { ...w, owner, seen: 0 };
    let left: Line[] | undefined; const by: Gap[] = [];
    if (owner !== ROOM) for (const g of this.gaps) if ((!g.whose || g.whose(owner)) && beyond(wall, g)) { by.push(g); left = (left ?? [wall]).flatMap((l) => beyond(l, g) ?? [l]); }
    if (!left) { this.lay(wall); return wall; }
    if (!this.owned.has(owner)) this.owned.set(owner, []);
    this.leave(wall, left, by); return wall;
  }
  private lay(wall: Wall): void {
    const w = wall, length = Math.hypot(w.bx - w.ax, w.bz - w.az);
    // Walk along it in short steps, with the cells either side of a corner included.
    const steps = Math.ceil(length / (CELL / 2)) || 1, done = new Set<number>();
    for (let s = 0; s <= steps; s++) {
      const x = w.ax + ((w.bx - w.ax) * s) / steps, z = w.az + ((w.bz - w.az) * s) / steps;
      for (const ox of [-1, 1]) for (const oz of [-1, 1]) {
        const k = key(Math.floor((x + ox) / CELL), Math.floor((z + oz) / CELL));
        if (done.has(k)) continue;
        done.add(k);
        this.enter(k, wall);
      }
    }
  }

  private enter(k: number, wall: Wall): void {
    const used = this.owned.get(wall.owner), l = this.cells.get(k);
    if (used) used.push(k); else this.owned.set(wall.owner, [k]);
    if (l) l.push(wall); else this.cells.set(k, [wall]);
  }

  private *around(x0: number, z0: number, x1: number, z1: number): Iterable<Wall> {
    const turn = ++this.turn;
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      this.wake(i, j); for (const w of this.cells.get(key(i, j)) ?? []) if (w.seen !== turn) { w.seen = turn; yield w; }
    }
  }

  /** The wall deepest inside a circle, between two heights, and the way out. Walls of `skip`, or those it says yes to, do not count. */
  touch(x: number, z: number, r: number, low: number, high: number, skip?: unknown): Contact | undefined {
    let best: Contact | undefined;
    for (const w of this.around(x - r, z - r, x + r, z + r)) {
      if (w.low > high || w.high < low || (skip && (typeof skip === 'function' ? skip(w.owner) : w.owner === skip))) continue;
      const ux = w.bx - w.ax, uz = w.bz - w.az, l2 = ux * ux + uz * uz, t = l2 ? Math.max(0, Math.min(1, ((x - w.ax) * ux + (z - w.az) * uz) / l2)) : 0;
      const ox = x - w.ax - ux * t, oz = z - w.az - uz * t, d = Math.hypot(ox, oz), depth = r - d;
      if (depth <= 0 || (best && depth <= best.depth)) continue;
      // Right on the wall there is no telling the sides apart, so either will do.
      best = d > 1e-4 ? { nx: ox / d, nz: oz / d, depth } : { nx: -uz / (Math.sqrt(l2) || 1), nz: ux / (Math.sqrt(l2) || 1), depth };
    }
    return best;
  }

  /** The walls on the way from a to b at height y, nearest first: how far that is, 0 to 1, and which way each of them faces, towards a. Those of `skip` do not count. */
  meet(ax: number, az: number, bx: number, bz: number, y: number, skip?: unknown): { t: number; nx: number; nz: number; owner: unknown; /** One comes at its front, or else at its back. */ front?: boolean }[] {
    const out: { t: number; nx: number; nz: number; owner: unknown; front?: boolean }[] = [], dx = bx - ax, dz = bz - az;
    for (const w of this.around(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz))) {
      if (w.low > y || w.high < y || (skip && w.owner === skip)) continue;
      const ux = w.bx - w.ax, uz = w.bz - w.az, det = dx * uz - dz * ux, l = Math.hypot(ux, uz); if (Math.abs(det) < 1e-9) continue;
      const ox = w.ax - ax, oz = w.az - az, t = (ox * uz - oz * ux) / det, s = (ox * dz - oz * dx) / det, k = det > 0 ? -1 / l : 1 / l;
      if (t >= 0 && t <= 1 && s >= 0 && s <= 1) out.push({ t, nx: uz * k, nz: -ux * k, owner: w.owner, front: w.front && w.front * k > 0 });
    }
    return out.sort((p, q) => p.t - q.t);
  }

  /** How much of the way from a to b is clear, 0 to 1, for something at height y. */
  clear(ax: number, az: number, bx: number, bz: number, y: number): number {
    let best = 1;
    const dx = bx - ax, dz = bz - az;
    for (const w of this.around(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz))) {
      if (w.low > y || w.high < y) continue;
      const ux = w.bx - w.ax, uz = w.bz - w.az, det = dx * uz - dz * ux;
      if (Math.abs(det) < 1e-9) continue;
      const ox = w.ax - ax, oz = w.az - az, t = (ox * uz - oz * ux) / det, s = (ox * dz - oz * dx) / det;
      if (t >= 0 && t < best && s >= 0 && s <= 1) best = t;
    }
    return best;
  }
}
const near = (a: number, b: number) => Math.abs(a - b) < 0.01;

/** Owns the walls of the rooms behind the gaps, which no gap opens. */
export const ROOM = 'broken room';
/** What is left of a wall outside a gap, or nothing if they do not meet. */
function beyond(w: Line, g: Gap): Line[] | undefined {
  if (w.low > g.high || w.high < g.low || w.high > (g.most ?? Infinity)) return undefined;
  const u = (x: number, z: number) => (x - g.x) * g.ux + (z - g.z) * g.uz, n = (x: number, z: number) => (x - g.x) * -g.uz + (z - g.z) * g.ux, a = [u(w.ax, w.az), n(w.ax, w.az)], b = [u(w.bx, w.bz), n(w.bx, w.bz)];
  let from = 0, to = 1;
  for (const [k, low, high] of [[0, -g.half, g.half], [1, -g.inn, g.out]] as const) {
    const d = b[k] - a[k]; if (Math.abs(d) < 1e-9) { if (a[k] < low || a[k] > high) return undefined; continue; }
    const p = (low - a[k]) / d, q = (high - a[k]) / d; from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q));
  }
  if (to - from < 1e-6 && !(w.ax === w.bx && w.az === w.bz)) return undefined;
  const at = (f: number) => [w.ax + (w.bx - w.ax) * f, w.az + (w.bz - w.az) * f], part = (f: number, t: number, low: number, high: number): Line => { const [ax, az] = at(f), [bx, bz] = at(t); return { ax, az, bx, bz, low, high, front: w.front }; }, l = Math.hypot(w.bx - w.ax, w.bz - w.az), out: Line[] = [];
  if (from * l > 0.02) out.push(part(0, from, w.low, w.high));
  if ((1 - to) * l > 0.02) out.push(part(to, 1, w.low, w.high));
  if (w.low < g.low - 0.05) out.push(part(from, to, w.low, g.low));
  if (w.high > g.high + 0.05) out.push(part(from, to, g.high, w.high));
  return out;
}
