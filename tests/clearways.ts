/**
 * What lies over the roads and tracks, or is missing under them, as the game draws it: for clearways.test.ts and for looking at a place by hand.
 * Everything drawn that is land or stands in for it is put together chunk by chunk: the ground's own triangles with their holes (ground.ts), the
 * raised sidewalks, tubes, portals and the earth heaped over them (tracks.ts), bridges (decks), cuttings with their lids and walls (cuts) and the
 * metro's structures. Then every road and every track in the open is followed, some places abreast over its whole width.
 */
import { readFileSync } from 'node:fs';
import type { ChunkData, NetworkData } from '../src/map';
import { drawCut } from '../src/world/cuts/model';
import { DECKS, deckHeight, STAIR_DECKS, streetHeight } from '../src/world/decks';
import { drawDeck, Works } from '../src/world/decks/model';
import { tracksUnder } from '../src/world/decks/tracks';
import { HOLES as SHORES } from '../src/world/areas/tjuvholmen/land';
import { cutAway, drawnFor, patch } from '../src/world/ground';
import { Index2d, Near } from '../src/world/index2d';
import { charting, digging, land, placeAt, SITES } from '../src/world/land';
import { Mesher, type Part } from '../src/world/mesh';
import { Cutting } from '../src/world/metro/cutting';
import { MetroStructures } from '../src/world/metro/structures';
import { kerbs } from '../src/world/street/brink';
import { fronts, mouthsOf, onRails, portal, type Front, type Place } from '../src/world/mouths';
import { allRoads, plainOf, streetsOf } from '../src/world/plain';
import { Scenery } from '../src/world/scenery';
import { plots, sidewalks } from '../src/world/sidewalks';
import { mesh } from '../src/world/sidewalks/walks';
import { withMetro } from '../src/sim/metrolines';
import { layout, Tracks as Rails } from '../src/world/stops/layout';
import { bedAt, pave } from '../src/world/street/bed';
import { driven } from '../src/world/street/roads';
import { townMouths } from '../src/world/structures/town/mouths';
import { Terrain, type Cell } from '../src/world/terrain';
import { Tracks } from '../src/world/tracks';

/** Something in the way at a place: `over` lies over it, `hole` where nothing is under it, `step` where its surface breaks, `wall` stands across it, `gone` where the road's own ground is cut away and something else lies there. `by` is how many metres. */
export interface Fault { kind: 'over' | 'hole' | 'step' | 'wall' | 'gone'; what: string; way: 'road' | 'lane' | 'quiet' | 'tram' | 'metro'; x: number; z: number; y: number; by: number }
export interface Survey { looked: Record<Fault['way'], number>; faults: Fault[]; /** The same at a road's outer edge where the ground is already that of another road, higher or lower: the two overlap on the map. Never those by a tube, which all count. */ shared: Fault[] }

/** Metres between the places looked at along a way. */
const STRIDE = 2;
/** What may lie over a road: a kerb, a manhole. And how high the room over it is, and over a track. */
const BUMP = 0.25, ROOM = 3, TRACK = 0.13, TRAIN = 3.3;
/** A surface further under a road than this is not its own. */
const GAP = 0.4;
/** So far inside the edge of a bridge its kerb and railing begin. */
const RIM = 0.5;
/** A road breaks where its slope changes by more than KINK from one place to the next, or it goes up or down by more than STEEP for each metre: on a hillside it may lean, but evenly. */
const KINK = 0.2, STEEP = 0.45;
/** Half the width of what runs on rails, low down. */
const HALF = 1.2;
const C = 5;

/** Triangles by squares of C metres, each with what it is. */
class Pile {
  readonly names: string[] = []; readonly pos: number[] = []; readonly kind: number[] = [];
  private readonly cells = new Map<number, number[]>();
  constructor(private readonly box: readonly [number, number, number, number]) {}
  private key(i: number, j: number): number { return (i + 5000) * 20000 + j + 5000; }
  put(name: string, p: Part | undefined, x0: number, z0: number): void {
    if (!p) return;
    let tag = this.names.indexOf(name); if (tag < 0) tag = this.names.push(name) - 1;
    const { pos, idx } = p, [bx0, bz0, bx1, bz1] = this.box, n = idx ? idx.length : pos.length / 3;
    for (let i = 0; i + 2 < n; i += 3) {
      const v = [0, 1, 2].map((c) => (idx ? idx[i + c] : i + c) * 3), xs = v.map((k) => pos[k] + x0), ys = v.map((k) => pos[k + 1]), zs = v.map((k) => pos[k + 2] + z0);
      const lx = Math.min(...xs), hx = Math.max(...xs), lz = Math.min(...zs), hz = Math.max(...zs); if (hx < bx0 || lx > bx1 || hz < bz0 || lz > bz1) continue;
      const t = this.kind.push(tag) - 1; this.pos.push(xs[0], ys[0], zs[0], xs[1], ys[1], zs[1], xs[2], ys[2], zs[2]);
      for (let a = Math.floor(lx / C); a <= Math.floor(hx / C); a++) for (let b = Math.floor(lz / C); b <= Math.floor(hz / C); b++) { const k = this.key(a, b), l = this.cells.get(k); if (l) l.push(t); else this.cells.set(k, [t]); }
    }
  }
  /** Every surface over or under a place: how high, and what. */
  through(x: number, z: number, out: { y: number; what: string }[] = []): { y: number; what: string }[] {
    out.length = 0; const P = this.pos;
    for (const t of this.cells.get(this.key(Math.floor(x / C), Math.floor(z / C))) ?? []) {
      const o = t * 9, ax = P[o], az = P[o + 2], ux = P[o + 3] - ax, uz = P[o + 5] - az, vx = P[o + 6] - ax, vz = P[o + 8] - az, d = ux * vz - uz * vx; if (d < 1e-7 && d > -1e-7) continue;
      const px = x - ax, pz = z - az, u = (px * vz - pz * vx) / d, v = (ux * pz - uz * px) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
      out.push({ y: P[o + 1] + (P[o + 4] - P[o + 1]) * u + (P[o + 7] - P[o + 1]) * v, what: this.names[this.kind[t]] });
    }
    return out;
  }
  /** What stands between two places close to each other, if anything. */
  across(ax: number, ay: number, az: number, bx: number, by: number, bz: number, but?: string): string | undefined {
    const P = this.pos, dx = bx - ax, dy = by - ay, dz = bz - az;
    const k0 = this.key(Math.floor(ax / C), Math.floor(az / C)), k1 = this.key(Math.floor(bx / C), Math.floor(bz / C));
    for (const k of k0 === k1 ? [k0] : [k0, k1]) for (const t of this.cells.get(k) ?? []) {
      const o = t * 9, ex = P[o + 3] - P[o], ey = P[o + 4] - P[o + 1], ez = P[o + 5] - P[o + 2], fx = P[o + 6] - P[o], fy = P[o + 7] - P[o + 1], fz = P[o + 8] - P[o + 2];
      const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (det < 1e-9 && det > -1e-9) continue;
      const sx = ax - P[o], sy = ay - P[o + 1], sz = az - P[o + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
      const w = (fx * qx + fy * qy + fz * qz) / det; if (w > 0 && w < 1 && this.names[this.kind[t]] !== but) return this.names[this.kind[t]];
    }
    return undefined;
  }
}

const holds = (x: number, z: number, p: readonly number[]): boolean => { let on = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) on = !on; return on; };

