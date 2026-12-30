/**
 * What there is to climb: the very triangles that are drawn round somebody on foot, as nothing else says where a bench, a parapet or the roof of a car
 * ends. They are fetched only when somebody jumps, climbs or stands on such a thing, a few metres round them, and each piece is kept in the frame of what
 * it belongs to, so that whatever drives takes along who stands on it. No graphics here: `Fetch` brings them (world/near.ts).
 */
export interface Spot { x: number; y: number; z: number }
export interface Lie extends Spot { yaw: number; pitch: number }
/** Something that may move: where it is now, or nothing once it is gone. */
export interface Holder { lies(): Readonly<Lie> | undefined }
/** Triangles, nine numbers each, in the frame of their holder, or else in the world. Their front is the way their corners go round, so that what is seen from below is no top. */
export interface Piece { holder?: Holder; p: ArrayLike<number> }
/** Brings all within REACH of a place. */
export type Fetch = (at: Spot) => readonly Piece[];

/** Metres round a place that are fetched, to the sides, down and up, and after how many it is time for more. */
export const REACH = { side: 2.4, down: 2.6, up: 4.6 };
const STALE = 0.9, TALL = 1.4, OLD = 1.2; // and seconds
/** Slopes one can stand on: how much of the triangle's normal points up. */
const LEVEL = 0.72;
/** Half as wide as somebody who stands on something, and from how far up to how far up they need room. */
const SLIM = 0.17, LOW = 0.32, HIGH = 1.72;
/** Seconds without a move until something is taken to stand. */
const RESTS = 0.12;

export function put(f: Readonly<Lie>, x: number, y: number, z: number, to: Spot): void {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw), p = Math.cos(f.pitch), q = Math.sin(f.pitch), along = y * q + z * p; to.x = f.x + x * c + along * s; to.y = f.y + y * p - z * q; to.z = f.z - x * s + along * c;
}
export function within(f: Readonly<Lie>, x: number, y: number, z: number, to: Spot): void {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw), p = Math.cos(f.pitch), q = Math.sin(f.pitch), ox = x - f.x, oy = y - f.y, oz = z - f.z, along = ox * s + oz * c; to.x = ox * c - oz * s; to.y = oy * p + along * q; to.z = along * p - oy * q;
}

/** One piece where it is now. */
export class Block {
  readonly w: Float64Array; readonly level: Uint8Array;
  lie?: Lie; private was?: Lie; private since = 0; private took = 1;
  constructor(readonly holder: Holder | undefined, private readonly p: ArrayLike<number>) { this.w = Float64Array.from(p); this.level = new Uint8Array(p.length / 9); if (this.move(0)) this.lay(); this.sort(); }
  /** Follows its holder; false once that is gone. */
  move(dt: number): boolean {
    if (!this.holder) return true; const now = this.holder.lies(); if (!now) return false; const { lie } = this; this.since += dt;
    if (lie && lie.x === now.x && lie.y === now.y && lie.z === now.z && lie.yaw === now.yaw && lie.pitch === now.pitch) { if (this.since > RESTS) this.was = undefined; return true; }
    if (lie && dt) { this.was = lie; this.took = this.since; } this.since = 0; this.lie = { x: now.x, y: now.y, z: now.z, yaw: now.yaw, pitch: now.pitch }; this.lay(); return true;
  }
  private lay(): void { const { lie, w, p } = this; if (lie) for (let i = 0; i < w.length; i += 3) { put(lie, p[i], p[i + 1], p[i + 2], A); w[i] = A.x; w[i + 1] = A.y; w[i + 2] = A.z; } }
  private sort(): void {
    const { w } = this;
    for (let i = 0, k = 0; i < w.length; i += 9, k++) {
      const ux = w[i + 3] - w[i], uy = w[i + 4] - w[i + 1], uz = w[i + 5] - w[i + 2], vx = w[i + 6] - w[i], vy = w[i + 7] - w[i + 1], vz = w[i + 8] - w[i + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      this.level[k] = ny > LEVEL * Math.hypot(nx, ny, nz) ? 1 : 0;
    }
  }
  /** How fast it goes at a place, m/s. */
  speed({ x, y, z }: Readonly<Spot>, to: Spot = { x: 0, y: 0, z: 0 }): Spot {
    to.x = to.y = to.z = 0; const { lie, was, took } = this; if (!lie || !was) return to;
    within(lie, x, y, z, A); put(was, A.x, A.y, A.z, A); to.x = (x - A.x) / took; to.y = (y - A.y) / took; to.z = (z - A.z) / took; return to;
  }
}
const A: Spot = { x: 0, y: 0, z: 0 };
/** The top of something, and what it belongs to. */
export interface Top { y: number; on: Block }

export class Tops {
  private blocks: Block[] = []; private at?: Spot; private age = 0;
  constructor(private readonly fetch: Fetch) {}
  /** Nothing is known any more. */
  clear(): void { this.at = undefined; this.blocks = []; }
  /** Fetches what is round there, unless it is known. */
  near(at: Spot): void {
    const { at: was } = this; if (was && this.age < OLD && Math.hypot(at.x - was.x, at.z - was.z) < STALE && Math.abs(at.y - was.y) < TALL) return;
    this.at = { x: at.x, y: at.y, z: at.z }; this.age = 0; const old = this.blocks; this.blocks = this.fetch(at).map(({ holder, p }) => { const b = new Block(holder, p), same = holder && old.find((o) => o.holder === holder); if (same) Object.assign(b, { was: same['was'], took: same['took'], since: same['since'] }); return b; });
  }
  /** Time passes: what moves has moved. */
  step(dt: number): void { this.age += dt; if (this.at) this.blocks = this.blocks.filter((b) => b.move(dt)); }
  has(b: Block): boolean { return this.blocks.includes(b); }
  /** The same thing after it was fetched again. */
  again(b: Block): Block | undefined { return this.has(b) ? b : this.blocks.find((o) => o.holder === b.holder) ?? (b.holder ? undefined : b); }

