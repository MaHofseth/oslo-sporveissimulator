/** The map with the old tram tracks (public/old, src/oldlines.ts): the same demands on its track as tests/map.test.ts makes on today's, and that the old lines can be driven. */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChunkData, EdgeData, Link, NetworkData } from '../src/map';
import { numberOf, yearOf } from '../src/oldlines';
import { Network } from '../src/sim/network';
import { clearStreet, height as fortress } from '../src/world/areas/akershus/ground';
import { buffers } from '../src/world/metro/tramstops';
import { noUpperLevel, stepped } from '../src/world/steps';

const read = (f: string) => JSON.parse(readFileSync(f, 'utf8'));
const net: NetworkData = read('public/old/network.json'), today: NetworkData = read('public/map/network.json');
const { edges, nodes, stops, lines } = net, changed = new Set(net.changed), old = lines.filter((l) => l.old);
const chunk = (k: string): ChunkData => read(`public/${changed.has(k) ? 'old' : 'map'}/chunks/${k}.json`);

const ahead = (l: Link) => edges[l.edge].next[l.dir === 1 ? 'b' : 'a'], back = (l: Link): Link => ({ edge: l.edge, dir: l.dir === 1 ? -1 : 1 });
const at = (e: EdgeData, k: number) => [e.p[2 * k], e.p[2 * k + 1]] as const, step = (e: EdgeData) => e.length / (e.y.length - 1);
const entry = (l: Link, k: number) => { const e = edges[l.edge], n = e.y.length - 1; return at(e, l.dir === 1 ? k : n - k); }, exit = (l: Link, k: number) => entry(back(l), k);
const heading = (p: readonly number[], q: readonly number[]) => Math.atan2(q[1] - p[1], q[0] - p[0]), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), degrees = (a: number) => Math.abs((wrap(a) * 180) / Math.PI);
const spot = (p: readonly number[]) => p.map(Math.round).join();
const links = edges.flatMap((_, edge) => ([1, -1] as const).map((dir): Link => ({ edge, dir })));
const bad: string[] = [], none = (label: string) => { const found = bad.splice(0); expect(found.slice(0, 8), `${found.length} ${label}`).toEqual([]); };

