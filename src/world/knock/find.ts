/**
 * What stands by itself in the places modelled by hand (areas/, landmarks and the like), each drawn in its own way: trees, poles, fences, hedges, benches. Nobody notes them down
 * there, so they are found in the finished meshes. Corners in one place hold triangles together. What is small, reaches the ground and touches nothing large is a thing, with
 * whatever small hangs on it; its shape says what it is. The rest holds: houses, paving, walls, stairs, what is wide at the foot like statues and kiosks, and all in or below
 * an object with `userData.holds`. A place is read a little in each picture (`work`): near a tram off its rails, where somebody asks, and ahead of that round the player when there is time.
 */
import * as THREE from 'three';
import { long, sized, WEIGHTS, What, type Weight } from './table';

/** A part of a thing: corners of a mesh and its triangles as corners, three each, or one of the copies in an instanced mesh, with where it stands in that: its number may change, as some meshes only hold the copies that are near. */
export type Piece = { mesh: THREE.Mesh; geometry: THREE.BufferGeometry; corners: Uint32Array; triangles: Uint32Array } | { mesh: THREE.InstancedMesh; copy: number; x: number; z: number };
export interface Found { what: What; weight: Weight; x: number; y: number; z: number; high: number; ex: number; ez: number; id: string; down: boolean; at: number; pieces: Piece[]; square?: Place }
export interface Place { key: string; x: number; z: number; woods: []; rows: []; found: Found[] }
type Height = (x: number, z: number, y: number) => number | undefined;

/** Metres: the longest and highest that a thing may be, and how long a piece of something longer; how far over the ground a foot may be; how far round a tram it looks; how near something large it leans on that; after how far it looks again; and how far off it forgets. */
const WIDE = 8, HIGH = 18, LENGTH = 3, FOOT = 0.4, AROUND = 140, CELL = 4, STEP = 400, LEANS = 0.08, FURTHER = 50, GONE = 600;
/** What to call one, the same each time it is found. */
export const named = (what: What, x: number, z: number): string => `${what} ${Math.round(x * 10)} ${Math.round(z * 10)}`;

class Box {
  x0 = Infinity; y0 = Infinity; z0 = Infinity; x1 = -Infinity; y1 = -Infinity; z1 = -Infinity;
  add(x: number, y: number, z: number): void { if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; if (z < this.z0) this.z0 = z; if (z > this.z1) this.z1 = z; }
  join(b: Box): this { this.add(b.x0, b.y0, b.z0); this.add(b.x1, b.y1, b.z1); return this; }
  meets(b: Box, by = 0.03): boolean { return this.x0 < b.x1 + by && b.x0 < this.x1 + by && this.y0 < b.y1 + by && b.y0 < this.y1 + by && this.z0 < b.z1 + by && b.z0 < this.z1 + by; }
  get wide(): number { return Math.max(this.x1 - this.x0, this.z1 - this.z0); }
  get high(): number { return this.y1 - this.y0; }
}
/** Something small that hangs together. `green` and `area` (of what is upright, m2) are for telling what it is, and `see` whether one sees through its picture. */
interface Lump { piece: Piece; box: Box; at: Float32Array; green: number; area: number; see: boolean }
/** A mesh taken apart: what is small, and the triangles of the rest, nine numbers each. */
interface Apart { small: Lump[]; large: Float32Array }

const M = new THREE.Matrix4(), P = new THREE.Vector3();
/** How green a corner is: leaves are, by more than wood, stone or paint. */
const leafy = (r: number, g: number, b: number): number => (g > r * 1.06 && g > b * 1.25 && g > 0.01 ? 1 : 0);
const sees = (m: THREE.Material | THREE.Material[]): boolean => (Array.isArray(m) ? m : [m]).some((a) => a.alphaTest > 0 || a.transparent);

