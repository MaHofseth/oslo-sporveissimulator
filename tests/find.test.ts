import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { describe, expect, it } from 'vitest';
import { Walls } from '../src/car/walls';
import { Knock, What } from '../src/world/knock';
import { Finder, type Found } from '../src/world/knock/find';

const GREEN = '#4a7a2c', GREY = '#777777', BROWN = '#7a5230';
type Shape = THREE.BufferGeometry;
const painted = (g: Shape, color: string): Shape => { const c = new THREE.Color(color), n = g.attributes.position.count; return g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => c.toArray()[i % 3]), 3)); };
const box = (x: number, y: number, z: number, w: number, h: number, d: number, color = GREY): Shape => painted(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color);
const post = (x: number, y: number, z: number, r: number, h: number, color = GREY): Shape => painted(new THREE.CylinderGeometry(r, r, h, 8).translate(x, y + h / 2, z), color);
const crown = (x: number, y: number, z: number, r: number): Shape => painted(new THREE.SphereGeometry(r, 10, 8).translate(x, y, z), GREEN);
const tree = (x: number, z: number): Shape[] => [post(x, -0.2, z, 0.18, 3, BROWN), crown(x, 5, z, 2.4)];
const bench = (x: number, z: number): Shape[] => [box(x - 0.8, 0, z, 0.08, 0.45, 0.4), box(x + 0.8, 0, z, 0.08, 0.45, 0.4), box(x, 0.45, z, 1.9, 0.06, 0.45, BROWN), box(x, 0.5, z + 0.22, 1.9, 0.4, 0.05, BROWN)];
const mat = new THREE.MeshStandardMaterial({ vertexColors: true });
const drawn = (...shapes: Shape[]): THREE.Mesh => new THREE.Mesh(mergeGeometries(shapes)!, mat);
const PAVING = (): Shape => box(0, -0.3, 0, 90, 0.3, 90), HOUSE = (): Shape => box(20, 0, 0, 14, 12, 14);

/** An area drawn in these meshes, and what is found there. */
function area(meshes: THREE.Object3D[], ground: (x: number, z: number) => number | undefined = () => 0) {
  const place = new THREE.Group().add(...meshes), root = new THREE.Group().add(place), finder = new Finder([root], ground), read = (): Found[] => { finder.look(0, 0); while (finder.busy) finder.work(50); return [...finder.squares(0, 0, 100)].flatMap((s) => s.found); };
  return { place, finder, read };
}
const kinds = (list: Found[]): What[] => list.map((t) => t.what).sort((a, b) => a - b);