describe('track', () => {
  it('has no buffers across another track, and today\'s all where they were', () => {
    const marked = (n: NetworkData): number => n.edges.flatMap((e) => [e.a, e.b]).filter((v) => n.nodes[v].buffers).length;
    expect(buffers(today)).toHaveLength(marked(today)); expect(buffers(net)).toHaveLength(marked(net) - 1);
    for (const b of buffers(net)) expect(edges.filter((e) => e.y.some((y, k) => Math.abs(y - b.y) < 2 && Math.hypot(e.p[2 * k] - b.x, e.p[2 * k + 1] - b.z) < 1)), `at ${Math.round(b.x)}, ${Math.round(b.z)}`).toHaveLength(1);
  });
  it('meets at the nodes, and goes on both ways', () => {
    edges.forEach((e, i) => { const n = e.y.length - 1; for (const [k, v] of [[0, e.a], [n, e.b]]) if (at(e, k)[0] !== nodes[v].x || at(e, k)[1] !== nodes[v].z || e.y[k] !== nodes[v].y) bad.push(`${i} misses node ${v}`); });
    for (const l of links) for (const n of ahead(l)) if (exit(l, 0).join() !== entry(n, 0).join() || !ahead(back(n)).some((q) => q.edge === l.edge && q.dir === -l.dir)) bad.push(`${l.edge} and ${n.edge} at ${spot(exit(l, 0))}`);
    none('broken joints');
  });
  it('orders points from left to right', () => {
    const far = (l: Link, metres: number): readonly number[] => { const n = edges[l.edge].y.length - 1, k = Math.round(metres / step(edges[l.edge])); return k <= n || !ahead(l).length ? entry(l, Math.min(k, n)) : far(ahead(l)[0], metres - edges[l.edge].length); };
    for (const l of links) {
      const o = exit(l, 0), h = heading(exit(l, 1), o), turn = ahead(l).map((n) => wrap(heading(o, far(n, 12)) - h));
      for (let i = 1; i < turn.length; i++) if (turn[i] < turn[i - 1] - 0.01) bad.push(`${spot(o)}: ${turn.map((t) => t.toFixed(3))}`);
    }
    none('points out of order');
  });
  it('leads to the left with the points to the left, also where the tracks cross right after them', () => {
    const net2 = new Network(net), goes = (l: Link, most = 100): number => { const n = edges[l.edge].length; return n >= most ? most : n + Math.max(0, ...ahead(l).map((q) => goes(q, most - n))); }; let crossed = 0;
    for (const from of net2.splits()) {
      const ways = net2.exits(from), options = net2.options(from, (l) => net2.prefer(l)), o = net2.exit(from);
      expect(new Set(ways.map((l) => l.edge * l.dir))).toEqual(new Set(ahead(from).map((l) => l.edge * l.dir))); if (ways[0].edge !== ahead(from)[0].edge) crossed++;
      options.forEach((p, i) => { if (p.edge !== ways[i].edge) bad.push(`${from.edge}: the options are not the ways`); if (i && !(p.bend! - options[i - 1].bend! > 0.45)) bad.push(`${spot([o.x, o.z])}: arrows ${options.map((q) => q.bend!.toFixed(2))}`); });
      for (let i = 1; i < ways.length; i++) for (let d = 25; d <= Math.min(goes(ways[i - 1]), goes(ways[i])); d += 5) { // the first place where they are a street apart
        const [a, b] = [net2.veer(from, ways[i - 1], d), net2.veer(from, ways[i], d)], apart = Math.atan2(Math.sin(b - a), Math.cos(b - a)); if (Math.abs(apart) * d < 9) continue;
        if (apart < 0) bad.push(`${spot([o.x, o.z])}: ${options[i - 1].towards} is to the right of ${options[i].towards}`); break;
      }
    }
    none('points that lead the other way'); expect(crossed).toBeGreaterThan(8);
    const plain = new Network(today); for (const from of plain.splits()) expect(plain.exits(from)).toEqual(from.dir === 1 ? today.edges[from.edge].next.b : today.edges[from.edge].next.a); // today's as they are
  });
  it('is clear of the square of the fortress at Vippetangen', () => {
    const under = () => edges.flatMap((e, i) => (!e.old || e.tunnel ? [] : e.y.flatMap((y, k) => { const [x, z] = at(e, k); return [[0, 0], [3.5, 0], [-3.5, 0], [0, 3.5], [0, -3.5]].some(([a, b]) => (fortress(x + a, z + b) ?? -99) > y - 0.2) ? [`${i} at ${spot([x, z])}`] : []; })));
    expect(fortress(790, 1530)).toBeGreaterThan(6); expect(under().length).toBeGreaterThan(20); // as on today's map
    clearStreet(); expect(under()).toEqual([]); expect(fortress(770, 1530)).toBeGreaterThan(7);
  });
  it('bends no harder than a tram can take, and climbs no steeper', () => {
    edges.forEach((e) => {
      for (let k = 1; k < e.y.length - 1; k++) { const t = degrees(heading(at(e, k), at(e, k + 1)) - heading(at(e, k - 1), at(e, k))); if (t > (e.lines.length ? 8.5 : 14)) bad.push(`${spot(at(e, k))}: ${t.toFixed(1)} degrees`); }
      if (step(e) > 1.2) for (let k = 1; k < e.y.length; k++) { const g = Math.abs(e.y[k] - e.y[k - 1]) / step(e); if (g > 0.085) bad.push(`${spot(at(e, k))}: ${(g * 100).toFixed(1)} %`); }
    });
    for (const l of links) for (const n of ahead(l)) { const t = degrees(heading(entry(n, 0), entry(n, 1)) - heading(exit(l, 1), exit(l, 0))); if (t > (edges[l.edge].lines.length && edges[n.edge].lines.length ? 8.5 : 14)) bad.push(`joint at ${spot(exit(l, 0))}: ${t.toFixed(1)} degrees`); }
    none('places too sharp or too steep');
  });
  it('has nothing left to stand on where the upper level outside Oslo S is away', () => {
    expect(stepped(1285, 775)).toBeDefined(); noUpperLevel(); expect(stepped(1285, 775)).toBeUndefined(); expect(stepped(1262, 800)).toBeUndefined();
    expect(net.landmarks!.some((l) => l.id === 'byporten')).toBe(false); expect(today.landmarks!.some((l) => l.id === 'byporten')).toBe(true);
  });
  it('stays clear of the houses', () => {
    const C = 10, cells = new Map<string, number[]>(), key = (x: number, z: number) => `${Math.floor(x / C)},${Math.floor(z / C)}`, squares = new Set<string>();
    for (const e of edges) if (e.old && !e.tunnel) for (let k = 1; k < e.y.length; k++) {
      const [x, z] = at(e, k), l = cells.get(key(x, z)) ?? [], [u, v] = at(e, k - 1); if (!l.length) cells.set(key(x, z), l); l.push(u, v, x, z); squares.add(`${Math.floor(x / net.chunkSize)}_${Math.floor(z / net.chunkSize)}`);
    }
    const off = (x: number, z: number): number => {
      let d = 9; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = cells.get(key(x + a * C, z + b * C)) ?? []; for (let i = 0; i < l.length; i += 4) { const ux = l[i + 2] - l[i], uz = l[i + 3] - l[i + 1], t = Math.max(0, Math.min(1, ((x - l[i]) * ux + (z - l[i + 1]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(l[i] + ux * t - x, l[i + 1] + uz * t - z)); } }
      return d;
    };
    // Half a tram is 1.33 m wide, and a little more in curves.
    for (const k of squares) if (existsSync(`public/${changed.has(k) ? 'old' : 'map'}/chunks/${k}.json`)) for (const { p } of chunk(k).buildings) for (let i = 0; i < p.length; i += 2) {
      const x = p[i], z = p[i + 1], ux = p[(i + 2) % p.length] - x, uz = p[(i + 3) % p.length] - z, n = Math.ceil(Math.hypot(ux, uz)); let least = 9; for (let q = 0; q < n; q++) least = Math.min(least, off(x + (ux * q) / n, z + (uz * q) / n));
      if (least < 1.55) bad.push(`house at ${spot([x, z])}: ${least.toFixed(2)} m`);
    }
    none('walls too near');
  });
});

describe('lines', () => {
  it('has all of today\'s lines as they are, and today\'s map none of the old', () => {
    const names = (n: NetworkData) => n.lines.filter((l) => !l.old).map((l) => [l.id, l.dirs.map((d) => [d.from, d.to, d.stops.map((s) => n.stops[s].name)])]);
    expect(names(net)).toEqual(names(today)); expect(today.lines.filter((l) => l.old)).toEqual([]);
  });
  it('has the old lines with number and year, both ways', () => {
    expect(old.map((l) => l.id).sort()).toEqual(['10/1938', '13/1957', '16/1938', '2/1957', '7/1957', '8/1957', '9/1915', 'EB/1957', 'H/1875', 'Ring/1938']);
    for (const l of old) { expect(l.dirs, l.id).toHaveLength(2); expect([numberOf(l.id), yearOf(l.id)]).toEqual([l.old!.ref, String(l.old!.year)]); }
  });
  it('can be driven from the first stop to the last, with the points and not against the traffic', () => {
    for (const l of old) for (const d of l.dirs) {
      const name = `${l.id} to ${d.to}`, start = [0]; d.path.forEach((p) => start.push(start.at(-1)! + edges[p.edge].length));
      d.path.forEach((p, i) => { if (edges[p.edge].way === -p.dir) bad.push(`${name}: against the traffic at ${spot(entry(p, 0))}`); if (i && !ahead(d.path[i - 1]).some((n) => n.edge === p.edge && n.dir === p.dir)) bad.push(`${name}: no way on at ${spot(entry(p, 0))}`); });
      let last = -1;
      d.stops.forEach((id, n) => {
        const s = stops[id], where = d.path.flatMap((p, i) => (p.edge === s.edge && p.dir === s.dir ? [start[i] + (p.dir === 1 ? s.s : edges[s.edge].length - s.s)] : [])).find((v) => v > last);
        if (where === undefined || (n === 0 && where < 36)) bad.push(`${name}: ${s.name} at ${where}`); else last = where;
      });
      if (d.stops.length < 5) bad.push(`${name}: ${d.stops.length} stops`);
    }
    none('faults');
  });
  it('hangs together: every tram stop can be reached, changing ends on the way', () => {
    const seen = new Set<string>(), queue: Link[] = net.lines.find((l) => !l.old)!.dirs[0].path.slice(0, 1), key = (l: Link) => `${l.edge}/${l.dir}`;
    while (queue.length) { const l = queue.pop()!; if (seen.has(key(l))) continue; seen.add(key(l)); queue.push(back(l), ...ahead(l).map(({ edge, dir }) => ({ edge, dir }))); }
    for (const s of stops) if (!seen.has(`${s.edge}/${s.dir}`) && !edges[s.edge].third) bad.push(`${s.name} at ${spot(at(edges[s.edge], 0))}`);
    none('stops out of reach');
  });
});

describe('land', () => {
  it('has a file for each square that differs, and no others', () => {
    expect(readdirSync('public/old/chunks').map((f) => f.replace('.json', '')).sort()).toEqual([...changed].sort());
    for (const k of net.chunks) if (!changed.has(k) && !existsSync(`public/map/chunks/${k}.json`)) bad.push(k);
    none('squares missing');
  });
  it('agrees with today\'s along the edges of those squares', () => {
    const all = new Set(net.chunks), kept = new Map<string, ChunkData>(), get = (k: string) => kept.get(k) ?? kept.set(k, chunk(k)).get(k)!;
    for (const k of changed) {
      const [i, j] = k.split('_').map(Number), { n, h } = get(k).terrain, w = n + 1; // points in a row
      for (const [q, mine, theirs] of [[`${i + 1}_${j}`, (v: number) => v * w + n, (v: number) => v * w], [`${i - 1}_${j}`, (v: number) => v * w, (v: number) => v * w + n], [`${i}_${j + 1}`, (v: number) => n * w + v, (v: number) => v], [`${i}_${j - 1}`, (v: number) => v, (v: number) => n * w + v]] as const)
        if (all.has(q)) for (let v = 0; v < w; v++) if (h[mine(v)] !== get(q).terrain.h[theirs(v)]) { bad.push(`${k} and ${q}`); break; }
    }
    none('steps in the land');
  });
  it('stays small, as it is fetched on top of today\'s', () => {
    const size = [...changed].reduce((a, k) => a + statSync(`public/old/chunks/${k}.json`).size, statSync('public/old/network.json').size) / 1e6;
    expect(size).toBeLessThan(18);
  });
});
