import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Aboard } from '../src/car/aboard';
import { DOTS } from '../src/shade/cabin';
import { Made } from '../src/shade/cabin';
import { Cosy } from '../src/vehicle/old/saloon';
import { CUSHION, opens } from '../src/vehicle/plan';
import { SL79_FIRST_INSIDE, SL79_INSIDE } from '../src/vehicle/sl79/inside';
import { build, buildFirst } from '../src/vehicle/sl79/model';
import { CEILING, DOORS, FLOOR, HALF, HINGE, LENGTH, SECTIONS, SL79, STEP, WALL } from '../src/vehicle/sl79/plan';
import { benches, heather, hood, wallAt, WAY } from '../src/vehicle/sl79/room';

interface Spot { x: number; y: number; back: number; fine: boolean }
/** Points all over the shapes inside, its door leaves left out: x, height over the rail, metres back from the nose. */
function points(m = build(), inside = SL79_INSIDE): Spot[] {
  const out: Spot[] = [], v = [0, 1, 2].map(() => new THREE.Vector3());
  const add = (g: THREE.BufferGeometry, i: number, fine: boolean) => {
    const a = g.attributes.position;
    for (let t = 0; t < a.count; t += 3) {
      v.forEach((p, k) => p.fromBufferAttribute(a, t + k));
      const n = Math.max(1, Math.ceil(Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])) / 0.08));
      for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) { const r = n - p - q, at = (k: 'x' | 'y' | 'z') => (v[0][k] * p + v[1][k] * q + v[2][k] * r) / n; out.push({ x: at('x'), y: at('y'), back: at('z') + SECTIONS[i].centre, fine }); }
    }
  };
  m.parts.forEach((p, i) => add(p.lit, i, false));
  const cars = SECTIONS.map(() => new THREE.Group()); new Cosy(inside, cars, m.parts);
  cars.forEach((c, i) => c.children.forEach((o) => { if (o.visible) add((o as THREE.Mesh).geometry, i, true); }));
  return out.filter((p) => p.back > WALL.back - 0.01 && p.back < LENGTH - 0.45);
}

