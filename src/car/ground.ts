/** What the car can drive on and into: the terrain, the decks of tram bridges, tunnels, platforms and house walls. */
import { Filed } from '../filed';
import { atOnce, type Pieces } from '../breath';
import type { NetworkData } from '../map';
import { deck as fortress } from '../world/areas/akershus/ground';
import { beside } from '../world/areas/akerselva/plan';
import { LAKES } from '../world/areas/bogstad/plan';
import { ceiling, deckBelow, deckHeight } from '../world/decks';
import { inside } from '../world/index2d';
import { below, sunk } from '../world/land';
import type { Platform } from '../world/stops/layout';
import type { Contact, Ground } from './physics';
import { Walls } from './walls';

const CELL = 10, STEP = 1; // metres; how much higher or lower the next bit of road may be
const LOW = 1.7; // under a bridge lower than this there is no way through, where it comes down to the ground
const DROP = 0.6; // where the ground beside the metro's track falls by more, somebody on the track stays up on it
const DECK = 0.02; // above the rails' own height, as in world/tracks.ts
/** Owns the edges of the platforms: they stop the van, but not somebody on foot. */
export const KERBS = 'kerbs';
/** Owns the railings of road bridges, which give way to a tram at speed. */
export const RAILS = { name: 'rails' };
/** The fjord: how high it stands, below what height the land is in it, and the bottom it has here, as the map only has one in places. */
const SEA = 0.3, SHORE = 0.25, BOTTOM = -3;
interface Deck { ax: number; ay: number; az: number; bx: number; by: number; bz: number; half: number }

export class CityGround implements Ground {
  readonly walls = new Walls();
  private readonly decks = new Decks();
  /** The metro's track in the open, which carries whoever is on it over the paths that cross under it. */
  private readonly tracks = new Decks();

  /** With `later` its owner lays the tracks and the platforms, in pieces. */
  constructor(net: NetworkData, platforms: Parameters<CityGround['lay']>[1], private readonly terrain: (x: number, z: number) => number | undefined, later = false) { if (!later) atOnce(this.lay(net, platforms)); }

  *lay(net: NetworkData, platforms: readonly (Pick<Platform, 'runs'> & Partial<Pick<Platform, 'items'>>)[]): Pieces<void> {
    for (const e of net.edges) {
      if (!e.bridge && !e.tunnel && !e.third) continue;
      yield;
      const into = e.bridge || e.tunnel ? this.decks : this.tracks;
      for (let i = 1; i < e.y.length; i++) {
        into.add(e.p[i * 2 - 2], e.y[i - 1], e.p[i * 2 - 1], e.p[i * 2], e.y[i], e.p[i * 2 + 1]);
      }
    }
    // People stand on platforms, so a car has no business there: the kerb stops it.
    // What stands on them is in the way of people.
    for (const { items = [] } of platforms) for (const i of items) {
      if (i.kind === 'display' || i.kind === 'portal' || i.kind === 'marker') continue;
      const at = (r: number, q: number) => [i.x + i.nx * r + i.tx * q, i.z + i.nz * r + i.tz * q] as const, long = i.along / 2;
      if (i.walls) for (const [a, b, c, d] of i.walls) this.walls.add(KERBS + i.kind, ...at(a, b), ...at(c, d), i.y, i.y + 2.2); // a house one can walk into
      else if (i.style === 'open') continue; // a roof on posts
      else if (i.kind === 'shelter') this.walls.add(KERBS + i.kind, ...at(i.wall ?? i.r, -long), ...at(i.wall ?? i.r, long), i.y, i.y + 2.2);
      else this.walls.add(KERBS + i.kind, ...at(i.r, -long), ...at(i.r, long), i.y, i.y + 2);
    }
    for (const { runs } of platforms) { yield; for (const run of runs) run.forEach((s, i) => {
      const inner = [s.x + s.nx * s.e, s.z + s.nz * s.e] as const, outer = [s.x + s.nx * s.w, s.z + s.nz * s.w] as const, low = s.y - 1, high = s.y + 1;
      if (i === 0 || i === run.length - 1) this.walls.add(KERBS, ...inner, ...outer, low, high);
      const b = run[i + 1];
      if (!b) return;
      this.walls.add(KERBS, ...inner, b.x + b.nx * b.e, b.z + b.nz * b.e, low, high);
      this.walls.add(KERBS, ...outer, b.x + b.nx * b.w, b.z + b.nz * b.w, low, high);
    }); }
  }

  /** The deck of a bridge or the floor of a tunnel here, if about as high as y. */
  private deck(x: number, z: number, y: number, of = this.decks): number | undefined {
    let best: number | undefined, off = Infinity;
    for (const d of of.get(cell(x, z)) ?? []) {
      const ux = d.bx - d.ax, uz = d.bz - d.az, t = Math.max(0, Math.min(1, ((x - d.ax) * ux + (z - d.az) * uz) / (ux * ux + uz * uz || 1)));
      const far = Math.hypot(d.ax + ux * t - x, d.az + uz * t - z), h = d.ay + (d.by - d.ay) * t + DECK;
      if (far < d.half && far < off && Math.abs(h - y) < STEP) { off = far; best = h; }
    }
    return best;
  }

