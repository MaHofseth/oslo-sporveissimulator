import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Afoot, type Walks } from '../src/body/afoot';
import { Whole } from '../src/body/whole';
import { Climb } from '../src/car/climb';
import { Block, Tops, type Holder, type Lie } from '../src/car/tops';
import { Walker } from '../src/car/walker';
import { around, gather, Holders, Known } from '../src/world/near';

vi.mock('../src/world/areas/undergrounds/plans', async (real) => ({ ...await real<object>(), deep: () => true }));
const HOME = { x: 0, y: 0, z: 0 }, none = () => false, nobody = () => undefined, stuff = (more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial(more);
const scene = (...of: THREE.Object3D[]) => { const s = new THREE.Scene(); s.add(...of); s.updateMatrixWorld(true); return s; };
const crate = (high = 1.5, material: THREE.Material = stuff(), z = -1.6) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, high, 2), material); m.position.set(0, high / 2, z); return m; };
const top = (s: THREE.Scene, x = 0, z = -1.6) => { const t = new Tops((at) => around(s, at, none, nobody)); t.near(HOME); return t.top(x, z, 9)?.y; };

describe('what is drawn round somebody', () => {
  it('has a top where it is seen from above, also when it is mirrored or one of many', () => {
    expect(top(scene(crate()))).toBeCloseTo(1.5); const mirror = crate(); mirror.scale.x = -1; expect(top(scene(mirror))).toBeCloseTo(1.5);
    const many = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stuff(), 3); for (let i = 0; i < 3; i++) many.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i * 1.5, 0.5 + i * 0.2, -1.6));
    expect([0, 1.5].map((x) => top(scene(many), x))).toEqual([expect.closeTo(1), expect.closeTo(1.2)]);
  });
  it('leaves out what is hidden, flesh or far away', () => {
    const hidden = crate(); hidden.visible = false; const flesh = crate(); flesh.userData.flesh = true; for (const m of [hidden, flesh, crate(1.5, stuff(), -30)]) expect(top(scene(m))).toBeUndefined();
  });
  it('has a railing that is painted on a pane, which nobody climbs through, but no marks on the ground', () => {
    const paint = stuff({ transparent: true, map: new THREE.Texture(), side: THREE.DoubleSide }), rail = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), paint), mark = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), paint); rail.position.set(0, 1.9, -0.65); mark.position.y = 0.3;
    const s = scene(crate(1.4), rail, mark), t = new Tops((at) => around(s, at, none, nobody)); t.near(HOME); expect(t.clearWay({ x: 0, y: 1.9, z: 0 }, { x: 0, y: 1.9, z: -1 })).toBe(false); expect(t.top(0, 0.5, 1)).toBeUndefined();
    const w = new Walker({ height: () => 0, touch: () => undefined }); w.tops = t; w.place(0, 0, 0, 0); w.jump(); let through = false; for (let i = 0; i < 90; i++) { w.step(1 / 60, { ahead: 1, side: 0, run: false }); through ||= !!w.climbing && w.z < -0.65 && w.y + 1.65 < 2.8; } expect(through).toBe(false);
  });
  it('goes along with what it belongs to, which is known again', () => {
    const all = new Holders(), car = {}, lie: Lie = { x: 0, y: 0, z: -1.6, yaw: 0.3, pitch: 0 }, h = (): Holder => all.of(car, 0, () => ({ ...lie })); expect(h()).toBe(h()); expect(all.of(car, 1, () => lie)).not.toBe(h());
    const [piece] = around(scene(crate()), HOME, none, h), b = new Block(piece.holder, piece.p), was = Array.from(b.w); lie.x += 2; b.move(0.1); b.w.forEach((n, i) => expect(n).toBeCloseTo(was[i] + (i % 3 ? 0 : 2), 5));
  });
});

