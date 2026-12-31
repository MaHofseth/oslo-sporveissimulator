import { expect, it } from 'vitest';
import { CLIFFS, FOOT } from '../src/world/areas/ekeberg/hill';
import { Course } from '../src/world/areas/ekeberg/line';
import { drawn, net, terrain } from './sidewalks.town';

it('keeps the ground below the Ekeberg walls and rock faces', async () => {
  const line = new Course(net);
  let previous = '';
  for (const { from, to, wall } of CLIFFS) {
    for (let s = from; s <= to; s++) {
      const [x, z] = line.left(s, FOOT + (wall ? 0 : 0.25));
      const key = [x, z].map((v) => Math.floor(v / net.chunkSize)).join('_');
      if (key !== previous) { await terrain.around(key); previous = key; }
      expect(drawn(x, z) - line.at(s).y, `ground at ${s} m from Oslo Hospital`).toBeLessThan(0.3);
    }
  }
});
