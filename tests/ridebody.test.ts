import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { follows, Part, shows } from '../src/body/veil';
import { Grip } from '../src/ride/grip';
import { FRAMES, seat, sit, turned } from '../src/ride/model';
import { EYES } from '../src/ride/view';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const KINDS = ['bike', 'scooter'] as const;
type Kind = (typeof KINDS)[number];
/** The body in the frame of what is ridden, with everything about the ride that changes it. */
function rides(make: Kind, { steer = 0, crank = 0, still = 0, busy = 0, braking = false } = {}) {
  const g = new Grip(), s = sit(seat(), { make, steer, crank, still, hard: 0, own: true });
  for (let i = 0; i < 20; i++) g.update(0.05, make, s, steer, busy, braking);
  const own = g.own[make], [body] = own.group.children as THREE.Mesh[], eyes = V(0, EYES[make].y, EYES[make].z);
  const of = (m: THREE.Mesh) => { const { position, part, turns } = m.geometry.attributes; return Array.from({ length: position.count }, (_, i) => ({ p: V().fromBufferAttribute(position, i), part: part.getX(i), turns: turns?.getX(i) ?? 0 })); };
  return { own, body, eyes, feet: s.feet, trunk: of(body), arms: own.arms.map(of) };
}

describe.each(KINDS)('the own body on the %s', (make) => {
  it('has neither neck, collar nor the top of a shoulder in sight, wherever the head turns', () => {
    const { eyes, trunk, arms } = rides(make), all = [...trunk, ...arms.flat()], top = Math.max(...trunk.map((c) => c.p.y));
    for (const { p } of all) expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
    expect(top).toBeLessThan(eyes.y - 0.1);
    const camera = new THREE.PerspectiveCamera(100, 2.4, 0.05, 10), high = all.filter(({ p, part }) => p.z > eyes.z - 0.3 && p.y > eyes.y - 0.3 && (part < 0.5 || part > 1.3)), q = V(); let met = 0;
    expect(high.length).toBeGreaterThan(50);
    for (let yaw = -3.1; yaw < 3.2; yaw += 0.2) for (let pitch = -1.55; pitch < 0.7; pitch += 0.15) {
      camera.position.copy(eyes); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld();
      for (const c of high) { const { part } = c, p = follows(c.p.clone(), c.turns, eyes, yaw); q.copy(p).project(camera); if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || Math.abs(q.z) > 1) continue; met++; if (shows(part, p.distanceTo(eyes), yaw, pitch)) throw new Error(`${yaw.toFixed(1)} ${pitch.toFixed(2)}: ${p.toArray().map((v) => v.toFixed(2))} at ${p.distanceTo(eyes).toFixed(3)}, part ${part.toFixed(2)}`); }
    }
    expect(met).toBeGreaterThan(0);
  });
  it('has whole forearms where the head is turned, which fade from the elbow up', () => {
    const { eyes, arms } = rides(make);
    for (const arm of arms) for (const [yaw, pitch] of [[0.8, -0.8], [1.5, -0.6], [-1.5, -0.6], [0, -1.3]]) {
      const drawn = (from: number, to: number) => arm.filter((c) => c.part < 0.5 && c.part / 0.24 >= from && c.part / 0.24 < to).map((c) => shows(c.part, c.p.distanceTo(eyes), yaw, pitch));
      expect(Math.min(...drawn(0, 0.7))).toBeGreaterThan(0.95); expect(Math.max(...drawn(1.36, 3))).toBe(0);
    }
  });
  it('draws the waist and the legs before the chest that fades in front of them', () => {
    const { geometry: g } = rides(make).body, i = g.index!, chest = Array.from({ length: i.count / 3 }, (_, t) => [0, 1, 2].some((k) => g.attributes.part.getX(i.getX(t * 3 + k)) < Part.Lap));
    expect(chest.indexOf(true)).toBeGreaterThan(500); expect(chest.lastIndexOf(false)).toBeLessThan(chest.indexOf(true));
  });
  it('holds the bar however it is turned, and lets go of it with the right hand', () => {
    const { grip } = FRAMES[make], m = new THREE.Matrix4();
    for (const steer of [-0.6, -0.3, 0, 0.3, 0.6]) {
      turned(make, steer, m);
      rides(make, { steer }).arms.forEach((arm, right) => {
        const to = V(right ? grip[0] : -grip[0], grip[1], grip[2]).applyMatrix4(m), hand = arm.filter((c) => c.part === Part.Lap);
        expect(hand.length).toBeGreaterThan(50); expect(Math.min(...hand.map((c) => c.p.distanceTo(to))), `${steer} ${right}`).toBeLessThan(0.035);
        const mid = hand.reduce((s, c) => s.add(c.p), V()).divideScalar(hand.length); expect(mid.distanceTo(to), `${steer} ${right}`).toBeLessThan(0.12);
      });
    }
    expect(rides(make, { busy: 1 }).own.arms.map((a) => a.visible)).toEqual([true, false]);
  });
  it('brakes with a finger and nothing else', () => {
    const a = rides(make).arms[1], b = rides(make, { braking: true }).arms[1], far = a.map((c, i) => c.p.distanceTo(b[i].p));
    expect(Math.max(...far)).toBeGreaterThan(0.01); expect(Math.max(...far)).toBeLessThan(0.12);
    expect(Math.max(...far.filter((_, i) => a[i].part < 0.5))).toBeLessThan(0.001);
  });
  it('has its shoes where the ride has them, all the way round, and its cloth outwards', () => {
    for (const still of [0, 1]) for (let crank = 0; crank < 6.28; crank += 0.52) {
      const { trunk, feet, body } = rides(make, { crank, still });
      for (const i of [0, 1]) {
        const y = feet[i * 2], z = feet[i * 2 + 1], x = i ? 0.11 : -0.11, shoe = trunk.filter(({ p }) => p.x * x > 0 && Math.abs(p.z - z) < 0.2 && p.y < y + 0.06);
        expect(shoe.length, `${crank} ${i}`).toBeGreaterThan(10);
        const low = Math.min(...shoe.map((c) => c.p.y)), zs = shoe.map((c) => c.p.z);
        expect(Math.abs(low - y), `${crank} ${i}`).toBeLessThan(0.02); expect(Math.abs((Math.min(...zs) + Math.max(...zs)) / 2 - z), `${crank} ${i}`).toBeLessThan(0.05);
      }
      expect(body.renderOrder).toBeLessThan(0);
    }
  });
});