/** What a tube is called among the faults, and the earth heaped on it. */
export const TUBE = 'a tube or the earth on it';
/** And the kerb of a street that ends over one, which is part of that street: only `gone`, where it lies on the very edge, is no fault of it. */
export const KERB = 'a kerb over a tunnel';
/** The town, loaded: what the chunk worker knows. */
export async function town(folder: 'map' | 'old' = 'map'): Promise<{ net: NetworkData; /** The fronts of the streets' tunnels, and what they are fitted into. */ mouths: Front[]; place: Place; /** The ground of a square, as its triangles. */ ground: (key: string) => Part; /** The earth over the tunnels in and round it (mound.ts), before it is laid into that. */ earth: (key: string) => Part | undefined; survey: (keys: readonly string[], only?: (way: Fault['way']) => boolean) => Survey; pile: (key: string) => { pile: Pile; cut: (x: number, z: number) => boolean }; /** The land people and wheels are on. */ height: (x: number, z: number) => number; drawn: (x: number, z: number) => number; /** The map's own, before anything is laid into it. */ map: (x: number, z: number) => number | undefined }> {
  const net: NetworkData = withMetro(JSON.parse(readFileSync(`public/${folder}/network.json`, 'utf8'))), /* as the game has it: without its lines the metro has no platforms, nor the land round them */ terrain = new Terrain(net, ''), size = net.chunkSize, real = globalThis.fetch;
  globalThis.fetch = (async (url: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public/${url}`, 'utf8')) })) as unknown as typeof fetch;
  try { for (const k of net.chunks) await terrain.load(k); } finally { globalThis.fetch = real; }
  const platforms = layout(net), tracks = new Tracks(net), scenery = new Scenery(net, terrain);
  digging((x, z) => tracks.cutting.floor(x, z) ?? tracks.bank.floor(x, z)); charting((x, z) => terrain.drawn(x, z));
  pave(net, (k) => streetsOf(terrain, k), platforms);
  const fixed = { ...plots(net, platforms), rails: new Rails(net.edges) }, halls = new Near([...net.depots.flatMap((d) => d.buildings.map((b) => b.p)), ...(net.landmarks ?? []).map((l) => l.p)], -1e6, -1e6, 2e6);
  const height = (x: number, z: number): number => land(x, z, terrain.height(x, z) ?? 0), drawn = (x: number, z: number): number => land(x, z, terrain.drawn(x, z) ?? 0);
  const plans = new Map<string, Index2d>(), local = (x: number, z: number): Index2d => { const k = `${Math.floor(x / size)}_${Math.floor(z / size)}`; let i = plans.get(k); if (!i) { const c = terrain.cells.get(k); plans.set(k, i = new Index2d(c?.data, c && plainOf(c.data, c.i * size, c.j * size))); } return i; };
  const near = { road: (x: number, z: number, margin?: number) => local(x, z).road(x, z, margin), building: (x: number, z: number, least = 0) => local(x, z).building(x, z, least) || halls.has(x, z), height, drawn };
  // What stands all over the map, made once.
  const fixtures: { name: string; part: Part; x0: number; z0: number }[] = [];
  const works = (name: string, to: Works, inner?: Mesher): void => { for (const m of [to.stone, to.road, to.steel, inner]) { const part = m?.part(); if (part) fixtures.push({ name, part, x0: to.x0, z0: to.z0 }); } };
  for (const d of DECKS) { const q = d.stations[0], to = new Works(Math.round(q.x), Math.round(q.z)); drawDeck(to, d, drawn, tracksUnder(net.edges, d.box)); works(`the bridge ${d.plan.name}`, to); }
  for (const s of SITES) for (const c of s.cuts) { const q = c.deck.stations[0], to = new Works(Math.round(q.x), Math.round(q.z)), inner = new Mesher(to.x0, to.z0); drawCut(to, inner, c); works(`the cutting ${c.plan.name}`, to, inner); }
  for (const s of (new MetroStructures(net) as unknown as { sites: { x: number; z: number; r: number; draw(to: Works, ground: typeof height, inner: Mesher): void }[] }).sites) { const to = new Works(Math.round(s.x), Math.round(s.z)), inner = new Mesher(to.x0, to.z0); s.draw(to, drawn, inner); works('a structure of the metro', to, inner); }
  /* as the chunk worker sees it */ const fine = (x: number, z: number): number => { const c = terrain.cells.get(`${Math.floor(x / size)}_${Math.floor(z / size)}`); return c ? drawnFor(terrain, c as Cell)(x, z) : drawn(x, z); }, place: Place = { height: fine, street: (x, z) => local(x, z).road(x, z, -1), edge: (x, z) => local(x, z).road(x, z, 0.3), ahead: (x, z, from) => local(x, z).ahead(x, z, from, 0.3), taken: (x, z) => tracks.distance(x, z) < 4, house: (x, z) => near.building(x, z) && !near.building(x, z, 9), stands: near.building, rail: (x, z) => { const c = terrain.cells.get(`${Math.floor(x / size)}_${Math.floor(z / size)}`); return !!c && onRails(plainOf(c.data, c.i * size, c.j * size).tracks, x, z); } };
  const mouths = fronts([...mouthsOf(net.mouths), ...townMouths()], fine), props = new Map<string, (Part | undefined)[]>();
  const tubes = (key: string): (Part | undefined)[] => { if (!props.has(key)) { const [i, j] = key.split('_').map(Number); const own = { ...near, drawn: drawnFor(terrain, terrain.cells.get(key)! as Cell) }; props.set(key, tracks.runs.has(key) ? [tracks.build(key, i * size, j * size, own).props, tracks.earth(key, i * size, j * size, own)] : []); } return props.get(key)!; };

  const pile = (key: string): { pile: Pile; cut: (x: number, z: number) => boolean } => {
    const cell = terrain.cells.get(key)! as Cell, x0 = cell.i * size, z0 = cell.j * size, M = 6, pile = new Pile([x0 - M, z0 - M, x0 + size + M, z0 + size + M]);
    pile.put('the ground', patch(terrain, cell, x0, z0, size), x0, z0);
    pile.put('a sidewalk', mesh(sidewalks(key, { ...fixed, size, cells: terrain.cells, tracks, density: scenery.mass50(cell), height: drawn }).strips, x0, z0, drawn), x0, z0);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const part of tubes(`${cell.i + a}_${cell.j + b}`)) pile.put(TUBE, part, x0 + a * size, z0 + b * size);
    const front = new Mesher(x0, z0);
    for (const m of mouths) if (Math.floor(m.x / size) === cell.i && Math.floor(m.z / size) === cell.j) portal(front, m, place);
    pile.put('a portal', front.part(), x0, z0);
    for (const f of fixtures) { const [x, , z, r] = f.part.sphere, px = f.x0 + x, pz = f.z0 + z; if (px + r > x0 - M && px - r < x0 + size + M && pz + r > z0 - M && pz - r < z0 + size + M) pile.put(f.name, f.part, f.x0, f.z0); }
    const edges: number[] = [], { holes, kept } = cutAway(tracks, key, height, near.road, drawnFor(terrain, cell), edges), boxed = holes.map((p) => { const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2 === 1); return { p, b: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }; }).filter(({ b }) => b[2] > x0 && b[0] < x0 + size && b[3] > z0 && b[1] < z0 + size);
    const kerb = new Mesher(x0, z0); kerbs(kerb, edges, drawnFor(terrain, cell), x0, z0, size); pile.put(KERB, kerb.part(), x0, z0);
    return { pile, cut: (x, z) => (boxed.some(({ p, b }) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && holds(x, z, p)) || SHORES.some((p) => holds(x, z, p))) && !kept.some((p) => holds(x, z, p)) };
  };

  /** What of the tracks' own building stands at a place: a tube with the earth on it, a bridge of theirs, or what lies along an open track. */
  const points = new Map<string, number[]>(); net.edges.forEach((e, q) => { for (let k = 0; k < e.y.length; k++) { const c = `${Math.floor(e.p[2 * k] / 10)},${Math.floor(e.p[2 * k + 1] / 10)}`, l = points.get(c); if (l) l.push(q, k); else points.set(c, [q, k]); } });
  const whose = (what: string, x: number, z: number): string => {
    if (what !== TUBE) return what; let near = 8, edge = -1;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = points.get(`${Math.floor(x / 10) + a},${Math.floor(z / 10) + b}`) ?? []; for (let i = 0; i < l.length; i += 2) { const e = net.edges[l[i]], d = Math.hypot(e.p[2 * l[i + 1]] - x, e.p[2 * l[i + 1] + 1] - z) + (e.tunnel || e.bridge ? 0 : 2); if (d < near) { near = d; edge = l[i]; } } }
    const e = net.edges[edge]; return !e || e.tunnel ? what : e.bridge ? 'a bridge of the tracks' : 'something along a track';
  };

  /** Whether the edge of a road at height `want` is there already the ground of another, higher or lower, whose own edge is further off: the two overlap on the map, and share what there is. Never asked for the middle of a road. */
  const lost = (x: number, z: number, want: number): boolean => { let mine = Infinity, other = Infinity; for (const r of bedAt(x, z)?.near(x, z) ?? []) { const e = r.d - r.w / 2; if (Math.abs(r.y - want) < 0.6) mine = Math.min(mine, e); else other = Math.min(other, e); } return other < mine + 0.8; };

  const survey = (keys: readonly string[], /** Which ways to follow, or all. */ only = (_way: Fault['way']): boolean => true): Survey => {
    const out: Survey = { looked: { road: 0, lane: 0, quiet: 0, tram: 0, metro: 0 }, faults: [], shared: [] };
    for (const key of keys) {
      const cell = terrain.cells.get(key)!, x0 = cell.i * size, z0 = cell.j * size, here = (x: number, z: number): boolean => x >= x0 && z >= z0 && x < x0 + size && z < z0 + size, { pile: all, cut } = pile(key), hits: { y: number; what: string }[] = [];
      const ways: [Fault['way'], Pick<ChunkData['roads'][number], 'w' | 'p'>][] = [...(cell.data?.roads ?? []).filter((r) => r.t === 'r').map((r): [Fault['way'], typeof r] => [driven(r) ? 'road' : 'lane', r]), ...plainOf(cell.data, x0, z0).roads.filter((r) => r.t === 'r').map((r): [Fault['way'], typeof r] => ['quiet', r])].filter(([way]) => only(way as Fault['way'])) as [Fault['way'], Pick<ChunkData['roads'][number], 'w' | 'p'>][];
      for (const [way, r] of ways) {
        const at: { x: number; z: number; dx: number; dz: number }[] = [];
        for (let i = 2; i < r.p.length; i += 2) { const ux = r.p[i] - r.p[i - 2], uz = r.p[i + 1] - r.p[i - 1], l = Math.hypot(ux, uz); if (l < 0.01) continue; const n = Math.max(1, Math.round(l / STRIDE)); for (let k = at.length ? 1 : 0; k <= n; k++) at.push({ x: r.p[i - 2] + (ux * k) / n, z: r.p[i - 1] + (uz * k) / n, dx: ux / l, dz: uz / l }); }
        const edge = r.w / 2 - 0.4, sides = r.w > 6 ? [-edge, -edge / 2, 0, edge / 2, edge] : [-edge, 0, edge];
        let last: (number | undefined)[] = [], prior: (number | undefined)[] = [];
        // The height of the road's own profile, where it has one: which of several bridges, or the ground, is its.
        const h = 'h' in r ? (r as { h?: number[] }).h : undefined, along = [0]; for (let i = 1; i < at.length; i++) along.push(along[i - 1] + Math.hypot(at[i].x - at[i - 1].x, at[i].z - at[i - 1].z));
        const profile = (d: number): number | undefined => { if (!h) return undefined; const t = d * 10; let q = 0; while (q + 4 < h.length && h[q + 2] < t) q += 2; const a = h[q], b = h[q + 2] ?? a; return (h[q + 1] + ((h[q + 3] ?? h[q + 1]) - h[q + 1]) * (b > a ? Math.max(0, Math.min(1, (t - a) / (b - a))) : 0)) / 100; };
        at.forEach((q, i) => {
          if (!here(q.x, q.z)) { last = []; prior = []; return; }
          const now: (number | undefined)[] = [], want = profile(along[i]), deck = streetHeight(q.x, q.z, q.dx, q.dz) ?? (want === undefined ? undefined : deckHeight(q.x, q.z, want)), span = deck === undefined ? undefined : DECKS.find((d) => { const b = d.box; if (q.x < b[0] || q.z < b[1] || q.x > b[2] || q.z > b[3]) return false; const f = d.find(q.x, q.z); return !!f && Math.abs(f.y - deck) < 0.02 && Math.abs(f.dx * q.dx + f.dz * q.dz) > 0.85; }); out.looked[way]++;
          sides.forEach((o, s) => {
            const x = q.x - q.dz * o, z = q.z + q.dx * o; if (!here(x, z)) { now.push(undefined); return; }
            // On a bridge the road is as wide as that, whatever the map says: past its kerb stands the railing.
            const past = o + Math.sign(o) * RIM; if (o && span && !span.find(q.x - q.dz * past, q.z + q.dx * past)) { now.push(undefined); return; }
            const put = (kind: Fault['kind'], what: string, y: number, by: number): void => { const f = { kind, what: whose(what, x, z), way, x, z, y, by }; (f.what !== TUBE && o && deck === undefined && want !== undefined && lost(x, z, want) ? out.shared : out.faults).push(f); };
            const y = (deck === undefined ? undefined : streetHeight(x, z, q.dx, q.dz) ?? deckHeight(x, z, deck) ?? deck) ?? drawn(x, z); now.push(y);
            all.through(x, z, hits); const open = cut(x, z);
            let over: { y: number; what: string } | undefined, under = false;
            for (const h of hits) { if (h.what === 'the ground' && open) continue; if (h.y > y + BUMP && h.y < y + ROOM && (!over || h.y > over.y)) over = h; if (Math.abs(h.y - y) < GAP) under = true; }
            if (over) put('over', over.what, y, over.y - y); else if (!under) put('hole', 'nothing', y, GAP); else if (open && deck === undefined) put('gone', hits.filter((h) => h.what !== 'the ground').sort((a, b) => b.y - a.y)[0]?.what ?? 'nothing', y, 0.1);
            const before = last[s], p = at[i - 1]; if (before !== undefined && p) {
              const d = Math.hypot(q.x - p.x, q.z - p.z); const was = prior[s], o0 = at[i - 2]; if (Math.abs(y - before) > STEEP * d + 0.05 || (was !== undefined && o0 && d > 0.5 && Math.abs((y - before) / d - (before - was) / Math.max(0.5, Math.hypot(p.x - o0.x, p.z - o0.z))) > KINK)) put('step', 'along', y, Math.abs(y - before));
              if (!over) { const bx = p.x - p.dz * o, bz = p.z + p.dx * o; for (const up of [0.6, 1.6]) { const w = all.across(bx, before + up, bz, x, y + up, z); if (w && !(w === 'the ground' && (open || cut(bx, bz)))) { put('wall', w, y, up); break; } } }
            }
            const beside = now[s - 1], next = now[s - 2], g = sides[s] - sides[s - 1]; if (beside !== undefined && (Math.abs(y - beside) > STEEP * g + 0.05 || (next !== undefined && Math.abs(y - 2 * beside + next) / g > KINK))) put('step', 'across', y, Math.abs(y - beside));
          });
          prior = last; last = now;
        });
      }
      for (const run of tracks.runs.get(key) ?? []) {
        const e = net.edges[run.edge], way = e.third ? 'metro' : 'tram'; if (e.tunnel || !only(way)) continue;
        const n = e.y.length - 1; let last: { x: number; y: number; z: number }[] = [];
        for (let k = run.from; k <= run.to; k++) {
          if (!here(e.p[k * 2], e.p[k * 2 + 1])) { last = []; continue; }
          const a = Math.max(0, k - 1) * 2, b = Math.min(n, k + 1) * 2, dx = e.p[b] - e.p[a], dz = e.p[b + 1] - e.p[a + 1], l = Math.hypot(dx, dz) || 1, y = e.y[k], now: typeof last = []; out.looked[way]++;
          // An end lies on the seam to what goes on from there: just inside it.
          const on = k === 0 ? 0.3 : k === n ? -0.3 : 0;
          for (const o of [-HALF, -0.6, 0, 0.6, HALF]) {
            const x = e.p[k * 2] - (dz / l) * o + (dx / l) * on, z = e.p[k * 2 + 1] + (dx / l) * o + (dz / l) * on, put = (kind: Fault['kind'], what: string, by: number): void => { out.faults.push({ kind, what: whose(what, x, z), way, x, z, y, by }); };
            if (!here(x, z)) { now.push({ x, y, z }); continue; }
            all.through(x, z, hits); const open = cut(x, z); let over: { y: number; what: string } | undefined, under = false;
            for (const h of hits) { if (h.what === 'the ground' && open) continue; if (h.y > y + TRACK && h.y < y + TRAIN && (!over || h.y > over.y)) over = h; if (h.y <= y + TRACK && h.y > y - 0.8) under = true; }
            if (over) put('over', over.what, over.y - y); else if (!under) put('hole', 'nothing', 0.8);
            const before = last[now.length]; if (before && !over && k > 1 && k < n) for (const up of [0.6, 1.6, 2.8]) { const w = all.across(before.x, before.y + up, before.z, x, y + up, z); if (w && !(w === 'the ground' && open)) { put('wall', w, up); break; } }
            now.push({ x, y, z });
          }
          last = now;
        }
      }
    }
    return out;
  };
  const ground = (key: string): Part => { const c = terrain.cells.get(key)! as Cell; return patch(terrain, c, c.i * size, c.j * size, size); };
  const earth = (key: string): Part | undefined => { const c = terrain.cells.get(key)! as Cell; return tracks.earth(key, c.i * size, c.j * size, { ...near, drawn: drawnFor(terrain, c) }); };
  return { net, mouths, place, ground, earth, survey, pile, height, drawn, map: (x, z) => terrain.drawn(x, z) };
}

/** Faults close to each other as one place, the worst first. */
export function places(faults: readonly Fault[], within = 15): { x: number; z: number; n: number; by: number; ways: string; what: string }[] {
  const cells = new Map<string, number[]>(), key = (x: number, z: number, a = 0, b = 0): string => `${Math.floor(x / within) + a},${Math.floor(z / within) + b}`, seen = new Uint8Array(faults.length), out: ReturnType<typeof places> = [];
  faults.forEach((f, i) => { const k = key(f.x, f.z), l = cells.get(k); if (l) l.push(i); else cells.set(k, [i]); });
  for (let i = 0; i < faults.length; i++) {
    if (seen[i]) continue; seen[i] = 1; const group = [i];
    for (let g = 0; g < group.length; g++) { const f = faults[group[g]]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cells.get(key(f.x, f.z, a, b)) ?? []) if (!seen[j] && Math.hypot(faults[j].x - f.x, faults[j].z - f.z) < within) { seen[j] = 1; group.push(j); } }
    const l = group.map((g) => faults[g]).sort((a, b) => b.by - a.by), count = new Map<string, number>(); for (const f of l) { const k = `${f.kind}: ${f.what}`; count.set(k, (count.get(k) ?? 0) + 1); }
    out.push({ x: l[0].x, z: l[0].z, n: l.length, by: l[0].by, ways: [...new Set(l.map((f) => f.way))].join(' '), what: [...count].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} x${n}`).join(', ') });
  }
  return out.sort((a, b) => b.n * b.by - a.n * a.by);
}