  height(x: number, z: number, y: number): number | undefined {
    const h = this.ground(x, z, y);
    return h !== undefined && y - h < DROP ? h : this.deck(x, z, y, this.tracks) ?? h;
  }
  private ground(x: number, z: number, y: number): number | undefined {
    const deck = this.deck(x, z, y) ?? bridge(x, z, y) ?? road(x, z, y) ?? below(x, z, y);
    if (deck !== undefined) return deck;
    const t = this.terrain(x, z);
    if (t === undefined || t - y > STEP) return undefined; // not loaded yet, or the wall of a tunnel
    const lid = ceiling(x, z, t);
    if (lid !== undefined && lid < t + LOW) return y > lid ? deckHeight(x, z, lid + 1) : undefined; // over a low bridge it comes down on it, under one there is no way on
    // Off the side of a bridge: there is a parapet.
    return y - t > STEP && this.over(x, z, y) ? undefined : t;
  }

  /** Right beside a deck at this height. */
  private over(x: number, z: number, y: number): boolean {
    return (this.decks.get(cell(x, z)) ?? []).some((d) => Math.abs(d.ay - y) < STEP && Math.min(Math.hypot(d.ax - x, d.az - z), Math.hypot(d.bx - x, d.bz - z)) < 3.6);
  }

  floor(x: number, z: number, y: number): number | undefined {
    let best = deckBelow(x, z, y + SINKS); const t = this.terrain(x, z);
    for (const of of [this.decks, this.tracks]) for (const d of of.get(cell(x, z)) ?? []) { const { far, h } = by(d, x, z); if (far < d.half && h <= y + SINKS && (best === undefined || h > best)) best = h; }
    if (t === undefined) return best; const low = t < -0.5 ? Math.min(t, BOTTOM) : t > y + STEP ? below(x, z, y) ?? t : t; return best === undefined || low > best ? low : best;
  }
  water(x: number, z: number): number | undefined {
    const t = this.terrain(x, z), b = beside(x, z); if (b && b.out < 0) return b.water; if (t === undefined) return undefined; if (t < SHORE) return sunk(x, z) ? undefined : SEA;
    for (const l of LAKES) if (t < l.y && inside(x, z, l.p as number[])) return l.y; return undefined;
  }
  railed(x: number, z: number, y: number): { nx: number; nz: number } | undefined {
    let near: ReturnType<typeof by> | undefined; for (const d of this.decks.get(cell(x, z)) ?? []) { const b = by(d, x, z); if (Math.abs(b.h - y) < STEP && b.far < 3.6 && (!near || b.far < near.far)) near = b; }
    return near && near.far > 0.5 && !near.past ? { nx: near.ox / near.far, nz: near.oz / near.far } : undefined;
  }

  touch(x: number, z: number, r: number, low: number, high: number): Contact | undefined { return this.walls.touch(x, z, r, low, high); }
}
/** So deep something heavy sinks into the edge of a bridge at the most before it is beside it. */
const SINKS = 0.35;
/** A place beside a piece of track: how far off it is, the way back, how high that is there, and whether it is past its end. */
function by(d: Deck, x: number, z: number): { far: number; ox: number; oz: number; h: number; past: boolean } {
  const ux = d.bx - d.ax, uz = d.bz - d.az, raw = ((x - d.ax) * ux + (z - d.az) * uz) / (ux * ux + uz * uz || 1), t = Math.max(0, Math.min(1, raw)), ox = d.ax + ux * t - x, oz = d.az + uz * t - z;
  return { far: Math.hypot(ox, oz), ox, oz, h: d.ay + (d.by - d.ay) * t + DECK, past: raw < -0.3 || raw > 1.3 };
}
/** The bridge at Akershus, for somebody who is already about as high as it is. */
const bridge = (x: number, z: number, y: number): number | undefined => { const h = fortress(x, z); return h !== undefined && Math.abs(h - y) < STEP ? h : undefined; };
/** The road of a bridge. Seen from below it counts for less: whoever walks under its low end does not come up through it. */
const road = (x: number, z: number, y: number): number | undefined => { const h = deckHeight(x, z, y); return h !== undefined && h - y < 0.8 ? h : undefined; };
const cell = (x: number, z: number): number => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
/** Pieces of deck all over town, by the cells they lie in. As plain numbers: made into things of their own only where somebody asks, as all of them were fourteen megabytes. */
class Decks {
  private rows: number[] = []; private readonly cells = new Filed(); private readonly made = new Map<number, Deck[]>();
  add(...row: [ax: number, ay: number, az: number, bx: number, by: number, bz: number]): void {
    const n = this.rows.length / 6, [ax, , az] = row; for (const v of row) this.rows.push(v);
    for (const k of new Set([-3, 0, 3].flatMap((x) => [-3, 0, 3].map((z) => cell(ax + x, az + z))))) this.cells.add(k, n);
  }
  get(k: number): Deck[] | undefined {
    const had = this.made.get(k); if (had || !this.cells.has(k)) return had;
    const out: Deck[] = []; for (let e = this.cells.from(k); e >= 0; e = this.cells.after(e)) { const [ax, ay, az, bx, by, bz] = this.rows.slice(this.cells.thing(e) * 6, this.cells.thing(e) * 6 + 6); out.push({ ax, ay, az, bx, by, bz, half: 2.5 }); }
    this.made.set(k, out); return out;
  }
}
