/**
 * The land round the metro's platforms in the open, and round a few of the tram's. The map's land has a point every 10 m, so a bank beside the track would run over a
 * platform and bury who stands there. Here it is kept below the platform's floor under it, and rises behind it no faster than a bank does.
 * It is only ever lowered: where the land falls away the platform stands on its own walls (build.ts). street/bed.ts lays it into the land
 * with the roads, so it is drawn and stood on alike. Plain numbers, no graphics.
 */
import type { NetworkData } from '../../map';
import { layout, type Platform, type Section } from './layout';
import { inside } from '../index2d';
import { climb } from './station';

/** Under the top of the rails beside the track, and under the platform's floor at its back. */
const RAIL = 0.02, UNDER = 0.14;
/** The bank behind: metres up for each metre out, as far as the first distance, then steeper to the second, where the land is left as it is. */
const SLOPE = 0.55, STEEP = 1.1, FOOT = 5, REACH = 9, LAST = 3;
/** Metres past an end that the land is as low as the track's, for the way down from it. */
const AWAY = 9;
/** Metres past a tunnel's mouth that it still is, or the very end of a platform that stops right at the mouth would keep its earth. */
const LIP = 0.5;
const CELL = 10, WIDEST = 13;
/** Tram stops in the side of a hill, or right against a street that lies a little higher, which would lie under it too. The others lie on a street or on level ground. */
const BANKED: ReadonlySet<string> = new Set(['Sinsenkrysset', 'Sportsplassen', 'Ekebergparken', 'Øraker', 'Furulund', 'Skøyen', 'Kastellet', 'Sinsenterrassen']);

/**
 * Squares right up against a wall that holds up what lies behind them, where the map's points, 10 m apart, would lay a bank across the paving: its outline as x, z pairs, and how high it is
 * at one x and for each metre further east. The land rises within RISE metres of it, behind the wall.
 */
const FLATS: readonly { p: number[]; at: readonly [x: number, y: number, slope: number] }[] = [
  // Before the station at Skøyen, under the railway's north wall (west/models.ts).
  { p: [-2776.4, -482.4, -2779.5, -476.1, -2777.9, -469.7, -2733.5, -445.3, -2732.6, -449.2, -2732.6, -451.3, -2733.1, -453.4, -2733.9, -455.6, -2736.9, -459.3, -2739.3, -461.5, -2747.2, -466.6, -2767, -477.6], at: [-2745, 3.35, -0.02] },
  // The strip of grass between the platform into town at Ryen and the wall behind it.
  { p: [4342.4, 2535.8, 4316.6, 2543.7, 4316.8, 2544.4, 4342.6, 2536.5], at: [4340, 124.7, -0.0023] },
];
const RISE = 0.35, SHEER = 14;
interface Bay { a: Section; b: Section; l: number; /** Whether the platform begins or ends with it. */ first: boolean; last: boolean; /** How far before it and past it the land may be lowered: up to a tunnel. */ before: number; after: number }
const key = (i: number, j: number): number => (i + 4096) * 8192 + j + 4096;
/** Metres outside an outline, or 0 in it. */
function outside(x: number, z: number, p: number[]): number {
  if (inside(x, z, p)) return 0; let d = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ux = p[i] - p[j], uz = p[i + 1] - p[j + 1], t = unit(((x - p[j]) * ux + (z - p[j + 1]) * uz) / (ux * ux + uz * uz || 1)); d = Math.min(d, Math.hypot(p[j] + ux * t - x, p[j + 1] + uz * t - z)); }
  return d;
}
const unit = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Whether a track at a place and height is in a tunnel. The land over that is left whole, as with the main road over the end of the platforms at Økern. */
function tunnels(edges: NetworkData['edges']): (x: number, z: number, y: number) => boolean {
  const cells = new Map<number, number[]>(), ACROSS = 2.5, HIGH = 2.5;
  for (const e of edges) if (e.tunnel) for (let k = 1; k < e.y.length; k++) {
    const [ax, az, bx, bz] = e.p.slice(2 * k - 2, 2 * k + 2), y = (e.y[k - 1] + e.y[k]) / 2;
    for (let u = Math.floor((Math.min(ax, bx) - ACROSS) / CELL); u <= Math.floor((Math.max(ax, bx) + ACROSS) / CELL); u++) for (let v = Math.floor((Math.min(az, bz) - ACROSS) / CELL); v <= Math.floor((Math.max(az, bz) + ACROSS) / CELL); v++) {
      const l = cells.get(key(u, v)); if (l) l.push(ax, az, bx, bz, y); else cells.set(key(u, v), [ax, az, bx, bz, y]);
    }
  }
  return (x, z, y) => {
    const l = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [];
    for (let i = 0; i < l.length; i += 5) {
      const dx = l[i + 2] - l[i], dz = l[i + 3] - l[i + 1], long = Math.hypot(dx, dz) || 1, q = ((x - l[i]) * dx + (z - l[i + 1]) * dz) / long, r = Math.abs((x - l[i]) * dz - (z - l[i + 1]) * dx) / long;
      if (q >= 0 && q <= long && r < ACROSS && Math.abs(l[i + 4] - y) < HIGH) return true;
    }
    return false;
  };
}

