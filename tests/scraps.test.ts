import { expect, it } from 'vitest';
import { digging } from '../src/world/land';
import { streetsOf } from '../src/world/plain';
import { sidewalks } from '../src/world/sidewalks';
import { mesh, STRIDE } from '../src/world/sidewalks/walks';
import { pave } from '../src/world/street/bed';
import { meets, slices } from './inway';
import { drawn, net, platforms, terrain, town, tracks } from './sidewalks.town';

it('keeps the metro clear of sidewalk ends and scraps', async () => {
  for (const k of net.chunks) await terrain.load(k);
  digging((x, z) => tracks.cutting.floor(x, z) ?? tracks.bank.floor(x, z));
  pave(net, k => streetsOf(terrain, k), platforms);
  const line = slices(net).filter(s => s.metro && !s.tunnel);
  const square = (x: number, z: number, size: number) => Math.floor(x / size) + '_' + Math.floor(z / size);
  const keys = new Set(line.map(s => square(s.x, s.z, net.chunkSize)));
  const grid = new Map<string, typeof line>();
  for (const s of line) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const k = square(s.x + i * 10, s.z + j * 10, 10);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k)!.push(s);
  }
  let area = 0, triangles = 0, time = 0;
  const hits = new Set<string>(), scraps = new Set<string>();
  for (const key of keys) {
    const t = await town(key), start = performance.now(), { strips } = sidewalks(key, t);
    time += performance.now() - start;
    for (const strip of strips) {
      const { p, from, to } = strip;
      let size = 0, near = false;
      for (let i = 0; i < p.length; i += STRIDE) {
        const [x, z, , , w] = p.slice(i, i + 5);
        if (i) size += Math.hypot(x - p[i - STRIDE], z - p[i - STRIDE + 1]) * (w + p[i - STRIDE + 4]) / 2;
        const around = grid.get(square(x, z, 10));
        if (!around) continue;
        near = true;
        if (w < 0.4 && around.some(s => Math.hypot(x - s.x, z - s.z) < 6 && Math.abs(drawn(x,z)-s.y)<3.5)) scraps.add([x,z,w].map(n=>n.toFixed(2)).join());
      }
      area += size;
      triangles += (p.length / STRIDE - 1) * 10 + (+from + +to) * 6;
      if (!near) continue;
      if (from && to && size < 1) scraps.add('small '+p.slice(0,2));
      const part = mesh([strip], p[0], p[1], drawn)!, pos = part.pos, idx = part.idx!;
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
        if (a === b) continue;
        const x = p[0] + (pos[a] + pos[b] + pos[c]) / 3, z = p[1] + (pos[a+2] + pos[b+2] + pos[c+2]) / 3;
        for (const s of grid.get(square(x, z, 10)) ?? []) {
          if (Math.abs(x-s.x)>12 || Math.abs(z-s.z)>12) continue;
          const v = [a,b,c].flatMap(j => {
            const dx = p[0]+pos[j]-s.x, dz = p[1]+pos[j+2]-s.z, along = dx*s.dx+dz*s.dz;
            return [dz*s.dx-dx*s.dz,pos[j+1]-s.y-s.climb*along,along];
          });
          if (meets(v, 2, 1.9, 2.2, s.half)) hits.add([Math.round(s.x),Math.round(s.z),s.edge].join());
        }
      }
    }
  }
  console.log(JSON.stringify({area,triangles,time,n:keys.size,hits:[...hits],scraps:[...scraps]}));
  expect([...hits]).toEqual([]);
  expect([...scraps]).toEqual([]);
});
