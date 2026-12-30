import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Aboard } from '../src/car/aboard';
import { KINDS } from '../src/vehicle/kinds';
import { Cosy } from '../src/vehicle/old/saloon';
import { CUSHION, opens } from '../src/vehicle/plan';
import { SL95_INSIDE } from '../src/vehicle/sl95/inside';
import { build } from '../src/vehicle/sl95/model';
import { GANGWAY, HALF, LENGTH, PLINTH, ROOF, SECTIONS, SL95, STEPS } from '../src/vehicle/sl95/plan';
import { Made } from '../src/shade/cabin';

interface Spot { x: number; y: number; back: number; fine: boolean }
/** Points all over the shapes inside, its door leaves left out: x, height over the rail, metres back from the nose. */
function points(): Spot[] {
  const out: Spot[] = [], v = [0, 1, 2].map(() => new THREE.Vector3()), m = build(), spun = new THREE.Matrix4().makeRotationY(Math.PI);
  const add = (g: THREE.BufferGeometry, on: THREE.Matrix4, i: number, fine: boolean) => {
    const a = g.attributes.position;
    for (let t = 0; t < a.count; t += 3) {
      v.forEach((p, k) => p.fromBufferAttribute(a, t + k).applyMatrix4(on));
      const n = Math.max(1, Math.ceil(Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])) / 0.08));
      for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) { const r = n - p - q, at = (k: 'x' | 'y' | 'z') => (v[0][k] * p + v[1][k] * q + v[2][k] * r) / n; out.push({ x: at('x'), y: at('y'), back: at('z') + SECTIONS[i].centre, fine }); }
    }
  };
  m.parts.forEach((p, i) => add(p.lit, p.turned ? spun : new THREE.Matrix4(), i, false));
  const cars = SECTIONS.map(() => new THREE.Group()); new Cosy(SL95_INSIDE, cars, m.parts);
  cars.forEach((c, i) => c.children.forEach((o) => { o.updateMatrix(); add((o as THREE.Mesh).geometry, o.matrix, i, true); }));
  return out.filter((p) => p.back > 2.56 && p.back < LENGTH - 2.56);
}

