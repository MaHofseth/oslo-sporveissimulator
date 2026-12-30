import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Tram } from '../src/sim/tram';
import type { Pose, RailView } from '../src/sim/types';
import { Vehicle } from '../src/vehicle';
import { drawnAs, KINDS } from '../src/vehicle/kinds';
import { Mesher, at } from '../src/vehicle/mesh';
import { behind } from '../src/vehicle/old/behind';
import { emblem } from '../src/vehicle/old/emblem';
import { BUTTONS, R, bell, buttons } from '../src/vehicle/sl79/buttons';
import { Aboard, SLIM } from '../src/car/aboard';
import { between } from '../src/vehicle/plan';
import { slid, waysOf } from '../src/vehicle/riders/plan';
import { sl79Dress } from '../src/vehicle/sl79/christmas';
import { folded, panel } from '../src/vehicle/sl79/door';
import { EDGE } from '../src/world/stops/layout';
import { FEELER, GAP, TRAY, guard } from '../src/vehicle/sl79/guard';
import * as sl79 from '../src/vehicle/sl79/model';
import { PANE, SILL } from '../src/vehicle/sl79/nose';
import { BOGIES, DOORS, FLOOR, HALF, LENGTH, OUTER, SECTIONS, SL79, STEP, TOP_STEP, TREADS, sideAt } from '../src/vehicle/sl79/plan';
import * as sl95 from '../src/vehicle/sl95/model';

