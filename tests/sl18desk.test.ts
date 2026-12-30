import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BOARD_SIDE, CONTROLS, FACES, PIVOT, RING, SCREENS, type Name } from '../src/vehicle/cab/layout';
import { CUSHION, HAND } from '../src/vehicle/cab/model';
import { EYE, K, REACH, skin } from '../src/vehicle/sl18';

/** A module as the box it is built in: its face, and 9 cm of housing behind it. */
const box = (n: Name) => { const f = FACES[n]; return { m: f.m, half: new THREE.Vector3(f.w / 2, f.h / 2, 0.045) }; };
const corners = ({ m, half }: ReturnType<typeof box>): THREE.Vector3[] => [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => new THREE.Vector3(x * half.x, y * half.y, z * half.z - 0.045).applyMatrix4(m))));
const axes = (m: THREE.Matrix4): THREE.Vector3[] => [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(m, i));
/** The widest gap between two boxes along any axis that can part them: below 0 they run into each other. */
function gap(a: ReturnType<typeof box>, b: ReturnType<typeof box>): number {
  const A = axes(a.m), B = axes(b.m), pa = corners(a), pb = corners(b);
  return Math.max(...[...A, ...B, ...A.flatMap((u) => B.map((v) => u.clone().cross(v)))].filter((v) => v.lengthSq() > 1e-6).map((v) => {
    v.normalize(); const da = pa.map((p) => p.dot(v)), db = pb.map((p) => p.dot(v));
    return Math.max(Math.min(...da) - Math.max(...db), Math.min(...db) - Math.max(...da));
  }));
}

/** Whether a place is inside a closed line. */
const within = (line: THREE.Vector2[], p: THREE.Vector2): boolean => line.reduce((inside, a, i) => { const b = line[(i + 1) % line.length]; return a.y > p.y !== b.y > p.y && p.x < a.x + ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) ? !inside : inside; }, false);

describe("the SL18's desk", () => {
  it('has its radio by the side window, clear of the left module and of the desk', () => {
    const radio = box('radio');
    for (const n of ['left', 'centre', 'right', 'desk'] as Name[]) expect(gap(radio, box(n)), n).toBeGreaterThan(0.03);
    const at = new THREE.Vector3().setFromMatrixPosition(FACES.radio.m), left = new THREE.Vector3().setFromMatrixPosition(FACES.left.m);
    expect(at.x).toBeLessThan(left.x - 0.1); expect(at.z).toBeGreaterThan(left.z + 0.2);
  });
  it('has every module inside the walls and the windows of the cab', () => {
    // The skin of the cab from above at a height, as in cab/model.ts: a closed line from one side round the nose to the other.
    const round = Array.from({ length: 81 }, (_, i) => -REACH.at(-1)! + (2 * REACH.at(-1)! * i) / 80);
    for (const n of Object.keys(FACES) as Name[]) for (const c of corners(box(n))) {
      const wall = round.map((s) => { const v = skin(s || 1e-6, c.y); return [v.x, (v.z - EYE) * K]; }).filter(([x]) => x * c.x > 0);
      const beside = wall.reduce((m, w) => (Math.abs(w[1] - c.z) < Math.abs(m[1] - c.z) ? w : m)), ahead = Math.min(...wall.map(([, d]) => d));
      expect(Math.abs(beside[0]) - Math.abs(c.x), `${n} at the side`).toBeGreaterThan(n === 'radio' ? 0.05 : 0.01); expect(c.z, `${n} in front`).toBeGreaterThan(ahead + 0.05);
    }
  });
  it('has the other modules clear of each other', () => {
    expect(gap(box('left'), box('centre'))).toBeGreaterThan(0); expect(gap(box('centre'), box('right'))).toBeGreaterThan(0);
  });
  it('has a side console no wider than its cushion and its controller need, clear of the seat', () => {
    const { w, m } = FACES.desk, x = m.elements[12];
    expect(w).toBeLessThan(0.36); expect(BOARD_SIDE).toBeLessThan(-0.23); // the seat begins there
    expect(PIVOT.x - 0.07).toBeGreaterThan(x - w / 2); expect(PIVOT.x + 0.06).toBeLessThan(BOARD_SIDE);
  });
  it('has the cushion and the rest for the hand on the console, clear of each other, of the controller and of the knobs', () => {
    const f = FACES.desk, x0 = PIVOT.x - f.m.elements[12], y0 = f.m.elements[14] - PIVOT.z, edge = new THREE.Shape(f.outline.map(([u, v]) => new THREE.Vector2((u - 0.5) * f.w, (0.5 - v) * f.h))).getPoints();
    const [cushion, hand] = [CUSHION, HAND].map((s) => s.getSpacedPoints(120).map((p) => new THREE.Vector2(p.x + x0, p.y + y0))), away = (a: THREE.Vector2[], b: THREE.Vector2[]) => Math.min(...a.map((p) => Math.min(...b.map((q) => p.distanceTo(q)))));
    for (const p of [...cushion, ...hand]) expect(within(edge, p), `${p.x} ${p.y}`).toBe(true);
    expect(away(cushion, hand)).toBeGreaterThan(0.015);
    for (const k of CONTROLS.filter((c) => c.face === 'desk')) expect(away([new THREE.Vector2((k.u - 0.5) * f.w, (0.5 - k.v) * f.h)], [...cushion, ...hand]), k.id).toBeGreaterThan(RING + 0.01);
    for (const p of hand) expect(Math.abs(p.x - x0) > 0.025 || Math.abs(p.y - y0) > 0.052, 'the slot of the controller').toBe(true);
  });
  it('shows the whole screen of the radio on its face', () => { expect(SCREENS.tetra.w).toBeLessThan(FACES.radio.w - 0.04); expect(SCREENS.tetra.h).toBeLessThan(FACES.radio.h - 0.04); });
});
