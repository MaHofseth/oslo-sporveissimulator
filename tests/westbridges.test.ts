/** The small bridges and underpasses of the tram lines in the west and north (src/world/structures/west/), and those modelled before them. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData, NetworkData } from '../src/map';
import { DECKS, ceiling, deckHeight } from '../src/world/decks';
import { Works } from '../src/world/decks/model';
import { bottom, land, roof, surface } from '../src/world/land';
import { Mesher } from '../src/world/mesh';
import { bilinear } from '../src/world/terrain';
import { CUTS, FURULUND, HOFF, JAR, JAR_CUT, LANE_CUT, PATH_CUT, SINSENTERRASSEN, SITES, STREAM_CUT, TRACK_CUT, ULLERN } from '../src/world/structures/west/land';
import { DEEP, JAR_COVERED, LIST, SINSEN_COVERED, STRUCTURES, ULLERN_CYCLES, ULLERNVEIEN } from '../src/world/structures/west/plan';
import { cutting } from '../src/world/cuts/model';
import { Tracks, wireOver } from '../src/world/tracks';

const read = (name: string): unknown => JSON.parse(readFileSync(new URL(`../public/map/${name}.json`, import.meta.url), 'utf8'));
const net = read('network') as NetworkData, size = net.chunkSize, chunks = new Map<string, ChunkData>(), maps = new Map<ChunkData, Float32Array>();
const chunk = (x: number, z: number): ChunkData | undefined => { const k = `${Math.floor(x / size)}_${Math.floor(z / size)}`; if (!chunks.has(k)) { try { chunks.set(k, read(`chunks/${k}`) as ChunkData); } catch { return undefined; } } return chunks.get(k); };
const map = (x: number, z: number): number => { const c = chunk(x, z)!; let h = maps.get(c); if (!h) maps.set(c, h = Float32Array.from(c.terrain.h, (v) => v / 100)); return bilinear(h, c.terrain.n, size, x - Math.floor(x / size) * size, z - Math.floor(z / size) * size); };
const height = (x: number, z: number): number => land(x, z, map(x, z));
/** Trams west of x = 400 or north of z = -300: this part of the work. */
const mine = (x: number, z: number): boolean => x < 400 || z < -300;
const deck = (name: string) => DECKS.find((d) => d.plan.name === name);
const points = (e: NetworkData['edges'][number]) => e.y.map((y, k) => ({ x: e.p[2 * k], z: e.p[2 * k + 1], y, k }));
const near = (x: number, z: number, r: number) => net.edges.flatMap((e, i) => points(e).filter((p) => Math.hypot(p.x - x, p.z - z) < r).map((p) => ({ ...p, e, i })));

