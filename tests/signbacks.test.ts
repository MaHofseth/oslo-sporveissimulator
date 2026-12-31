import { Mesh, Texture, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';
import { Mesher } from '../src/world/mesh';
import { PointSignals } from '../src/world/pointsignals';
import { Tracks } from '../src/world/tracks';
import { toyNetwork } from './sim-shared';

vi.mock('../src/world/drawn', () => ({ drawn: () => new Texture() }));

// Look along -z. Check just the triangles in the plane of the plate, leaving out the pole.
function faces(pos: ArrayLike<number>, nor: ArrayLike<number>, idx: ArrayLike<number>, z: number, way: number, stride = 4) {
  let count = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const corners = [idx[i], idx[i + 1], idx[i + 2]];
    const [a, b, c] = corners.map(j => new Vector3().fromArray(pos, 3 * j));
    if ([a, b, c].some(p => Math.abs(p.z - z) > 1e-5)) continue;
    const n = b.sub(a).cross(c.sub(a)).normalize();
    if (!n.lengthSq()) continue; // triangle stored as a quad
    expect(n.z).toBeCloseTo(way);
    for (const j of corners) expect(new Vector3().fromArray(nor, j * stride).normalize().dot(n)).toBeCloseTo(1);
    count++;
  }
  return count;
}

it.each([['round', 0, false, 16], ['square', -3000, false, 2], ['triangle', 0, true, 1]] as const)('%s speed signs face both ways', (_, x, metro, triangles) => {
  const props = new Mesher(x, 0), signs = new Mesher(x, 0, true);
  Tracks.prototype['sign'](props, signs, { x, y: 0, z: 0, dx: 0, dz: -1 }, 2, 30, { height: () => 0, building: () => false, road: () => false }, metro);
  const front = signs.part()!, back = props.part()!;
  expect(faces(front.pos, front.nor!, front.idx!, 0, 1)).toBe(2);
  expect(faces(back.pos, back.nor!, back.idx!, -0.02, -1)).toBe(triangles);
});

it('the point number has a grey back on the signal board', () => {
  const { group } = new PointSignals(toyNetwork(), [{ approach: { edge: 0, dir: 1 }, x: 0, y: 0, z: 0, dx: 0, dz: -1 }]);
  for (const [child, z, way] of [[2, 0.02, 1], [0, 0, -1]]) {
    const g = (group.children[child] as Mesh).geometry;
    expect(faces(g.attributes.position.array, g.attributes.normal.array, g.index!.array, z, way, 3)).toBe(2);
  }
});
