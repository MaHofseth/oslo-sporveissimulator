/** The rooms behind the holes that trams break: only in houses, all over town, by the outlines on the map. */
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Walls } from '../src/car/walls';
import type { ChunkData, NetworkData } from '../src/map';
import { buildings } from '../src/world/buildings';
import { Damage, HURT } from '../src/world/damage';
import { depthOf, type Room } from '../src/world/damage/shell';
import { inside } from '../src/world/index2d';
import { Outlines, packed } from '../src/world/outlines';

type House = ChunkData['buildings'][number];
const net = JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData, SIZE = net.chunkSize, NEAR = 130;
const files = new Map<string, House[]>(), square = (i: number, j: number): House[] => { const k = `${i}_${j}`, f = `public/map/chunks/${k}.json`; let l = files.get(k); if (!l) files.set(k, (l = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as ChunkData).buildings : [])); return l; };
/** The same numbers every time. */
const dice = (seed: number) => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

interface Place { name: string; x: number; z: number }
/** Where it was seen, and others with yards, corners, narrow houses, sheds and villas. */
const KNOWN: Place[] = [['Birkelunden', 1781, -963], ['Olaf Ryes plass', 1790, -440], ['Sagene', 1190, -2010], ['Majorstuen', -1290, -1290], ['Briskeby', -770, -530], ['Grünerhagen', 1640, 20], ['Torshov', 1880, -1890], ['Frogner', -1300, -330], ['Grønland', 2150, 620], ['Bislett', 180, -1050]].map(([name, x, z]) => ({ name: name as string, x: x as number, z: z as number }));
/** Along the tracks all over the town, by a fixed seed. */
const RANDOM: Place[] = (() => { const roll = dice(20261230), open = net.edges.filter((e) => !e.tunnel), out: Place[] = []; while (out.length < 40) { const e = open[Math.floor(roll() * open.length)], i = Math.floor(roll() * e.y.length), x = e.p[i * 2], z = e.p[i * 2 + 1]; if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 300)) continue; const n = square(Math.floor(x / SIZE), Math.floor(z / SIZE)).filter((b) => Math.hypot(b.p[0] - x, b.p[1] - z) < NEAR).length; if (n > 5) out.push({ name: `random ${out.length}`, x, z }); } return out; })();