/** Takes a mesh apart. */
export function* apart(mesh: THREE.Mesh): Generator<void, Apart> {
  const { geometry: g } = mesh, position = g.attributes.position as THREE.BufferAttribute, color = g.attributes.color as THREE.BufferAttribute | undefined, n = position.count, see = sees(mesh.material), world = new Float32Array(n * 3), e = mesh.matrixWorld.elements;
  for (let i = 0; i < n; i++) { const x = position.getX(i), y = position.getY(i), z = position.getZ(i); world[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; world[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; world[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; if (i % 4096 === 4095) yield; }
  // Corners at one place, to 5 mm, are one: in an open table by their rounded places.
  const size = 1 << Math.ceil(Math.log2(n * 2 + 2)), table = new Int32Array(size).fill(-1), top = new Int32Array(n), cell = (v: number): number => Math.round(v * 200);
  const root = (i: number): number => { while (top[i] !== i) { top[i] = top[top[i]]; i = top[i]; } return i; }, tie = (a: number, b: number): void => { a = root(a); b = root(b); if (a !== b) top[Math.max(a, b)] = Math.min(a, b); };
  for (let i = 0; i < n; i++) {
    const x = cell(world[i * 3]), y = cell(world[i * 3 + 1]), z = cell(world[i * 3 + 2]); let k = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (size - 1); top[i] = i;
    for (; table[k] >= 0; k = (k + 1) & (size - 1)) { const o = table[k]; if (cell(world[o * 3]) === x && cell(world[o * 3 + 1]) === y && cell(world[o * 3 + 2]) === z) { top[i] = root(o); break; } }
    if (table[k] < 0) table[k] = i; if (i % 4096 === 4095) yield;
  }
  const index = g.index?.array, all = index ? index.length : n, corner = (i: number): number => (index ? index[i] : i), start = Math.max(0, g.drawRange.start), end = Math.min(all, g.drawRange.start + g.drawRange.count);
  for (let i = start; i + 2 < end; i += 3) { const a = corner(i); tie(a, corner(i + 1)); tie(a, corner(i + 2)); if (i % 6144 === 6141) yield; }
  // The triangles of each, in the order they are drawn.
  const count = new Map<number, number[]>(); for (let i = start; i + 2 < end; i += 3) { const r = root(corner(i)), l = count.get(r); if (l) l.push(i); else count.set(r, [i]); if (i % 6144 === 6141) yield; }
  const small: Lump[] = []; let large = new Float32Array(9216), full = 0, done = 0;
  const lump = (list: readonly number[]): Lump => {
    const ids = new Set<number>(), box = new Box(), triangles = new Uint32Array(list.length * 3); let green = 0, area = 0;
    list.forEach((i, k) => { const c = [corner(i), corner(i + 1), corner(i + 2)]; triangles.set(c, k * 3); for (const v of c) ids.add(v); const [ax, ay, az, bx, by, bz, cx, cy, cz] = c.flatMap((v) => [world[v * 3], world[v * 3 + 1], world[v * 3 + 2]]), ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; area += Math.hypot(uy * vz - uz * vy, ux * vy - uy * vx) / 2; });
    const corners = Uint32Array.from(ids).sort(), at = new Float32Array(corners.length * 3); corners.forEach((v, k) => { at.set(world.subarray(v * 3, v * 3 + 3), k * 3); box.add(at[k * 3], at[k * 3 + 1], at[k * 3 + 2]); if (color) green += leafy(color.getX(v), color.getY(v), color.getZ(v)); });
    return { piece: { mesh, geometry: g, corners, triangles }, box, at, green: green / corners.length, area, see };
  };
  for (const list of count.values()) {
    const box = new Box(); let longest = 0;
    for (const i of list) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let k = 0; k < 3; k++) { const v = corner(i + k) * 3; box.add(world[v], world[v + 1], world[v + 2]); x0 = Math.min(x0, world[v]); x1 = Math.max(x1, world[v]); z0 = Math.min(z0, world[v + 2]); z1 = Math.max(z1, world[v + 2]); } longest = Math.max(longest, x1 - x0, z1 - z0); if (++done % STEP === 0) yield; }
    if (box.wide <= (box.high < 2.6 ? LENGTH + 0.4 : WIDE) && box.high <= HIGH) { small.push(lump(list)); continue; }
    // A fence or a hedge in one goes in lengths, if it is drawn in short pieces that share no corners.
    if (box.high > 0.5 && box.high < 4 && longest < LENGTH + 0.4 && list.length < 20000) {
      const runs: number[][] = []; let now = new Box(), run: number[] = [];
      for (const i of list) { const b = new Box(); for (let k = 0; k < 3; k++) { const v = corner(i + k) * 3; b.add(world[v], world[v + 1], world[v + 2]); } const both = new Box().join(now).join(b); if (run.length && both.wide > LENGTH + 0.4) { runs.push(run); run = []; now = b; } else now = both; run.push(i); if (++done % STEP === 0) yield; }
      runs.push(run); const whose = new Map<number, number>(); let shared = false; runs.forEach((r, k) => { for (const i of r) for (let c = 0; c < 3; c++) { const v = corner(i + c), w = whose.get(v); if (w === undefined) whose.set(v, k); else if (w !== k) shared = true; } }); yield;
      if (!shared) { for (const r of runs) { small.push(lump(r)); yield; } continue; }
    }
    for (const i of list) { if (full + 9 > large.length) { const more = new Float32Array(large.length * 2); more.set(large); large = more; } for (let k = 0; k < 3; k++) { const v = corner(i + k) * 3; large[full++] = world[v]; large[full++] = world[v + 1]; large[full++] = world[v + 2]; } if (++done % STEP === 0) yield; }
  }
  return { small, large: large.slice(0, full) };
}
/** Each copy in an instanced mesh is one thing. */
export function* copies(mesh: THREE.InstancedMesh): Generator<void, Apart> {
  const { geometry: g } = mesh, p = g.attributes.position as THREE.BufferAttribute, color = g.attributes.color as THREE.BufferAttribute | undefined, step = Math.max(1, Math.floor(p.count / 160)), small: Lump[] = [], see = sees(mesh.material), tint = new THREE.Color(1, 1, 1);
  for (let c = 0; c < mesh.count; c++) {
    mesh.getMatrixAt(c, M); M.premultiply(mesh.matrixWorld); if (Math.abs(M.determinant()) < 1e-9) continue; if (mesh.instanceColor) mesh.getColorAt(c, tint);
    const box = new Box(), at: number[] = []; let green = 0, n = 0;
    for (let i = 0; i < p.count; i += step) { P.fromBufferAttribute(p, i).applyMatrix4(M); at.push(P.x, P.y, P.z); box.add(P.x, P.y, P.z); n++; green += leafy((color?.getX(i) ?? 1) * tint.r, (color?.getY(i) ?? 1) * tint.g, (color?.getZ(i) ?? 1) * tint.b); }
    if (box.wide <= WIDE && box.high <= HIGH) small.push({ piece: { mesh, copy: c, x: mesh.instanceMatrix.array[c * 16 + 12], z: mesh.instanceMatrix.array[c * 16 + 14] }, box, at: Float32Array.from(at), green: green / n, area: 0, see }); if (c % 8 === 7) yield;
  }
  return { small, large: new Float32Array(0) };
}

interface Group { lumps: Lump[]; feet: Lump[]; box: Box; into?: Group }
const over = (x0: number, x1: number, z0: number, z1: number, f: (key: number, i: number, j: number) => void): void => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) f(i * 65536 + j, i, j); };
/** Whether some of a triangle lies within a box: it is cut off at each of its sides. */
export function cuts(t: ArrayLike<number>, i: number, b: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }): boolean {
  let p = [[t[i], t[i + 1], t[i + 2]], [t[i + 3], t[i + 4], t[i + 5]], [t[i + 6], t[i + 7], t[i + 8]]];
  for (const [k, low, high] of [[0, b.x0, b.x1], [1, b.y0, b.y1], [2, b.z0, b.z1]] as const) for (const [s, most] of [[1, high], [-1, -low]]) {
    const out: number[][] = []; for (let a = 0; a < p.length; a++) { const q = p[a], r = p[(a + 1) % p.length], m = q[k] * s - most, n = r[k] * s - most; if (m <= 0) out.push(q); if (m * n < 0) out.push(q.map((v, c) => v + ((r[c] - v) * m) / (m - n))); }
    if (!out.length) return false; p = out;
  }
  return true;
}
/** What may be one thing together: something low as long as a bench, or something slim. */
const fits = (b: Box): boolean => (b.high < 1.8 && b.wide < LENGTH + 0.6) || b.wide < 1.3;

