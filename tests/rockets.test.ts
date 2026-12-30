import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Damage } from '../src/world/damage';
import { BANG, MOST, Rockets, type Host, type Hull } from '../src/world/rockets';
import { Flight, ROCKET, type Hit, type Sky } from '../src/world/rockets/flight';
import { NOSE, rocket, TAIL } from '../src/world/rockets/model';
import { Scorch, MOST as BLACK } from '../src/world/rockets/scorch';
import { Smoke, MOST as PUFFS } from '../src/world/rockets/smoke';
import { foliage, paintTrees, treeShapes } from '../src/world/materials';
import { strike, type Crown } from '../src/world/struck';
import { MOST as HOLES, regrow, tear, torn } from '../src/world/torn';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const sky = (o: Partial<Sky> = {}): Sky => ({ town: () => undefined, movers: () => undefined, ground: () => undefined, ...o });
const wall = (z: number): Sky['town'] => (from, dir, far) => { const d = (z - from.z) / dir.z; return d >= 0 && d <= far ? { what: 'town', at: from.clone().addScaledVector(dir, d), out: V(0, 0, 1), far: d } : undefined; };

describe('the way of a rocket', () => {
  it('flies some 70 m in a second, drops a little, and goes off by itself in the end', () => {
    const f = new Flight(V(0, 50, 0), V(0, 0, -1), sky()); for (let i = 0; i < 60; i++) expect(f.step(1 / 60)).toBeUndefined();
    expect(-f.at.z).toBeCloseTo(ROCKET.fast, 1); expect(50 - f.at.y).toBeCloseTo(ROCKET.drop / 2, 1);
    let end: Hit | undefined; for (let i = 0; i < 400 && !end; i++) end = f.step(1 / 60); expect(end?.what).toBe('air'); expect(f.age).toBeCloseTo(ROCKET.life, 1);
  });
  it('meets a wall at the wall, however long a picture takes and wherever the wall is', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 20, 0.1]) for (const z of [-0.5, -7, -23.9, -24.1, -26, -48, -131]) {
      const f = new Flight(V(0, 50, 0), V(0, 0, -1), sky({ town: wall(z) })); let end: Hit | undefined; for (let i = 0; i < 800 && !end; i++) end = f.step(dt);
      expect(end?.what, `${dt} ${z}`).toBe('town'); expect(end!.at.z).toBeCloseTo(z, 3); expect(f.gone).toBeCloseTo(-z, 0);
    }
  });
  it('looks through the town once for a stretch, not in every picture', () => {
    let looks = 0; const f = new Flight(V(0, 50, 0), V(0, 0, -1), sky({ town: () => { looks++; return undefined; } })); for (let i = 0; i < 60; i++) f.step(1 / 60); expect(looks).toBeLessThanOrEqual(5);
  });
  it('takes what is nearest, a tram before the wall behind it, and the ground where nothing is drawn', () => {
    const tram: Sky['movers'] = (from, dir, far) => { const h = wall(-20)(from, dir, far); return h && { ...h, what: 'tram' }; }, run = (s: Sky, dir = V(0, 0, -1)) => { const f = new Flight(V(0, 2, 0), dir, s); let end: Hit | undefined; for (let i = 0; i < 400 && !end; i++) end = f.step(1 / 60); return end!; };
    expect(run(sky({ town: wall(-22), movers: tram })).what).toBe('tram'); expect(run(sky({ town: wall(-18), movers: tram })).what).toBe('town');
    const low = run(sky({ ground: () => 0 }), V(0, -0.2, -1).normalize()); expect(low.what).toBe('ground'); expect(low.at.y).toBe(0);
  });
});

