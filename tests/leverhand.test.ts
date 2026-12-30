import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Holding } from '../src/hands/hand';
import { COMES, FORE, LeverHand, STAYS, UPPER, type Lever } from '../src/vehicle/cab/hand';
import { LEVER } from '../src/vehicle/cab/model';
import { ballOf, lever, type DeskPlan } from '../src/vehicle/old/desk';
import { DESK as SL79 } from '../src/vehicle/sl79/desk';
import { lidAt, SHUNT_DESK } from '../src/vehicle/sl79/rear';
import { DESK as SL95 } from '../src/vehicle/sl95/desk';
import { DESK as MX3000 } from '../src/vehicle/mx3000/desk';

const of = (p: DeskPlan): Lever => ({ hinge: lever(p), ...ballOf(p), stick: p.grip }), goes = (p: DeskPlan) => (p.grip ? 0.4 : p.throw ?? 1);
/** Each cab's controller, and how far it goes from full power to the far end of the brake. */
const ALL: [string, Lever, number][] = [['SL18', { hinge: LEVER, r: 0.0235, reach: 0.138 }, 1], ['SL79', of(SL79), goes(SL79)], ["SL79's rear", of(SHUNT_DESK), goes(SHUNT_DESK)], ['SL95', of(SL95), goes(SL95)], ['MX3000', of(MX3000), goes(MX3000)]];
const tram = (notch: number, v = 0, farebrems = false) => ({ notch, v, farebrems });
/** A hand that has got there. */
function holding(l: Lever): { hand: LeverHand; mesh: THREE.Mesh } {
  const hand = new LeverHand(l), mesh = hand.wear(new THREE.MeshStandardMaterial()) as THREE.Mesh;
  hand.step(0.1, tram(0), false); for (let i = 0; i < 20; i++) hand.step(0.05, tram(1), false);
  return { hand, mesh };
}

describe("the driver's hand on the controller", () => {
  it('comes when the player gives power or brakes, and the controller waits for it', () => {
    const hand = new LeverHand(ALL[0][1]), mesh = hand.wear(new THREE.MeshStandardMaterial());
    expect(hand.step(0.05, tram(-3), false)).toBe(true); hand.follow(0.4); expect(hand.held).toBe(0); expect(mesh.visible).toBe(false); // however it stood at first
    expect(hand.step(0.05, tram(-2), false)).toBe(false); hand.follow(0.4); expect(mesh.visible).toBe(true);
    let t = 0.05; while (!hand.step(0.01, tram(-2), false)) t += 0.01;
    expect(t).toBeLessThan(COMES + 0.02);
  });
  it('stays while the tram rolls, and goes a while after it has stopped', () => {
    const { hand } = holding(ALL[0][1]);
    for (let i = 0; i < 200; i++) hand.step(0.1, tram(1, 8), false);
    expect(hand.held).toBe(1);
    for (let t = 0; t < STAYS - 0.5; t += 0.1) hand.step(0.1, tram(1), false);
    expect(hand.held).toBe(1);
    for (let t = 0; t < 2; t += 0.1) hand.step(0.1, tram(1), false);
    expect(hand.held).toBe(0);
  });
  it('is off it while the autopilot drives, which moves it all the same', () => {
    const { hand } = holding(ALL[0][1]);
    for (let i = 0; i < 20; i++) expect(hand.step(0.1, tram(i % 5, 8), true)).toBe(true);
    expect(hand.held).toBe(0);
  });
  it('is gone when nobody sits there, and left out of the mirror', () => {
    const { hand, mesh } = holding(ALL[0][1]);
    hand.follow(0); hand.show(false); expect(mesh.visible).toBe(false); hand.show(true); expect(mesh.visible).toBe(true);
    hand.away(); expect(mesh.visible).toBe(false); hand.show(true); expect(mesh.visible).toBe(false);
  });
  it.each(ALL)('of the %s is closed round it wherever it stands, on an arm of one length', (_, l, far) => {
    const { hand, mesh } = holding(l), top = new THREE.Vector3(), p = new THREE.Vector3();
    for (const angle of [-0.7, -0.35, 0, 0.35, 0.7, 0.95].map((a) => a * far)) {
      hand.follow(angle); const { wrist, elbow, shoulder } = hand, at = mesh.geometry.attributes.position;
      expect(elbow.distanceTo(wrist)).toBeCloseTo(FORE, 5); expect(shoulder.distanceTo(elbow)).toBeCloseTo(UPPER, 5);
      top.set(0, l.stick ? l.reach * 0.72 : l.reach, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), angle).applyMatrix4(l.hinge);
      let near = Infinity; for (let i = 0; i < at.count; i++) near = Math.min(near, p.fromBufferAttribute(at, i).distanceTo(top));
      expect(near - l.r, `at ${angle.toFixed(2)}`).toBeGreaterThan(-0.006); expect(near - l.r, `at ${angle.toFixed(2)}`).toBeLessThan(0.004);
    }
  });
  it("keeps clear of the panel at the SL79's rear, where the controller is only a stub", () => {
    const l = of(SHUNT_DESK), { hand, mesh } = holding(l), { m, w, h } = SHUNT_DESK.faces.lever, back = m.clone().invert(), p = new THREE.Vector3();
    for (const angle of [-0.7, -0.35, 0, 0.35, 0.7, 0.95].map((a) => a * goes(SHUNT_DESK))) {
      hand.follow(angle); const at = mesh.geometry.attributes.position; let low = Infinity;
      for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(back); if (Math.abs(p.x) < w / 2 && Math.abs(p.y) < h / 2) low = Math.min(low, p.z); }
      expect(low, `at ${angle.toFixed(2)}`).toBeGreaterThan(0);
    }
  });
  it("keeps clear of the raised lid at the SL79's rear", () => {
    const { hand, mesh } = holding(of(SHUNT_DESK)), flap = SHUNT_DESK.shapes!.flap.m!.clone().multiply(lidAt(1).flap).invert(), p = new THREE.Vector3();
    for (const angle of [-0.7, -0.35, 0, 0.35, 0.7, 0.95].map((a) => a * goes(SHUNT_DESK))) {
      hand.follow(angle); const at = mesh.geometry.attributes.position, side = Math.sign(p.copy(hand.wrist).setX(-hand.wrist.x).applyMatrix4(flap).z); let near = Infinity;
      for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(flap); if (p.y > -0.162 && p.y < 0) near = Math.min(near, p.z * side); }
      expect(near, `at ${angle.toFixed(2)}`).toBeGreaterThan(0.003); // half as thick as the lid's front
    }
  });
  it('is a left hand, with its skin facing outwards', () => {
    const { mesh, hand } = holding(ALL[0][1]); hand.follow(0);
    const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal, i = g.index!, [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()); let good = 0, all = 0;
    for (let k = 0; k < i.count; k += 3) {
      a.fromBufferAttribute(p, i.getX(k)); b.fromBufferAttribute(p, i.getX(k + 1)).sub(a); c.fromBufferAttribute(p, i.getX(k + 2)).sub(a); b.cross(c); if (b.lengthSq() < 1e-16) continue;
      all++; if (b.dot(a.fromBufferAttribute(n, i.getX(k))) > 0) good++;
    }
    expect(good / all).toBeGreaterThan(0.97);
    expect(new Holding({ fingers: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], thumb: [[-0.04, 0, -0.05], [-0.06, 0, -0.07], [-0.07, 0, -0.09]] }).geometry.index!.count).toBe(i.count);
  });
});