  /** Every top at a place between two heights, the highest first. */
  levels(x: number, z: number, low: number, high: number): Top[] {
    const out: Top[] = [];
    for (const on of this.blocks) { const { w, level } = on; for (let i = 0, k = 0; i < w.length; i += 9, k++) if (level[k]) { const y = over(w, i, x, z); if (y !== undefined && y >= low && y <= high) out.push({ y, on }); } }
    return out.sort((a, b) => b.y - a.y);
  }
  top(x: number, z: number, y: number, low = -Infinity): Top | undefined {
    let best: Top | undefined;
    for (const on of this.blocks) { const { w, level } = on; for (let i = 0, k = 0; i < w.length; i += 9, k++) if (level[k]) { const h = over(w, i, x, z); if (h !== undefined && h <= y && h >= low && (!best || h > best.y)) best = { y: h, on }; } }
    return best;
  }
  /** Nothing is between two places. */
  clearWay(a: Spot, b: Spot): boolean { return !this.meets(a, b, true); }
  /** The first thing on the way from one place to another, and how far that is, 0 to 1; or whatever there is, with `any`. */
  meets(a: Spot, b: Spot, any = false): { t: number; on: Block } | undefined {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; let best: { t: number; on: Block } | undefined; if (!dx && !dy && !dz) return best;
    for (const on of this.blocks) { const { w } = on; for (let i = 0; i < w.length; i += 9) {
      const ex = w[i + 3] - w[i], ey = w[i + 4] - w[i + 1], ez = w[i + 5] - w[i + 2], fx = w[i + 6] - w[i], fy = w[i + 7] - w[i + 1], fz = w[i + 8] - w[i + 2], px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz;
      if (Math.abs(det) < 1e-12) continue; const tx = a.x - w[i], ty = a.y - w[i + 1], tz = a.z - w[i + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
      const t = (fx * qx + fy * qy + fz * qz) / det; if (t >= 0 && t <= (best?.t ?? 1)) { best = { t, on }; if (any) return best; }
    } }
    return best;
  }
  /** Room for somebody to stand there, from the shins to the head. */
  room(x: number, z: number, y: number): boolean {
    for (const [ox, oz] of ROUND) if (!this.clearWay({ x: x + ox * SLIM, y: y + LOW, z: z + oz * SLIM }, { x: x + ox * SLIM, y: y + HIGH, z: z + oz * SLIM })) return false;
    for (const up of [LOW + 0.05, 0.9, 1.35, HIGH]) for (const [ox, oz] of ROUND.slice(1, 3)) if (!this.clearWay({ x: x - ox * SLIM, y: y + up, z: z - oz * SLIM }, { x: x + ox * SLIM, y: y + up, z: z + oz * SLIM })) return false;
    return true;
  }
}
const ROUND = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]] as const;
/** How high a triangle is over a place, if it is there at all. */
function over(w: Float64Array, i: number, x: number, z: number): number | undefined {
  const ax = w[i] - x, az = w[i + 2] - z, bx = w[i + 3] - x, bz = w[i + 5] - z, cx = w[i + 6] - x, cz = w[i + 8] - z; if ((ax > 0 && bx > 0 && cx > 0) || (ax < 0 && bx < 0 && cx < 0)) return undefined;
  const a = bx * cz - cx * bz, b = cx * az - ax * cz, c = ax * bz - bx * az; if ((a < -1e-9 || b < -1e-9 || c < -1e-9) && (a > 1e-9 || b > 1e-9 || c > 1e-9)) return undefined;
  const all = a + b + c; return Math.abs(all) < 1e-9 ? undefined : (w[i + 1] * a + w[i + 4] * b + w[i + 7] * c) / all;
}
