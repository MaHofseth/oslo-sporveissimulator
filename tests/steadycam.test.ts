/** The outside camera on the real tram lines, over the real land: how far off it is and from what angle it looks do not change by themselves. */
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { beforeAll, expect, it } from 'vitest';
import { Round } from '../src/camera/round';
import { Tubes } from '../src/camera/tunnel';
import type { Link, NetworkData } from '../src/map';
import { Network } from '../src/sim/network';
import { RailPath } from '../src/sim/railpath';
import { charting, digging, land } from '../src/world/land';
import { Terrain } from '../src/world/terrain';
import { Tracks } from '../src/world/tracks';

const net: NetworkData = JSON.parse(readFileSync('public/map/network.json', 'utf8')), network = new Network(net), tracks = new Tracks(net), tubes = new Tubes(net); let terrain: Terrain;
digging((x, z) => tracks.cutting.floor(x, z)); charting((x, z) => terrain?.drawn(x, z));
const height = (x: number, z: number): number | undefined => { const h = terrain.height(x, z); return h === undefined ? undefined : land(x, z, h); };
beforeAll(async () => {
  const real = globalThis.fetch; globalThis.fetch = (async (url: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public/${url}`, 'utf8')) })) as unknown as typeof fetch;
  terrain = new Terrain(net, ''); try { for (const k of net.chunks) await terrain.load(k); } finally { globalThis.fetch = real; }
});

it('keeps its distance and its angle in 200 streets, but where the ground itself is in the way', () => {
  const L = 34, DT = 1 / 20, ways = net.lines.slice(0, 6).map((l) => { const path = l.dirs[0].path as Link[]; return new RailPath(network, path[0], 0, path); }); let pictures = 0, lifted = 0, most = 0;
  for (let n = 0; n < 200; n++) {
    const way = ways[n % ways.length], from = 200 + ((way.end - 500) * ((n * 0.618) % 1)), yaw = [0.3, 1.57, -1.57, 2.6][n % 4], pitch = [0.16, 0.3, 0.2][n % 3], dist = [38, 38, 24, 60][(n >> 2) % 4], round = new Round({ height }, tubes), eye = new Vector3(), v = 9; let was: number | undefined;
    for (let i = 0; i < 160; i++) {
      const s = from + i * v * DT, mid = way.pose(s - L / 2), a = Math.atan2(-mid.dx, -mid.dz) + yaw; round.begin();
      round.place(eye, DT, (t) => { const p = way.pose(s - L / 2 + v * t); return { x: p.x, y: p.y + 1.8, z: p.z, yaw: Math.atan2(-p.dx, -p.dz) + yaw }; }, { pitch, dist, far: 1.6, v }, { land: 0.6, tube: true });
      const dx = eye.x - mid.x, dy = eye.y - mid.y - 1.8, dz = eye.z - mid.z, flat = Math.hypot(dx, dz), up = dy - Math.sin(pitch) * dist; pictures++;
      expect(flat, `${n}, ${i}`).toBeCloseTo(Math.cos(pitch) * dist, 4); expect(Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - a), Math.cos(Math.atan2(dx, dz) - a)))).toBeLessThan(1e-4); expect(up).toBeGreaterThan(-1e-4); expect(eye.y).toBeGreaterThan((height(eye.x, eye.z) ?? -1e3) + 0.5);
      if (up > 0.05) lifted++; if (was !== undefined) most = Math.max(most, Math.abs(up - was)); was = up;
    }
  }
  console.log(`lifted by the ground in ${lifted} of ${pictures} pictures, by ${most.toFixed(2)} m in one at most`); expect(lifted / pictures).toBeLessThan(0.06); expect(most).toBeLessThan(0.6);
}, 60_000);