export class Shelves {
  private readonly cells = new Map<number, Bay[]>();
  /** The lines the land bends along: ax, az, bx, bz. */
  private readonly lines = new Map<number, number[]>();

  private readonly flats = new Map<number, (typeof FLATS)[number][]>();

  constructor(net: NetworkData, all: readonly Platform[] = layout(net)) {
    for (const f of FLATS) {
      const n = f.p.length / 2, xs = f.p.filter((_, i) => i % 2 === 0), zs = f.p.filter((_, i) => i % 2 === 1);
      for (let u = Math.floor((Math.min(...xs) - 1) / CELL); u <= Math.floor((Math.max(...xs) + 1) / CELL); u++) for (let v = Math.floor((Math.min(...zs) - 1) / CELL); v <= Math.floor((Math.max(...zs) + 1) / CELL); v++) { const l = this.flats.get(key(u, v)); if (l) l.push(f); else this.flats.set(key(u, v), [f]); }
      const mx = xs.reduce((a, x) => a + x, 0) / n, mz = zs.reduce((a, z) => a + z, 0) / n;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, [ax, az, bx, bz] = [xs[i], zs[i], xs[j], zs[j]], l = Math.hypot(bx - ax, bz - az); if (l < 6) continue; let ox = (bz - az) / l, oz = -(bx - ax) / l; if (ox * (ax - mx) + oz * (az - mz) < 0) { ox = -ox; oz = -oz; } this.line(ax, az, bx, bz); this.line(ax + ox * RISE, az + oz * RISE, bx + ox * RISE, bz + oz * RISE); }
    }
    climb(all); const covered = tunnels(net.edges);
    /** How far the track runs on in the open from an end of a platform, as far as the land there is lowered for it. */
    const open = (s: Section, way: 1 | -1): number => { for (let d = 1; d <= AWAY + REACH + LAST; d++) if (covered(s.x + s.tx * way * d, s.z + s.tz * way * d, s.y)) return d - 1; return Infinity; };
    for (const p of all) {
      if (!(p.metro ? !p.site.own && !p.twin : BANKED.has(p.site.name)) || p.deep || net.edges[p.site.edge].cut) continue;
      for (const run of p.runs) for (let i = 1; i < run.length; i++) {
        const a = run[i - 1], b = run[i]; if (covered((a.x + b.x) / 2, (a.z + b.z) / 2, (a.y + b.y) / 2)) continue;
        const bay: Bay = { a, b, l: Math.hypot(b.x - a.x, b.z - a.z) || 1, first: i === 1, last: i === run.length - 1, before: i === 1 ? open(a, -1) : 0, after: i === run.length - 1 ? open(b, 1) : 0 }, far = WIDEST + REACH;
        for (let u = Math.floor((Math.min(a.x, b.x) - far) / CELL); u <= Math.floor((Math.max(a.x, b.x) + far) / CELL); u++) for (let v = Math.floor((Math.min(a.z, b.z) - far) / CELL); v <= Math.floor((Math.max(a.z, b.z) + far) / CELL); v++) {
          const mx = (u + 0.5) * CELL - (a.x + b.x) / 2, mz = (v + 0.5) * CELL - (a.z + b.z) / 2, r = mx * a.nx + mz * a.nz, q = Math.abs(mx * a.tx + mz * a.tz);
          if (r < -7.5 || r > Math.max(a.w, b.w) + REACH + LAST + 7.5 || q > (bay.first || bay.last ? AWAY + REACH : 2) + 7.5) continue;
          const l = this.cells.get(key(u, v)); if (l) l.push(bay); else this.cells.set(key(u, v), [bay]);
        }
        // Along the back and along the edge, in long pieces.
        if (i % 4 === 0 || i === run.length - 1) {
          const c = run[i - (i % 4 || 4)] ?? run[0], put = (r0: number, r1: number): void => this.line(c.x + c.nx * r0, c.z + c.nz * r0, b.x + b.nx * r1, b.z + b.nz * r1);
          put(c.w, b.w); put(c.e, b.e);
          // Where a wall holds a road up behind it the land goes straight up, within that wall (build.ts).
          put(c.w + 0.42, b.w + 0.42); put(c.w + 0.6, b.w + 0.6);
        }
        for (const s of [...(bay.first ? [a] : []), ...(bay.last ? [b] : [])]) {
          this.line(s.x, s.z, s.x + s.nx * (s.w + 6), s.z + s.nz * (s.w + 6));
          const o = s === a ? -4 : 4, x = s.x + s.nx * s.w, z = s.z + s.nz * s.w; this.line(x, z, x + s.tx * o, z + s.tz * o); // and the back a little further
        }
      }
    }
  }

  private line(ax: number, az: number, bx: number, bz: number): void {
    for (let u = Math.floor(Math.min(ax, bx) / CELL); u <= Math.floor(Math.max(ax, bx) / CELL); u++) for (let v = Math.floor(Math.min(az, bz) / CELL); v <= Math.floor(Math.max(az, bz) / CELL); v++) {
      const l = this.lines.get(key(u, v)); if (l) l.push(ax, az, bx, bz); else this.lines.set(key(u, v), [ax, az, bx, bz]);
    }
  }

  /** Whether a platform's land reaches the square of CELL metres a place is in. */
  reaches(x: number, z: number): boolean { const k = key(Math.floor(x / CELL), Math.floor(z / CELL)); return this.cells.has(k) || this.flats.has(k); }
  /** The lines the land bends along in a box of squares, each once. */
  creases(x0: number, z0: number, x1: number, z1: number): number[] {
    const out: number[] = [], seen = new Set<string>();
    for (let u = Math.floor(x0 / CELL - 1e-9); u <= Math.floor(x1 / CELL + 1e-9); u++) for (let v = Math.floor(z0 / CELL - 1e-9); v <= Math.floor(z1 / CELL + 1e-9); v++) {
      const l = this.lines.get(key(u, v)); if (!l) continue;
      for (let i = 0; i < l.length; i += 4) { if (Math.max(l[i], l[i + 2]) < x0 || Math.min(l[i], l[i + 2]) > x1 || Math.max(l[i + 1], l[i + 3]) < z0 || Math.min(l[i + 1], l[i + 3]) > z1) continue; const k = `${l[i]},${l[i + 1]},${l[i + 2]}`; if (!seen.has(k)) { seen.add(k); out.push(l[i], l[i + 1], l[i + 2], l[i + 3]); } }
    }
    return out;
  }

  /** Whether the place last asked about lies under a platform, or as good as. */
  under = false;
  /** Or no further from one than the wall behind it. */
  close = false;
  /** The highest the land may be at a place, or nothing where no platform is near. */
  cap(x: number, z: number): number | undefined {
    this.under = this.close = false;
    const k = key(Math.floor(x / CELL), Math.floor(z / CELL)), l = this.cells.get(k), flats = this.flats.get(k); if (!l && !flats) return undefined;
    let best: number | undefined;
    for (const { p, at } of flats ?? []) { const d = outside(x, z, p), cap = at[1] + (x - at[0]) * at[2] + d * SHEER; if (d <= RISE && (best === undefined || cap < best)) best = cap; if (d <= 0) this.under = true; } // as under a platform: only a carriageway counts there, or the bank of the street beside would bring back some of the map's land
    if (!l) return best;
    for (const { a, b, l: long, first, last, before, after } of l) {
      const ox = x - a.x, oz = z - a.z, q = ox * a.tx + oz * a.tz;
      if ((q < 0 && !first) || (q > long && !last)) { if (q < -0.4 || q > long + 0.4) continue; } // the next bay's, but for the corner between them
      if ((first && q < -before - LIP) || (last && q > long + after + LIP)) continue; // over the tunnel
      const f = unit(q / long), nx = a.nx + (b.nx - a.nx) * f, nz = a.nz + (b.nz - a.nz) * f, r = (x - a.x - (b.x - a.x) * f) * nx + (z - a.z - (b.z - a.z) * f) * nz;
      if (r < 0) continue;
      const e = a.e + (b.e - a.e) * f, w = a.w + (b.w - a.w) * f, past = q < 0 ? -q : Math.max(0, q - long), out = Math.max(0, r - w), y = a.y + (b.y - a.y) * f;
      const d = Math.hypot(out, Math.max(0, past - AWAY)); if (d > REACH + LAST) continue;
      const floor = (a.h - UNDER + RAIL) * unit((r - e - 0.3) / (w - e - 0.3)) * unit(1 - past / 2);
      const cap = y - RAIL + floor + Math.min(d, FOOT) * SLOPE + Math.max(0, Math.min(d, REACH) - FOOT) * STEEP + Math.max(0, d - REACH) * 6;
      if (best === undefined || cap < best) best = cap;
      if (d < 0.5 && past < 0.5) this.under = true;
      if (d < 0.7 && past < 0.7) this.close = true;
    }
    return best;
  }
}

const made = new WeakMap<object, Shelves>();
/** The shelves of a network, worked out once; none for a network without stops, as some tests have. */
export function shelvesOf(net: Partial<NetworkData>, platforms?: readonly Platform[]): Shelves | undefined {
  if (!net.stops || !net.lines) return undefined;
  let s = made.get(net); if (!s) made.set(net, s = new Shelves(net as NetworkData, platforms));
  return s;
}