describe('the list of bridges and tunnels', () => {
  it('has every bridge and tunnel of the map on the tram lines here', () => {
    const missing: string[] = [];
    net.edges.forEach((e, i) => {
      if (e.third || !(e.bridge || e.tunnel)) return;
      const p = points(e)[Math.floor(e.y.length / 2)];
      if (!mine(p.x, p.z)) return;
      if (!LIST.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 60)) missing.push(`edge ${i} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
    });
    expect(missing).toEqual([]);
  });
  it('gives each bridge a deck: of a street or path in decks.ts, or of the track, drawn with it', () => {
    for (const s of LIST) {
      if (s.deck) { expect(deck(s.deck), s.name).toBeDefined(); continue; }
      if (s.kind !== 'bridge') continue;
      const on = near(s.x, s.z, 12).filter((p) => p.e.bridge);
      expect(on.length, s.name).toBeGreaterThan(0);
      // tracks.ts draws a deck under the rails where no road deck carries the start of the edge
      for (const { e } of on) expect(deckHeight(e.p[0], e.p[1], e.y[0]), s.name).toBeUndefined();
    }
  });
  it('names a cutting that is there for every one modelled here', () => { for (const s of LIST) if (s.cut) expect(CUTS.map((c) => c.plan.name), s.name).toContain(s.cut); });
  it('adds its decks to decks.ts', () => { for (const p of STRUCTURES) expect(DECKS.some((d) => d.plan === p), p.name).toBe(true); });
});

describe('under the bridges', () => {
  it('is open: the floor under each tram deck lies well below the rails, in the open or in a tunnel', () => {
    for (const s of LIST.filter((s) => s.by === 'here' && s.cut && s.kind === 'bridge')) {
      const cut = CUTS.find((c) => c.plan.name === s.cut)!, low = near(s.x, s.z, 14).filter((p) => p.e.bridge && cut.deck.find(p.x, p.z));
      expect(low.length, s.name).toBeGreaterThan(0);
      for (const p of low) expect(p.y - (bottom(p.x, p.z) ?? height(p.x, p.z)), `${s.name} at ${p.x}, ${p.z}`).toBeGreaterThan(2.4);
    }
  });
  it('leaves room for the tram under Ullernveien, and hangs the wire lower', () => {
    for (const p of near(-3925, -613, 12)) {
      const c = ceiling(p.x, p.z, p.y + 0.5); if (c === undefined) continue;
      const a = p.e.p, k = Math.min(p.k + 1, p.e.y.length - 1), j = k - 1, l = Math.hypot(a[2 * k] - a[2 * j], a[2 * k + 1] - a[2 * j + 1]), wire = wireOver({ x: p.x, y: p.y, z: p.z, dx: (a[2 * k] - a[2 * j]) / l, dz: (a[2 * k + 1] - a[2 * j + 1]) / l });
      expect(c - p.y, `at ${p.x}, ${p.z}`).toBeGreaterThan(4.9); expect(wire, `at ${p.x}, ${p.z}`).toBeGreaterThan(4.85); expect(wire).toBeLessThan(c - p.y);
    }
    expect(near(-3925, -613, 12).some((p) => ceiling(p.x, p.z, p.y + 0.5) !== undefined)).toBe(true);
  });
  it('has the stream below its banks, and its water above its bed', () => {
    const d = STREAM_CUT.deck;
    for (let s = 0; s <= d.length; s += 2) {
      const q = d.at(s), bed = HOFF.floor(q.x, q.z)?.y;
      expect(bed, `bed at ${q.x}, ${q.z}`).toBeCloseTo(q.y, 5);
      for (const side of [-1, 1]) { const x = q.x - q.dz * side * 3.6, z = q.z + q.dx * side * 3.6; expect(height(x, z) - (q.y + DEEP), `bank at ${x}, ${z}`).toBeGreaterThan(0.4); }
    }
  });
  it('keeps the square at Jar over the roof of the tracks, with room for the wire under it and under Jar bru', () => {
    let inside = 0, under = 0;
    // Kolsåsbanen's tracks under it: the metro's since line 3 is laid (tests/metrowest.test.ts), with a third rail, so the wire's room is
    // asked only of track that has one.
    const jar = net.edges.flatMap((e, i) => (e.metro && points(e).some((p) => JAR_CUT.deck.find(p.x, p.z)) ? [i] : []));
    expect(jar.length).toBeGreaterThanOrEqual(2);
    for (const i of jar) for (const p of points(net.edges[i])) {
      const f = JAR_CUT.deck.find(p.x, p.z); if (!f) continue;
      const r = roof(p.x, p.z, p.y + 1), a = net.edges[i].p, k = Math.min(p.k + 1, net.edges[i].y.length - 1), j = Math.max(0, k - 1), l = Math.hypot(a[2 * k] - a[2 * j], a[2 * k + 1] - a[2 * j + 1]);
      const wire = wireOver({ x: p.x, y: p.y, z: p.z, dx: (a[2 * k] - a[2 * j]) / l, dz: (a[2 * k + 1] - a[2 * j + 1]) / l });
      if (r !== undefined) { under++; expect(r - p.y, `at ${p.x}, ${p.z}`).toBeGreaterThan(4.9); if (!net.edges[i].third) { expect(wire, `at ${p.x}, ${p.z}`).toBeGreaterThan(4.85); expect(wire).toBeLessThan(r - p.y); } }
      if (JAR_CUT.covers(f.s)) { inside++; expect(r, `roof at ${p.x}, ${p.z}`).toBeDefined(); for (const o of [-4.2, 0, 4.2]) { const q = JAR_CUT.deck.at(f.s), x = q.x - q.dz * o, z = q.z + q.dx * o; expect(height(x, z) - (q.y + JAR_CUT.plan.clear + 0.06), `land at ${x}, ${z}`).toBeGreaterThan(0.05); } }
    }
    expect(inside).toBeGreaterThan(40); expect(under).toBeGreaterThan(inside);
    expect(JAR_COVERED[1] - JAR_COVERED[0]).toBeGreaterThan(55);
    expect(JAR.has(-5948.3, -916.2) && JAR.has(-6007.5, -910.9)).toBe(true); // both ends of the map's tunnel, so that tracks.ts leaves it out
  });
  it('keeps the lid of the tunnel at Sinsenterrassen under the land', () => {
    const d = PATH_CUT.deck;
    for (let s = SINSEN_COVERED[0] + 0.5; s <= SINSEN_COVERED[1] - 0.5; s += 1) for (const o of [-1.8, 0, 1.8]) {
      const q = d.at(s), x = q.x - q.dz * o, z = q.z + q.dx * o;
      expect(height(x, z) - (q.y + PATH_CUT.plan.clear + 0.06), `at ${x}, ${z}`).toBeGreaterThan(0.02);
      expect(roof(x, z, q.y + 1)! - q.y, `in the tunnel at ${x}, ${z}`).toBeCloseTo(PATH_CUT.plan.clear, 2);
    }
  });
});

describe('the land', () => {
  it('lies at rail level within 2 m of the tracks on the ground', () => {
    const bad: string[] = [];
    for (const site of SITES) {
      const [x0, z0, x1, z1] = site.box.map((v, k) => v + (k < 2 ? 10 : -10)); // nearer the edges the map's land comes in
      net.edges.forEach((e, i) => {
        if (e.tunnel || e.bridge) return;
        for (const p of points(e)) {
          if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue;
          const a = points(e)[Math.max(0, p.k - 1)], b = points(e)[Math.min(e.y.length - 1, p.k + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
          for (const o of [-2, 0, 2]) { const x = p.x - dz * o, z = p.z + dx * o, d = height(x, z) - p.y; if (d > (o ? 0.12 : 0.08) || d < -0.2) bad.push(`edge ${i} at ${x.toFixed(1)}, ${z.toFixed(1)}: ${d.toFixed(2)}`); }
        }
      });
    }
    expect(bad).toEqual([]);
  });
  it('is the map’s at the edges of each place', () => {
    for (const s of SITES) { const [x0, z0, x1, z1] = s.box; for (let x = x0; x <= x1; x += 5) for (const z of [z0, z1]) expect(surface(x, z, map(x, z)), `at ${x}, ${z}`).toBeCloseTo(map(x, z), 3); }
  });
  it('has no step where the decks come down on it', () => {
    for (const p of [...STRUCTURES]) {
      const d = deck(p.name)!;
      for (const s of [0, d.length]) for (const o of [-1, 0, 1]) { const q = d.at(s), x = q.x - q.dz * o, z = q.z + q.dx * o; expect(Math.abs(q.y - height(x, z)), `${p.name} at ${x}, ${z}`).toBeLessThan(0.15); }
    }
  });
  it('carries the road over the tram and the lane under it without a step', () => {
    for (const p of [ULLERNVEIEN, ULLERN_CYCLES]) { const d = deck(p.name)!; let was: number | undefined; for (let s = 0; s <= d.length; s += 0.5) { const q = d.at(s), y = deckHeight(q.x, q.z, q.y)!; expect(y, `${p.name} at ${s}`).toBeDefined(); if (was !== undefined) expect(Math.abs(y - was)).toBeLessThan(0.08); was = y; } }
    for (const cut of [LANE_CUT, TRACK_CUT]) { const d = cut.deck; let was: number | undefined; for (let s = 0; s <= d.length; s += 0.5) { const q = d.at(s), y = height(q.x, q.z); if (was !== undefined) expect(Math.abs(y - was), `${cut.plan.name} at ${q.x}, ${q.z}`).toBeLessThan(0.12); was = y; } }
  });
  it('lets nothing stand on a cutting’s walls where the tram’s own deck crosses them', () => {
    const cuts = CUTS.filter((c) => c.plan.kind === 'path' || c.plan.kind === 'plain'); let checked = 0;
    for (const cut of cuts) {
      const w = new Works(0, 0), g = cutting(w, new Mesher(0, 0), cut); while (!g.next().done);
      const walls: number[][] = []; cut.walls({ add: (_o: unknown, ...v: number[]) => { walls.push(v); } } as never, null, (x, z, y) => surface(x, z, y));
      const high: [number, number, number, string][] = [];
      for (const [m, what] of [[w.steel, 'railing'], [w.stone, 'wall']] as const) for (let i = 0; i < m.pos.length; i += 3) high.push([m.pos.at(i), m.pos.at(i + 2), m.pos.at(i + 1), what]);
      for (const [ax, az, bx, bz, , top] of walls) for (let t = 0; t <= 1; t += 0.1) high.push([ax + (bx - ax) * t, az + (bz - az) * t, top, 'bump']);
      for (const e of net.edges) if (e.bridge && !e.third) for (const p of points(e)) for (const [x, z, y, what] of high) {
        if (Math.hypot(x - p.x, z - p.z) > 1.7 || Math.abs(y - p.y) > 3) continue;
        checked++; expect(y - p.y, `${what} of ${cut.plan.name} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(0.02);
      }
    }
    expect(checked).toBeGreaterThan(20);
  });
  it('falls from the line at Furulund to the street east of the lane, and does not stand over it level with the rails', () => {
    for (const [x, z] of [[-4005, -385], [-4005, -380], [-4010, -380]]) { const y = Math.max(...near(x, z, 14).filter((p) => p.e.bridge).map((p) => p.y)); expect(y - FURULUND.surface(x, z, map(x, z)), `at ${x}, ${z}`).toBeGreaterThan(1.8); }
  });
  it('has walls for the van and the walker where it drops', () => {
    const walls: number[][] = [], to = { add: (_o: unknown, ...w: number[]) => { walls.push(w); } };
    for (const c of CUTS) c.walls(to as never, null, (x, z, y) => surface(x, z, y));
    for (const site of [HOFF, FURULUND, ULLERN, SINSENTERRASSEN]) expect(walls.filter((w) => w[0] > site.box[0] && w[0] < site.box[2] && w[1] > site.box[1] && w[1] < site.box[3]).length).toBeGreaterThan(10);
  });
});