describe('what is found out while one walks', () => {
  const learnt = (s: THREE.Scene) => { const k = new Known(s, () => none); let n = 0; while (!k.near(HOME) && n++ < 9999) k.learn(HOME, 0); return { k, n }; };
  it('is the same as what one finds by looking for it, a little at a time', () => {
    const far = crate(2, stuff(), -80), many = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stuff(), 3); for (let i = 0; i < 3; i++) many.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i * 1.5, 0.5, 1));
    const big = new THREE.Mesh(new THREE.PlaneGeometry(9, 9, 200, 200).rotateX(-Math.PI / 2), stuff()), s = scene(crate(), far, many, big), { k, n } = learnt(s), list = k.near(HOME)!; expect(n).toBeGreaterThan(9); // 80,000 triangles are not one piece of work
    expect(list).not.toContain(far); expect(list).toHaveLength(3); const sum = (known?: THREE.Mesh[]) => around(s, HOME, none, nobody, known).flatMap(({ p }) => Array.from(p)).sort((a, b) => a - b); expect(sum(list)).toEqual(sum());
  });
  it('is fetched before they jump, so that the jump itself fetches nothing, also from something that drives meanwhile', () => {
    const m = crate(), s = scene(m, crate(1, stuff(), 1.8)), lie: Lie = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, holder: Holder = { lies: () => lie }, whose = (o: THREE.Object3D) => (o === m ? holder : undefined); let whole = 0, pictures = 0;
    const t = new Tops((at) => { whole++; return around(s, at, none, whose); }, (at) => gather(s, at, none, whose, [m, ...s.children.filter((o) => o !== m)] as THREE.Mesh[])); const at = { ...HOME };
    for (; !t.top(0, 1.8, 9) && pictures < 99; pictures++) { lie.z -= 0.1; m.position.z -= 0.1; s.updateMatrixWorld(true); t.ahead(at, 0); } expect(pictures).toBeGreaterThan(1); t.step(0.016); t.near(at); expect(whole).toBe(0);
    expect(t.top(0, m.position.z, 9)!.y).toBeCloseTo(1.5); expect(t.top(0, m.position.z + 1.05, 9)).toBeUndefined(); t.near({ x: 5, y: 0, z: 0 }); expect(whole).toBe(1);
  });
  it('leaves out what has been hidden or taken away since, and holds only near there', () => {
    const a = crate(), b = crate(1, stuff(), 3), group = new THREE.Group(), s = scene(group, b); group.add(a); s.updateMatrixWorld(true); const { k } = learnt(s); expect(k.near(HOME)).toHaveLength(2);
    group.visible = false; expect(k.near(HOME)).toEqual([b]); s.remove(b); expect(k.near(HOME)).toEqual([]); expect(k.near({ x: 40, y: 0, z: 0 })).toBeUndefined();
  });
});

describe('the body on the way up', () => {
  const NEAR = 0.6, up = (HIGH = 1.9) => { const s = scene(crate(HIGH, stuff(), -NEAR - 1)), w = new Walker({ height: () => 0, touch: () => undefined }); w.tops = new Tops((at) => around(s, at, none, nobody)); w.place(0, 0, 0, 0); w.jump(); w.step(1 / 60, { ahead: 1, side: 0, run: false }); return w.climbing!; };
  const walks = (climbing?: Climb): Walks => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: -1.2, walked: 0, speed: 0, pace: { x: 0, z: 0 }, under: () => 0, climbing });
  it.each([0.75, 0.9, 1.1, 1.3, 1.9, 2.4])('has the wrists at an edge %s m up while they hold it, on either side, and no arm out of joint', (HIGH) => {
    const k = up(HIGH), b = new Afoot(), v = new THREE.Vector3(); let held = 0; expect(k).toBeDefined();
    for (let t = 0; t <= k.seconds; t += 0.02) {
      k.t = t; b.update(0.02, walks(k), 1.65); const { hands } = k.pose(t); held += hands.filter((h) => h.holds > 0.99).length;
      const [l, r] = b.reach.map(({ wrist }) => v.copy(wrist).applyMatrix4(b.group.matrixWorld).clone()); expect(l.x).toBeLessThan(r.x);
      for (const [i, w] of [l, r].entries()) if (hands[i].holds > 0.99) { expect(Math.abs(w.y - HIGH), `${t}`).toBeLessThan(0.1); expect(Math.abs(w.z + NEAR), `${t}`).toBeLessThan(0.1); }
      for (const o of b.group.children) (o as THREE.Mesh).geometry.attributes.position.array.forEach((n) => { if (!Number.isFinite(n)) throw new Error(`${t}`); });
    }
    expect(held).toBeGreaterThan(5);
  });
  it('is drawn as before once it stands on top', () => {
    const k = up(), was = new Afoot(), b = new Afoot(), shape = (a: Afoot) => a.group.children.map((o) => Array.from((o as THREE.Mesh).geometry.attributes.position.array)); was.update(0.02, walks(), 1.65);
    b.update(0.02, walks(), 1.65); k.t = 0.4; b.update(0.02, walks(k), 1.65); b.update(0.02, walks(), 1.65); const [one, two] = [shape(was), shape(b)]; expect(b.group.rotation.x).toBe(0);
    two.forEach((p, i) => expect(Math.max(...p.map((n, j) => Math.abs(n - one[i][j]))), `${i}`).toBeLessThan(0.002));
  });
  it('is made for the cameras outside only once somebody looks, with the head over the shoulders', () => {
    const b = new Afoot(), o = new Whole(b); expect(o.group.children).toHaveLength(0); b.update(0.02, walks(), 1.65); const it = () => o.group.children[0]; // which is made a step at a time, as in drivers.test.ts
    for (let i = 0; i < 400 && !it()?.visible; i++) { const t = performance.now(); while (performance.now() - t < 5.2); o.update(0.02); } expect(it().visible).toBe(true); const box = new THREE.Box3().setFromObject(o.group);
    expect(box.max.y).toBeGreaterThan(1.6); expect(box.max.y).toBeLessThan(2); expect(box.min.y).toBeGreaterThan(-0.05); expect(box.min.y).toBeLessThan(0.05);
  });
});
