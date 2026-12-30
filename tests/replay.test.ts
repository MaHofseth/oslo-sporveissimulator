import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { approach, CORNER, Course, FROM, FRONT, GAP, kmh, LAY, STILL, WALL } from '../src/replay/storgata';
import type { NetworkData } from '../src/map';
import * as THREE from 'three';
import { Walls } from '../src/car/walls';
import { atShop, CALM, place, VIEWS } from '../src/replay/show';
import { SL18 } from '../src/vehicle/plan';
import { Damage } from '../src/world/damage';

const net = JSON.parse(readFileSync('public/map/network.json', 'utf8')) as NetworkData;
const J = [0, ...SL18.pivots, SL18.length], inside = (p: { x: number; z: number }) => -((p.x - CORNER.x) * FRONT.nx + (p.z - CORNER.z) * FRONT.nz), along = (p: { x: number; z: number }) => (p.x - CORNER.x) * FRONT.ux + (p.z - CORNER.z) * FRONT.uz;

describe('the replay of the tram in Storgata', () => {
  const c = new Course(approach(net)!), at = (t: number, back: number) => c.pose(t, back, () => 0);
  it('has the speeds of the recorder, and is at the wall when that says so', () => {
    expect(kmh(34.2)).toBeCloseTo(26.6); expect(kmh(38)).toBeCloseTo(37); expect(kmh(42.6)).toBe(0);
    expect(inside(at(WALL, 0))).toBeCloseTo(0, 0); expect(inside(at(WALL - 0.3, 0))).toBeLessThan(-1.5);
  });
  it('ends as it was measured afterwards: the nose some 6 m inside, the rear still at the rails', () => {
    J.forEach((d, i) => { const p = at(STILL, d); expect(Math.hypot(p.x - CORNER.x - LAY[i][0], p.z - CORNER.z - LAY[i][1]), `joint ${i}`).toBeLessThan(0.9); });
    expect(inside(at(STILL, 0))).toBeGreaterThan(5); expect(inside(at(STILL, 0))).toBeLessThan(7); expect(inside(at(STILL, J[1]))).toBeLessThan(0);
  });
  it('goes in through the opening', () => { for (let t = WALL; t <= STILL; t += 0.05) for (let d = 0; d < SL18.length; d += 0.25) { const p = at(t, d); if (Math.abs(inside(p)) < 0.15) expect(Math.abs(along(p) - GAP.along), `${t} ${d}`).toBeLessThan(GAP.half - 0.9); } });
  it('keeps every section as long as it is, and never jumps', () => {
    for (let t = FROM; t < STILL; t += 0.05) for (let i = 0; i + 1 < J.length; i++) {
      const a = at(t, J[i]), b = at(t, J[i + 1]), n = at(t + 0.05, J[i]); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(J[i + 1] - J[i], 1); expect(Math.hypot(a.x - n.x, a.z - n.z), `${t} ${i}`).toBeLessThan(0.85);
    }
  });
  it('shows all of it once, from start to end, and the calm one from a single place at an even pace', () => {
    for (const views of [VIEWS, CALM]) { expect(views[0].from).toBe(FROM); views.forEach((v, i) => { expect(v.to).toBeGreaterThan(v.from); if (i) expect(v.from).toBe(views[i - 1].to); }); expect(views.at(-1)!.to).toBeGreaterThan(STILL + 2); expect(views.reduce((t, v) => t + (v.to - v.from) / v.pace, 0)).toBeLessThan(20); }
    expect(CALM).toHaveLength(1);
  });
  it('is for that shop only', () => {
    const at = (along: number, out: number) => atShop(...place(along, out)); expect(at(GAP.along, 0)).toBe(true); expect(at(12, 0.4)).toBe(true); expect(at(-8, 0)).toBe(false); expect(at(30, 0)).toBe(false); expect(at(5, 9)).toBe(false);
  });
  it('breaks a wall of its own, and leaves what the player has broken as it was', () => {
    const g = new THREE.PlaneGeometry(40, 12, 20, 6), wall = new THREE.Mesh(g, new THREE.MeshStandardMaterial()), town = new THREE.Group(); town.add(wall); wall.position.y = 6; const scene = new THREE.Scene(); scene.add(town); scene.updateMatrixWorld(true);
    const mine = new Damage([town], () => 0); scene.add(mine.group); mine.knock({ x: 6, y: 1.5, z: 0, nx: 0, nz: 1 }, 30); mine.settle(); const holed = wall.geometry; expect(holed).not.toBe(g);
    const back = mine.aside(); expect(wall.geometry).toBe(g); expect(mine.group.visible).toBe(false);
    const show = new Damage([town], () => 0); expect(show.open({ x: 0, y: 0, z: 0, nx: 0, nz: 1 }, 8.6, 0, -1, new Walls(), 0.37, GAP)).toBe(true); show.settle(); expect(show.inside(0, -5)).toBe(true); expect(wall.geometry).not.toBe(g);
    show.clear(); expect(wall.geometry).toBe(g); back(); expect(wall.geometry).toBe(holed); expect(mine.group.visible).toBe(true); mine.clear(); expect(wall.geometry).toBe(g);
  });
});
