/** Two metro tracks part at Hasle, one going down into a tunnel right beside the other: its lid and the grass on it stay off the rails of the one above. */
import { expect, it } from 'vitest';
import { town, TUBE } from './clearways';

it('has no lid or grass over the rails beside the tunnel at Hasle', async () => {
  const t = await town(), { pile } = t.pile('7_-2'), bad: string[] = []; let looked = 0;
  for (const e of t.net.edges) if (e.metro && !e.tunnel) for (let i = 1; i < e.y.length; i++) {
    const x = e.p[i * 2], z = e.p[i * 2 + 1]; if (x < 3970 || x > 3999 || z < -825 || z > -770) continue;
    const dx = x - e.p[i * 2 - 2], dz = z - e.p[i * 2 - 1], l = Math.hypot(dx, dz);
    for (const o of [-0.9, -0.72, -0.4, 0, 0.4, 0.72, 0.9]) { looked++; for (const { y, what } of pile.through(x - (dz / l) * o, z + (dx / l) * o)) if (what === TUBE && y > e.y[i] + 0.04 && y < e.y[i] + 3) bad.push(`${Math.round(x)}, ${Math.round(z)}, ${o}: ${(y - e.y[i]).toFixed(2)}`); }
  }
  expect(looked).toBeGreaterThan(50); expect(bad).toEqual([]);
}, 300_000);