/** Puts together what belongs together among meshes that lie near each other, and says what each is. A mesh may reach across the town, so only what is within `r` metres counts. */
export function* things(parts: readonly Apart[], ground: Height, at = { x: 0, z: 0, r: Infinity }): Generator<void, Found[]> {
  const groups: Group[] = [], hung: Lump[] = [], cells = new Map<number, Group[]>(), whole = (g: Group): Group => { while (g.into) g = g.into; return g; };
  const enter = (g: Group, b: Box): void => over(b.x0, b.x1, b.z0, b.z1, (k) => { const l = cells.get(k); if (!l) cells.set(k, [g]); else if (!l.includes(g)) l.push(g); });
  const near = (b: Box): Group[] => { const s = new Set<Group>(); over(b.x0 - 0.1, b.x1 + 0.1, b.z0 - 0.1, b.z1 + 0.1, (k) => { for (const g of cells.get(k) ?? []) { const w = whole(g); if (w.box.meets(b)) s.add(w); } }); return [...s]; };
  const join = (a: Group, b: Group): Group => { if (a === b) return a; a.lumps.push(...b.lumps); a.feet.push(...b.feet); a.box.join(b.box); b.into = a; enter(a, b.box); return a; };
  let n = 0;
  for (const { small } of parts) for (const l of small) {
    if (++n % 64 === 0) yield; const { box: b } = l, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; if (Math.hypot(x - at.x, z - at.z) > at.r) continue; if (b.high < 0.01) { hung.push(l); continue; } const y = ground(x, z, b.y0 + 0.5);
    if (y === undefined || b.y0 > y + FOOT || b.y1 < y + 0.2 || b.y0 < y - 3) { if (y === undefined || b.y1 > y + 0.2) hung.push(l); continue; }
    const own: Group = { lumps: [l], feet: [l], box: new Box().join(b) }; let g = own; for (const o of near(b)) if (fits(new Box().join(o.box).join(b)) || within(b, o.box) || within(o.box, b)) g = join(o, g); if (g === own) groups.push(g); enter(g, b);
  }
  for (let left = hung, turn = 0; left.length && turn < 5; turn++) { // what hangs on what hangs on a foot
    const still: Lump[] = [];
    for (const l of left) {
      if (++n % 64 === 0) yield; const by = near(l.box); if (!by.length) { still.push(l); continue; }
      const all = by.reduce((b, g) => b.join(g.box), new Box().join(l.box)), x = (l.box.x0 + l.box.x1) / 2, z = (l.box.z0 + l.box.z1) / 2, off = (g: Group): number => (l.box.high < 1.2 ? new Box().join(l.box).join(g.box).wide : 0) + Math.min(...g.feet.map(({ box: b }) => Math.hypot((b.x0 + b.x1) / 2 - x, (b.z0 + b.z1) / 2 - z)));
      const to = by.length > 1 && fits(all) ? by.reduce((a, b) => join(a, b)) : by.reduce((a, b) => (off(b) < off(a) ? b : a)); to.lumps.push(l); to.box.join(l.box); enter(to, l.box);
    }
    if (still.length === left.length) break; left = still;
  }
  // The large ones near them, to see what is a part of a house or carries a roof.
  const wanted = new Map<number, [number, number]>(), big = new Map<number, [Float32Array, number][]>(); for (const g of groups) if (!g.into) for (const { box: b } of g.feet) over(b.x0 - 0.1, b.x1 + 0.1, b.z0 - 0.1, b.z1 + 0.1, (k, i, j) => wanted.set(k, [i, j]));
  const put = (t: Float32Array, i: number): void => {
    const x0 = Math.min(t[i], t[i + 3], t[i + 6]), x1 = Math.max(t[i], t[i + 3], t[i + 6]), z0 = Math.min(t[i + 2], t[i + 5], t[i + 8]), z1 = Math.max(t[i + 2], t[i + 5], t[i + 8]), enter = (k: number): void => { const l = big.get(k); if (l) l.push([t, i]); else big.set(k, [[t, i]]); };
    if (((x1 - x0) / CELL + 1) * ((z1 - z0) / CELL + 1) < wanted.size) return over(x0, x1, z0, z1, (k) => { if (wanted.has(k)) enter(k); });
    for (const [k, [a, b]] of wanted) if (a * CELL <= x1 && (a + 1) * CELL >= x0 && b * CELL <= z1 && (b + 1) * CELL >= z0) enter(k); // a hillside may be all in a few of them
  };
  for (const { large: t } of parts) for (let i = 0; i < t.length; i += 9) { if (++n % 256 === 0) yield; put(t, i); }
  // What holds by itself, such as a small house, holds what leans on it as well.
  const out: Found[] = [], told: [Group, Found][] = [];
  for (const g of groups) {
    if (g.into) continue; yield; const thing = tell(g, ground); if (thing) { told.push([g, thing]); continue; } if (g.box.wide < 1.2 || g.box.high < 0.9) continue;
    for (const { piece: p, at } of g.lumps) { if ('copy' in p) continue; const place = new Map<number, number>(), t = new Float32Array(p.triangles.length * 3); p.corners.forEach((v, k) => place.set(v, k * 3)); p.triangles.forEach((v, k) => { const a = place.get(v)!; t[k * 3] = at[a]; t[k * 3 + 1] = at[a + 1]; t[k * 3 + 2] = at[a + 2]; }); for (let i = 0; i < t.length; i += 9) { if (++n % 256 === 0) yield; put(t, i); } }
  }
  for (const [g, thing] of told) {
    yield;
    const held = g.feet.some(({ box: b }) => { const foot = { x0: b.x0 - LEANS, x1: b.x1 + LEANS, y0: thing.y + 0.45, y1: Math.min(b.y1 + 0.04, b.wide > 1.5 ? thing.y + 1.6 : HIGH + 1e4), z0: b.z0 - LEANS, z1: b.z1 + LEANS }; let yes = false; over(b.x0, b.x1, b.z0, b.z1, (k) => { if (!yes) yes = (big.get(k) ?? []).some(([t, i]) => cuts(t, i, foot)); }); return yes; });
    if (!held) out.push(thing);
  }
  return out;
}
const within = (a: Box, b: Box): boolean => a.x0 > b.x0 - 0.1 && a.x1 < b.x1 + 0.1 && a.z0 > b.z0 - 0.1 && a.z1 < b.z1 + 0.1;