type Town = Awaited<ReturnType<typeof town>>;
/** The drawn things of a square, the last few kept: the next place is mostly in the same one. */
export const near = (t: Town): ((x: number, z: number) => ReturnType<Town['pile']> | undefined) => {
  const all = new Set(t.net.chunks), size = t.net.chunkSize, kept = new Map<string, ReturnType<Town['pile']>>();
  return (x, z) => { const k = `${Math.floor(x / size)}_${Math.floor(z / size)}`; let p = kept.get(k); if (!p && all.has(k)) { if (kept.size > 7) kept.delete(kept.keys().next().value!); kept.set(k, p = t.pile(k)); } return p; };
};

/** Where ground stands on a metro platform in a tunnel: drawn there and not cut away, over the platform and under the lowest roof. Looked at every 0.7 m, at the stations that lie less than 12 m under the land somewhere. */
export function banked(t: Town): { stations: number; at: { name: string; x: number; z: number; up: number }[] } {
  const at = near(t), hits: { y: number; what: string }[] = [], out: ReturnType<typeof banked> = { stations: 0, at: [] };
  for (const s of t.net.stops) {
    const e = t.net.edges[s.edge], p = s.outline; if (!e.metro || !e.tunnel || !p) continue;
    const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2 === 1), y = e.y[Math.round(((s.from + s.to) / 2 / e.length) * (e.y.length - 1))]; if (xs.every((x, i) => t.height(x, zs[i]) > y + 12)) continue; out.stations++;
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 0.7) for (let z = Math.min(...zs); z < Math.max(...zs); z += 0.7) {
      if (!holds(x, z, p)) continue; let k = 0, far = Infinity; for (let i = 0; i < e.y.length; i++) { const d = Math.hypot(e.p[i * 2] - x, e.p[i * 2 + 1] - z); if (d < far) { far = d; k = i; } }
      if (!k || k === e.y.length - 1) continue; /* in front of the mouth */ const q = at(x, z); if (!q || q.cut(x, z)) continue;
      const g = q.pile.through(x, z, hits).find((h) => h.what === 'the ground' && h.y > y + 1.3 && h.y < y + 4.2); if (g) out.at.push({ name: s.name, x, z, up: g.y - y });
    }
  }
  return out;
}

