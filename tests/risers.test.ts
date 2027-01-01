import { expect, it } from 'vitest';
import { bare } from '../src/world/sidewalks/places';
import { patch } from '../src/world/ground';
import { streetsOf } from '../src/world/plain';
import { pave } from '../src/world/street/bed';
import { net, platforms, terrain } from './sidewalks.town';

it('joins the bank to the metro floor without upright strips in the grass', async () => {
  const size = net.chunkSize;
  for (const key of net.chunks) await terrain.load(key);
  pave(net, k => streetsOf(terrain, k), platforms);
  expect(bare(-3580, -4622, () => 275)).toBe(true); // At the foot of the bridge at Holmenkollen.
  for (const [x, z, limit] of [[-8370,321,45],[5009,1925,70],[-10670,1013,95],[4122,-946,155],[7106,-450,190]]) {
    const cell = await terrain.around(Math.floor(x / size) + '_' + Math.floor(z / size));
    const ox = cell.i * size, oz = cell.j * size, start = performance.now();
    const part = patch(terrain, cell, ox, oz, size), p = part.pos, indices = part.idx!;
    let upright = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const a = 3 * indices[i], b = 3 * indices[i + 1], c = 3 * indices[i + 2];
      if (Math.hypot(ox + p[a] - x, oz + p[a + 2] - z) > 20) continue;
      const area = (p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[c] - p[a]) * (p[b + 2] - p[a + 2]);
      const heights = [p[a + 1], p[b + 1], p[c + 1]];
      if (Math.abs(area) < 0.001 && Math.max(...heights) - Math.min(...heights) >= 0.03) upright++;
    }
    console.log(x, upright, indices.length / 3, Math.round(performance.now() - start));
    expect.soft(upright, String(x)).toBeLessThanOrEqual(limit);
  }
});

it('keeps teeth out of the bank at Åsjordet and the grass between the lanes at Teleplan', async () => {
  for (const key of net.chunks) await terrain.load(key);
  pave(net, k => streetsOf(terrain, k), platforms);
  async function steepFaces(key: string, within: (x: number, z: number) => boolean, slope: number) {
    const cell = await terrain.around(key), size = net.chunkSize, ox = cell.i * size, oz = cell.j * size;
    const mesh = patch(terrain, cell, ox, oz, size), p = mesh.pos, idx = mesh.idx!;
    let steep = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      if (!within(p[a] + ox, p[a + 2] + oz)) continue;
      const u = p[b] - p[a], v = p[b + 1] - p[a + 1], w = p[b + 2] - p[a + 2];
      const r = p[c] - p[a], s = p[c + 1] - p[a + 1], t = p[c + 2] - p[a + 2];
      const up = Math.abs(u * t - w * r);
      if (up > 0.001 && Math.hypot(v * t - w * s, u * s - v * r) > slope * up) steep++;
    }
    return steep;
  }
  expect(await steepFaces('-10_-3', (x, z) => x >= -4550 && x <= -4525 && Math.abs(z + 1143 + 0.055 * (x + 4540)) <= 1.7, 1)).toBe(0);
  expect(await steepFaces('-12_2', (x, z) => Math.hypot(x + 5607.6, z - 1076.7) < 2.2, 2)).toBe(0);
});
