/**
 * Fences along open tracks: the metro's, wherever a train takes its current from a rail beside the track, and those of the old suburban tramways, lines 13
 * and 19 outside the town. Just where they stand is a guess: OpenStreetMap has them in some places only, and there its own are kept. That a low fence of
 * wire mesh stands along line 13 on both sides, before the hedges too, and is open only at crossings and stops is from photographs (Kastellet, 2016).
 * No graphics: gardens.ts draws them.
 */
import type { ChunkData } from '../map';
import { aloft } from './areas/saeter/plan';
import { CENTRE } from './ground';
import { inside } from './index2d';
import type { Pose } from './wire';
import type { Tracks } from './tracks';

/** How a kind of line is fenced: metres from the middle of the track where it can choose, other places nearer to it, the least room to any track, how high, how far from a platform, and from the edge of a road or path. */
interface Kind { off: number; nearer: readonly number[]; room: number; high: number; stop: number; edge: number }
const METRO_LINE: Kind = { off: 4.3, nearer: [4.1], room: 4.05, high: 1.5, stop: 2, edge: 0.65 };
/** Outside the masts, which stand at 2.7 m. One gets on and off at the ends of a platform too. */
const TRAM_LINE: Kind = { off: 3.6, nearer: [3.3, 3.1], room: 3.05, high: 1.15, stop: 5, edge: 0.35 };
/** The tramways that have their own ground outside the town. The others lie in streets, or close beside a path or a street with no room for a fence. */
const SUBURBAN: readonly string[] = ['13', '19'];
/** So many metres out to look for the other side of a loop (the one at Ljabru is up to 70 m long), or another track. */
const ACROSS = Array.from({ length: 11 }, (_, i) => 9 + i * 7);
/** The hillside up to Ekeberg, where rock, walls and guard rails are modelled (areas/ekeberg/hill.ts): x and z, from and to. */
const HILL = [1600, 2420, 1250, 3310] as const;
/** How far from a fence or wall of the map, and from the middle of a hedge; how far above or under the rails at most, unless the slope ends there; how far out it looks for that, in what steps, how steep is flat, and how high it may stand on a slope that does not end. */
const OWN = 5, HEDGE = 0.75, BANK = 1.7, FAR = 14, STEP = 0.7, FLAT = 0.25, SLOPE = 4;
/** Metres to each side when asking for streets, as gardens.ts does; the fewest points in a run, and how far it may step sideways from one to the next. */
const WIDE = 0.6, LEAST = 5, JUMP = 2.5;
/** A fence does not go up over a knoll and down again, nor down through a hole: no more than LEAP metres within NEARBY metres along it either way. What lies more than FOOTHILL metres up there, or down, is left open, with a post on either side. */
const LEAP = 1.5, NEARBY = 12, FOOTHILL = 0.7;
export interface Ground { height(x: number, z: number): number; street(x: number, z: number): boolean; house(x: number, z: number): boolean; /** Whether a tram's track lies on stones there, and not in a street or a lawn. */ stones?(x: number, z: number): boolean }
export interface Fence { p: number[]; h: number; k: 4 }
type Lines = Pick<ChunkData, 'roads' | 'hedges'>;

/** The fences of the metro's track in and just outside a chunk (gardens.ts draws what lies in it), as `hedges` in src/map.ts. */
export function fences(tracks: Tracks, key: string, data: Lines | undefined, at: Ground): Fence[] {
  const out: Fence[] = [];
  between(tracks, key, at, out);
  if (data) along(tracks, key, data, at, METRO_LINE, (e) => !!e.third, () => true, out);
  return out;
}
/** The same along the tramways that have their own ground, 13 and 19. */
export function tramside(tracks: Tracks, key: string, data: Lines | undefined, at: Ground): Fence[] {
  const out: Fence[] = [], [x0, x1, z0, z1] = HILL;
  if (data) along(tracks, key, data, at, TRAM_LINE, (e) => !e.metro && !!e.lines?.some((l) => SUBURBAN.includes(l)),
    ({ x, z, dx, dz }, side) => at.stones?.(x, z) !== false && !inside(x, z, CENTRE) && !aloft(x, z) && !(x > x0 && x < x1 && z > z0 && z < z1)
      // Nobody fences in the grass within a loop, or between two tracks.
      && !ACROSS.some((o) => tracks.distance(x - dz * o * side, z + dx * o * side) < 4.5), out);
  return out;
}