/** Where ground hangs down into a tunnel: drawn there and not cut away, over the rails and under the lid. Looked at every 0.4 m along and 0.3 m across, where the land lies less than 9 m over the rails. */
export function hanging(t: Town): { looked: number; at: { x: number; z: number; up: number }[] } {
  const at = near(t), hits: { y: number; what: string }[] = [], out: ReturnType<typeof hanging> = { looked: 0, at: [] };
  for (const e of t.net.edges) if (e.tunnel) for (let i = 1; i < e.y.length; i++) {
    const [ax, az, bx, bz] = e.p.slice(i * 2 - 2, i * 2 + 2), l = Math.hypot(bx - ax, bz - az) || 1, y = e.y[i - 1]; if (t.height(ax, az) > y + 9) continue;
    for (let s = 0.1; s < l; s += 0.4) for (let o = -1.8; o <= 1.81; o += 0.3) {
      const x = ax + ((bx - ax) * s - (bz - az) * o) / l, z = az + ((bz - az) * s + (bx - ax) * o) / l, p = at(x, z); if (!p) continue;
      out.looked++; if (p.cut(x, z)) continue;
      const g = p.pile.through(x, z, hits).find((h) => h.what === 'the ground' && h.y > y + 0.4 && h.y < y + 4); if (g) out.at.push({ x, z, up: g.y - y });
    }
  }
  return out;
}