describe('the inside of the SL79', () => {
  beforeAll(() => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  for (const [name, make, inside] of [['now', build, SL79_INSIDE], ['when new', buildFirst, SL79_FIRST_INSIDE]] as const) it(`has nothing where one walks and nothing in the doorways, ${name}`, () => {
    const aboard = new Aboard(SL79), wrong = new Set<string>(), seen = new Set<string>();
    // As for the other trams: of the 20 cm everybody keeps to what they walk round, 11 have nothing in them.
    const free = (x: number, back: number) => aboard.free(x, back) || Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4).some((a) => aboard.free(x + 0.11 * Math.cos(a), back + 0.11 * Math.sin(a)));
    for (const p of points(make(), inside)) {
      const up = p.y - SL79.floor(p.x, p.back), key = `${p.x.toFixed(2)} ${p.back.toFixed(2)}`, steps = DOORS.find((d) => opens(d, p.x) && p.x > 0.6 && Math.abs(p.back - d.d) < d.leaf + 0.12);
      // The steps are treads, and the floor of the plan a slope along them.
      if (up > (steps ? 0.3 : 0.03) && up < 1.64 && !seen.has(key)) { seen.add(key); if (free(p.x, p.back)) wrong.add(`in the way: ${key} at ${up.toFixed(2)}`); }
      if (steps && up > 0.3 && up < 1.84 && Math.abs(p.back - steps.d) < steps.leaf - 0.01) wrong.add(`in a doorway: ${key} at ${up.toFixed(2)}`);
      if (p.fine && (Math.abs(p.x) > HALF - 0.001 || p.y < STEP - 0.05 || p.y > CEILING + 0.01)) wrong.add(`outside: ${key} at ${p.y.toFixed(2)}`);
    }
    expect([...wrong].filter((_, k) => k % Math.ceil(wrong.size / 24) === 0), `${wrong.size}`).toEqual([]);
  });

  it('has a cushion under everybody who sits there, no higher and no lower than they sit', () => {
    const all = points().filter((p) => p.y - FLOOR > 0.3 && p.y - FLOOR < 0.6);
    for (const s of SL79.seats) if (!s.tip) {
      const back = SECTIONS[s.section].centre + s.z, high = Math.max(...all.filter((p) => Math.abs(p.x - s.x) < 0.1 && Math.abs(p.back - back) < 0.1).map((p) => p.y - FLOOR));
      expect(high, `${s.x} ${back}`).toBeGreaterThan(CUSHION - 0.025); expect(high, `${s.x} ${back}`).toBeLessThan(CUSHION + 0.035);
    }
    expect([0, 1].map((i) => benches(i).length)).toEqual([4 + 4 + 2 + 4, 2 + 4 + 10 + 3]);
  });

  it('leaves room for the leaves of its doors under the boxes over them, which hide the top of the doors', () => {
    for (const { d, leaf } of DOORS) {
      const reach = leaf < 0.5 ? leaf * (1 - 2 * 0.147) : (leaf / 2) * (1 - 2 * 0.147) + 0.02, face = hood(wallAt(d)); // as far in as the fold comes (door.ts)
      for (const [x, y] of face.slice(0, 3)) expect(y > 2.84 || x < wallAt(d) + 0.04 - Math.min(reach, 0.27), `${d}: ${x} ${y}`).toBe(true);
      expect(Math.min(...face.map(([, y]) => y))).toBeLessThan(2.7); expect(Math.min(...face.map(([, y]) => y)) - FLOOR).toBeGreaterThan(1.7);
    }
  });

  it('is open through the joint for whoever walks there, and closed beside it', () => {
    const { parts } = build(), ray = new THREE.Raycaster(), mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), all = new THREE.Group();
    parts.forEach(({ lit }, i) => { const m = new THREE.Mesh(lit, mat); m.position.z = SECTIONS[i].centre; all.add(m); }); all.updateMatrixWorld(true);
    const hits = (x: number, y: number) => { ray.set(new THREE.Vector3(x, y, WAY.d[0] - 0.02), new THREE.Vector3(0, 0, 1)); ray.far = WAY.d[1] - WAY.d[0] + 0.04; return ray.intersectObject(all).length; };
    for (let y = FLOOR + 0.05; y < FLOOR + 1.78; y += 0.1) for (let x = -0.4; x < 0.41; x += 0.1) expect(hits(x, y), `${x.toFixed(1)} ${y.toFixed(2)}`).toBe(0);
    for (let y = FLOOR + 0.5; y < 2.8; y += 0.1) for (const x of [-1.1, -0.9, 0.9, 1.1]) expect(hits(x, y), `${x} ${y.toFixed(2)}`).toBeGreaterThan(0);
    const aboard = new Aboard(SL79); for (let d = 9; d < 13; d += 0.05) expect(aboard.free(0, d), `${d}`).toBe(true); expect(aboard.free(0.85, HINGE)).toBe(false);
  });

  it('has nothing in the room but its lamps that shines by itself', () => {
    const bad: string[] = [], v = new THREE.Vector3(); let lamps = 0;
    build().parts.forEach(({ lit }, i) => {
      const { position: p, uv, color: c } = lit.attributes;
      for (let k = 0; k < p.count; k += 3) {
        v.set(0, 0, 0); for (let q = 0; q < 3; q++) v.add(new THREE.Vector3().fromBufferAttribute(p, k + q)); v.divideScalar(3); const back = v.z + SECTIONS[i].centre;
        if (back < WALL.back || back > LENGTH - 0.4 || Math.floor(uv.getX(k) / 16) !== Made.Shining) continue;
        if (Math.min(c.getX(k), c.getY(k), c.getZ(k)) < 0.93) bad.push(`${i}: ${v.x.toFixed(2)} ${v.y.toFixed(2)} ${back.toFixed(2)}`); else if (v.y > CEILING - 0.1) lamps++;
      }
    });
    expect(bad.slice(0, 8), `${bad.length}`).toEqual([]); expect(lamps).toBeGreaterThan(20);
  });

  it('has cloth and floor whose picture is even over all and has none of the threads of the other trams', () => {
    const data = heather(), n = DOTS * DOTS, sum = [0, 0]; let other = 0;
    for (let i = 0; i < n; i++) { sum[0] += data[i * 4]; sum[1] += data[i * 4 + 1]; if (data[i * 4 + 2] || data[i * 4 + 3] !== 255) other++; }
    for (const s of sum) expect(Math.abs(s / n - 127)).toBeLessThan(6); expect(other).toBe(0);
  });

  it('costs little more to draw than the plain one it took the place of', () => {
    const lit = build().parts.reduce((n, p) => n + p.lit.attributes.position.count / 3, 0);
    expect(lit).toBeLessThan(16122 * 1.35);
  });
});