describe('what stands in a place modelled by hand', () => {
  it('is found in the mesh it is drawn in, whole and one by one', () => {
    const list = area([drawn(PAVING(), HOUSE(), ...tree(0, 0), ...tree(4, 0), ...bench(0, 9), post(-9, 0, 0, 0.07, 5), box(-9, 5, 0, 0.4, 0.5, 0.4), post(-9, 0, 9, 0.2, 0.9), post(-20, 0, 0, 0.1, 8))]).read();
    expect(kinds(list)).toEqual([What.tree, What.tree, What.mast, What.lamp, What.bench, What.bin]);
    const [a, b] = list.filter((t) => t.what === What.tree); expect(Math.abs(a.x - b.x)).toBeCloseTo(4, 1); expect(a.pieces).toHaveLength(2);
    const seat = list.find((t) => t.what === What.bench)!; expect(seat.pieces).toHaveLength(4); expect(2 * Math.hypot(seat.ex, seat.ez)).toBeCloseTo(1.9, 1);
  });
  it('is one thing though its parts are drawn in different meshes, or as copies', () => {
    const [trunk, top] = tree(0, 0), copies = new THREE.InstancedMesh(post(0, 0, 0, 0.06, 2.4), mat, 3); [0, 1, 2].forEach((i) => copies.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-10, 0, i * 5)));
    const list = area([drawn(trunk), drawn(top), copies]).read(); expect(kinds(list)).toEqual([What.tree, What.sign, What.sign, What.sign]); expect(list.find((t) => t.what === What.tree)!.pieces).toHaveLength(2);
  });
  it('is found once, also when several of its parts reach the ground', () => { const list = area([drawn(...[-0.6, 0, 0.6].map((x) => box(x, 0, 0, 0.58, 0.5, 0.5, BROWN)), box(0, 0, 0.3, 1.8, 0.9, 0.06, BROWN))]).read(); expect(list).toHaveLength(1); expect(list[0].pieces).toHaveLength(4); });
  it('gives in as a parasol with its table, too', () => { expect(kinds(area([drawn(post(0, 0, 0, 0.04, 2.6), box(0, 0.7, 0, 0.9, 0.04, 0.9), box(0, 0, 0, 0.8, 0.05, 0.8), painted(new THREE.ConeGeometry(1.4, 0.5, 8).translate(0, 2.6, 0), '#aa2222'))]).read())).toEqual([What.sign]); });
  it('holds if it is a part of a house, in whatever mesh that is drawn', () => {
    const pipe = post(12.95, 0, 3, 0.06, 9), porch = [box(12.4, 0, -3, 1.2, 1, 0.1), box(12.5, 0, 0, 0.9, 1.1, 0.7)];
    expect(area([drawn(HOUSE()), drawn(pipe, ...porch)]).read()).toEqual([]);
    expect(area([drawn(box(0, 0, 0, 6, 5, 6)), drawn(box(3.5, 0, 0, 0.95, 1, 0.1), post(3.05, 0, 2, 0.05, 4))]).read()).toEqual([]); // a small house does, too
    expect(area([drawn(box(0, 3, 0, 12, 0.3, 5), ...[-5, 0, 5].map((x) => post(x, 0, 2, 0.12, 3.02)))]).read()).toEqual([]); // and a roof on posts
  });
  it('holds if it is of stone, stands on something wide, or says so', () => {
    expect(area([drawn(box(0, 0, 0, 1.2, 1.5, 1.2), post(0, 1.5, 0, 0.3, 1.8))]).read()).toEqual([]); // a statue
    expect(area([drawn(box(0, 0, 0, 3, 1, 0.4))]).read()).toEqual([]); // a wall
    const stones = drawn(post(0, 0, 0, 0.2, 1)); stones.userData.holds = true; expect(area([stones]).read()).toEqual([]);
  });
  it('is a fence in pieces, but one over a drop holds', () => {
    const fence = (): Shape[] => Array.from({ length: 6 }, (_, i) => [box(i * 2, 0, 0, 0.06, 1.1, 0.06), box(i * 2 + 1, 0.9, 0, 1.96, 0.05, 0.04), box(i * 2 + 1, 0.4, 0, 1.96, 0.05, 0.04)]).flat().concat(box(12, 0, 0, 0.06, 1.1, 0.06));
    const list = area([drawn(...fence())]).read(); expect(list.length).toBeGreaterThan(1); for (const t of list) { expect(t.what).toBe(What.fence); expect(Math.hypot(t.ex, t.ez) * 2).toBeLessThan(3.7); }
    expect(area([drawn(...fence())], (_, z) => (z > 0.5 ? -4 : 0)).read()).toEqual([]);
  });
  it('is read a little at a time', () => { const a = area([drawn(PAVING(), HOUSE(), ...Array.from({ length: 60 }, (_, i) => tree((i % 10) * 6 - 30, Math.floor(i / 10) * 6 - 40)).flat())]); a.finder.look(0, 0); a.finder.work(0); expect(a.finder.busy).toBe(true); expect(a.read()).toHaveLength(60); });
});