/** How far the ground is drawn off the height that wheels have, along every car road with heights of its own, but on bridges: every `step` metres, at its middle and halfway to its edges. */
export function strays(t: Town, step: number): { looked: number; off: { x: number; z: number; by: number }[] } {
  const hits: { y: number; what: string }[] = [], out: ReturnType<typeof strays> = { looked: 0, off: [] }, S = t.net.chunkSize;
  for (const k of t.net.chunks) {
    const [x0, z0] = k.split('_').map((v) => Number(v) * S), bed = bedAt(x0 + S / 2, z0 + S / 2) as unknown as { lanes: { p: number[]; s: ArrayLike<number>; half: number; y: ArrayLike<number>; deck?: ArrayLike<number> }[] } | undefined; if (!bed?.lanes.length) continue;
    const { pile, cut } = t.pile(k);
    for (const r of bed.lanes) for (let a = 1, s = step / 2; s < r.s[r.s.length - 1]; s += step) {
      while (a < r.s.length - 1 && r.s[a] < s) a++;
      if (r.deck && !(Number.isNaN(r.deck[a - 1]) && Number.isNaN(r.deck[a]))) continue;
      const f = (s - r.s[a - 1]) / (r.s[a] - r.s[a - 1] || 1), [ax, az, bx, bz] = r.p.slice(a * 2 - 2, a * 2 + 2), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
      for (const o of [-0.5, 0, 0.5]) {
        const w = o * (r.half - 0.4), x = ax + dx * f - (dz / l) * w, z = az + dz * f + (dx / l) * w; if (x < x0 || z < z0 || x >= x0 + S || z >= z0 + S || cut(x, z)) continue;
        const y = t.height(x, z); if (deckHeight(x, z, y + 1) !== undefined) continue;
        const all = pile.through(x, z, hits), g = all.filter((h) => h.what === 'the ground').map((h) => h.y); if (!g.length) continue;
        out.looked++; const top = Math.max(...g), by = top - y; if (Math.abs(by) < 0.2) continue;
        // Not where a bridge has the road there at its height, nor within a hand's breadth of the edge of a wall or a cutting.
        const road = (r.y[a - 1] ?? NaN) + (r.y[a] - r.y[a - 1]) * f; if (all.some((h) => h.what.startsWith('the bridge') && Math.abs(h.y - road) < 0.7)) continue;
        if ([[0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]].some(([u, w]) => Math.abs(t.height(x + u, z + w) - top) < 0.2)) continue;
        out.off.push({ x, z, by });
      }
    }
  }
  return out;
}

/** The same along every street without heights of its own, lanes and the streets away from the lines (plain.ts): there wheels are on the land. */
export function lesser(t: Town, step: number): { looked: number; off: { x: number; z: number; by: number }[] } {
  const hits: { y: number; what: string }[] = [], out: ReturnType<typeof lesser> = { looked: 0, off: [] }, S = t.net.chunkSize;
  for (const k of t.net.chunks) {
    const [x0, z0] = k.split('_').map((v) => Number(v) * S), data = JSON.parse(readFileSync(`public/map/chunks/${k}.json`, 'utf8')) as ChunkData;
    const ways = [...data.roads.filter((r) => !(r.h && driven(r))), ...plainOf(data, x0, z0).roads].filter((r) => r.t === 'r'); if (!ways.length) continue;
    const { pile, cut } = t.pile(k);
    for (const r of ways) for (let i = 2; i < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i - 2, i + 2), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
      for (let s = Math.min(1, l / 2); s < l; s += step) for (const o of [-0.5, 0, 0.5]) {
        const w = o * (r.w / 2 - 0.4), x = ax + (dx * s - dz * w) / l, z = az + (dz * s + dx * w) / l; if (x < x0 || z < z0 || x >= x0 + S || z >= z0 + S || cut(x, z)) continue;
        const y = t.height(x, z); if (deckHeight(x, z, y + 1) !== undefined) continue;
        const g = pile.through(x, z, hits).filter((h) => h.what === 'the ground').map((h) => h.y); if (!g.length) continue;
        out.looked++; const top = Math.max(...g), by = top - y;
        if (Math.abs(by) >= 0.2 && ![[0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]].some(([u, v]) => Math.abs(t.height(x + u, z + v) - top) < 0.2)) out.off.push({ x, z, by });
      }
    }
  }
  return out;
}

/**
 * Places on car roads where the ground is lit more than so many degrees aslant though the road lies level there: seen as splinters in the asphalt, however little
 * the ground itself is off. In the squares given, `step` metres apart along each road.
 */
export function splinters(t: Town, keys: readonly string[], step: number, degrees = 14): { looked: number; off: { x: number; z: number; by: number }[] } {
  const out: ReturnType<typeof splinters> = { looked: 0, off: [] }, S = t.net.chunkSize, C = 5, W = Math.ceil(S / C);
  for (const k of keys) {
    const [x0, z0] = k.split('_').map((v) => Number(v) * S), ways = allRoads(JSON.parse(readFileSync(`public/map/chunks/${k}.json`, 'utf8')) as ChunkData, x0, z0).filter((r) => r.h && driven(r)); if (!ways.length) continue;
    const { pos, nor = [], idx = [] } = t.ground(k), cells = new Map<number, number[]>();
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], to = (v: number): number => Math.floor(v / C);
      for (let u = to(Math.min(pos[a], pos[b], pos[c])); u <= to(Math.max(pos[a], pos[b], pos[c])); u++) for (let v = to(Math.min(pos[a + 2], pos[b + 2], pos[c + 2])); v <= to(Math.max(pos[a + 2], pos[b + 2], pos[c + 2])); v++) { const l = cells.get(u * W + v); if (l) l.push(i); else cells.set(u * W + v, [i]); }
    }
    for (const r of ways) for (let i = 2; i < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i - 2, i + 2), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
      for (let s = Math.min(1, l / 2); s < l; s += step) for (const o of [-0.96, -0.7, -0.35, 0, 0.35, 0.7, 0.96]) {
        const w = (o * r.w) / 2, x = ax + (dx * s - dz * w) / l + 0.013, z = az + (dz * s + dx * w) / l + 0.017, u = x - x0, v = z - z0; if (u < 0 || v < 0 || u >= S || v >= S) continue;
        const y = t.height(x, z); if ([[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([a, b]) => Math.abs(t.height(x + a, z + b) - y) > 0.08)) continue; // a wall, or a kerb
        for (const q of cells.get(Math.floor(u / C) * W + Math.floor(v / C)) ?? []) {
          const [a, b, c] = [idx[q], idx[q + 1], idx[q + 2]], d = (pos[b * 3 + 2] - pos[c * 3 + 2]) * (pos[a * 3] - pos[c * 3]) + (pos[c * 3] - pos[b * 3]) * (pos[a * 3 + 2] - pos[c * 3 + 2]); if (Math.abs(d) < 1e-9) continue;
          const f = ((pos[b * 3 + 2] - pos[c * 3 + 2]) * (u - pos[c * 3]) + (pos[c * 3] - pos[b * 3]) * (v - pos[c * 3 + 2])) / d, g = ((pos[c * 3 + 2] - pos[a * 3 + 2]) * (u - pos[c * 3]) + (pos[a * 3] - pos[c * 3]) * (v - pos[c * 3 + 2])) / d; if (f < 0 || g < 0 || f + g > 1) continue;
          if (Math.abs(pos[a * 3 + 1] * f + pos[b * 3 + 1] * g + pos[c * 3 + 1] * (1 - f - g) - y) > 1) continue; // another road, over or under it
          const n = [0, 1, 2].map((e) => nor[a * 4 + e] * f + nor[b * 4 + e] * g + nor[c * 4 + e] * (1 - f - g)), by = (Math.acos(Math.min(1, n[1] / Math.hypot(n[0], n[1], n[2]))) * 180) / Math.PI;
          out.looked++; if (by > degrees) out.off.push({ x, z, by }); break;
        }
      }
    }
  }
  return out;
}

/**
 * Steps in car roads: places in the inner nine tenths of one where the ground goes up or down more than `least` metres within 0.4 m across it, and no more than a wall does. Not where
 * it runs on a deck, and the ground is not its own.
 * Seen as a row of splinters down the asphalt, and felt by whoever drives over it. In the squares given, `step` metres apart along each road.
 */