const P = (s: number): Pose => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 });
const flat: RailView = { pose: (s) => P(s), height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
/** The corners of a shape, three to a triangle. */
const corners = (g: THREE.BufferGeometry): THREE.Vector3[] => { const p = g.attributes.position; return Array.from({ length: g.index?.count ?? p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, g.index ? g.index.getX(i) : i)); };
const drawn = (f: (m: Mesher) => void): THREE.Vector3[] => { const m = new Mesher(); f(m); return corners(m.build()); };
/** Whether a finished shape has all these corners, to the millimetre. */
const holds = (g: THREE.BufferGeometry, want: THREE.Vector3[]): boolean => { const key = (v: THREE.Vector3) => v.toArray().map((k) => Math.round(k * 1000)).join(), has = new Set(corners(g).map(key)); return want.every((v) => has.has(key(v))); };

describe('the outside of the SL79', () => {
  it('has a button that opens the door beside every door, within reach and clear of the opening and the windows', () => {
    for (const [i, door] of DOORS.entries()) {
      const own = BUTTONS.filter((b) => b.door === i); expect(own.length, `door ${i}`).toBeGreaterThan(0);
      for (const { d, ys } of own) {
        const off = Math.abs(d - door.d) - door.leaf; expect(off).toBeGreaterThan(R + 0.05); expect(off).toBeLessThan(0.45);
        for (const y of ys) { expect(y).toBeGreaterThan(FLOOR + 0.2); expect(y).toBeLessThan(Math.min(1.6, PANE[0] - R)); expect(y).toBeGreaterThan(SILL); }
      }
    }
    for (const first of [false, true]) for (const i of [0, 1]) {
      const want = drawn((m) => buttons(m, i, (d) => d - SECTIONS[i].centre, first));
      expect(holds((first ? sl79.buildFirst() : sl79.build()).parts[i].paint, want)).toBe(true);
      expect(Math.max(...want.map((v) => v.x))).toBeLessThan(HALF + 0.03); // nothing that a platform could catch
    }
  });
  it('has one tall window to a door leaf, across both of its panels', () => {
    const { leaves, wide } = KINDS.sl79.model(), box = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!; }; expect(leaves).toHaveLength(4);
    for (const [k, dir] of [[0, -1], [1, 1]] as const) {
      const [p, q] = [leaves[k], leaves[k + 2]].map((l) => box(l.paint)), [g, h] = [leaves[k], leaves[k + 2]].map((l) => box(l.glass)), fold = (dir * wide) / 2, tall = p.max.y - p.min.y;
      for (const b of [g, h]) { expect(b.min.y - p.min.y).toBeGreaterThan(0.33 * tall); expect(b.max.y - p.min.y).toBeGreaterThan(0.92 * tall); }
      expect(Math.max(g.max.z, h.max.z) - Math.min(g.min.z, h.min.z)).toBeGreaterThan(0.6 * wide);
      // Two panels as wide as each other, that meet at the fold with nothing but the joint between them, in the window too.
      for (const [a, b, slit] of [[p, q, 0.01], [g, h, 0.01]] as const) { const [near, far] = dir > 0 ? [a.max.z, b.min.z] : [a.min.z, b.max.z]; expect(Math.abs(near - fold)).toBeLessThan(slit); expect(Math.abs(far - fold)).toBeLessThan(slit); }
    }
    expect(KINDS.sl79.folds).toBe(folded);
  });
  describe('has doors that fold', () => {
    /** The corners of both panels of every leaf, in the frame of its opening: x out from the middle of the tram, z along it from the middle of the door. */
    const all = DOORS.flatMap((door, i) => (door.single ? [-1] : [-1, 1]).map((edge) => ({ door, i, edge, dir: -edge as 1 | -1, width: door.single ? door.leaf * 2 : door.leaf })));
    const shapes = new Map(([0, 1] as const).flatMap((joint) => ([-1, 1] as const).map((dir) => { const { paint, glass } = panel(joint, dir, { door: '#123', rubber: '#456', edge: '#789' }); return [`${joint}${dir}`, [...corners(paint.build()), ...corners(glass.build())]] as const; })));
    const lies = ({ dir, width, edge, door }: (typeof all)[number], joint: 0 | 1, open: number) => { const m = folded(joint, dir, width, open, new THREE.Matrix4()); return shapes.get(`${joint}${dir}`)!.map((v) => { const p = v.clone().applyMatrix4(m); p.z += edge * door.leaf; return p; }); };
    const times = Array.from({ length: 41 }, (_, k) => k / 40);
    /** The same in the frame of the tram, where the opening may lean in: metres back from the nose. */
    const placed = (l: (typeof all)[number], p: THREE.Vector3) => { const { door } = l, { x, yaw } = door.skew ?? { x: HALF, yaw: 0 }, q = new THREE.Vector3(p.x - HALF, p.y, p.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); return q.set(q.x + x, q.y, q.z + door.d); };

    it('that lie as one flat leaf while shut, and come apart nowhere on the way', () => {
      for (const l of all) for (const open of times) {
        const pin = (joint: 0 | 1) => new THREE.Vector3(HALF + 0.004, 1, (l.dir * 0.8) / 2).applyMatrix4(folded(joint, l.dir, l.width, open, new THREE.Matrix4()));
        expect(pin(0).distanceTo(pin(1))).toBeLessThan(1e-9);
      }
      for (const l of all) for (const joint of [0, 1] as const) expect(folded(joint, l.dir, l.width, 0, new THREE.Matrix4()).elements.every((v, k) => Math.abs(v - new THREE.Matrix4().makeScale(1, 1, l.width / 0.8).elements[k]) < 1e-9)).toBe(true);
    });
    it('inwards at the fold, with the inside of the free panel to those who get on, and always wider open', () => {
      for (const l of all) {
        const fold = (open: number) => new THREE.Vector3(HALF + 0.004, 1, l.dir * 0.4).applyMatrix4(folded(1, l.dir, l.width, open, new THREE.Matrix4())), free = (open: number) => l.dir * new THREE.Vector3(HALF + 0.004, 1, l.dir * 0.8).applyMatrix4(folded(1, l.dir, l.width, open, new THREE.Matrix4())).z;
        expect(fold(1).x).toBeLessThan(HALF - 0.17); for (let k = 1; k < times.length; k++) { expect(fold(times[k]).x).toBeLessThan(fold(times[k - 1]).x + 1e-9); expect(free(times[k])).toBeLessThan(free(times[k - 1]) + 1e-9); }
        const inside = new THREE.Vector3(-1, 0, 0).transformDirection(folded(1, l.dir, l.width, 1, new THREE.Matrix4())); expect(inside.z * l.dir).toBeGreaterThan(0.99);
        // As wide open at any moment as if the leaf slid off by as much.
        for (const t of times) expect(l.width - free(t)).toBeCloseTo(slid(t) * 0.99 * l.width * (1 - 0.147), 6);
      }
    });
    it('over the steps and not through them, and short of the platform', () => {
      let low = Infinity, out = 0;
      for (const l of all) for (const open of times) for (const joint of [0, 1] as const) for (const p of lies(l, joint, open)) {
        const q = placed(l, p); low = Math.min(low, q.y); out = Math.max(out, q.x);
        // The front of the step above the lowest one, which is the only one they reach in over.
        const end = l.door.skew ? sideAt(0.36) - 0.05 : OUTER, riser = TOP_STEP + (end - TOP_STEP) * TREADS[2] + 0.015;
        if (q.y < STEP + (FLOOR - STEP) / 3 + 0.02 && q.x < riser) throw new Error(`door ${l.i} in the step at ${q.x.toFixed(3)} ${q.y.toFixed(3)}, open ${open}`);
      }
      expect(low).toBeGreaterThan(STEP + 0.005); expect(out).toBeGreaterThan(HALF + 0.08); expect(out).toBeLessThan(EDGE - 0.05);
    });
    it('and leave the way free that people take through them', () => {
      const ways = waysOf(SL79), tram = new Aboard(SL79); tram.stand((s) => P(-s), 1, 1);
      DOORS.forEach((door, i) => {
        const [a, b] = between(door), solid = all.filter((l) => l.i === i).flatMap((l) => ([0, 1] as const).flatMap((joint) => lies(l, joint, 1))).filter((p) => p.y > 0.7);
        for (const p of solid) expect(p.z + door.d < a + 0.055 || p.z + door.d > b - 0.055, `door ${i} ${(p.z + door.d - a).toFixed(3)}`).toBe(true); // no more than the handrail stands out
        for (const way of [-1, 1]) { const { z } = ways.doorstep(i, 1, way); expect(Math.min(z - a, b - z)).toBeGreaterThan(0.2); }
        let free = 0; for (let d = door.d - 1; d < door.d + 1; d += 0.005) if (tram.free(1.2, d)) { free++; expect(Math.min(d - a, b - d)).toBeGreaterThan(SLIM); } expect(free * 0.005).toBeGreaterThan(0.08);
      });
    });
    it('with none of the Christmas tram\'s snowflakes on them, which would hang in the air when they open', () => {
      const { stickers } = sl79Dress(); expect(stickers.length).toBeGreaterThan(20);
      for (const { at, size } of stickers) for (const u of [-size / 2, 0, size / 2]) { const p = at(u, 0); if (p.x > 0) for (const door of DOORS) expect(Math.abs(p.z - door.d), `${p.z.toFixed(2)} m from the nose`).toBeGreaterThan(door.leaf); }
    });
    it('and has nothing else standing where they go', () => {
      for (const make of [sl79.build, sl79.buildFirst]) { const { parts } = make(); for (const l of all) {
        const s = l.door.section, z0 = SECTIONS[s].centre, edge = l.door.d + l.edge * l.door.leaf, hit = new Set<string>();
        // Round the post, as far in as the fold comes, over the steps and under the top of the door.
        const reach = l.width / 2 - 0.147 * l.width - 0.01, post = edge + l.dir * 0.147 * l.width, x0 = (l.door.skew ? sideAt(Math.min(post, LENGTH - post)) : HALF) - 0.06;
        const rods = corners(parts[s].lit).filter((v) => v.y > 0.75 && v.y < 2.7);
        for (const v of rods) if (v.x > 0.6 && v.x < x0 && Math.hypot(v.x - x0 - 0.06, v.z + z0 - post) < reach && (v.z + z0 - edge) * l.dir > 0.02) hit.add(v.toArray().map((k) => k.toFixed(2)).join(' '));
        expect([...hit], `door ${l.i}`).toEqual([]);
      } }
    });
  });
  it('has one inside too, on a pole by the steps of every door', () => {
    const poles = SL79.poles.filter((p) => p.x > 0.5);
    for (const { d, leaf } of DOORS) expect(poles.some((p) => Math.abs(p.d - d) < leaf + 0.3)).toBe(true);
    const box = drawn((m) => bell(m, 0.6, 0)); expect(Math.min(...box.map((v) => v.y))).toBeGreaterThan(FLOOR + 0.9); expect(Math.max(...box.map((v) => v.y))).toBeLessThan(FLOOR + 1.5);
  });

  it('is open below the bumper at both ends, with the life guard in front only', () => {
    const [front, back] = [false, true].map((tail) => drawn((m) => guard(m, new THREE.Matrix4(), tail, '#123')));
    for (const v of [...front, ...back]) { expect(v.y).toBeGreaterThan(0.15); expect(Math.abs(v.x)).toBeLessThan(HALF); expect(v.z).toBeGreaterThan(-0.05); }
    expect(Math.min(...front.map((v) => v.y))).toBeLessThan(FEELER.y); expect(Math.min(...back.map((v) => v.y))).toBeGreaterThan(0.28);
    // The bar goes across both rails, and the tray ends before the first wheels.
    expect(FEELER.x).toBeGreaterThan(0.7175); expect(Math.max(...front.map((v) => v.z))).toBeLessThan(BOGIES[0] - 0.9 - 0.365); expect(TRAY.d[1]).toBeGreaterThan(TRAY.d[0]);
    // No skirt in the opening: whatever faces forward there lies well behind the nose.
    for (const m of [sl79.build(), sl79.buildFirst()]) for (const i of [0, 1]) {
      const p = corners(m.parts[i].paint), z0 = i ? LENGTH - SECTIONS[1].centre : SECTIONS[0].centre, skin: string[] = [];
      for (let k = 0; k < p.length; k += 3) {
        const c = p[k].clone().add(p[k + 1]).add(p[k + 2]).divideScalar(3), deep = (i ? -1 : 1) * c.z + z0;
        if (Math.abs(c.x) < GAP.s - 0.15 && c.y > 0.24 && c.y < GAP.top - 0.15 && deep < 0.12) skin.push(c.toArray().join());
      }
      expect(skin).toEqual([]);
    }
  });
});