/** How long and wide the corners between two heights lie, seen from above, and which way: `n` corners round a middle. */
function lie(lumps: readonly Lump[], low: number, high: number): { n: number; x: number; z: number; dx: number; dz: number; long: number; wide: number } {
  let n = 0, x = 0, z = 0; const each = (f: (a: number, b: number) => void): void => { for (const { at } of lumps) for (let i = 0; i < at.length; i += 3) if (at[i + 1] >= low && at[i + 1] <= high) f(at[i], at[i + 2]); };
  each((a, b) => { n++; x += a; z += b; }); if (!n) return { n, x, z, dx: 1, dz: 0, long: 0, wide: 0 }; x /= n; z /= n; let xx = 0, xz = 0, zz = 0; each((a, b) => { xx += (a - x) ** 2; xz += (a - x) * (b - z); zz += (b - z) ** 2; });
  const turn = Math.atan2(2 * xz, xx - zz) / 2, dx = Math.cos(turn), dz = Math.sin(turn); let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; each((a, b) => { const u = (a - x) * dx + (b - z) * dz, v = (b - z) * dx - (a - x) * dz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); });
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2; return { n, x: x + dx * u - dz * v, z: z + dz * u + dx * v, dx, dz, long: u1 - u0, wide: v1 - v0 };
}
/** What a group is by its shape, or nothing if it holds. */
function tell({ lumps, feet, box }: Group, ground: Height): Found | undefined {
  const mx = (box.x0 + box.x1) / 2, mz = (box.z0 + box.z1) / 2, land = ground(mx, mz, box.y0 + 0.5); if (land === undefined) return undefined; const y = Math.max(box.y0, Math.min(land, box.y0 + 1.5)), high = box.y1 - y; if (high < 0.35 || high > HIGH) return undefined;
  const all = lie(lumps, -Infinity, Infinity), foot = lie(lumps, -Infinity, y + 0.35), crown = lie(lumps, y + high * 0.45, Infinity), top = lumps.filter((l) => l.box.y1 > y + high * 0.45), count = (l: readonly Lump[], f: (l: Lump) => number): number => l.reduce((a, b) => a + f(b) * b.at.length, 0) / (l.reduce((a, b) => a + b.at.length, 0) || 1);
  const green = count(top, (l) => l.green) > 0.45, make = (what: What, weight: Weight, along = false): Found => { const at = along ? all : foot.n ? foot : all, h = along ? all.long / 2 : 0; return { what, weight: along ? long(weight, all.long) : weight, x: at.x, y, z: at.z, high, ex: all.dx * h, ez: all.dz * h, id: named(what, at.x, at.z), down: false, at: 0, pieces: lumps.map((l) => l.piece) }; };
  if (high > 2.4 && crown.long > 1.3 && green && foot.long < 1.8) return make(What.tree, sized(WEIGHTS[What.tree], (high / 8.5) * (Math.min(crown.long, crown.wide * 1.5) / 4.6) ** 2));
  if (green && high < 3) return all.long > 1.5 && all.wide < 1.5 ? make(What.hedge, WEIGHTS[What.hedge], true) : all.long < 4 ? make(What.bush, sized(WEIGHTS[What.bush], (all.long * all.wide * high) / 2)) : undefined;
  // Something on a slim stem, with nothing thick beside that: a parasol with its table, a sign.
  const stem = feet.some(({ box: b }) => b.y1 > y + high * 0.55 && b.wide < 0.4) && !lumps.some(({ box: b }) => b.y0 < y + 1 && b.y1 > y + 1.35 && b.wide > 0.5);
  if (foot.long > 0.75 && foot.wide > 0.55 && high > 1.3 && !(stem && foot.long < 2.6)) return undefined; // a plinth, a kiosk, a pillar
  if (all.long > 0.9 && all.wide < 0.45 && high < 2.7 && (foot.long > 0.75 || high < 1.4)) { // boards, bars or wire, but no wall
    const full = lumps.reduce((a, l) => a + l.area, 0) / (2 * all.long * high); if (all.wide > 0.16 && full > 0.8 && !lumps.some((l) => l.see)) return undefined;
    if ([-2, -1, 1, 2].some((o) => { const h = ground(all.x - all.dz * o, all.z + all.dx * o, y + 0.5); return h === undefined || h < y - 1.3; })) return undefined; // over a drop it is put up to hold
    return make(What.fence, WEIGHTS[What.fence], true);
  }
  if (high > 1.4) return (foot.long < 0.8 || stem) && all.long < 5 ? high > 6.4 ? make(What.mast, WEIGHTS[What.mast]) : high > 3.3 ? make(What.lamp, WEIGHTS[What.lamp]) : make(What.sign, WEIGHTS[What.sign]) : undefined;
  if (all.long > 0.9) return all.wide < 1.8 ? make(What.bench, WEIGHTS[What.bench], true) : undefined;
  return make(What.bin, WEIGHTS[What.bin]);
}