export function ledges(t: Town, keys: readonly string[], step: number, least = 0.07): { looked: number; off: { x: number; z: number; by: number }[] } {
  const out: ReturnType<typeof ledges> = { looked: 0, off: [] }, D = 0.2;
  for (const k of keys) for (const r of allRoads(JSON.parse(readFileSync(`public/map/chunks/${k}.json`, 'utf8')) as ChunkData, ...(k.split('_').map((v) => Number(v) * t.net.chunkSize) as [number, number]))) if (r.h && driven(r)) for (let i = 2; i < r.p.length; i += 2) {
    const [ax, az, bx, bz] = r.p.slice(i - 2, i + 2), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), n = Math.floor((r.w * 0.45) / D);
    for (let s = Math.min(1, l / 2); s < l; s += step) {
      const at = (o: number): number => { const x = ax + (dx * s - dz * o * D) / l, z = az + (dz * s + dx * o * D) / l, y = t.height(x, z); return bedAt(x, z)?.inside ? y : NaN; }; let a = at(-n), b = at(1 - n);
      for (let o = 1 - n; o < n; o++) { const c = at(o + 1), by = Math.abs(c - a); out.looked++; if (by > least && by < 0.6) out.off.push({ x: ax + (dx * s - dz * o * D) / l, z: az + (dz * s + dx * o * D) / l, by }); a = b; b = c; }
    }
  }
  return out;
}

/**
 * Where the ground stands up in a road: its own triangles more than `by` metres over what wheels are on, every half metre, on a road's own level, not
 * right beside a wall, and not where the ground is cut away (over a cutting or a tunnel's mouth). With `box` (x0, z0, x1, z1) only there.
 */
export function heaps(t: Town, keys: readonly string[], by = 0.2, box?: readonly number[]): { looked: number; off: { x: number; z: number; by: number }[] } {
  const size = t.net.chunkSize, D = 0.5, S = 0.13, out: ReturnType<typeof heaps> = { looked: 0, off: [] };
  for (const key of keys) {
    const { pos, idx } = t.ground(key), [x0, z0] = key.split('_').map((n) => Number(n) * size); let cut: ((x: number, z: number) => boolean) | undefined;
    for (let i = 0; i < idx!.length; i += 3) {
      const [a, b, c] = [idx![i] * 3, idx![i + 1] * 3, idx![i + 2] * 3], ax = pos[a], az = pos[a + 2], bx = pos[b] - ax, bz = pos[b + 2] - az, cx = pos[c] - ax, cz = pos[c + 2] - az, d = bx * cz - cx * bz;
      if (Math.abs(d) < 1e-9 || Math.abs(d) > 99.9) continue; // a square of the grid that no road moves is not cut
      const lz = az + Math.min(0, bz, cz), hz = az + Math.max(0, bz, cz), lx = ax + Math.min(0, bx, cx), hx = ax + Math.max(0, bx, cx);
      for (let x = Math.ceil((lx - S) / D) * D + S; x <= hx; x += D) for (let z = Math.ceil((lz - S) / D) * D + S; z <= hz; z += D) {
        const u = ((x - ax) * cz - cx * (z - az)) / d, v = (bx * (z - az) - (x - ax) * bz) / d, px = x + x0, pz = z + z0; if (u < 0 || v < 0 || u + v >= 1) continue;
        if (box && (px < box[0] || pz < box[1] || px > box[2] || pz > box[3])) continue;
        const h = t.height(px, pz); if (!bedAt(px, pz)?.inside) continue;
        out.looked++;
        const up = pos[a + 1] + (pos[b + 1] - pos[a + 1]) * u + (pos[c + 1] - pos[a + 1]) * v - h;
        if (up > by && [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(([p, q]) => Math.abs(t.height(px + p, pz + q) - h) < 0.2) && !(cut ??= t.pile(key).cut)(px, pz)) out.off.push({ x: px, z: pz, by: up });
      }
    }
  }
  return out;
}

/**
 * Cracks in the ground: places on the lines of the map's 10 m squares, a tenth of a metre apart, where what is drawn on the two sides of the line is more than `by`
 * metres apart in height, though nothing stands there that closes it, as the wall at the end of a cutting does, and the ground is not cut away.
 */
export function cracks(t: Town, keys: readonly string[], by = 0.1): { looked: number; off: { x: number; z: number; by: number }[] } {
  const S = t.net.chunkSize, G = 10, D = 0.1, ASIDE = 0.03, out: ReturnType<typeof cracks> = { looked: 0, off: [] };
  for (const key of keys) {
    const { pos, idx } = t.ground(key), [x0, z0] = key.split('_').map((n) => Number(n) * S), lines = new Map<number, [number[], number[]]>(); let all: ReturnType<Town['pile']> | undefined;
    for (let i = 0; i < idx!.length; i += 3) {
      const v = [idx![i] * 3, idx![i + 1] * 3, idx![i + 2] * 3], mid = [0, 2].map((a) => (pos[v[0] + a] + pos[v[1] + a] + pos[v[2] + a]) / 3);
      for (let k = 0; k < 3; k++) for (const dir of [0, 1]) { // along x at one z, and along z at one x
        const a = v[k], b = v[(k + 1) % 3], fix = dir ? 0 : 2, run = 2 - fix, r = Math.round(pos[a + fix] / G); if (r <= 0 || r * G >= S || Math.abs(pos[a + fix] - r * G) > 0.004 || Math.abs(pos[b + fix] - r * G) > 0.004) continue;
        const [p, q] = pos[a + run] < pos[b + run] ? [a, b] : [b, a]; if (pos[q + run] - pos[p + run] < 0.02) continue;
        const id = (Math.floor((pos[p + run] + pos[q + run]) / 2 / G) * 1000 + r) * 2 + dir; let l = lines.get(id); if (!l) lines.set(id, l = [[], []]);
        l[mid[fix / 2] > r * G ? 1 : 0].push(pos[p + run], pos[p + 1], pos[q + run], pos[q + 1]);
      }
    }
    const top = (l: readonly number[], s: number): number => { let h = -Infinity; for (let i = 0; i < l.length; i += 4) if (s >= l[i] - 1e-6 && s <= l[i + 2] + 1e-6) h = Math.max(h, l[i + 1] + ((l[i + 3] - l[i + 1]) * (s - l[i])) / (l[i + 2] - l[i])); return h; };
    for (const [id, [a, b]] of lines) {
      const dir = id % 2, cell = Math.floor((id - dir) / 2000), r = (((id - dir) / 2) % 1000) * G; if (!a.length || !b.length) continue;
      for (let s = cell * G + D / 2; s < (cell + 1) * G; s += D) {
        const h = top(a, s), g = top(b, s); if (h === -Infinity || g === -Infinity) continue; out.looked++; if (!(Math.abs(h - g) > by)) continue;
        const at = (o: number): [number, number] => (dir ? [x0 + r + o, z0 + s] : [x0 + s, z0 + r + o]), [x, z] = at(0); all ??= t.pile(key); if (all.cut(x, z)) continue;
        // Just beside the line, as an edge there may be a hair off it.
        const [u, w] = [-ASIDE, ASIDE].map((o) => Math.max(...all!.pile.through(...at(o)).filter((q) => q.what === 'the ground').map((q) => q.y))), off = Math.abs(u - w); if (!(off > by) || off === Infinity) continue;
        const y = (u + w) / 2, [p, q] = [at(-0.12), at(0.12)]; if (all.pile.across(p[0], y, p[1], q[0], y, q[1]) !== undefined) continue;
        out.off.push({ x, z, by: off });
      }
    }
  }
  return out;
}

/**
 * Steps in the land along the edges of the places with finer land of their own (land.ts), where it goes over into the map's or into the next place's: the land a hand's breadth
 * inside and outside each edge, every metre. Not where either is the floor of a cutting, whose end is closed by a wall.
 */
export function borders(t: Town, by = 0.15): { looked: number; off: { x: number; z: number; by: number }[] } {
  const ASIDE = 0.02, out: ReturnType<typeof borders> = { looked: 0, off: [] };
  for (const { box: [x0, z0, x1, z1] } of SITES) for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) {
    const l = Math.hypot(bx - ax, bz - az), ox = az === bz ? 0 : ASIDE, oz = az === bz ? ASIDE : 0;
    for (let s = 0.5; s < l; s++) {
      const x = ax + ((bx - ax) * s) / l, z = az + ((bz - az) * s) / l; if (floored(x - ox, z - oz) || floored(x + ox, z + oz)) continue;
      const d = Math.abs(t.height(x - ox, z - oz) - t.height(x + ox, z + oz)); out.looked++; if (d > by) out.off.push({ x, z, by: d });
    }
  }
  return out;
}
const floored = (x: number, z: number): boolean => !!placeAt(x, z)?.floor(x, z);

