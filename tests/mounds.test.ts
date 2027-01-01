/** The earth over the tunnels' tubes near their mouths is a part of the ground: it wears the same picture, is soft in shape and runs out into the land. */
import { describe, expect, it } from 'vitest';
import { town } from './clearways';
import { MARK, onto } from '../src/world/mound';

const the = town();
/** The squares of the map with a tunnel's mouth in them. */
const keys = ({ net }: Awaited<typeof the>): string[] => [...new Set(net.edges.flatMap((e) => (!e.tunnel ? [] : (['a', 'b'] as const).flatMap((end) => { const k = end === 'a' ? 0 : e.y.length - 1; return e.next[end].some((l) => !net.edges[l.edge].tunnel) ? [`${Math.floor(e.p[2 * k] / net.chunkSize)}_${Math.floor(e.p[2 * k + 1] / net.chunkSize)}`] : []; }))))].filter((k) => net.chunks.includes(k));

describe('the earth over the tunnels', () => {
  it('is a part of the ground, with the picture of the very place it lies at', async () => {
    const t = await the, off: string[] = []; let looked = 0, before = 0, after = 0;
    for (const key of keys(t)) {
      const size = t.net.chunkSize, ground = t.ground(key), earth = t.earth(key); before += ground.idx!.length / 3;
      for (const [ox, oz, span] of [[0, 0, size], [100, 200, 100]]) {
        const all = onto(ground, earth, ox, oz, span), { pos, uv } = all; if (span === size) after += all.idx!.length / 3;
        for (let k = ground.pos.length / 3; k < pos.length / 3; k++) { looked++; const u = ox + (uv![k * 2] - MARK) * span, v = oz + uv![k * 2 + 1] * span; if (Math.hypot(u - pos[k * 3], v - pos[k * 3 + 2]) > 0.01 || uv![k * 2] < MARK - 1e-4 || uv![k * 2] > MARK + 1.0001) off.push(`${key}: ${pos[k * 3]}, ${pos[k * 3 + 2]}`); }
      }
    }
    console.log(`earth over tunnels: ${after - before} triangles in ${keys(t).length} squares with ${before}`);
    expect(looked).toBeGreaterThan(5000); expect(off.slice(0, 5)).toEqual([]);
  }, 600_000);

  it('has no upright face higher than half a metre', async () => {
    const t = await the, off: string[] = []; let looked = 0;
    for (const key of keys(t)) {
      const { pos, idx } = t.earth(key) ?? { pos: [], idx: [] }, [i, j] = key.split('_').map(Number);
      for (let q = 0; q < idx!.length; q += 3) {
        const [a, b, c] = [0, 1, 2].map((n) => [0, 1, 2].map((m) => pos[idx![q + n] * 3 + m])), u = b.map((v, m) => v - a[m]), v = c.map((w, m) => w - a[m]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], up = n[1] / (Math.hypot(...n) || 1), high = Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1]); looked++;
        if (up < 0.25 && high > 0.5) off.push(`${(a[0] + i * t.net.chunkSize).toFixed(0)}, ${(a[2] + j * t.net.chunkSize).toFixed(0)}: ${high.toFixed(1)} m high, ${up.toFixed(2)}`);
      }
    }
    expect(looked).toBeGreaterThan(5000); expect(off.slice(0, 20)).toEqual([]);
  }, 600_000);
});