describe('the inside of the SL95', () => {
  beforeAll(() => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('has its seats as on the photographs: 24 in each section, two and two, alike on both sides and from both ends', () => {
    expect([0, 1, 2].map((i) => SL95.seats.filter((s) => s.section === i).length)).toEqual([24, 24, 24]);
    // Right behind each cab is a row that looks at its wall, with room for the knees, and back to back with it the next.
    for (const x of [-0.97, -0.51, 0.51, 0.97]) { const rows = SL95.seats.filter((s) => s.section === 0 && s.x === x).map((s) => [SECTIONS[0].centre + s.z, s.facing]).sort((a, b) => a[0] - b[0]); expect(rows[0][1]).toBe(-1); expect(rows[1][1]).toBe(1); expect(rows[0][0] - 2.5).toBeGreaterThan(0.6); expect(rows[0][0] - 2.5).toBeLessThan(0.9); expect(rows[1][0] - rows[0][0]).toBeLessThan(0.6); }
    const key = (x: number, back: number, f: number) => `${x.toFixed(2)} ${back.toFixed(2)} ${f}`, at = SL95.seats.map((s) => [s.x, SECTIONS[s.section].centre + s.z, s.facing] as const), all = new Set(at.map((s) => key(...s)));
    for (const [x, back, f] of at) { expect(all.has(key(-x, back, f))).toBe(true); expect(all.has(key(-x, LENGTH - back, -f))).toBe(true); }
    // Open floor by the windows opposite the doors that are on one side only.
    for (const d of SL95.doors) if (d.side && !d.single) expect(at.filter(([, back]) => Math.abs(back - d.d) < d.leaf + 0.2)).toEqual([]);
  });

  it('has nothing where one walks and nothing in the doorways, and every seat has its cushion', () => {
    const all = points(), aboard = new Aboard(SL95), wrong = new Set<string>(), seen = new Set<string>();
    // As for the other trams: of the 20 cm everybody keeps to what they walk round, 11 have nothing in them.
    const free = (x: number, back: number) => aboard.free(x, back) || Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4).some((a) => aboard.free(x + 0.11 * Math.cos(a), back + 0.11 * Math.sin(a)));
    /** Near a step or the edge of a plinth, whose height the floor of the plan only comes to over a short stretch. */
    const edge = (x: number, back: number) => { const v = Math.min(back, LENGTH - back); return Math.abs(v - STEPS.end) < 0.12 || Math.abs(v - STEPS.middle) < 0.12 || Math.abs(v - PLINTH.last) < 0.12 || Math.abs(v - PLINTH.from) < 0.12 || (Math.abs(Math.abs(x) - PLINTH.x) < 0.1 && v > PLINTH.from && v < PLINTH.last); };
    for (const p of all) {
      const up = p.y - SL95.floor(p.x, p.back), key = `${p.x.toFixed(2)} ${p.back.toFixed(2)}`;
      if (up > (edge(p.x, p.back) ? 0.3 : 0.03) && up < 1.64 && !seen.has(key)) { seen.add(key); if (free(p.x, p.back)) wrong.add(`in the way: ${key} at ${up.toFixed(2)}`); }
      if (up > 0.03 && up < 1.84 && Math.abs(p.x) > 0.6) for (const d of SL95.doors) if (opens(d, p.x) && Math.abs(p.back - d.d) < d.leaf - 0.01) wrong.add(`in a doorway: ${key} at ${up.toFixed(2)}`);
      if (p.fine && (Math.abs(p.x) > HALF - 0.01 || (up < -0.001 && !edge(p.x, p.back)) || p.y > ROOF + 0.01)) wrong.add(`outside: ${key} at ${up.toFixed(2)}`);
    }
    expect([...wrong].filter((_, k) => k % Math.ceil(wrong.size / 24) === 0), `${wrong.size}`).toEqual([]);
    for (const s of SL95.seats) {
      const back = SECTIONS[s.section].centre + s.z, y = SL95.floor(s.x, back), high = Math.max(...all.filter((p) => Math.abs(p.x - s.x) < 0.1 && Math.abs(p.back - back) < 0.1 && p.y - y > 0.3 && p.y - y < 1.3).map((p) => p.y - y));
      expect(high, `${s.x} ${back}`).toBeGreaterThan(CUSHION - 0.025); expect(high, `${s.x} ${back}`).toBeLessThan(CUSHION + 0.035);
    }
  });

  it('has a floor under everybody, and nothing in the room but its lamps shines by itself', () => {
    const { parts } = build(), v = new THREE.Vector3(), bad: string[] = [];
    // A part that the light takes to be outside the room is marked as one that shines: that must be the white lamps alone.
    parts.slice(0, 2).forEach(({ lit }, i) => {
      const { position: p, uv, color: c } = lit.attributes;
      for (let k = 0; k < p.count; k += 3) {
        const mid = [0, 1, 2].reduce((m, q) => m.add(new THREE.Vector3().fromBufferAttribute(p, k + q)), v.set(0, 0, 0)).divideScalar(3), back = mid.z + SECTIONS[i].centre;
        if (back < 2.56 || (Math.abs(mid.x) > 1.24 && mid.y < SL95.floor(mid.x, back)) /* the foot of the wall, hidden behind a plinth */ || Math.floor(uv.getX(k) / 16) !== Made.Shining) continue;
        if (Math.min(c.getX(k), c.getY(k), c.getZ(k)) < 0.93) bad.push(`${i}: ${mid.x.toFixed(2)} ${mid.y.toFixed(2)} ${back.toFixed(2)}`);
      }
    });
    expect(bad.slice(0, 8), `${bad.length}`).toEqual([]);
    for (const s of [...SL95.seats.map((q) => [q.x, SECTIONS[q.section].centre + q.z + q.facing * 0.37] as const), ...SL95.stands.map((q) => [q.x, q.d] as const)]) {
      // The feet of whoever sits or stands there are on the floor that is drawn.
      const [x, back] = s, under = parts.flatMap(({ lit, turned }, i) => { const p = lit.attributes.position, n = lit.attributes.normal, t = turned ? -1 : 1, out: number[] = [], z = back - SECTIONS[i].centre, a = [0, 1, 2].map(() => new THREE.Vector3());
        for (let k = 0; k < p.count; k += 3) { if (n.getY(k) < 0.9 || p.getY(k) > 0.8) continue; a.forEach((q, j) => q.fromBufferAttribute(p, k + j)); const inside = [0, 1, 2].map((j) => { const [A, B] = [a[j], a[(j + 1) % 3]]; return (B.x - A.x) * (z * t - A.z) - (B.z - A.z) * (x * t - A.x); }); if (inside.every((w) => w >= -1e-6) || inside.every((w) => w <= 1e-6)) out.push(a[0].y); }
        return out; });
      if (SECTIONS.some((q) => back > q.from && back < q.to)) { expect(under.length, `${x} ${back}`).toBeGreaterThan(0); expect(Math.min(...under.map((y) => Math.abs(y - SL95.floor(x, back)))), `${x} ${back}`).toBeLessThan(0.09); }
    }
  });

  it('has tinted glass behind the driver, in the door beside them and by the front door, and a way in from that door that stays open', () => {
    const { tint, parts } = build(), p = tint!.attributes.position, box = new THREE.Box3(), v = new THREE.Vector3(), c0 = SECTIONS[0].centre;
    const panes = Array.from({ length: p.count / 6 }, (_, k) => { box.makeEmpty(); for (let i = 0; i < 6; i++) box.expandByPoint(v.fromBufferAttribute(p, k * 6 + i)); return box.clone(); });
    expect(panes).toHaveLength(8); // four of them, each seen from both sides
    expect(panes.some((q) => q.max.x < GANGWAY.post && q.max.x - q.min.x > 0.7 && q.min.y < 1.6)).toBe(true); // behind the seat
    expect(panes.some((q) => q.min.x > GANGWAY.pole && q.max.x < HALF && q.min.y < 1.6)).toBe(true);
    expect(panes.filter((q) => q.min.x > GANGWAY.post && q.max.x < GANGWAY.counter[1])).toHaveLength(4); // over and under the rail of the door
    const { color } = parts[0].glass.attributes, n = color.count; for (let i = n - p.count; i < n; i++) expect(color.getW(i)).toBe(1); // tinted, not as clear as the windows of the cab
    // Nothing between the front door and the seats, from the knees to over the head, and one can walk it.
    const lit = new THREE.Mesh(parts[0].lit, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), way = [[0.72, 1.85], [0.56, 2.1], [0.42, 2.21], [0.34, 2.4], [0.08, 2.76], [0, 3.0]] as const;
    lit.updateMatrixWorld(); const aboard = new Aboard(SL95);
    for (let k = 1; k < way.length; k++) {
      const [[xa, a], [xb, b]] = [way[k - 1], way[k]];
      for (let t = 0; t <= 1; t += 0.05) expect(aboard.free(xa + (xb - xa) * t, a + (b - a) * t), `${(xa + (xb - xa) * t).toFixed(2)} ${(a + (b - a) * t).toFixed(2)}`).toBe(true);
      for (let y = 0.95; y < 2.5; y += 0.1) for (const side of [-0.1, 0, 0.1]) { const dir = new THREE.Vector3(xb - xa, 0, b - a), far = dir.length(); dir.normalize(); ray.set(new THREE.Vector3(xa + dir.z * side, y, a - c0 - dir.x * side), dir); ray.far = far; expect(ray.intersectObject(lit).length, `${xa} ${a} at ${y.toFixed(2)}`).toBe(0); }
    }
  });

  it('costs little more to draw than the plain one it took the place of', () => {
    const lit = build().parts.reduce((n, p) => n + p.lit.attributes.position.count / 3, 0);
    expect(lit).toBeLessThan(17092 * 1.35); expect(KINDS.sl95.model()).toBe(build());
  });
});