/**
 * Where a flight of stairs or a ramp of the stations (decks.ts, STAIR_DECKS) ends in the air: at an end that is not shut, a tenth and half a metre on, and beside each stretch
 * left open in its railings, what is closest to it in height of what is drawn there, or of another deck, or of a platform, whose floor goes on up to three metres past its back
 * to such stairs (stops/station.ts). `by` is how many metres are missing.
 */
export function ledge(t: Town): { looked: number; off: { name: string; where: string; x: number; z: number; by: number; what: string }[] } {
  const at = near(t), out: ReturnType<typeof ledge> = { looked: 0, off: [] }, floors = layout(t.net).flatMap((p) => p.runs.flat());
  const under = (d: (typeof DECKS)[number], x: number, z: number, y: number): { by: number; what: string } => {
    let best = { by: Infinity, what: 'nothing' }; const look = (h: number, what: string): void => { if (Math.abs(h - y) < Math.abs(best.by)) best = { by: h - y, what }; }, p = at(x, z);
    for (const h of p?.pile.through(x, z) ?? []) if (!h.what.endsWith(d.plan.name) && h.what !== 'a structure of the metro' && !(h.what === 'the ground' && p!.cut(x, z))) look(h.y, h.what);
    for (const e of DECKS) if (e !== d) { const f = e.find(x, z, 0.1); if (f) look(f.y, e.plan.name); }
    for (const r of floors) { const a = (x - r.x) * r.nx + (z - r.z) * r.nz; if (a > r.e - 0.05 && a < r.w + 3 && (x - r.x) ** 2 + (z - r.z) ** 2 - a * a < 1.2) look(r.y + r.h, 'a platform'); }
    return best;
  };
  const tell = (d: (typeof DECKS)[number], where: string, x: number, z: number, l: { by: number; what: string }[]): void => { out.looked++; const b = l.sort((p, q) => Math.abs(p.by) - Math.abs(q.by))[0]; out.off.push({ name: d.plan.name, where, x, z, ...b }); };
  for (const d of STAIR_DECKS) {
    for (const [s, way] of [[0, -1], [d.length, 1]]) if (!d.plan.shut?.[s ? 1 : 0]) { const q = d.at(s); tell(d, s ? 'its end' : 'its start', q.x, q.z, [0.1, 0.5].flatMap((on) => [-0.7, -0.35, 0, 0.35, 0.7].map((o) => { const w = o * (o < 0 ? q.l : q.r); return under(d, q.x + q.dx * way * on - q.dz * w, q.z + q.dz * way * on + q.dx * w, q.y); }))); }
    for (const [side, from, to] of d.plan.openings ?? []) for (let s = from + 0.25; s < Math.min(to, d.length); s += 0.4) { const q = d.at(s), w = (side ? q.r : -q.l) + (side ? 0.35 : -0.35), x = q.x - q.dz * w, z = q.z + q.dx * w; tell(d, `open on the ${side ? 'right' : 'left'} at ${s.toFixed(1)} m`, x, z, [under(d, x, z, q.y)]); }
  }
  return out;
}

/**
 * Teeth along the walls of earth beside roads, where the land goes up or down more than 0.8 m within half a metre: how far the ground's own triangles are off, a hand's breadth
 * outside the wall's top and its foot. Looked for every `step` metres along each car road, as far out as three metres past its edge.
 */
export function teeth(t: Town, keys: readonly string[], step = 1, by = 0.3): { looked: number; off: { x: number; z: number; by: number }[] } {
  const out: ReturnType<typeof teeth> = { looked: 0, off: [] }, D = 0.1, S = t.net.chunkSize, hits: { y: number; what: string }[] = [];
  for (const key of keys) {
    const ways = (JSON.parse(readFileSync(`public/map/chunks/${key}.json`, 'utf8')) as ChunkData).roads.filter((r) => r.h && driven(r)), [x0, z0] = key.split('_').map((n) => Number(n) * S); if (!ways.length) continue; let all: ReturnType<Town['pile']> | undefined;
    for (const r of ways) for (let i = 2; i < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i - 2, i + 2), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
      for (let s = step / 2; s < l; s += step) for (const side of [-1, 1]) {
        const at = (o: number): [number, number] => [ax + (dx * s - dz * o * side) / l, az + (dz * s + dx * o * side) / l], [mx, mz] = at(0); if (mx < x0 || mz < z0 || mx >= x0 + S || mz >= z0 + S || (mx > -680 && mx < -500 && mz > -3102 && mz < -2968) /* Gaustad's banks are drawn with its bridges */ || deckHeight(mx, mz, t.height(mx, mz)) !== undefined) continue;
        const h: number[] = []; for (let o = 0; o <= r.w / 2 + 3.6; o += D) h.push(t.height(...at(o)));
        for (let k = 0; k + 5 < h.length; k++) {
          if (Math.abs(h[k + 5] - h[k]) < 0.8) continue;
          let a = k, b = k + 5; while (a < b && Math.abs(h[a + 1] - h[a]) < 0.06) a++; while (b > a && Math.abs(h[b] - h[b - 1]) < 0.06) b--; while (b + 1 < h.length && Math.abs(h[b + 1] - h[b]) >= 0.06) b++;
          for (const o of [a * D - 0.15, b * D + 0.15]) { const [x, z] = at(o); if (x < x0 || z < z0 || x >= x0 + S || z >= z0 + S) continue; all ??= t.pile(key); if (all.cut(x, z)) continue; const g = all.pile.through(x, z, hits).filter((q) => q.what === 'the ground').map((q) => q.y); if (!g.length) continue; out.looked++; const d = Math.max(...g) - t.height(x, z); if (Math.abs(d) > by) out.off.push({ x, z, by: d }); }
          k = b + 2;
        }
      }
    }
  }
  return out;
}

/** Every face of a pile that is seen from above at a place, no higher than `top`. */
function floors(pile: Pile, x: number, z: number, top: number, but: (what: string) => boolean): number[] {
  const q = pile as unknown as { cells: Map<number, number[]>; key(i: number, j: number): number }, P = pile.pos, out: number[] = [];
  for (const t of q.cells.get(q.key(Math.floor(x / C), Math.floor(z / C))) ?? []) {
    const o = t * 9, ax = P[o], az = P[o + 2], ux = P[o + 3] - ax, uz = P[o + 5] - az, vx = P[o + 6] - ax, vz = P[o + 8] - az, d = ux * vz - uz * vx; if (d > -1e-7) continue;
    const px = x - ax, pz = z - az, u = (px * vz - pz * vx) / d, v = (ux * pz - uz * px) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
    const y = P[o + 1] + (P[o + 4] - P[o + 1]) * u + (P[o + 7] - P[o + 1]) * v; if (y < top && !but(pile.names[pile.kind[t]])) out.push(y);
  }
  return out;
}