interface Unit { key: string; group: THREE.Object3D; mark: string; meshes: readonly THREE.Mesh[]; place?: Place; job?: Generator<void> }
/** Finds them round a place. `roots` hold a group for each part of town. */
export class Finder {
  private readonly units = new Map<THREE.Object3D, Unit>();
  private readonly apart = new WeakMap<THREE.BufferGeometry | THREE.InstancedMesh, Apart>();
  /** Something new has been found. */
  onFound: () => void = () => {};
  constructor(private readonly roots: readonly THREE.Object3D[], private readonly ground: Height) {}
  get busy(): boolean { for (const u of this.units.values()) if (u.job) return true; return false; }
  *squares(x: number, z: number, r: number): Iterable<Place> { for (const { place } of this.units.values()) if (place && Math.hypot(place.x - x, place.z - z) < r + AROUND * 2) yield place; }
  square(key: string): Place | undefined { for (const u of this.units.values()) if (u.key === key) return u.place; return undefined; }

  /** Asks for what is round a place: whatever has not been read yet, or is drawn anew, is read. */
  look(x: number, z: number): void {
    for (const [group, u] of this.units) if (u.place && Math.hypot(u.place.x - x, u.place.z - z) > GONE && this.forget(u, [])) this.units.delete(group);
    this.roots.forEach((root, r) => { if (root.visible) root.children.forEach((group, i) => {
      if (!group.visible) return; const meshes = near(group, x, z), old = this.units.get(group); if (!meshes.length) return; const mark = `${Math.round(x / FURTHER)} ${Math.round(z / FURTHER)} ` + meshes.map((m) => (m instanceof THREE.InstancedMesh ? `${m.id} ${m.count}` : m.geometry.id)).join();
      const unit = old ?? { key: `found ${r} ${i}`, group, mark: '', meshes: [] }; if (unit.mark === mark) return; this.forget(unit, meshes); unit.meshes = meshes; unit.mark = mark; unit.job = this.read(unit, meshes, x, z); this.units.set(group, unit);
    }); });
  }
  /** Lets go of what was read in the meshes of a part of town, but for those it still `keeps`. Not where something has fallen, as that no longer shows in them. */
  private forget(u: Unit, keeps: readonly THREE.Mesh[]): boolean {
    if (u.place?.found.some((t) => t.down)) return false;
    for (const m of u.meshes) if (!keeps.includes(m)) this.apart.delete(m instanceof THREE.InstancedMesh ? m : m.geometry); return true;
  }
  /** Reads on for so many milliseconds. */
  work(ms: number): void { const until = performance.now() + ms; for (const u of this.units.values()) while (u.job) { if (u.job.next().done) { u.job = undefined; this.onFound(); } if (performance.now() >= until) return; } }

