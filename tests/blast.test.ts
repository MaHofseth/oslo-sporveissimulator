import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Walls } from '../src/car/walls';
import { Damage, HURT, MOST } from '../src/world/damage';
import { MANY } from '../src/world/damage/bits';
import { strike } from '../src/world/struck';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), OUT = V(0, 0, 1);
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ roughness: 0.9 })); o.position.set(x, y, z); o.updateMatrixWorld(true); return o; };
const area = (g: THREE.BufferGeometry) => { let s = 0; const p = g.attributes.position, i = g.index!, t = new THREE.Triangle(); for (let k = 0; k < i.count; k += 3) { t.setFromAttributeAndIndices(p as THREE.BufferAttribute, i.getX(k), i.getX(k + 1), i.getX(k + 2)); s += t.getArea(); } return s; };
/** A house 40 m wide, 14 m high and 12 m deep, whose front stands at z = 0 and faces +z, on a street that lies in the same group. */
const street = (ground: (x: number, z: number) => number = () => 0) => { const town = new THREE.Group(), house = box(40, 14, 12, 0, 7, -6), road = box(80, 1, 40, 0, -0.5, 20), scene = new THREE.Scene(); town.add(house, road); scene.add(town); const damage = new Damage([town], ground); scene.add(damage.group); return { scene, town, house, road, damage }; };
const blast = (s: ReturnType<typeof street>, x: number, y: number, z = 0, out = OUT, r?: number) => { let broken: boolean | undefined; s.damage.blast(V(x, y, z), out, r, (b) => { broken = b; }); s.damage.settle(); return broken; };
/** How far a look from the street gets at a place on the front. */
const deep = (s: ReturnType<typeof street>, x: number, y: number) => strike(s.scene, V(x, y, 10), V(0, 0, -1), 60).at(-1)!.far - 10;