describe('the old emblem', () => {
  const on = (side: number, half: number, y: number, z: number) => at(side * (half + 0.006), y, z, 0, (side * Math.PI) / 2), one = (m: THREE.Matrix4, r: number) => drawn((to) => emblem(to, m, r, '#123'));
  it('is as one reads it from either side, with the taller tower to the left', () => {
    for (const side of [1, -1]) {
      const v = one(on(side, 1.25, 0, 0), 1).filter((q) => Math.abs(q.x) > 1.25 + 0.009 && Math.hypot(q.y, q.z) < 0.88), top = v.reduce((a, b) => (b.y > a.y ? b : a));
      expect(top.y).toBeGreaterThan(0.6); expect(-side * top.z).toBeLessThan(-0.1); // to the right, for whoever looks at the right side, is forwards
      expect(Math.max(...one(on(side, 1.25, 0, 0), 1).map((q) => Math.hypot(q.y, q.z)))).toBeCloseTo(1, 5);
    }
  });
  it('is on the side with the doors of the SL79, and on both sides of its first coat and of the SL95', () => {
    for (const i of [0, 1] as const) {
      const z = (d: number) => d - SECTIONS[i].centre, { at: ds, y, r } = sl79.EMBLEM;
      expect(holds(sl79.build().parts[i].paint, one(on(1, HALF, y, z(ds[i])), r))).toBe(true); expect(holds(sl79.build().parts[i].paint, one(on(-1, HALF, y, z(ds[i])), r))).toBe(false);
      expect(new Set(sl79.FIRST_EMBLEM[i].map(([side]) => side)).size).toBe(2);
      for (const [side, d] of sl79.FIRST_EMBLEM[i]) expect(holds(sl79.buildFirst().parts[i].paint, one(on(side, HALF, 1.22, z(d)), 0.21))).toBe(true);
    }
    const { sections, half } = KINDS.sl95.plan;
    expect(new Set(sl95.EMBLEM.at.map(([side]) => side)).size).toBe(2);
    for (const [side, d] of sl95.EMBLEM.at) for (const part of [0, 2]) expect(holds(sl95.build().parts[part].paint, one(on(side, half, sl95.EMBLEM.y, d - sections[0].centre), sl95.EMBLEM.r))).toBe(true);
  });
});