/** The houses there as the game draws them, on level ground. */
function town({ x, z }: Place): { houses: House[]; walls: Walls; damage: Damage; starts: { x: number; z: number; nx: number; nz: number }[] } {
  const houses: House[] = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const b of square(Math.floor(x / SIZE) + i, Math.floor(z / SIZE) + j)) if (b.p.some((_, k) => k % 2 === 0 && Math.hypot(b.p[k] - x, b.p[k + 1] - z) < NEAR + 60)) houses.push(b);
  const group = new THREE.Group(), walls = new Walls(), homes = new Outlines(); homes.set('here', packed(houses));
  for (const p of buildings(houses, x, z, SIZE, () => 0, () => true)) {
    if (p.to) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setIndex(new THREE.BufferAttribute(p.idx!, 1)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9 })); m.position.set(x, 0, z); m.updateMatrixWorld(true); group.add(m);
    walls.addShape(m, p.pos, p.idx!, m.matrixWorld.elements);
  }
  // From the middle of every wall that has a tram's length of room before it.
  const starts = houses.flatMap(({ p, o }) => [p, ...o].flatMap((r) => Array.from({ length: r.length / 2 }, (_, i) => { const j = (i * 2 + 2) % r.length, dx = r[j] - r[i * 2], dz = r[j + 1] - r[i * 2 + 1], l = Math.hypot(dx, dz) || 1, m = { x: (r[i * 2] + r[j]) / 2, z: (r[i * 2 + 1] + r[j + 1]) / 2 }, at = (k: number) => ({ ...m, nx: (dz / l) * k, nz: (-dx / l) * k }); return l > 2.5 ? [at(1), at(-1)] : []; }).flat()))
    .filter((s) => Math.hypot(s.x - x, s.z - z) < NEAR && walls.clear(s.x + s.nx * 0.4, s.z + s.nz * 0.4, s.x + s.nx * 5, s.z + s.nz * 5, 2) === 1 && !homes.has(s.x + s.nx * 2, s.z + s.nz * 2));
  return { houses, walls, damage: new Damage([group], () => 0, (u, v) => homes.has(u, v)), starts };
}
type Rooms = { hole: { frame: THREE.Matrix4 }; room: Room }[];
const roomsOf = (d: Damage): Rooms => (d as unknown as { rooms: Rooms }).rooms;
/** Straight on with a tram, as main.ts does: what is in the way gives, and with the boost on it asks ahead. */
function drive({ walls, damage }: ReturnType<typeof town>, s: { x: number; z: number; nx: number; nz: number }, turn: number, v: number, boost: boolean): number {
  damage.clear(); const c = Math.cos(turn), k = Math.sin(turn), dx = -(s.nx * c - s.nz * k), dz = -(s.nz * c + s.nx * k); let x = s.x - dx * 3, z = s.z - dz * 3, far = 0;
  for (; far < 70 && v > 0.5; far += 0.4) {
    if (boost) damage.ahead({ x, y: 0, z }, v, dx, dz, walls); const h = walls.meet(x, z, x + dx * 0.9, z + dz * 0.9, 2)[0];
    if (h) { (damage as unknown as { held: { until: number } }).held.until = 0; const left = damage.ram({ x: x + dx * 0.9 * h.t, y: 0, z: z + dz * 0.9 * h.t, nx: h.nx, nz: h.nz }, v * Math.max(0.05, -(dx * h.nx + dz * h.nz)), dx, dz, walls, boost ? v : undefined); if (!left) break; v = boost ? Math.max(HURT.boosted.least, v * left) : v * left; }
    x += dx * 0.4; z += dz * 0.4; if (!boost && damage.inside(x, z)) v *= Math.exp((-0.4 / Math.max(1, v)) * HURT.drag);
  }
  return far;
}
/** How many square metres of a room lie in no house: half a metre is for the thickness of a wall. */
function out({ hole: { frame: { elements: e } }, room }: Rooms[number], houses: readonly House[]): number {
  const home = (x: number, z: number): boolean => houses.some(({ p, o }) => inside(x, z, p) && !o.some((h) => inside(x, z, h))); let n = 0;
  for (let u = room.x0 + 0.25; u < room.x1 - 0.2; u += 0.5) for (let d = 0.6; d < depthOf(room, u) - 0.15; d += 0.5) { const x = e[12] + e[0] * u - e[8] * d, z = e[14] + e[2] * u - e[10] * d; if (![[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([a, b]) => home(x + a, z + b))) n++; }
  return n / 4;
}

const sum = { drives: 0, rooms: 0, bad: 0, through: 0 };
describe('rooms that trams break into', () => {
  for (const place of [...KNOWN, ...RANDOM]) it(`stand in houses only: ${place.name}`, () => {
    const t = town(place), roll = dice(1 + Math.abs(Math.round(place.x * 31 + place.z))); expect(t.starts.length).toBeGreaterThan(5); const wrong: string[] = [];
    for (let i = 0; i < 60; i++) {
      const s = t.starts[Math.floor(roll() * t.starts.length)], turn = (roll() * 2 - 1) * 1.1, v = 7 + roll() * 20, boost = roll() < 0.6, far = drive(t, s, turn, v, boost), rooms = roomsOf(t.damage); sum.drives++; sum.rooms += rooms.length; if (rooms.length && boost && far > 40) sum.through++;
      const m = rooms.map((r) => out(r, t.houses)).filter((a) => a > 0.5); sum.bad += m.length; if (m.length) wrong.push(`${m.length} rooms, up to ${Math.max(...m)} m2 of one, from ${s.x.toFixed(1)}, ${s.z.toFixed(1)} turned ${turn.toFixed(2)} at ${v.toFixed(0)} m/s${boost ? ' with the boost' : ''}`);
    }
    t.damage.clear(); expect(wrong, wrong.slice(0, 5).join('\n')).toHaveLength(0);
  }, 60_000);
  it('are there all the same, and with the boost it goes on through them', () => { expect(sum.rooms).toBeGreaterThan(sum.drives); expect(sum.through).toBeGreaterThan(sum.drives * 0.4); });
});
