import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { nearby, sorted } from '../src/world/damage/cut';
import { allBack, away, FAR, keep, NEAR, putAway, slim, tend, there, wear } from '../src/world/shapes';

const shape = (n = 600): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry(), row = (k: number) => Float32Array.from({ length: n * k }, (_, i) => i % 97);
  g.setAttribute('position', new THREE.BufferAttribute(row(3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from({ length: n * 4 + 1 }, (_, i) => i % 100), 4, true));
  return g.setIndex(new THREE.BufferAttribute(Uint16Array.from({ length: n }, (_, i) => i), 1));
};
const numbers = (g: THREE.BufferGeometry) => [g.attributes.position, g.attributes.normal, g.index!].map((a) => [a.array.constructor.name, ...a.array]);
const back = async (g: THREE.BufferGeometry) => { for (let i = 0; i < 50 && !there(g); i++) await new Promise((r) => setTimeout(r, 2)); };

describe('shapes of places far away', () => {
  it('leave the graphics card and the page, and come back as they were', async () => {
    const g = shape(), was = numbers(g); let let_go = 0; g.addEventListener('dispose', () => { let_go++; });
    wear(g); putAway(g);
    expect(let_go).toBe(1); expect(away(g)).toBe(true); expect(g.attributes.position.array.length).toBe(0); expect(g.attributes.position.count).toBe(600); expect(g.boundingSphere!.radius).toBeGreaterThan(0);
    expect(there(g)).toBe(false); await back(g);
    expect(there(g)).toBe(true); expect(numbers(g)).toEqual(was);
  });
  it('stay while somebody else wears them, or shares some of their numbers', () => {
    const g = shape(); wear(g); wear(g); putAway(g); expect(away(g)).toBe(false); putAway(g); expect(away(g)).toBe(true);
    const a = shape(), b = shape(); b.setAttribute('position', a.attributes.position); wear(a); wear(b); putAway(a); expect(away(a)).toBe(false); expect(a.attributes.position.array.length).toBe(1800);
  });
  it('are packed in the page while they are seen some way off, and are there again before one comes near', async () => {
    const g = shape(), was = numbers(g); wear(g); tend(g, FAR + 1); expect(away(g)).toBe(false); // the card has not got it yet
    (g.attributes.position as THREE.BufferAttribute & { onUploadCallback(): void }).onUploadCallback();
    tend(g, NEAR + 1); expect(away(g)).toBe(false); tend(g, FAR + 1); expect(away(g)).toBe(true);
    tend(g, NEAR + 1); expect(away(g)).toBe(true); tend(g, NEAR - 1); await back(g); expect(numbers(g)).toEqual(was);
  });
  it('are met by nobody while they are packed, and as before once they are back', async () => {
    const g = new THREE.PlaneGeometry(10, 10, 60, 60), all = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1)), was = nearby(g.clone(), all); expect(was.length).toBeGreaterThan(50);
    wear(g); putAway(g); expect(nearby(g, all)).toEqual([]); sorted(g); await back(g); expect(nearby(g, all)).toEqual(was);
  });
  it('are all back before anything is drawn on graphics that were lost', async () => {
    const all = [shape(), shape(700)], was = all.map(numbers); for (const g of all) { wear(g); putAway(g); } expect(all.every(away)).toBe(true);
    await allBack(); expect(all.some(away)).toBe(false); expect(all.map(numbers)).toEqual(was);
  });
  it('have directions and colours in bytes that say the same', () => {
    const g = new THREE.SphereGeometry(3, 12, 8), n = g.attributes.normal.clone(), css = new THREE.Color('#7a4b2c'); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n.count * 3 }, (_, i) => css.toArray()[i % 3]), 3));
    slim(g, true); const { normal, color } = g.attributes;
    expect(normal.array).toBeInstanceOf(Int8Array); expect(color.array).toBeInstanceOf(Uint8Array); expect(normal.count).toBe(n.count);
    for (let i = 0; i < n.count; i++) { expect(Math.abs(normal.getX(i) - n.getX(i)) + Math.abs(normal.getY(i) - n.getY(i)) + Math.abs(normal.getZ(i) - n.getZ(i))).toBeLessThan(0.013); expect(Math.abs(color.getX(i) - css.r)).toBeLessThan(0.0021); expect(color.getW(i)).toBe(1); }
    const bright = new THREE.PlaneGeometry(); bright.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(5.5), 3)); slim(bright, true); expect(bright.attributes.color.array).toBeInstanceOf(Float32Array); // lighter than white, as snow on a roof
  });
  it('stay if they are needed wherever the player is', () => { const g = shape(); keep(g); wear(g); putAway(g); expect(away(g)).toBe(false); });
  it('and small ones only leave the card', () => { const g = shape(20); wear(g); putAway(g); expect(away(g)).toBe(false); });
});