describe('knocking it over', () => {
  const setup = () => {
    const mesh = drawn(PAVING(), HOUSE(), ...tree(0, 0), ...bench(0, 9)), copies = new THREE.InstancedMesh(post(0, 0, 0, 0.06, 2.4), mat, 2); copies.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-10, 0, 0)); copies.setMatrixAt(1, new THREE.Matrix4().makeTranslation(-10, 0, 5));
    const a = area([mesh, copies]), knock = new Knock({ squares: () => [], square: () => undefined, finder: a.finder }, () => 0), walls = new Walls(); knock.walls = () => walls; walls.add('area', 0, 0, 0, 0, 0, 0); const owner = {}; walls.add(owner, -1, 9, 1, 9, 0, 0.9); walls.add(owner, -1, 9.3, 1, 9.3, 0, 12); a.read(); return { ...a, mesh, copies, knock, walls };
  };
  /** In how many places the corners of the tree's crown are. */
  const crowns = ({ geometry: { attributes: { position: p } } }: THREE.Mesh): number => { const at = new Set<string>(); for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < 3 && p.getY(i) > 3.2) at.add([p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join()); return at.size; };
  const push = { x: 14, y: 0, z: 0 };
  it('takes it out of its mesh and lets it fly, and a new drive puts it back', () => {
    const { knock, mesh, copies } = setup(), was = Float32Array.from(mesh.geometry.attributes.position.array), stood = Float32Array.from(copies.instanceMatrix.array);
    expect(knock.knock({ x: 0, y: 0, z: 0 }, push)?.what).toBe(What.tree); expect(knock.knock({ x: -10, y: 0, z: 5 }, push)?.what).toBe(What.sign); expect(knock.moving).toBe(2); expect(knock.knock({ x: 0, y: 0, z: 0 }, push)).toBeUndefined();
    expect(crowns(mesh)).toBe(1); expect(copies.instanceMatrix.array[16]).toBe(0); expect(copies.instanceMatrix.array[0]).toBe(1);
    for (let s = 0; s < 13; s += 1 / 30) knock.update(new THREE.Vector3(0, 2, 0), 1 / 30, () => []); expect(knock.moving).toBe(0); /* by chance one in ten rolls for more than 6 s; by then all lie (END in flight.ts) */ for (const f of knock.flights) { expect(f.p.x).toBeGreaterThan(1 - 10); expect(f.p.y).toBeGreaterThan(-0.2); }
    knock.clear(); expect(crowns(mesh)).toBeGreaterThan(20); expect(mesh.geometry.attributes.position.array).toEqual(was); expect(copies.instanceMatrix.array).toEqual(stood); expect(knock.count).toBe(0);
  });
  it('stays away from a mesh that is filled anew with the copies that are near', () => {
    const { knock, copies } = setup(), at = (z: number) => new THREE.Matrix4().makeTranslation(-10, 0, z); expect(knock.knock({ x: -10, y: 0, z: 5 }, push)?.what).toBe(What.sign);
    copies.setMatrixAt(0, at(5)); copies.setMatrixAt(1, at(0)); copies.instanceMatrix.needsUpdate = true; knock.update(new THREE.Vector3(0, 2, 0), 1 / 30, () => []);
    expect(copies.instanceMatrix.array[0]).toBe(0); expect(copies.instanceMatrix.array[16]).toBe(1); knock.clear(); expect(copies.instanceMatrix.array[0]).toBe(1); expect(copies.instanceMatrix.array[16]).toBe(1);
  });
  it('opens the low walls round it, but not those of a house', () => {
    const { knock, walls } = setup(); expect(walls.touch(0, 8.8, 0.4, 0.4, 1)).toBeDefined(); expect(knock.knock({ x: 0, y: 0, z: 9 }, push)?.what).toBe(What.bench);
    expect(walls.touch(0, 8.8, 0.4, 0.4, 1)).toBeUndefined(); expect(walls.touch(0, 9.1, 0.4, 0.4, 1)).toBeDefined(); knock.clear(); expect(walls.touch(0, 8.8, 0.4, 0.4, 1)).toBeDefined();
  });
  it('is read ahead round the player, so that it gives in at once, and otherwise only when somebody asks', () => {
    const { finder } = area([drawn(...tree(0, 0))]), knock = new Knock({ squares: () => [], square: () => undefined, finder }, () => 0), eye = new THREE.Vector3(0, 2, 0), ahead = (x: number): void => { for (let i = 0; i < 50; i++) knock.ahead(x, 5); }, known = (): number => [...finder.squares(0, 0, 100)].length;
    for (let i = 0; i < 5; i++) knock.update(eye, 1 / 60, () => []); expect(known()).toBe(0);
    ahead(0); expect(knock.knock({ x: 0, y: 0, z: 0 }, push)?.what).toBe(What.tree); knock.clear();
    ahead(900); expect(known()).toBe(0); ahead(0); expect(knock.knock({ x: 0, y: 0, z: 0 }, push)?.what).toBe(What.tree);
    ahead(900); knock.clear(); ahead(0); expect(knock.knock({ x: 0, y: 0, z: 0 }, push)?.what).toBe(What.tree); // it lay there when the player went away
  });
  it('it stays down when its place is drawn anew', () => {
    const { knock, mesh, read } = setup(); knock.knock({ x: 0, y: 0, z: 0 }, push); mesh.geometry = drawn(PAVING(), HOUSE(), ...tree(0, 0), ...bench(0, 9)).geometry; read();
    for (let i = 0; i < 12; i++) knock.update(new THREE.Vector3(0, 2, 0), 1 / 30, () => []); expect(knock.count).toBe(1); expect([...knock.around(0, 0, 1)]).toEqual([]); expect(crowns(mesh)).toBe(1);
  });
});