/** A house whose front stands at z = -20, on a street with a track in front of it at z = -6, and a wall below a street that lies 6 m up, at x = 100. */
const scenery = (hulls: Hull[] = [], tough = Infinity) => {
  const scene = new THREE.Scene(), town = new THREE.Group(), box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ roughness: 0.9 })); o.position.set(x, y, z); town.add(o); return o; };
  const house = box(40, 14, 12, 0, 7, -26), road = box(300, 1, 60, 0, -0.5, 0), bank = box(40, 6, 12, 100, 3, -26); scene.add(town); town.updateMatrixWorld(true);
  const height = (x: number, z: number) => (x > 80 && z < -20 ? 6 : 0), damage = new Damage([town], height), bangs: number[] = [], thrown: THREE.Vector3[] = [], blows: { hull: THREE.Object3D; way: THREE.Vector3 }[] = [], panes: THREE.Object3D[] = [], marks: unknown[] = []; scene.add(damage.group);
  const traffic = { bang: () => {}, drivers: { meets: () => ({ far: Infinity }), blast: (p: THREE.Vector3) => { thrown.push(p); } } } as unknown as ConstructorParameters<typeof Rockets>[1];
  const rockets: Rockets = new Rockets({ scene, height, rails: (_x, z) => (Math.abs(z + 6) < 4 ? Math.abs(z + 6) : Infinity), look: (from, dir, far) => strike(town, from, dir, far), hulls: () => hulls, ground: height, shatter: (hull) => { panes.push(hull); return 0; }, strike: (hull, _at, way) => blows.push({ hull, way }) >= tough, bang: (_at, hard) => { bangs.push(hard); } }, traffic, damage, { add: (m) => { marks.push(m); } });
  const fire = (from: THREE.Vector3, to: THREE.Vector3, within?: THREE.Object3D) => rockets.fire(from, to.clone().sub(from).normalize(), from.clone().add(V(0.2, -0.1, -0.7)), from.clone().add(V(0.2, -0.1, 0.4)), within);
  const run = (seconds = 6) => { for (let t = 0; t < seconds; t += 1 / 60) { rockets.step(1 / 60, 1); damage.settle(); } };
  return { scene, house, road, bank, damage, rockets, bangs, thrown, blows, panes, marks, fire, run, copy: (o: THREE.Mesh) => Array.from(o.geometry.getAttribute('position').array) };
};

describe('where a rocket goes off', () => {
  it('has a hole blown in a house, where it was aimed at', () => {
    const s = scenery(); expect(s.fire(V(0, 1.7, 0), V(3, 7, -20))).toBe(true); s.run(); expect(s.bangs).toEqual([1]); expect(s.rockets.count).toBe(0); expect(s.damage.count).toBe(1);
    expect(strike(s.scene, V(3, 7, 0), V(0, 0, -1), 60).at(-1)!.far).toBeGreaterThan(21.5); expect(strike(s.scene, V(-6, 7, 0), V(0, 0, -1), 60).at(-1)!.far).toBeCloseTo(20, 3);
  });
  it('leaves streets, tracks and the wall below a street as they are, but black', () => {
    const s = scenery(), road = s.copy(s.road), bank = s.copy(s.bank);
    for (const [from, to] of [[V(0, 1.7, 0), V(0, 0, -6)], [V(0, 1.7, 0), V(5, 0, -12)], [V(100, 1.7, 0), V(100, 3, -20)]]) { s.fire(from, to); s.run(); }
    expect(s.bangs).toEqual([1, 1, 1]); expect(s.damage.count).toBe(0); expect(s.copy(s.road)).toEqual(road); expect(s.copy(s.bank)).toEqual(bank); expect(s.rockets.scorch.count).toBe(3);
  });
  it('only shakes and blackens right in front of one\'s own feet', () => {
    const s = scenery(); s.fire(V(0, 1.7, -19), V(0, 1.7, -20)); s.run(); expect(s.bangs[0]).toBeLessThan(1); expect(s.damage.count).toBe(0); expect(s.thrown).toEqual([]);
    s.fire(V(0, 1.7, 0), V(0, 0, -0.3)); s.run(); expect(s.damage.count).toBe(0); expect(s.thrown).toEqual([]); expect(BANG.face).toBeGreaterThan(1.7);
  });
  it('presses in and blackens a tram that it hits, breaks its windows, and takes the cars beside it along', () => {
    const group = new THREE.Group(), side = new THREE.Mesh(new THREE.BoxGeometry(20, 3, 2.4), new THREE.MeshStandardMaterial({ metalness: 0.3 })); side.position.set(0, 1.9, -6); group.add(side); group.updateMatrixWorld(true);
    const hull = { group, body: [{ x: 0, y: 0, z: -6 }] }, s = scenery([hull]), was = s.copy(s.house); s.fire(V(0, 1.8, 4), V(0, 1.8, -6)); s.run();
    expect(s.blows.length).toBe(1); expect(s.blows[0].hull).toBe(group); expect(s.blows[0].way.z).toBeCloseTo(-1, 3); expect(s.panes).toContain(group); expect(s.marks.length).toBeGreaterThan(2); expect(s.thrown.length).toBe(1); expect(s.copy(s.house)).toEqual(was);
    // One too many: it is gone, and there is nothing left to blacken.
    const t = scenery([hull], 1); t.fire(V(0, 1.8, 4), V(0, 1.8, -6)); t.run(); expect(t.blows.length).toBe(1); expect(t.marks.length).toBe(0); expect(t.panes.length).toBe(0); expect(t.thrown.length).toBe(1);
    // Beside it, only the windows go.
    const u = scenery([hull]); u.fire(V(0, 5, -3.5), V(0, 0, -3.5)); u.run(); expect(u.blows.length).toBe(0); expect(u.panes).toContain(group);
  });
  it('breaks the windows of a tram a few at a time, until there are no more', () => {
    const group = new THREE.Group(), side = new THREE.Mesh(new THREE.BoxGeometry(20, 3, 2.4), new THREE.MeshStandardMaterial()); side.position.set(0, 1.9, -6); group.add(side); group.updateMatrixWorld(true);
    const s = scenery([{ group, body: [{ x: 0, y: 0, z: -6 }] }]), done: number[] = []; let left = 14; (s.rockets as unknown as { host: Host }).host.shatter = (_hull, _at, _r, most = Infinity) => { const n = Math.min(left, most); left -= n; done.push(n); return n; };
    s.fire(V(0, 1.8, 4), V(0, 1.8, -6)); s.run(); expect(left).toBe(0); expect(Math.max(...done)).toBeLessThan(5); expect(done.length).toBeLessThan(10);
  });
  it('leaves the cab through the window, and goes off at what is solid', () => {
    const cab = new THREE.Group(), pane = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 0.02), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.2 })), front = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 0.1), new THREE.MeshStandardMaterial()), back = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 0.1), new THREE.MeshStandardMaterial());
    pane.position.set(0, 2.4, -1); front.position.set(0, 0.6, -1); back.position.set(0, 0.6, -1.6); cab.add(pane, front, back); const s = scenery([{ group: cab, body: [{ x: 0, y: 0, z: 0 }] }]); s.scene.add(cab); cab.updateMatrixWorld(true);
    s.fire(V(0, 2.2, 0), V(0, 5, -20), cab); s.run(); expect(s.damage.count).toBe(1); s.fire(V(0, 2.2, 0), V(0, 0.8, -1), cab); s.run(); expect(s.damage.count).toBe(1); expect(s.bangs[1]).toBeLessThan(1);
  });
});

