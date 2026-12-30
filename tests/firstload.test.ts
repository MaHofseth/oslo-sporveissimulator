/** The page is quick to show the start menu: little stands before it, and the small map it has says the same as the large one. */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { atOnce, calmly, type Pieces } from '../src/breath';
import { bases } from '../src/car/bases';
import type { NetworkData } from '../src/map';
import { pack } from '../src/menupack';
import { unpack, type MenuNet } from '../src/menunet';
import { along, metroLines, modeOf, onMetro, pickAny, restore } from '../src/pick';
import { carsFor } from '../src/sim/cars';
import { withMetro } from '../src/sim/metrolines';
import { Network } from '../src/sim/network';
import { places } from '../src/sim/travel';

/** Every file and package a file brings along by itself. What it asks for with import() comes later and does not count. */
function brings(file: string, seen = new Set<string>(), parents: string[] = []): Set<string> {
  const name = relative('.', file).replaceAll('\\', '/');
  if (parents.includes(name)) throw new Error(`Circular import: ${[...parents.slice(parents.indexOf(name)), name].join(' -> ')}`);
  if (seen.has(name)) return seen;
  seen.add(name);
  parents.push(name);
  for (const [, from] of readFileSync(file, 'utf8').matchAll(/^(?:import|export)\s+(?!type\b)(?:[^'";]*?from\s+)?['"]([^'"]+)['"]/gm)) {
    if (!from.startsWith('.')) { seen.add(from); continue; }
    const at = resolve(dirname(file), from), found = [`${at}.ts`, `${at}/index.ts`, at].find((f) => existsSync(f) && statSync(f).isFile())!;
    brings(found, seen, parents);
  }
  parents.pop();
  return seen;
}

it('builds the game and worker without circular imports or pulling the game into the worker', () => {
  const game = brings(resolve('src/main.ts')), worker = brings(resolve('src/world/chunk.worker.ts'));
  const survey = 'src/world/metro/bridges/survey.ts';
  expect(game).toContain(survey);
  expect(worker).toContain(survey);
  expect(worker).not.toContain('src/main.ts');
  expect(game).not.toContain('src/world/chunk.worker.ts');
});

describe('what comes before the start menu', () => {
  const first = [...brings(resolve('src/start.ts'))], stage = [...brings(resolve('src/stage.ts'))];
  it('has no graphics and no town in it', () => {
    expect(first).toContain('src/departure.ts');
    expect(first.filter((f) => f.startsWith('three') || f.startsWith('src/world/') || f.startsWith('src/vehicle'))).toEqual([]);
  });
  it('and the vehicles come without the town', () => {
    expect(stage).toContain('src/vehicle.ts');
    expect(stage.filter((f) => /survey|src\/world\/(land|decks|tracks|world)\.ts|src\/world\/stops\/layout/.test(f))).toEqual([]);
  });
});

describe('the start menu\'s own map', () => {
  const net = withMetro(JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData), json = JSON.stringify(pack(net)), small = unpack(JSON.parse(json) as MenuNet);
  it('is small', () => { expect(gzipSync(json).length).toBeLessThan(90_000); });
  it('has the same lines, ways and stops', () => {
    expect(small.lines).toEqual(net.lines);
    expect(small.stops.map((s) => [s.id, s.name, s.edge, s.dir, s.side])).toEqual(net.stops.map((s) => [s.id, s.name, s.edge, s.dir, s.side]));
    expect(small.edges.map((e) => e.next)).toEqual(net.edges.map((e) => e.next));
    for (const l of net.lines) for (const [i, d] of l.dirs.entries()) along(net, d).forEach((m, k) => expect(Math.abs(along(small, small.lines.find((o) => o.id === l.id)!.dirs[i])[k] - m)).toBeLessThan(1));
  });
  it('offers the same places, with the same platforms', () => {
    const told = (of: NetworkData) => places(new Network(of)).map((p) => ({ name: p.name, platforms: p.platforms.map((f) => [f.site.id, f.lines, f.next, f.towards]) }));
    expect(told(small)).toEqual(told(net));
    const a = places(new Network(small)), b = places(new Network(net));
    a.forEach((p, i) => expect(Math.hypot(p.x - b[i].x, p.z - b[i].z), p.name).toBeLessThan(20)); // about a pixel with the whole map in view
  });
  it('lets as many cars run as the whole map does, from every station', () => {
    for (const l of metroLines(net)) l.dirs.forEach((d, dir) => d.stops.slice(0, -1).forEach((_, from) => { const mode = { kind: 'line' as const, line: l.id, dir: dir as 0 | 1, from }; expect(carsFor(small, mode, 6), `${l.id} ${dir} ${from}`).toEqual(carsFor(net, mode, 6)); }));
  });
  it('leads every pick to the same drive', () => {
    const from = bases(net), near = bases(small);
    expect(near.map((b) => [b.id, b.name])).toEqual(from.map((b) => [b.id, b.name]));
    for (const what of ['free', 'car', ...net.lines.map((l) => l.id)]) for (const s of net.stops) {
      const drive = (of: NetworkData, at: typeof from) => modeOf(of, at, pickAny(of, restore(of, at, { what, both: true }), s.name, onMetro(of, of.stops.find((o) => o.id === s.id)!)));
      expect(drive(small, near), `${what} at ${s.name}`).toEqual(drive(net, from));
    }
  });
});

it('work in pieces comes to the same as all at once', async () => {
  function* sum(): Pieces<number> { let n = 0; for (let i = 0; i < 50; i++) { n += i; yield; } return n; }
  expect(atOnce(sum())).toBe(1225);
  expect(await calmly(sum())).toBe(1225);
});