/**
 * The mouths of the tunnels, tram and metro, but for those the scenery draws itself: how far the floor right inside lies off the one right outside, at its worst from
 * wall to wall. What lies on the floor, a rail's cover say, may end there: it is enough that what is on top on one side meets something on the other.
 */
export function sills(t: Town): { mouths: number; off: { name: string; x: number; z: number; by: number; across: number }[] } {
  const at = near(t), out: ReturnType<typeof sills> = { mouths: 0, off: [] }, { edges } = t.net;
  edges.forEach((e, i) => { if (e.tunnel) for (const end of ['a', 'b'] as const) {
    const n = e.y.length - 1, k = end === 'a' ? 0 : n, j = end === 'a' ? 1 : n - 1; if (!e.next[end].some((l) => !edges[l.edge].tunnel) || e.own?.some((a, q) => q % 2 === 0 && k >= a && k <= e.own![q + 1])) continue;
    const x = e.p[2 * k], z = e.p[2 * k + 1], y = e.y[k], l = Math.hypot(e.p[2 * j] - x, e.p[2 * j + 1] - z), dx = (e.p[2 * j] - x) / l, dz = (e.p[2 * j + 1] - z) / l; let by = 0, across = 0; out.mouths++;
    for (let q = -12; q <= 12; q++) {
      const o = q * 0.2; if (Math.abs(q) === 8) continue; // the very edge of the metro's ballast
      const [a, b] = [-0.01, 0.01].map((s) => { const X = x + dx * s - dz * o, Z = z + dz * s + dx * o, q = at(X, Z)!, open = q.cut(X, Z); return floors(q.pile, X, Z, y + 1.3, (what) => what === 'the ground' && open); });
      if (!b.length && Math.abs(o) > 2.1) continue; // in the wall, where two tubes part
      const d = a.length && b.length ? Math.min(...a.map((h) => Math.abs(h - Math.max(...b))), ...b.map((h) => Math.abs(h - Math.max(...a)))) : 9; if (d > by) { by = d; across = o; }
    }
    if (by > 0.01) out.off.push({ name: `${e.third ? 'metro' : 'tram'} ${i}${end}`, x, z, by, across });
  } });
  return out;
}

/** The walls of the metro's cuttings (metro/cutting.ts), every half metre: where the ground behind one stands over its top, so that one would look in under it. */
export function brims(t: Town): { looked: number; off: { x: number; z: number; by: number }[] } {
  const at = near(t), out: ReturnType<typeof brims> = { looked: 0, off: [] }, cutting = new Cutting(t.net);
  for (const list of cutting.sections.values()) for (let i = 1; i < list.length; i++) for (const side of [-1, 1] as const) {
    const [a, b] = [list[i - 1], list[i]]; if (b.k !== a.k + 1 || !(side < 0 ? a.wl && b.wl : a.wr && b.wr)) continue;
    for (const f of [0, 0.25, 0.5, 0.75]) {
      const m = (u: number, v: number): number => u + (v - u) * f, spot = (more: number): [number, number] => { const p = (q: typeof a): [number, number] => { const o = side * ((side < 0 ? q.l : q.r) + more); return [q.x - q.dz * o, q.z + q.dx * o]; }, [u, v] = [p(a), p(b)]; return [m(u[0], v[0]), m(u[1], v[1])]; };
      const [x, z] = spot(0.2), [X, Z] = spot(0.4), y = m(a.y, b.y); if (cutting.bridged(x, z, -1.5)) continue; const p = at(x, z), q = at(X, Z); if (!p || !q || q.cut(X, Z)) continue;
      const wall = floors(p.pile, x, z, y + 12, (what) => what !== TUBE), land = floors(q.pile, X, Z, y + 12, (what) => what !== 'the ground'); if (!wall.length || !land.length) continue;
      out.looked++; const by = Math.max(...land) - Math.max(...wall); if (by > 0) out.off.push({ x, z, by });
    }
  }
  return out;
}

/**
 * Where one would see through the ground beside the rails, or under it: two places a hand apart with the ground at two heights and nothing upright between, or none at all at the one.
 * Looked at along lines across every track in the open, `reach` metres to either side, and along it. By the places, whatever the fault comes from: every cutting, border and bend that comes near a track is in it.
 */
export function gaps(t: Town, reach = 8, only = (_metro: boolean): boolean => true, stride = 1): { looked: number; off: { x: number; z: number; y: number; by: number }[] } {
  const at = near(t), D = 0.25, HANGS = 0.7, hits: { y: number; what: string }[] = [], out: ReturnType<typeof gaps> = { looked: 0, off: [] };
  /** The ground there, or `undefined` where a tunnel has it cut away or something else is drawn in its place, or -Infinity where there is nothing at all. */
  const top = (x: number, z: number): number | undefined => { const p = at(x, z); if (!p || p.cut(x, z)) return undefined; let y = -Infinity, other = false; for (const h of p.pile.through(x, z, hits)) if (h.what === 'the ground') y = Math.max(y, h.y); else other = true; return y === -Infinity && other ? undefined : y; };
  /** Where one looks into a tunnel of a cutting: the land over it ends there, and nothing stands under it. */
  const mouth = (x: number, z: number): boolean => { for (const s of SITES) if (x >= s.box[0] && x <= s.box[2] && z >= s.box[1] && z <= s.box[3]) for (const c of s.cuts) { if (!c.plan.covered.length) continue; const f = c.deck.find(x, z); if (f && c.plan.covered.some((k) => k.some((e) => Math.abs(f.s - e) < 0.6))) return true; } return false; };
  const line = (x: number, z: number, dx: number, dz: number, l: number): void => {
    let before: number | undefined;
    for (let s = 0; s <= l; s += D) {
      const bx = x + dx * s, bz = z + dz * s, now = top(bx, bz), ax = bx - dx * D, az = bz - dz * D, was = before; before = now; out.looked++;
      if (was === undefined || now === undefined || s === 0) continue; const low = Math.min(was, now), high = Math.max(was, now);
      if (low === -Infinity) { if (high > low && !mouth(bx, bz)) out.off.push({ x: bx, z: bz, y: high, by: 9 }); continue; }
      if (high - low < 0.06 || mouth(bx, bz)) continue;
      // The ground itself, if it only is steep; or what closes it, which may stand a little to the one side or the other: the edge of the ground hangs over it, or it stands out from it. That is asked for straight on and to both sides, as the line may run almost along it.
      const up = now > was ? 1 : -1, px = (ax + bx) / 2, pz = (az + bz) / 2, two = [at(ax, az), at(bx, bz)], shut = (y: number): boolean => two.some((p) => p?.pile.across(ax, y, az, bx, y, bz) !== undefined) || [0, 0.9, -0.9].some((a) => { const c = Math.cos(a) * HANGS * up, k = Math.sin(a) * HANGS * up, ex = dx * c - dz * k, ez = dz * c + dx * k; return [at(px - ex, pz - ez), at(px + ex, pz + ez)].some((p) => p?.pile.across(px - ex, y, pz - ez, px + ex, y, pz + ez, 'the ground') !== undefined); });
      if ([0.25, 0.5, 0.75].some((q) => !shut(low + (high - low) * q))) out.off.push({ x: bx, z: bz, y: high, by: high - low });
    }
  };
  for (const e of t.net.edges) if (!e.tunnel && !e.bridge && only(!!e.metro)) for (let i = 1; i < e.y.length; i++) {
    const [ax, az, bx, bz] = e.p.slice(i * 2 - 2, i * 2 + 2), l = Math.hypot(bx - ax, bz - az); if (l < 0.1) continue; const dx = (bx - ax) / l, dz = (bz - az) / l;
    for (let s = 0; s < l; s += stride) line(ax + dx * s + dz * reach, az + dz * s - dx * reach, -dz, dx, reach * 2);
    for (const o of [-6, -4, -2.5, 0, 2.5, 4, 6]) line(ax - dz * o, az + dx * o, dx, dz, l);
  }
  return out;
}