describe('trees', () => {
  /** Two of them in one mesh, 20 and 26 m ahead: high crowns on trunks. */
  const wood = (weather: 'clear' | 'snow' = 'clear') => {
    const shapes = treeShapes(); paintTrees(shapes, weather); const mesh = new THREE.InstancedMesh(shapes.leaf, foliage(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), 2); mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -20)); mesh.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 0, -26)); mesh.updateMatrixWorld(true); return mesh;
  };
  it('lets what is shot through the leaves, but not through a trunk, also under snow', () => {
    for (const w of ['clear', 'snow'] as const) {
      const mesh = wood(w), through: Crown[] = []; expect(strike(mesh, V(0, 5.4, 0), V(0, 0, -1), 60, undefined, (c) => through.push(c))).toEqual([]); expect(new Set(through.map((c) => c.copy))).toEqual(new Set([0, 1]));
      for (const c of through) { const z = c.copy ? 26 : 20; expect(c.far).toBeGreaterThan(z - 2.5); expect(c.far).toBeLessThan(z); expect(c.end).toBeGreaterThan(z + 1); }
      const trunk = strike(mesh, V(0, 1.5, 0), V(0, 0, -1), 60); expect(trunk).toHaveLength(1); expect(trunk[0].last).toBe(true); expect(trunk[0].far).toBeCloseTo(20, 0);
    }
  });
  const forest = () => {
    regrow(); const mesh = wood(), bangs: THREE.Vector3[] = [], fell: THREE.Vector3[] = [], damage = { blast: () => { throw new Error('a tree is no wall'); }, facets: () => new Float32Array() }, traffic = { bang: () => {}, drivers: { meets: () => ({ far: Infinity }), blast: () => {} } } as unknown as ConstructorParameters<typeof Rockets>[1];
    const rockets = new Rockets({ scene: new THREE.Scene(), height: () => 0, rails: () => Infinity, look: (from, dir, far, leaves) => strike(mesh, from, dir, far, undefined, leaves), hulls: () => [], ground: () => 0, shatter: () => 0, strike: () => false, bang: (at) => { bangs.push(at.clone()); }, fell: (at) => { fell.push(at.clone()); } }, traffic, damage, { add: () => {} });
    const fire = (from: THREE.Vector3, dir: THREE.Vector3, seconds: number) => { rockets.fire(from, dir, from, from); for (let t = 0; t < seconds; t += 1 / 60) rockets.step(1 / 60, 1); }; return { rockets, bangs, fell, fire };
  };
  it('has a rocket fly through crowns, with a hole in each when it gets there and no sooner', () => {
    const s = forest(); s.fire(V(0, 5.6, 0), V(0, 0, -1), 0.2); expect(torn.uTorn.value).toBe(0); for (let i = 0; i < 20; i++) s.rockets.step(1 / 60, 1);
    expect(torn.uTorn.value).toBe(2); expect(s.bangs).toEqual([]); expect(s.rockets.count).toBe(1); const [a, b] = [torn.uTornA.value[0], torn.uTornB.value[0]]; expect(a.z).toBeGreaterThan(-20); expect(b.z).toBeLessThan(-21); expect(a.w).toBe(BANG.leaves); expect(a.y).toBeCloseTo(5.5, 0);
    s.rockets.clear(); expect(torn.uTorn.value).toBe(0);
  });
  it('has it go off at a trunk, which takes the tree down', () => {
    const s = forest(); s.fire(V(0, 1.6, 0), V(0, 0, -1), 1); expect(s.bangs).toHaveLength(1); expect(s.bangs[0].z).toBeCloseTo(-19.8, 0); expect(s.fell).toEqual(s.bangs); expect(torn.uTorn.value).toBe(1); s.rockets.clear();
  });
  it('keeps the last holes, so many at most', () => { regrow(); for (let i = 0; i < HOLES + 3; i++) tear(V(i, 0, 0), V(i, 0, 1), 1); expect(torn.uTorn.value).toBe(HOLES); expect(torn.uTornA.value.map((v) => v.x)).toContain(HOLES + 2); expect(torn.uTornA.value.map((v) => v.x)).not.toContain(0); regrow(); });
});