  private *read(unit: Unit, meshes: readonly THREE.Mesh[], x: number, z: number): Generator<void> {
    const parts: Apart[] = [];
    for (const m of meshes) { const by = m instanceof THREE.InstancedMesh ? m : m.geometry; let a = this.apart.get(by); if (!a || m instanceof THREE.InstancedMesh) { a = yield* m instanceof THREE.InstancedMesh ? copies(m) : apart(m); this.apart.set(by, a); } parts.push(a); }
    const all = yield* things(parts, this.ground, { x, z, r: AROUND + FURTHER }), down = (unit.place?.found ?? []).filter((t) => t.down && t.pieces.every((p) => 'copy' in p || p.mesh.geometry === p.geometry)), lost = new Set(down.map((t) => t.id)), found = all.filter((t) => !lost.has(t.id)), place: Place = { key: unit.key, x, z, woods: [], rows: [], found: [...found, ...down] };
    for (const t of place.found) t.square = place; unit.place = place;
  }
}
const ball = new THREE.Sphere();
/** The meshes of a group that are drawn near a place, and may give in. */
function near(group: THREE.Object3D, x: number, z: number): THREE.Mesh[] {
  const out: THREE.Mesh[] = [], walk = (o: THREE.Object3D): void => {
    if (!o.visible || o.userData.holds) return; for (const c of o.children) walk(c);
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.SkinnedMesh || o instanceof THREE.BatchedMesh || (o instanceof THREE.InstancedMesh && !o.count)) return; const p = (o.geometry as THREE.BufferGeometry).attributes.position as THREE.BufferAttribute | undefined; if (!p?.array || p.usage === THREE.DynamicDrawUsage) return;
    o.updateWorldMatrix(true, false); if (o instanceof THREE.InstancedMesh) { // people have numbers of their own in each copy
      if (Object.values((o.geometry as THREE.BufferGeometry).attributes).some((a) => a instanceof THREE.InstancedBufferAttribute)) return; const a = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i++) { P.fromArray(a, i * 16 + 12).applyMatrix4(o.matrixWorld); if (Math.hypot(P.x - x, P.z - z) < AROUND) { out.push(o); break; } } return;
    }
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); ball.copy(o.geometry.boundingSphere!).applyMatrix4(o.matrixWorld);
    if (Math.hypot(ball.center.x - x, ball.center.z - z) - ball.radius < AROUND) out.push(o);
  };
  walk(group); return out;
}