describe('the buildings', () => {
  it('stand over no open track here', () => {
    const inside = (x: number, z: number, p: readonly number[]): boolean => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
    const bad: string[] = [], keys = new Set<string>();
    net.edges.forEach((e, i) => {
      if (e.tunnel || e.third || e.depot) return;
      for (const p of points(e)) {
        if (!mine(p.x, p.z)) continue;
        const k = `${Math.floor(p.x / size)}_${Math.floor(p.z / size)}`; keys.add(k);
        const all = [...(net.landmarks ?? []).map((l) => l.p), ...[-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => chunk(p.x + a * size, p.z + b * size)?.buildings.map((h) => h.p) ?? []))];
        for (const o of all) if (o[0] > p.x - 300 && o[0] < p.x + 300 && o[1] > p.z - 300 && o[1] < p.z + 300 && inside(p.x, p.z, o)) bad.push(`edge ${i} at ${p.x}, ${p.z}`);
      }
    });
    expect(keys.size).toBeGreaterThan(20);
    expect(bad).toEqual([]);
  });
});

describe('the tracks on the bridges', () => {
  const tracks = new Tracks(net, []), build = (x: number, z: number, stones: boolean) => { const i = Math.floor(x / size), j = Math.floor(z / size); return tracks.build(`${i}_${j}`, i * size, j * size, { road: () => false, building: () => false, height, stones: () => stones }); };
  it('lie in ballast where they come out of ballast, and in none in a street', () => {
    expect(build(-4016, -388, false).gravel).toBeUndefined();
    const { gravel, rails } = build(-4016, -388, true), x0 = Math.floor(-4016 / size) * size, z0 = Math.floor(-388 / size) * size; expect(gravel).toBeDefined(); expect(rails).toBeDefined();
    // Under the rails all the way, and on over the ends of the deck.
    for (const p of near(-4016, -388, 8)) { let d = Infinity; for (let i = 0; i < gravel!.pos.length; i += 3) { d = Math.min(d, Math.hypot(gravel!.pos[i] + x0 - p.x, gravel!.pos[i + 2] + z0 - p.z)); } expect(d, `at ${p.x}, ${p.z}`).toBeLessThan(1.6); }
    for (let i = 0; i < gravel!.pos.length; i += 3) { const x = gravel!.pos[i] + x0, z = gravel!.pos[i + 2] + z0, y = near(x, z, 4).reduce((a, p) => Math.max(a, p.y), -Infinity); expect(gravel!.pos[i + 1], `at ${x}, ${z}`).toBeLessThan(y + 0.054); }
  });
  it('have a floor under them all the way, also where a track leaves another on the bridge', () => {
    const keys = new Set<string>(), squares = new Map<string, number[][]>(), on = net.edges.filter((e) => e.bridge && !e.third && !e.tunnel && !e.old), open: string[] = []; let looked = 0;
    for (const e of on) for (let i = 0; i < e.p.length; i += 2) keys.add(`${Math.floor(e.p[i] / size)}_${Math.floor(e.p[i + 1] / size)}`);
    for (const k of keys) {
      const [x0, z0] = k.split('_').map((v) => Number(v) * size), { gravel, props } = build(x0, z0, true);
      for (const m of [gravel, props]) if (m) for (let t = 0, n = m.idx ? m.idx.length : m.pos.length / 3; t + 2 < n; t += 3) {
        const q = [0, 1, 2].flatMap((c) => { const v = (m.idx ? m.idx[t + c] : t + c) * 3; return [m.pos[v] + x0, m.pos[v + 1], m.pos[v + 2] + z0]; }), xs = [q[0], q[3], q[6]], zs = [q[2], q[5], q[8]];
        for (let a = Math.floor(Math.min(...xs) / 4); a <= Math.max(...xs) / 4; a++) for (let b = Math.floor(Math.min(...zs) / 4); b <= Math.max(...zs) / 4; b++) { const s = `${a} ${b}`, l = squares.get(s); if (l) l.push(q); else squares.set(s, [q]); }
      }
    }
    const floor = (x: number, z: number, y: number): boolean => (squares.get(`${Math.floor(x / 4)} ${Math.floor(z / 4)}`) ?? []).some(([ax, ay, az, bx, by, bz, cx, cy, cz]) => {
      const n = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(n) < 1e-6) return false;
      const b = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / n, c = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / n; if (b < -0.003 || c < -0.003 || b + c > 1.006) return false;
      return Math.abs(ay + (by - ay) * b + (cy - ay) * c - y) < 0.3;
    });
    for (const e of on) for (let i = 1; i < e.y.length; i++) {
      const [ax, az, bx, bz] = e.p.slice(i * 2 - 2, i * 2 + 2), l = Math.hypot(bx - ax, bz - az) || 1, x = (ax + bx) / 2, z = (az + bz) / 2, y = (e.y[i - 1] + e.y[i]) / 2;
      if (!floor(x, z, y) && !floor(x - (bz - az) / l, z + (bx - ax) / l, y)) continue; // it lies on a road's bridge, which has its own
      looked++; for (const o of [-1.4, -1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05, 1.4]) if (!floor(x - ((bz - az) / l) * o, z + ((bx - ax) / l) * o, y)) open.push(`${x.toFixed(1)}, ${z.toFixed(1)} at ${o}`);
    }
    expect(looked).toBeGreaterThan(100); expect(open).toEqual([]);
  });
});

describe('the models', () => {
  it('are light', () => {
    let n = 0;
    for (const c of CUTS) { const w = new Works(0, 0), inner = new Mesher(0, 0); const g = cutting(w, inner, c); while (!g.next().done); for (const m of [w.stone, w.road, w.steel, w.paint, w.lamp, inner]) n += m.idx.length / 3; }
    expect(n).toBeLessThan(20000);
  });
});