describe('how it looks', () => {
  it('is a rocket with its nose ahead, whose outside is outside', () => {
    const g = rocket(), p = g.getAttribute('position'), n = g.getAttribute('normal'), at = (i: number) => g.index?.getX(i) ?? i, [a, b, c, N] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)]; let round = 0;
    for (let i = 0; i < (g.index?.count ?? p.count); i += 3) {
      a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)); c.fromBufferAttribute(p, at(i + 2)); N.fromBufferAttribute(n, at(i)); const face = b.clone().sub(a).cross(c.clone().sub(a)); if (face.length() < 1e-9) continue; round++; expect(face.dot(N)).toBeGreaterThan(0);
    }
    g.computeBoundingBox(); expect(round).toBeGreaterThan(200); expect(g.boundingBox!.min.z).toBeCloseTo(-NOSE, 3); expect(g.boundingBox!.max.z).toBeCloseTo(TAIL, 3);
  });
});

describe('how much there is of it', () => {
  it('has only so many rockets, puffs of smoke and black places at once', () => {
    const s = scenery(); let n = 0; for (let i = 0; i < 12; i++) if (s.fire(V(0, 1.7, 0), V(0, 60, -20))) n++; expect(n).toBe(MOST); expect(s.rockets.count).toBe(MOST);
    const smoke = new Smoke(); for (let i = 0; i < PUFFS * 3; i++) smoke.add({ x: 0, y: 0, z: 0, life: 5, from: 1, to: 1, much: 1, tint: new THREE.Color() }); smoke.step(0.01, 1); expect(smoke.count).toBeLessThanOrEqual(PUFFS);
    const black = new Scorch(), facet = new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1]); for (let i = 0; i < BLACK * 3; i++) black.add(V(0, 0, 0), V(0, 1, 0), 2, facet); expect(black.count).toBeLessThanOrEqual(BLACK);
  });
  it('is all gone, and all whole, at a new drive', () => {
    const s = scenery(), whole = s.copy(s.house); s.fire(V(0, 1.7, 0), V(3, 7, -20)); s.run(); s.fire(V(0, 1.7, 0), V(0, 0, -9)); s.run(1); s.fire(V(0, 1.7, 0), V(0, 60, -20)); s.run(0.1);
    expect(s.copy(s.house)).not.toEqual(whole); s.rockets.clear(); s.damage.clear(); expect(s.copy(s.house)).toEqual(whole); expect([s.rockets.count, s.rockets.smoke.count, s.rockets.scorch.count, s.damage.count]).toEqual([0, 0, 0, 0]);
  });
});
