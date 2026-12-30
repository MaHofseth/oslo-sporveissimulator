import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RoomMirror } from '../src/vehicle/roommirror';
import { ROOM as ROOM95 } from '../src/vehicle/sl95/cab';
import { DESK as DESK95 } from '../src/vehicle/sl95/desk';
import { floorAt, SL95 } from '../src/vehicle/sl95/plan';
import { DESK as DESK79 } from '../src/vehicle/sl79/desk';
import { ROOM as ROOM79 } from '../src/vehicle/sl79/mirror';
import { FLOOR, SL79 } from '../src/vehicle/sl79/plan';
import { at } from '../src/vehicle/mesh';
import { within } from '../src/vehicle/old/shell';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Somebody with their eyes at `from` in the cab's frame who looks at `to`. */
const eyes = (from: THREE.Vector3, to: THREE.Vector3) => { const c = new THREE.PerspectiveCamera(50, 1.6, 0.05, 100); c.position.copy(from); c.lookAt(to); c.updateMatrixWorld(); return c; };
const SEATED = V(0, 2.2, 0);
const TRAMS = [
  { name: 'SL95', ROOM: ROOM95, DESK: DESK95, plan: SL95, floorAt }, { name: 'SL79', ROOM: ROOM79, DESK: DESK79, plan: SL79, floorAt: () => FLOOR },
];

describe.each(TRAMS)('the mirror inside the $name', ({ ROOM, DESK, plan, floorAt }) => {
  const mirror = (bulge = ROOM.bulge, m = ROOM.m) => { const r = new RoomMirror({ ...ROOM, m, bulge }); r.glass.updateMatrixWorld(true); return r; };
  /** Where on the glass a place is seen, in metres from its middle. Its picture is flipped there. */
  const on = (r: RoomMirror, p: THREE.Vector3) => { const q = p.clone().project(r.camera); return { x: (-q.x * ROOM.w) / 2, y: (q.y * ROOM.h) / 2, z: q.z }; };
  const MIDDLE = V(0, 0, 0).applyMatrix4(ROOM.m), [EX, ED] = plan.eye;
  /** A place in the tram, metres to the right and back from the nose, in the cab's frame. */
  const place = (x: number, y: number, d: number) => V(x - EX, y, d - ED);

  it('shows a place where a flat mirror would, from the seat and from elsewhere', () => {
    for (const m of [ROOM.m, at(3, 4, 5, 0.1, 1.9)]) for (const e of [V(0, 2.2, 0), V(0.5, 2.4, 0.3), V(0.9, 2.1, 1.6)]) {
      const r = mirror(0, m), n = V(0, 0, 1).transformDirection(m), back = new THREE.Matrix4().copy(ROOM.m).invert(), eye = e.clone().applyMatrix4(back).applyMatrix4(m);
      expect(r.look(eyes(eye, V(0, 0, 0).applyMatrix4(m)))).toBe(true);
      for (const [x, y] of [[0, 0], [0.17, 0.08], [-0.17, 0.05], [0.1, -0.085]]) {
        const g = V(x, y, 0).applyMatrix4(m), way = g.clone().sub(eye).normalize().reflect(n), p = on(r, g.addScaledVector(way, 4));
        expect(p.x).toBeCloseTo(x, 5); expect(p.y).toBeCloseTo(y, 5); expect(Math.abs(p.z)).toBeLessThan(1);
      }
    }
  });
  it('is turned so that the driver sees the way in and those who sit and stand behind', () => {
    const r = mirror(); expect(r.look(eyes(SEATED, MIDDLE))).toBe(true);
    const sees = (p: THREE.Vector3) => { const q = on(r, p); return Math.abs(q.x) < ROOM.w / 2 && Math.abs(q.y) < ROOM.h / 2 && Math.abs(q.z) < 1; };
    for (const d of [4, 5, 6, 8]) expect(sees(place(0, floorAt(d) + 1.4, d)), `somebody in the aisle at ${d} m`).toBe(true);
    const heads = plan.seats.filter((s) => s.section === 0).map((s) => { const d = s.z + plan.sections[0].centre; return place(s.x, floorAt(d) + 1.2, d); });
    expect(heads.filter(sees).length).toBeGreaterThanOrEqual(6);
  });
  it('shows more in glass that bulges', () => {
    const [flat, round] = [mirror(0), mirror()], p = place(0.5, 2, 6); for (const r of [flat, round]) r.look(eyes(SEATED, MIDDLE));
    const mid = (r: RoomMirror) => on(r, place(0, 2, 6)).x; expect(Math.abs(on(round, p).x - mid(round))).toBeLessThan(Math.abs(on(flat, p).x - mid(flat)) * 0.9);
  });
  it('is not drawn for those who look elsewhere, or at its back', () => {
    const r = mirror(), n = V(0, 0, 1).transformDirection(ROOM.m);
    expect(r.look(eyes(SEATED, V(-1, 1.5, -1)))).toBe(false); expect(r.look(eyes(SEATED, V(0, 2, 3)))).toBe(false);
    expect(r.look(eyes(MIDDLE.clone().addScaledVector(n, -0.5), MIDDLE))).toBe(false);
  });
  it('hangs free under the ceiling, behind the windscreen, and over the heads of those who get on', () => {
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [0, -0.045]) {
      const p = V(x * (ROOM.w / 2 + 0.012), y * (ROOM.h / 2 + 0.012), z).applyMatrix4(ROOM.m);
      expect(p.y).toBeLessThan(DESK.ceiling - 0.02); expect(p.y).toBeGreaterThan(SEATED.y + 0.2);
      const s = Array.from({ length: 41 }, (_, i) => within(DESK, (i - 20) * 0.04, p.y, 0)).reduce((a, b) => (Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a));
      expect(p.z - s.z, 'from the windscreen').toBeGreaterThan(0.05);
    }
  });
});