describe('an explosion on a house', () => {
  it('blows a ragged hole some 3 to 5 m wide into a room, and no two alike', () => {
    const sizes = Array.from({ length: 12 }, () => { const s = street(), whole = area(s.house.geometry); expect(blast(s, 0, 7)).toBe(true); expect(deep(s, 0, 7)).toBeGreaterThan(2); expect(deep(s, 6, 7)).toBeCloseTo(0, 3); return whole - area(s.house.geometry); });
    for (const a of sizes) { const wide = 2 * Math.sqrt(a / Math.PI); expect(wide).toBeGreaterThan(2.6); expect(wide).toBeLessThan(5); }
    expect(new Set(sizes.map((a) => a.toFixed(6))).size).toBe(12);
  });
  it('makes one larger opening of several beside each other, up to a limit', () => {
    const s = street(), whole = area(s.house.geometry); let was = 0;
    for (const x of [0, 1.8, -1.8]) { expect(blast(s, x, 7)).toBe(true); const now = whole - area(s.house.geometry); expect(now).toBeGreaterThan(was); was = now; }
    expect(s.damage.count).toBe(1); expect(deep(s, -1.8, 7)).toBeGreaterThan(2); expect(deep(s, 1.8, 7)).toBeGreaterThan(2);
    for (let i = 0; i < 30; i++) blast(s, -8 + (i % 9) * 2, 6 + (i % 3)); expect(s.damage.widest).toBeLessThanOrEqual(HURT.blasted + 1e-6);
  });
  it('takes in the small holes that shots had made there', () => {
    const s = street(); for (let i = 0; i < 4; i++) { s.damage.shot(strike(s.scene, V(0.4, 7, 10), V(0, 0, -1), 60)); s.damage.settle(); } expect(s.damage.count).toBe(1);
    blast(s, 0, 7); expect(s.damage.count).toBe(1); expect(s.damage.widest).toBeGreaterThan(1);
  });
  it('low down it never reaches the street, not where that rises along the wall either', () => {
    for (const slope of [0, 0.15]) { // the street that is drawn lies at 0, so the land is nowhere lower
      const s = street((x) => Math.max(0, x * slope)), was = s.road.geometry; for (let i = 0; i < 6; i++) blast(s, i * 1.2, 0.3 + i * 1.2 * slope); expect(s.road.geometry).toBe(was); expect(s.damage.count).toBeGreaterThan(0);
      for (let x = slope ? 0 : -3; x < 10; x += 0.5) expect(deep(s, x, x * slope + 0.12), `${slope} ${x}`).toBeLessThan(0.01); }
  });
  it('leaves posts, kerbs, low walls and platforms alone', () => {
    const s = street(), post = box(0.3, 6, 0.3, 0, 3, 6), edge = box(30, 1, 3, 0, 0.5, 9); s.town.add(post, edge); const was = [post.geometry, edge.geometry];
    expect(blast(s, 0, 3, 6.15)).toBe(false); expect(blast(s, 0, 0.6, 10.5)).toBe(false); expect([post.geometry, edge.geometry]).toEqual(was); expect(s.damage.count).toBe(0);
  });
  it('gives a thin wall no room behind it, and keeps rooms inside the house', () => {
    const s = street(), fence = box(12, 4, 0.2, 0, 2, 10); s.town.add(fence); expect(blast(s, 0, 2, 10.1)).toBe(true); expect(strike(s.scene, V(0, 2, 14), V(0, 0, -1), 60).at(-1)!.far).toBeCloseTo(14, 2); // through it to the house
    const t = street(); blast(t, 19.2, 7); blast(t, -19, 12.6); t.damage.bits.mesh.removeFromParent(); t.damage.dust.points.removeFromParent(); const all = new THREE.Box3().setFromObject(t.damage.group); expect(all.max.x).toBeLessThan(20.01); expect(all.min.x).toBeGreaterThan(-20.01); expect(all.max.y).toBeLessThan(14.01); expect(all.min.z).toBeGreaterThan(-12);
  });
  it('opens a roof, flat or steep', () => {
    const s = street(); expect(blast(s, 0, 14, -5, V(0, 1, 0))).toBe(true); expect(strike(s.scene, V(0, 30, -5), V(0, -1, 0), 60).at(-1)!.far).toBeGreaterThan(16.2);
  });
  it('locks nobody in and lets nobody through: the walls one bumps into stay as they are', () => {
    const s = street(), walls = new Walls(), g = s.house.geometry; walls.addShape(s.house, g.attributes.position.array, g.index!.array, s.house.matrixWorld.elements); const was = walls.clear(0, 5, 0, -5, 1.5); blast(s, 0, 1.5); expect(walls.clear(0, 5, 0, -5, 1.5)).toBe(was); expect(s.damage.inside(0, -2)).toBe(false);
  });
  it('has its caps, and all is whole again at a new drive', () => {
    const s = street(), whole = s.house.geometry; for (let i = 0; i < MOST + 8; i++) blast(s, -18 + (i * 7.3) % 36, 2 + (i * 3.1) % 10); expect(s.damage.count).toBeLessThanOrEqual(MOST); expect(s.damage.bits.count).toBeLessThanOrEqual(MANY.all); expect(s.damage.bits.moving).toBeLessThanOrEqual(MANY.moving);
    s.damage.blast(V(0, 7, 0), OUT); s.damage.clear(); s.damage.settle(); expect(s.house.geometry).toBe(whole); expect(s.damage.count).toBe(0); expect(s.damage.bits.count).toBe(0);
  });
  it('spreads its work: nothing is cut in the picture in which it goes off', () => {
    let ms = 0; const clock = vi.spyOn(performance, 'now').mockImplementation(() => ms++); // each step takes one, however busy the computer is
    try {
      const s = street(), was = s.house.geometry; s.damage.blast(V(0, 7, 0), OUT); expect(s.house.geometry).toBe(was); let n = 0; for (; s.house.geometry === was && n < 30; n++) s.damage.update(V(0, 2, 20), 1 / 60); expect(n).toBeGreaterThan(1); expect(n).toBeLessThan(12);
    } finally { clock.mockRestore(); }
  });
});