describe('what stands and what is seen inside', () => {
  beforeAll(() => {
    const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
  });
  afterAll(() => vi.unstubAllGlobals());
  /** Whether an object is drawn, with all that it hangs on, and where it is. */
  const shown = (o: THREE.Object3D, top: THREE.Object3D): boolean => { for (let p: THREE.Object3D | null = o; p; p = p.parent) { if (!p.visible) return false; if (p === top) return true; } return false; };
  const inner = (v: Vehicle) => v as unknown as { shunt?: { group: THREE.Group }; saloonBehind?: THREE.Mesh; trim: THREE.Mesh };

  it('keeps the desk at the back of the SL79 in its corner whenever the inside is shown', () => {
    for (const livery of ['sl79', 'original79'] as const) {
      const kind = drawnAs(livery), v = new Vehicle({ pose: (s) => P(s) }, kind), tram = new Tram(flat, 'clear', kind.drive), place = new THREE.Vector3(), go = (inside: boolean, cab: boolean) => { v.furnish(inside); v.update(tram, 50, cab, 0.02); v.group.updateMatrixWorld(true); };
      tram.s = 100; go(false, false); expect(inner(v).shunt).toBeUndefined(); // nobody has seen it
      go(true, false); const desk = inner(v).shunt!.group, there = () => { expect(shown(desk, v.group)).toBe(true); desk.getWorldPosition(place); expect(place.x).toBeCloseTo(kind.plan.shunt![0], 5); expect(place.z).toBeCloseTo(-(100 - kind.plan.shunt![1]), 5); };
      there(); // though nobody has sat at it, and the tram is driven from the front
      go(false, true); expect(shown(desk, v.group)).toBe(false);
      tram.rear = true; go(false, true); expect(shown(desk, v.group)).toBe(true);
      const turned = new THREE.Quaternion(), cab = new THREE.Quaternion(); desk.getWorldQuaternion(turned); v.cab.getWorldQuaternion(cab); expect(turned.angleTo(cab)).toBeLessThan(1e-5); expect(desk.getWorldPosition(new THREE.Vector3()).distanceTo(v.cab.getWorldPosition(place))).toBeLessThan(1e-5);
      go(true, false); expect(shown(desk, v.group)).toBe(true); expect(shown(inner(v).trim, v.group)).toBe(true); // up from it, and the cab in front has its walls still
    }
  });

  it('shows the saloon to a driver who looks back, and not to one who looks ahead', () => {
    for (const livery of ['sl79', 'original79', 'sl95'] as const) {
      const kind = drawnAs(livery), v = new Vehicle({ pose: (s) => P(s) }, kind), tram = new Tram(flat, 'clear', kind.drive), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.09, 900);
      tram.s = 100; v.update(tram, 50, true, 0.02); v.group.updateMatrixWorld(true);
      const look = (yaw: number, cab = true) => { v.cab.localToWorld(camera.position.set(0, 2.2, 0)); camera.rotation.set(-0.1, yaw, 0, 'YXZ'); (v as unknown as { lookBack(c: THREE.Camera, cab: boolean): void }).lookBack(camera, cab); return shown(inner(v).saloonBehind!, v.group); };
      expect(look(0)).toBe(false); expect(look(0.5)).toBe(false); expect(look(-0.4)).toBe(false); expect(look(Math.PI)).toBe(true); expect(look(2.4)).toBe(true); expect(look(-2.2)).toBe(true); expect(look(Math.PI, false)).toBe(false);
      // It lies just where the section has it, and reaches in front of the wall nowhere where the cab has its own.
      const { sections, eye } = kind.plan, m = kind.model(), wall = m.behind!, { saloon, entry } = behind(m.parts[0], wall, sections[0].centre), o = inner(v).saloonBehind!;
      expect(o.position.x).toBeCloseTo(-eye[0], 6); expect(o.position.z).toBeCloseTo(sections[0].centre - eye[1], 6); expect(o.material).toBe(m.parts[0].room);
      expect(saloon.attributes.position).toBe(m.parts[0].lit.attributes.position);
      expect(Math.min(...corners(saloon).filter((q) => q.x < wall.right && q.y > wall.floor + 0.1).map((q) => q.z + sections[0].centre))).toBeGreaterThan(wall.back - 0.03);
      expect(entry.index!.count).toBeGreaterThan(100); expect(saloon.index!.count).toBeGreaterThan(3000);
    }
  });
});
