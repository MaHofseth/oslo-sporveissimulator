import { expect, it } from 'vitest';
import { dress } from '../src/world/areas/lokka/dress';
import { hedges } from '../src/world/gardens';
import { PIECE, type Piece } from '../src/world/houses/streetfront';
import { Index2d } from '../src/world/index2d';
import { plainOf } from '../src/world/plain';
import { footing, Walks } from '../src/world/sidewalks/walks';
import { drawn, laid, net, terrain, tracks } from './sidewalks.town';

it.each([PIECE.door, PIECE.gate, PIECE.garage])('leaves a path between hedge samples for entrance kind %i', kind => {
  const row = { p: [0, 5, 40, 5], h: 1.5 };
  const at = { height: () => 0, street: () => false, house: () => false, rails: () => 99, platform: () => 99 };
  const houses = [{ p: [], o: [], h: 10, k: 0, s: [[kind, 20.75, 10, 21.75, 10, ''] as Piece] }];
  const mesh = hedges([row], 0, 0, 50, { ...at, houses })!;
  const xs = mesh.pos.filter((_, i) => i % 3 === 0);
  expect(Math.max(...xs.filter(x => x < 21.25))).toBeCloseTo(20.25);
  expect(Math.min(...xs.filter(x => x >= 21.25))).toBeCloseTo(22.25);
  for (const fixed of [{ ...row, w: 0.45 }, { ...row, k: 1 as const }]) {
    expect(hedges([fixed], 0, 0, 50, { ...at, houses })).toEqual(hedges([fixed], 0, 0, 50, at));
  }
});

it('draws no hedge across a shop or entrance in the centre or at Kjelsås', async () => {
  const size = net.chunkSize, indices = new Map<string, Index2d>();
  const local = (x: number, z: number) => indices.get(`${Math.floor(x / size)}_${Math.floor(z / size)}`);
  const blocked = new Set<string>();
  let vertices = 0, checked = 0;
  for (const key of net.chunks) {
    const [i, j] = key.split('_').map(Number), x0 = i * size, z0 = j * size;
    if (!(i >= -3 && i <= 3 && j >= -3 && j <= 2 || i === 6 && j === -10)) continue;
    const rows = (await terrain.around(key)).data?.hedges?.filter(h => !h.w && !h.k);
    if (!rows?.length) continue;
    const houses = [-1, 0, 1].flatMap(a => [-1, 0, 1].flatMap(b => {
      const name = `${i + a}_${j + b}`, data = terrain.cells.get(name)?.data;
      if (!data) return [];
      if (!indices.has(name)) {
        dress(name, data);
        indices.set(name, new Index2d(data, plainOf(data, (i + a) * size, (j + b) * size)));
      }
      return data.buildings;
    }));
    const walks = await laid(key), paved = new Walks();
    paved.open(size, () => {}); paved.add(key, footing([...walks.strips, ...walks.over], x0, z0, size));
    const part = hedges(rows, x0, z0, size, {
      houses, height: drawn, rails: (x, z) => tracks.distance(x, z), platform: (x, z) => tracks.platform(x, z),
      house: (x, z) => !!local(x, z)?.building(x, z), street: (x, z) => !!local(x, z)?.road(x, z, 0.4) || paved.rise(x, z) > 0,
    });
    if (!part) continue;
    const { pos, idx } = part;
    vertices += pos.length / 3;
    // Sample every triangle edge, including the shoulders and end caps.
    for (const house of houses) for (const [kind, x, z, bx, bz] of house.s ?? []) {
      const l = Math.hypot(bx - x, bz - z);
      if (l < 0.8 || Math.max(x, bx) < x0 - 10 || Math.min(x, bx) > x0 + size + 10 || Math.max(z, bz) < z0 - 10 || Math.min(z, bz) > z0 + size + 10) continue;
      checked++;
      const ux = (bx - x) / l, uz = (bz - z) / l;
      for (let n = 0; n < idx!.length; n++) {
        const a = idx![n] * 3, b = idx![n % 3 === 2 ? n - 2 : n + 1] * 3;
        const dx = pos[a] + x0 - x, dz = pos[a + 2] + z0 - z;
        if (Math.abs(dx) > l + 12 || Math.abs(dz) > l + 12) continue;
        for (let k = 0; k < 10; k++) {
          const u = dx + (pos[b] - pos[a]) * k / 10, v = dz + (pos[b + 2] - pos[a + 2]) * k / 10;
          const along = u * ux + v * uz, out = u * uz - v * ux;
          if (along > 0 && along < l && out >= 0 && out < 2.2) blocked.add([kind, x, z].join());
        }
      }
    }
  }
  expect(checked).toBeGreaterThan(1000);
  expect(vertices).toBeGreaterThan(10000);
  expect([...blocked]).toEqual([]);
});
