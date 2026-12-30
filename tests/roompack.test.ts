/** The room platforms have is worked out when the game is built, and must come to the same as if it were done in the page. */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import type { NetworkData } from '../src/map';
import { platformRooms } from '../src/roompack';
import { withMetro } from '../src/sim/metrolines';
import { known, layout, Nearby, type Rooms } from '../src/world/stops/layout';

const read = (): NetworkData => JSON.parse(readFileSync('public/map/network.json', 'utf8'));
const found = JSON.parse(JSON.stringify(platformRooms(read()))) as Rooms;
/** All platforms, and how often somebody measured how near a tram passes. */
const plan = (net: NetworkData): [string, number] => { const gap = vi.spyOn(Nearby.prototype, 'gap'); const all = JSON.stringify(layout(net)); const n = gap.mock.calls.length; gap.mockRestore(); return [all, n]; };

it('gives every platform the same place, to the last decimal, with far less work', () => {
  const here = withMetro(read()), net = withMetro(read()); known(net, found);
  const [all, asked] = plan(here), [same, few] = plan(net);
  expect(same === all).toBe(true); expect(few).toBeLessThan(asked / 10);
});
it('is left alone where the map is another', () => {
  const net = withMetro(read()), moved = withMetro(read()); for (const n of [net, moved]) n.edges[n.stops[0].edge].p[0] += 0.5;
  known(net, found); expect(plan(net)[1]).toBe(plan(moved)[1]);
});
it('lets the build come to its end', () => {
  // Whatever is still open when the build is done keeps it from ending.
  const code = "const { runnerImport } = await import('vite'); await runnerImport('./src/roompack.ts', { configFile: false });";
  expect(() => execFileSync(process.execPath, ['--input-type=module', '-e', code], { timeout: 60_000, stdio: 'ignore' })).not.toThrow();
}, 90_000);