function along(tracks: Tracks, key: string, data: Lines, at: Ground, kind: Kind, wanted: (e: Tracks['net']['edges'][number]) => boolean, open: (a: Pose, side: number) => boolean, out: Fence[]): void {
  const runs = (tracks.touching.get(key) ?? []).filter(({ edge }) => { const e = tracks.net.edges[edge]; return wanted(e) && !e.tunnel && !e.bridge && !e.depot; });
  if (!runs.length) return;
  const lines = (list: readonly { p: readonly number[]; by: number }[]): ((x: number, z: number) => boolean) => { const all = list.map((l) => ({ ...l, box: box(l.p, l.by) })); return (x, z) => all.some(({ p, by, box: [l, t, r, b] }) => x > l && x < r && z > t && z < b && beside(p, x, z, by)); };
  const own = lines((data.hedges ?? []).flatMap(({ p, k }) => (k ? [{ p, by: OWN }] : []))), hedge = lines((data.hedges ?? []).flatMap(({ p, k }) => (k ? [] : [{ p, by: HEDGE }]))), road = lines(data.roads.map(({ p, w }) => ({ p, by: w / 2 + kind.edge })));
  for (const { edge, from, to } of runs) for (const side of [-1, 1]) {
    let run: number[] | undefined, last = 0; const mine: { p: number[]; up: number[] }[] = [];
    for (let i = from; i <= to; i++) {
      const a = tracks.at(edge, i), nx = -a.dz * side, nz = a.dx * side, spot = (r: number): [number, number] => [a.x + nx * r, a.z + nz * r];
      const free = (r: number): boolean => { const [x, z] = spot(r); return tracks.distance(x, z) >= kind.room && tracks.platform(x, z) > kind.stop && !tracks.cutting.within(x, z, 1.5) && !tracks.bank.within(x, z, 1) && !at.house(x, z) && ![0, -WIDE, WIDE].some((o) => at.street(...spot(r + o))) && !road(x, z) && !hedge(x, z); };
      const r = tracks.platform(...spot(kind.nearer[kind.nearer.length - 1])) > kind.stop && open(a, side) ? place(kind, last, free, (o) => at.height(...spot(o)) - a.y) : undefined;
      const [x, z] = spot(r ?? 0);
      if (r === undefined || own(x, z)) { run = undefined; last = 0; continue; }
      // Where it goes up on a slope or comes down again it stands across that, if nothing is in its way there.
      const on = !!run && (Math.abs(r - last) <= JUMP || Array.from({ length: Math.ceil(Math.abs(r - last) / STEP) }, (_, k) => Math.min(r, last) + k * STEP).every(free));
      if (run && on) run.push(x, z); else mine.push({ p: run = [x, z], up: [] });
      mine[mine.length - 1].up.push(at.height(x, z) - a.y); last = r;
    }
    for (const { p, up } of mine) for (const q of evenly(p, up)) out.push({ p: q, h: kind.high, k: 4 });
  }
  for (let i = out.length - 1; i >= 0; i--) if (out[i].h === kind.high && out[i].p.length < LEAST * 2) out.splice(i, 1);
}
/** What is left of a line without its leaps: `up` tells how high over the rails the land is at each of its places. */
export function evenly(p: number[], up: readonly number[]): number[][] {
  const n = up.length, s = [0], open = new Uint8Array(n); for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]));
  for (const way of [1, -1]) for (let i = 0; i < n; i++) {
    const low = (d: number): number => { let least = up[i] * way; for (let j = i + d; j >= 0 && j < n && Math.abs(s[j] - s[i]) <= NEARBY; j += d) least = Math.min(least, up[j] * way); return least; };
    const foot = Math.max(low(1), low(-1)); if (up[i] * way - foot < LEAP) continue;
    for (const d of [1, -1]) for (let j = i; j >= 0 && j < n && up[j] * way > foot + FOOTHILL; j += d) open[j] = 1;
  }
  const out: number[][] = []; let run: number[] | undefined;
  for (let i = 0; i < n; i++) { if (open[i]) { run = undefined; continue; } if (!run) out.push(run = []); run.push(p[i * 2], p[i * 2 + 1]); }
  return out;
}
/** How far out the fence stands: where it should if that is free and near the height of the rails, else where the one before stands; else beyond the slope, as on top of a cutting; else nearer, between a path and the rails. Never beyond a street, a house or another track. */
function place(kind: Kind, last: number, free: (r: number) => boolean, over: (r: number) => number): number | undefined {
  const level = (r: number): boolean => { const h = over(r); return Math.abs(h) < BANK || Math.abs(over(r + 1) - h) < FLAT; };
  if (!free(kind.off)) return kind.nearer.find((r) => free(r) && Math.abs(over(r)) < BANK);
  if (level(kind.off)) return kind.off;
  let clear = kind.off; for (let r = kind.off + STEP; r <= FAR && free(r); r += STEP) { if (level(r) && !(last > r && last - r < STEP * 1.5)) return r; clear = r; }
  if (last && last <= clear && level(last)) return last;
  return Math.abs(over(kind.off)) < SLOPE ? kind.off : undefined;
}
/** The trams' own tracks beside the metro's, at Jar and Bekkestua, with a fence between them wherever it leaves room for both (photographs, 2014 to 2016): so far from the trams' at the least, and from the metro's. */
const TRAMS = 1.7, METRO = 2.05, NEAR = 7;
/** The same from the trams' where they lie on a bank: past the foot of it. */
const FOOT = 2.9;
export function between(tracks: Tracks, key: string, at: Ground, out: Fence[]): void {
  const { edges } = tracks.net;
  for (const { edge, from, to } of tracks.touching.get(key) ?? []) {
    const e = edges[edge]; if (!e.metro || e.third || e.tunnel || e.bridge) continue;
    for (const side of [-1, 1]) {
      let run: number[] | undefined;
      for (let i = from; i <= to; i++) {
        const a = tracks.at(edge, i), off = tracks.alongside(a, side as 1 | -1, edge, NEAR), least = tracks.bank.within(a.x, a.z) ? FOOT : TRAMS, o = off && off.d >= least + METRO ? Math.max(least, off.d / 2 - 0.15) : undefined;
        const x = a.x - a.dz * (o ?? 0) * side, z = a.z + a.dx * (o ?? 0) * side;
        // Not where another track is nearer, on a platform, or in a bridge's pier.
        if (o === undefined || !edges[off!.edge].third || tracks.distance(x, z) < TRAMS - 0.05 || tracks.platform(x, z) < 1.6 || at.house(x, z)) { run = undefined; continue; }
        if (run) run.push(x, z); else out.push({ p: run = [x, z], h: METRO_LINE.high, k: 4 });
      }
    }
  }
}
const box = (p: readonly number[], by: number): [number, number, number, number] => { const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i] - by); b[1] = Math.min(b[1], p[i + 1] - by); b[2] = Math.max(b[2], p[i] + by); b[3] = Math.max(b[3], p[i + 1] + by); } return b; };
function beside(p: readonly number[], x: number, z: number, by: number): boolean {
  for (let i = 2; i < p.length; i += 2) { const ux = p[i] - p[i - 2], uz = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - p[i - 2]) * ux + (z - p[i - 1]) * uz) / (ux * ux + uz * uz || 1))); if (Math.hypot(p[i - 2] + ux * t - x, p[i - 1] + uz * t - z) < by) return true; }
  return false;
}
