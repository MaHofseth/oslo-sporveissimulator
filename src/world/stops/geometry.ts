/** The shapes shared by platform construction, shelters and station buildings. */
import type { Notes } from '../knock/things';
import { corners, Grown } from '../../grown';
import * as THREE from 'three';
import type * as A from './atlas';
import type { Frame, Item, Platform } from './layout';

export type V = [number, number, number];
/** How a surface is drawn: plain, slabs, kerb stones, tactile studs, asphalt, tactile ribs, boards, roof tiles, sawn timber, glazed tiles, rough render; in glass also striped coloured panes and the light they let through. */
export const enum Finish { plain, slabs, kerb, tactile, tinted, cast, asphalt, ribs, boards, tiles, timber, glazed, rough }
export interface Surf { kind?: Finish; /** How much snow and rain reach it, 0 to 1. */ top?: number }

const rgb = (() => { const known = new Map<string, V>(); return (hex: string): V => { let v = known.get(hex); if (!v) { const c = new THREE.Color(hex); known.set(hex, v = [c.r, c.g, c.b]); } return v; }; })();

/** Collects quads for one mesh. Positions are relative to `origin` to keep them precise. */
export class Builder {
  private readonly pos = new Grown(Float32Array); private readonly nor = new Grown(Float32Array); private readonly col = new Grown(Float32Array); private readonly surf = new Grown(Float32Array); readonly idx = new Grown(Uint32Array);
  constructor(readonly origin: V) {}
  get count(): number { return this.pos.length / 3; }

  /** A quad with corners in order around it; `n` is the side it is seen from. */
  quad(a: V, b: V, c: V, d: V, n: V, color: string, s: Surf = {}, uv?: [number, number][]): void {
    const start = this.pos.length / 3, o = this.origin, k = rgb(color), kind = s.kind ?? Finish.plain, top = s.top ?? 0;
    for (let i = 0; i < 4; i++) {
      const v = i === 0 ? a : i === 1 ? b : i === 2 ? c : d;
      this.pos.three(v[0] - o[0], v[1] - o[1], v[2] - o[2]); this.nor.three(n[0], n[1], n[2]); this.col.three(k[0], k[1], k[2]);
      if (uv) this.surf.four(uv[i][0], uv[i][1], kind, top); else this.surf.four(v[0] - o[0], v[2] - o[2], kind, top);
    }
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
    const facing = (y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2];
    if (facing >= 0) { this.idx.three(start, start + 1, start + 2); this.idx.three(start, start + 2, start + 3); }
    else { this.idx.three(start, start + 2, start + 1); this.idx.three(start, start + 3, start + 2); }
  }

  /** A box in platform axes: `r` outward, `u` up, `f` along travel. The underside is skipped when it rests on the ground. */
  box(p: Frame, r: number, u: number, f: number, dr: number, du: number, df: number, color: string, top = 0): void {
    const at = (a: number, b: number, c: number): V => place(p, r + (a * dr) / 2, u + (b * du) / 2, f + (c * df) / 2);
    const n: V = [p.nx, 0, p.nz], t: V = [p.tx, 0, p.tz], neg = (v: V): V => [-v[0], -v[1], -v[2]];
    this.quad(at(1, -1, -1), at(1, -1, 1), at(1, 1, 1), at(1, 1, -1), n, color);
    this.quad(at(-1, -1, -1), at(-1, -1, 1), at(-1, 1, 1), at(-1, 1, -1), neg(n), color);
    this.quad(at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1), t, color);
    this.quad(at(-1, -1, -1), at(1, -1, -1), at(1, 1, -1), at(-1, 1, -1), neg(t), color);
    this.quad(at(-1, 1, -1), at(1, 1, -1), at(1, 1, 1), at(-1, 1, 1), [0, 1, 0], color, { top });
    if (u - du / 2 > 0.05) this.quad(at(-1, -1, -1), at(1, -1, -1), at(1, -1, 1), at(-1, -1, 1), [0, -1, 0], color);
  }

  post(p: Frame, r: number, f: number, height: number, radius: number, color: string, base = 0, sides = 8): void {
    const ring = (i: number, u: number, k = radius): V => place(p, r + Math.cos((i / sides) * 6.2832) * k, u, f + Math.sin((i / sides) * 6.2832) * k);
    for (let i = 0; i < sides; i++) {
      const a = ((i + 0.5) / sides) * 6.2832, c = Math.cos(a), s = Math.sin(a);
      this.quad(ring(i, base), ring(i + 1, base), ring(i + 1, base + height), ring(i, base + height), [p.nx * c + p.tx * s, 0, p.nz * c + p.tz * s], color);
      if (i % 2 === 0) this.quad(ring(i, base + height), ring(i + 1, base + height), ring(i + 2, base + height), place(p, r, base + height, f), [0, 1, 0], color, { top: 1 });
    }
  }

  /** A quad in platform axes: corners and the side it is seen from as [outward, up, along]. */
  flat(p: Frame, a: V, b: V, c: V, d: V, n: V, color: string, s: Surf = {}, uv?: [number, number][]): void {
    const l = Math.hypot(...n), w: V = [(p.nx * n[0] + p.tx * n[2]) / l, n[1] / l, (p.nz * n[0] + p.tz * n[2]) / l];
    this.quad(place(p, ...a), place(p, ...b), place(p, ...c), place(p, ...d), w, color, s, uv);
  }

  /** A beam across the platform, level or sloping, from one [outward, up] to another. `deep` is its height at each end, below the line. */
  beam(p: Frame, a: [number, number], b: [number, number], f: number, wide: number, deep: [number, number], color: string, top = 0): void {
    const at = (end: typeof a, down: number, side: number): V => [end[0], end[1] - down, f + (side * wide) / 2], slope = b[1] - a[1], run = b[0] - a[0], sign = Math.sign(run) || 1;
    for (const side of [-1, 1]) this.flat(p, at(a, 0, side), at(b, 0, side), at(b, deep[1], side), at(a, deep[0], side), [0, 0, side], color);
    this.flat(p, at(a, 0, -1), at(b, 0, -1), at(b, 0, 1), at(a, 0, 1), [-slope * sign, Math.abs(run), 0], color, { top });
    this.flat(p, at(a, deep[0], -1), at(b, deep[1], -1), at(b, deep[1], 1), at(a, deep[0], 1), [slope * sign, -Math.abs(run) - 1e-3, 0], color);
    for (const [end, d, n] of [[a, deep[0], -sign], [b, deep[1], sign]] as const) this.flat(p, at(end, 0, -1), at(end, 0, 1), at(end, d, 1), at(end, d, -1), [n, 0, 0], color);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.done(), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.done(), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col.done(), 3));
    g.setAttribute('surf', new THREE.BufferAttribute(this.surf.done(), 4));
    g.setIndex(new THREE.BufferAttribute(corners(this.idx, this.count), 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** Collects sign faces, which take their picture from the atlas. */
export class Faces {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private due: number[] = []; readonly idx: number[] = [];
  constructor(readonly origin: V, private readonly atlas: A.Atlas) {}
  get count(): number { return this.pos.length / 3; }

  /** `at` is the middle, `n` the way it faces. `due` is minutes to departure at time zero and the interval, for the minute cells; see also PLAIN in build.ts. */
  face(at: V, n: [number, number], w: number, h: number, rect: A.Rect, due: [number, number] = [-1, 1]): void {
    const start = this.pos.length / 3, o = this.origin, rx = n[1], rz = -n[0]; // right, as the reader sees it
    for (const [i, j] of [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) {
      this.pos.push(at[0] + rx * w * i - o[0], at[1] + h * j - o[1], at[2] + rz * w * i - o[2]);
      this.nor.push(n[0], 0, n[1]);
      this.uv.push((rect.x + rect.w * (i + 0.5)) / this.atlas.width, rect.y + rect.h * (0.5 - j)); // v is scaled once the atlas height is known
      this.due.push(...due);
    }
    this.idx.push(start, start + 3, start + 2, start, start + 2, start + 1);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    for (let i = 1; i < this.uv.length; i += 2) this.uv[i] /= this.atlas.height;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('due', new THREE.Float32BufferAttribute(this.due, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

export interface Area { solid: Builder; glass: Builder; faces: Faces; /** What of it can be knocked over (knock/things.ts). */ notes?: Notes }

export const place = (p: Frame, r: number, u: number, f: number): V => [p.x + p.nx * r + p.tx * f, p.y + u, p.z + p.nz * r + p.tz * f];

export const STEEL = '#4a5156', GREY = '#9aa0a3', WOOD = '#b98c55', GLASS = '#bcd3d8', FROST = '#dfe9e8', GREEN = '#2f4a43';

/** What a shelter or a sign is drawn with: across the platform, along it and to both readers. */
export interface Site { p: Platform; i: Item; s: Builder; g: Builder; faces: Faces; atlas: A.Atlas;
  /** A sign that faces along the track: 1 for people looking against the traffic, -1 for an arriving driver. A `plain` one has no lamp of its own. */
  front(r: number, u: number, f: number, w: number, h: number, rect: A.Rect, way: 1 | -1, plain?: boolean): void;
  /** A sign that faces the track (-1) or away from it (1). */
  side(r: number, u: number, f: number, w: number, h: number, rect: A.Rect, way: 1 | -1): void }

export function bench(s: Builder, p: Frame, r: number, f: number, along: number, color = WOOD, backrest = false): void {
  for (const k of [-0.15, 0, 0.15]) s.box(p, r + k, 0.46, f, 0.13, 0.04, along, color, 0.5);
  if (backrest) for (const u of [0.68, 0.82]) s.box(p, r + 0.24, u, f, 0.03, 0.1, along, color);
  for (const k of [-along / 2 + 0.3, along / 2 - 0.3]) { s.box(p, r + 0.1, 0.22, f + k, 0.12, 0.44, 0.09, GREY); s.box(p, r, 0.42, f + k, 0.42, 0.04, 0.06, GREY); if (backrest) s.box(p, r + 0.22, 0.65, f + k, 0.03, 0.46, 0.05, GREY); }
}

/** The frame and length of a straight piece along the back edge, `inset` metres in from it. */
export function along(a: Platform['runs'][0][0], b: Platform['runs'][0][0], inset: number): { f: Frame; l: number } {
  const ra = a.w - inset, rb = b.w - inset, ax = a.x + a.nx * ra, az = a.z + a.nz * ra, bx = b.x + b.nx * rb, bz = b.z + b.nz * rb, l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l;
  const side = Math.sign(a.nx * -tz + a.nz * tx);
  return { l, f: { x: (ax + bx) / 2, y: (a.y + a.h + b.y + b.h) / 2, z: (az + bz) / 2, tx, tz, nx: -tz * side, nz: tx * side } };
}

/** A clear pane from [outward, along] to another, between two heights, with the white band that keeps people from walking into it. */
export function pane({ i, g }: Site, r0: number, f0: number, r1: number, f1: number, low: number, high: number, band = true, color = GLASS): void {
  const n: V = [Math.abs(f1 - f0) > Math.abs(r1 - r0) ? -1 : 0, 0, Math.abs(f1 - f0) > Math.abs(r1 - r0) ? 0 : -1];
  g.flat(i, [r0, low, f0], [r1, low, f1], [r1, high, f1], [r0, high, f0], n, color);
  if (band && low < 1.3 && high > 1.5) g.flat(i, [r0, 1.42, f0], [r1, 1.42, f1], [r1, 1.48, f1], [r0, 1.48, f0], n, '#ffffff', { top: -1 });
}
