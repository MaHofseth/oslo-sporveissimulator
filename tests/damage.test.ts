import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Loose } from '../src/car/loose';
import { Train } from '../src/car/train';
import { TRAM } from '../src/sim/tram';
import { MX6 } from '../src/vehicle/mx3000/plan';
import { IDLE, type Ground } from '../src/car/physics';
import { ROOM, Walls, type Gap } from '../src/car/walls';
import { Damage, HURT, LANES, MOST } from '../src/world/damage';
import { MANY } from '../src/world/damage/bits';
import { dent, measure, pierce, skin, type Hole } from '../src/world/damage/cut';
import { breach, crater, gate, round } from '../src/world/damage/shell';
import { strike } from '../src/world/struck';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ roughness: 0.9 })); o.position.set(x, y, z); o.updateMatrixWorld(true); return o; };
const area = (g: THREE.BufferGeometry) => { let s = 0; const p = g.attributes.position, i = g.index!, t = new THREE.Triangle(); for (let k = 0; k < i.count; k += 3) { t.setFromAttributeAndIndices(p as THREE.BufferAttribute, i.getX(k), i.getX(k + 1), i.getX(k + 2)); s += t.getArea(); } return s; };
const inRing = (ring: Hole['ring']) => ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + (x * v - y * u) / 2; }, 0);
/** A house 20 m wide, 12 m high and 16 m deep, whose front stands at z = 0 and faces +z, with the tram coming from there. */
const street = () => { const town = new THREE.Group(), house = box(20, 12, 16, 0, 6, -8), walls = new Walls(), scene = new THREE.Scene(); town.add(house); scene.add(town); const g = house.geometry; walls.addShape(house, g.attributes.position.array, g.index!.array, house.matrixWorld.elements); const damage = new Damage([town], () => 0); scene.add(damage.group); return { scene, house, walls, damage }; };
const shoot = (s: ReturnType<typeof street>, x: number, y: number) => { const met = strike(s.scene, V(x, y, 10), V(0, 0, -1), 60); s.damage.shot(met); s.damage.settle(); return met; };

describe('cutting', () => {
  it('takes exactly the hole out of a wall, whatever its shape, and keeps the picture on what is left', () => {
    for (const ring of [round(0.8, 0.3), round(0.3, 0.9), gate(2, -1.8, 2.4, 0.5)]) {
      const wall = box(10, 8, 1, 0, 0, -0.5), before = area(wall.geometry), g = pierce(wall.geometry, wall.matrixWorld, { frame: new THREE.Matrix4(), ring, out: 0.2, inn: 0.5 })!;
      expect(before - area(g)).toBeCloseTo(inRing(ring), 3);
      const p = g.attributes.position, uv = g.attributes.uv; for (let i = 24; i < p.count; i++) { expect(p.getZ(i)).toBeCloseTo(0.5, 5); expect(uv.getX(i)).toBeCloseTo(p.getX(i) / 10 + 0.5, 5); expect(uv.getY(i)).toBeCloseTo(p.getY(i) / 8 + 0.5, 5); }
    }
  });
  it('leaves nothing standing in the hole, not even a sliver as thin as a hair that reaches in from outside', () => {
    for (let k = 0; k < 60; k++) for (const wide of [2e-6, 5e-6, 1e-5, 1e-3]) {
      const a = (k / 60) * Math.PI * 2, [x, y] = [Math.cos(a) * 5.4, Math.sin(a) * 5.4], g = new THREE.BufferGeometry(), ring = round(2, 0.38); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, x, y, 0, x - Math.sin(a) * wide, y + Math.cos(a) * wide, 0], 3)); g.setIndex([0, 1, 2]);
      const p = pierce(g, new THREE.Matrix4(), { frame: new THREE.Matrix4(), ring, out: 0.35, inn: 0.3 })!, near = Math.min(...ring.map(([u, v]) => Math.hypot(u, v))); expect(p, `${k} ${wide}`).toBeDefined(); for (const i of p.index!.array) expect(Math.hypot(p.attributes.position.getX(i), p.attributes.position.getY(i)), `${k} ${wide}`).toBeGreaterThan(near * 0.9);
    }
  });
  it('leaves meshes alone that it does not reach', () => {
    const wall = box(10, 8, 1, 30, 0, -0.5); expect(pierce(wall.geometry, wall.matrixWorld, { frame: new THREE.Matrix4(), ring: round(1, 0.1), out: 0.2, inn: 0.5 })).toBeUndefined();
    expect(measure([wall], { frame: new THREE.Matrix4(), ring: round(1, 0.1), out: 0.2, inn: 0.5 }).front).toBe(0);
  });
  it('leaves a shape alone that has no corners', () => {
    for (const g of [new THREE.BufferGeometry(), new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3))]) {
      expect(pierce(g, new THREE.Matrix4(), { frame: new THREE.Matrix4(), ring: round(1, 0.1), out: 0.2, inn: 0.5 })).toBeUndefined();
      expect(dent(g, new THREE.Matrix4(), { at: V(0, 0, 0), way: V(0, 0, -1), r: 0.8, deep: 0.3, seed: 0.4 })).toBeUndefined();
    }
  });
  it('presses a dent in, no deeper than asked and only there', () => {
    const wall = box(6, 3, 0.1, 0, 0, 0), g = dent(wall.geometry, wall.matrixWorld, { at: V(0, 0, 0.05), way: V(0, 0, -1), r: 0.8, deep: 0.3, seed: 0.4 })!, p = g.attributes.position; let most = 0;
    for (let i = 0; i < p.count; i++) { const from = p.getZ(i) > -0.049 || i >= 24 ? 0.05 : p.getZ(i), off = Math.abs(from - p.getZ(i)); if (Math.hypot(p.getX(i), p.getY(i)) > 0.81) expect(Math.min(Math.abs(p.getZ(i) - 0.05), Math.abs(p.getZ(i) + 0.05), Math.abs(p.getZ(i)))).toBeLessThan(0.051); most = Math.max(most, off); }
    expect(most).toBeGreaterThan(0.2); expect(most).toBeLessThan(0.55);
  });
  it('has nothing at the edge of a hole that reaches further than the hole, as the house may end there', () => {
    for (let k = 1; k < 400; k++) {
      const ring = round(0.5 + (k % 7) * 0.2, k / 400), all = [crater(ring, 0.4, k / 400), breach(ring, 0.3, undefined, k / 400, 0)];
      for (const g of all) { g.computeBoundingBox(); const { min, max } = g.boundingBox!; for (const i of [0, 1] as const) { expect(max.getComponent(i), `${k}`).toBeLessThan(Math.max(...ring.map((p) => p[i])) + 1e-5); expect(min.getComponent(i), `${k}`).toBeGreaterThan(Math.min(...ring.map((p) => p[i])) - 1e-5); } }
    }
  });
});

describe('a house that is shot at', () => {
  it('gets a crater, then a larger one, then a hole into a dark room, and is whole again afterwards', () => {
    const s = street(), whole = s.house.geometry, sizes: number[] = [];
    for (let i = 0; i < 6; i++) { shoot(s, i < 4 ? 0 : s.damage.widest + 0.1, 4); sizes.push(area(whole) - area(s.house.geometry)); expect(s.damage.count).toBe(1); }
    for (let i = 1; i < 6; i++) expect(sizes[i]).toBeGreaterThan(sizes[i - 1]);
    const met = strike(s.scene, V(0, 4, 10), V(0, 0, -1), 60); expect(met.at(-1)!.on).not.toBe(s.house); expect(met.at(-1)!.far).toBeCloseTo(12.4, 1); /* the back of the room */ shoot(s, 0, 4); expect(area(whole) - area(s.house.geometry)).toBeCloseTo(sizes[5], 6);
    s.damage.clear(); expect(s.house.geometry).toBe(whole); expect(s.damage.group.children).toEqual([s.damage.bits.mesh, s.damage.dust.points]);
  });
  it('gets a hole at once from a van at full speed, and a mark from a slow one', () => {
    for (const [v, through] of [[25, true], [5, false]] as const) { const s = street(); s.damage.knock({ x: 0, y: 0.9, z: 0, nx: 0, nz: 1 }, v); s.damage.settle(); expect(s.damage.count).toBe(1); const far = strike(s.scene, V(0, 0.9, 10), V(0, 0, -1), 60).at(-1)!.far; if (through) expect(far).toBeGreaterThan(11.5); else expect(far).toBeLessThan(10.6); }
  });
  it('has no two holes alike: they differ in size and outline', () => {
    const wide = Array.from({ length: 8 }, () => { const s = street(); for (let i = 0; i < 3; i++) shoot(s, 0, 4); return s.damage.widest; });
    expect(Math.max(...wide) / Math.min(...wide)).toBeGreaterThan(1.1); expect(new Set(wide).size).toBe(8);
  });
  it('is cut a mesh at a time, never two in one picture', () => {
    const s = street(), more = [0.02, 0.04, 0.06].map((z) => box(20, 12, 0.01, 0, 6, z)); s.house.parent!.add(...more); const was = [s.house, ...more].map((m) => m.geometry), changed = () => [s.house, ...more].filter((m, i) => m.geometry !== was[i]).length;
    s.damage.shot(strike(s.scene, V(0, 4, 10), V(0, 0, -1), 60)); expect(changed()).toBe(0); let n = 0, steps = 0;
    for (; n < 4 && steps < 40; steps++) { s.damage.update(V(0, 2, 10), 1 / 60); expect(changed() - n).toBeLessThanOrEqual(1); n = changed(); }
    expect(n).toBe(4);
  });
  it('has no more holes than their number, and those that are mended leave a whole wall', () => {
    const s = street(), whole = area(s.house.geometry); for (let i = 0; i < MOST + 6; i++) shoot(s, -9 + (i % 13) * 1.5, 2 + Math.floor(i / 13) * 3);
    expect(s.damage.count).toBe(MOST); expect(s.damage.group.children.length).toBe(MOST + 2); expect(strike(s.scene, V(-9, 2, 10), V(0, 0, -1), 60).at(-1)!.far).toBeCloseTo(10, 4);
    s.damage.clear(); expect(area(s.house.geometry)).toBeCloseTo(whole, 6);
  });
  it('is broken once more when its street comes back', () => {
    const s = street(); shoot(s, 0, 4); const now = area(s.house.geometry); s.house.geometry = new THREE.BoxGeometry(20, 12, 16); for (let i = 0; i < 3; i++) s.damage.update(V(0, 2, 10), 0); s.damage.settle(); expect(area(s.house.geometry)).toBeCloseTo(now, 6);
  });
  it('keeps the room behind a hole inside the house, close to its corner and at the narrow side of a pillar', () => {
    const s = street(); for (let i = 0; i < 12; i++) shoot(s, 9.2, 4); expect(s.damage.count).toBe(1);
    s.damage.bits.clear(); s.damage.bits.mesh.removeFromParent(); s.damage.dust.points.removeFromParent(); const all = new THREE.Box3().setFromObject(s.damage.group); expect(all.max.x).toBeLessThan(10.01); expect(all.max.z).toBeLessThan(0.36);
    const t = street(), pillar = box(1, 6, 0.4, 0, 3, 0.2); t.house.parent!.add(pillar); for (let i = 0; i < 12; i++) t.damage.shot(strike(t.scene, V(8, 3, 0.2), V(-1, 0, 0), 60)); expect(t.damage.count).toBe(0);
  });
  it('a pole takes no hole', () => { const s = street(); s.house.parent!.add(box(0.2, 5, 0.2, 0, 2.5, 4)); shoot(s, 0, 2); expect(s.damage.count).toBe(0); });
});

describe('a tram that runs into a house', () => {
  const drive = (v: number, turn = 0) => {
    const s = street(), ground: Ground = { height: () => 0, touch: (...a) => s.walls.touch(...a) }, dx = Math.sin(turn), dz = -Math.cos(turn), l = new Loose(ground, (back) => ({ x: -dx * (8 + back), y: 0, z: -dz * (8 + back), dx, dz }), v); let bumps = 0;
    l.landed(); l.onBump = () => bumps++; l.breaks = (w, speed) => { const p = l.pose(0); return s.damage.ram(w, speed, p.dx, p.dz, s.walls) ? l.v * HURT.keeps : undefined; };
    const go = (gas: number, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) { l.step(1 / 60, { ...IDLE, gas }); const p = l.pose(l.v < 0 ? TRAM.length : 0); if (Math.abs(l.v) > 3 && s.damage.inside(p.x, p.z)) l.v *= Math.exp(-HURT.drag / 60); } }; return { ...s, l, go, bumps: () => bumps };
  };
  it('goes in when it is fast, stops in the room, and can back out again', () => {
    for (const [v, turn] of [[12, 0], [25, 0], [14, 0.6], [14, -0.6]]) {
      const d = drive(v, turn); d.go(0.6, 2.5); const nose = d.l.pose(0).z;
      expect(d.damage.count, `${v} ${turn}`).toBeGreaterThan(0); expect(nose, `${v} ${turn}`).toBeLessThan(-1.5); expect(nose, `${v} ${turn}`).toBeGreaterThan(-15.7);
      d.go(-1, 6); expect(d.l.pose(0).z, `${v} ${turn}`).toBeGreaterThan(5);
    }
  });
  it('breaks an uneven opening that the tram fits through, whose corners never turn back', () => {
    const tops = new Set<string>();
    for (let k = 0; k < 40; k++) {
      const core = 1.45 + (k % 5) * 0.4, half = core + 0.15 + (k % 4) * 0.3, ring = gate(half, -1.85, 2.3 + (k % 3) * 0.7, k / 41, core), a = ring.map(([x, y]) => Math.atan2(y, x)); expect(inRing(ring)).toBeGreaterThan(0);
      for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length, d = (a[j] - a[i] + Math.PI * 4) % (Math.PI * 2); expect(d, `${k} ${i}`).toBeGreaterThan(0); expect(d).toBeLessThan(Math.PI); }
      for (const [x, y] of ring.slice(2)) expect(Math.abs(x) > core - 0.13 || y > 1.7, `${k}: ${x} ${y}`).toBe(true); // 1.9 is the middle, and a tram 3.5 m high
      tops.add(ring.slice(4, 12).map((q) => q[1].toFixed(2)).join());
    }
    expect(tops.size).toBe(40);
  });
  it('takes a hedge before the wall down to the street, and leaves the street', () => {
    const s = street(), hedge = box(12, 1.5, 0.7, 0, 0.25, 0.75), pave = box(30, 0.1, 6, 0, -0.05, 3); s.house.parent!.add(hedge, pave); s.damage.open({ x: 0, y: 0, z: 0, nx: 0, nz: 1 }, 14, 0, -1, s.walls, 0.4, { half: 2.2, high: 4.6, deep: 8 }); s.damage.settle(); s.scene.updateMatrixWorld(true);
    for (const x of [-1.2, 0, 1.2]) for (const y of [0.02, 0.5]) expect(strike(s.scene, V(x, y, 5), V(0, 0, -1), 4.9).map((h) => h.on), `${x} ${y}`).not.toContain(hedge);
    expect(area(hedge.geometry)).toBeGreaterThan(5); expect(area(pave.geometry)).toBeCloseTo(area(new THREE.BoxGeometry(30, 0.1, 6)), 3);
  });
  it('finds where a wall has masonry to crack, and where it is a window', () => {
    const wall = box(10, 8, 1, 0, 0, -0.5), pane = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.02), new THREE.MeshStandardMaterial({ transparent: true })); pane.position.set(2, 1, 0.02); pane.updateMatrixWorld(true);
    const at = skin([wall, pane], { frame: new THREE.Matrix4(), ring: round(1, 0.1), out: 0.2, inn: 0.5 }, 2); expect(at(0, 1.5)).toBeCloseTo(0, 6); expect(at(2, 1)).toBeUndefined(); expect(at(9, 1)).toBeUndefined();
  });
  it('goes on through a house beside a railing that it has broken', () => {
    const s = street(), eye = V(0, 2, 12); s.damage.rail({ x: 0, y: 0, z: 6, nx: 0, nz: 1 }, 12, 3, s.walls, () => false);
    for (let i = 0; i < 20; i++) s.damage.update(eye, 1 / 60); // it is seen, though there is nothing in it
    expect(s.damage.open({ x: 0, y: 0, z: 0, nx: 0, nz: 1 }, 14, 0, -1, s.walls, 0.4, { half: 2.2, high: 4.6, deep: 8 })).toBe(true); expect(s.damage.open({ x: 0, y: 0, z: -8, nx: 0, nz: 1 }, 14, 0, -1, s.walls, 0.4, undefined, 'room')).toBe(true);
    expect(() => { for (let i = 0; i < 60; i++) s.damage.update(eye, 1 / 60); s.damage.settle(); s.scene.updateMatrixWorld(true); strike(s.damage.group, V(0, 0.6, 12), V(0, 0, -1), 60); }).not.toThrow();
  });
  it('is stopped by the wall when it is slow, as before', () => { const d = drive(3); d.go(0, 4); expect(d.damage.count).toBe(0); expect(d.l.pose(0).z).toBeGreaterThan(-0.1); });
  it('leaves the walls as they were when all is mended', () => {
    const d = drive(15); d.go(0.5, 2); expect(d.walls.clear(0, 5, 0, -5, 2)).toBe(1); expect(d.walls.clear(9, 5, 9, -5, 2)).toBeCloseTo(0.5, 6);
    d.damage.clear(); expect(d.walls.clear(0, 5, 0, -5, 2)).toBeCloseTo(0.5, 6); expect(d.walls.touch(0, 0.5, 1, 0, 3)!.depth).toBeCloseTo(0.5, 6);
  });
  it('the oldest hole is mended with all that came with it: no room is left, and the wall holds again', () => {
    const town = new THREE.Group(), walls = new Walls(), scene = new THREE.Scene(), at = (i: number) => i * 60, houses = Array.from({ length: LANES + 6 }, (_, i) => box(20, 12, 16, at(i), 6, -8)); town.add(...houses); scene.add(town);
    for (const h of houses) walls.addShape(h, h.geometry.attributes.position.array, h.geometry.index!.array, h.matrixWorld.elements); const damage = new Damage([town], () => 0), whole = area(houses[0].geometry), size = { half: 2.2, high: 4.6, deep: 6 };
    const front = (x: number, more?: typeof size) => damage.open({ x, y: 0, z: 0, nx: 0, nz: 1 }, 14, 0, -1, walls, 0.4, more), rooms = (x: number) => walls.meet(x, -3, x + 9.5, -3, 2).filter((w) => w.owner === ROOM).length;
    expect(front(at(0), size)).toBe(true); expect(damage.open({ x: 0, y: 0, z: -6, nx: 0, nz: 1 }, 14, 0, -1, walls, 0.4, undefined, 'room')).toBe(true); damage.settle();
    expect(damage.inside(0, -3)).toBe(true); expect(walls.clear(0, 5, 0, -5.5, 2)).toBe(1); expect(rooms(0)).toBeGreaterThan(0); expect(area(houses[0].geometry)).toBeLessThan(whole - 5);
    for (let i = 1; i < houses.length; i++) { expect(front(at(i), size), `${i}`).toBe(true); damage.settle(); }
    for (let i = 0; i < houses.length; i++) {
      const open = i >= houses.length - LANES, x = at(i); // the first has two, so it and those just after it are whole
      expect(damage.inside(x, -3), `${i}`).toBe(open); expect(walls.clear(x, 5, x, -5.5, 2) === 1, `${i}`).toBe(open); expect(rooms(x) > 0, `${i}`).toBe(open); expect(area(houses[i].geometry) > whole - 0.01, `${i}`).toBe(!open);
    }
    expect(front(at(0), size)).toBe(true); damage.settle(); expect(damage.inside(0, -3)).toBe(true); // and it can be broken again
  });
  it('one gap is shut without the others, also where they overlap or came before the wall', () => {
    const lay = (gaps: Gap[], late = false) => { const w = new Walls(), wall = () => w.add('house', -10, 0, 10, 0, 0, 8); if (!late) wall(); for (const g of gaps) w.open(g); if (late) wall(); return w; }, gap = (x: number, half: number, high: number): Gap => ({ x, z: 0, ux: 1, uz: 0, half, out: 1, inn: 1, low: -1, high }), seen = (w: Walls) => Array.from({ length: 80 }, (_, i) => [1, 5, 7].map((y) => w.clear(-9.9 + i * 0.25, 1, -9.9 + i * 0.25, -1, y)).join()).join(' ');
    const all = [gap(-2, 2, 4), gap(0, 3, 6), gap(5, 1, 4)];
    for (const late of [false, true]) for (const i of [0, 1, 2]) { const w = lay(all, late), left = all.filter((_, k) => k !== i); w.shut(all[i]); expect(seen(w), `${late} ${i}`).toBe(seen(lay(left))); for (const g of left) w.shut(g); expect(seen(w)).toBe(seen(lay([]))); w.remove('house'); expect(seen(w)).toBe(seen(new Walls())); }
  });
  it('a wall that comes later has the gap, too', () => {
    const d = drive(15); d.go(0.5, 2); d.walls.remove(d.house); const g = d.house.geometry; d.walls.addShape(d.house, g.attributes.position.array, g.index!.array, d.house.matrixWorld.elements); expect(d.walls.clear(0, 5, 0, -5, 2)).toBe(1); d.damage.clear(); expect(d.walls.clear(9, 5, 9, -5, 2)).toBeCloseTo(0.5, 6);
  });
});

describe('what breaks off', () => {
  const rest = (s: ReturnType<typeof street>, seconds = 8) => { for (let t = 0; t < seconds; t += 1 / 60) { s.damage.update(V(0, 2, 12), 1 / 60); for (const p of s.damage.bits.each()) expect(p.low).toBeGreaterThan(-1e-3); } };
  it('falls down in front of the wall, more of it the more has gone, and lies there', () => {
    let below = 0, sum = 0;
    for (let k = 0; k < 8; k++) {
      const s = street(), whole = area(s.house.geometry); let gone = 0, there = 0;
      for (let i = 0; i < 5; i++) {
        shoot(s, 0, 5); const more = whole - area(s.house.geometry) - gone, fell = s.damage.bits.count - there; gone += more; there += fell;
        if (!i) expect(Math.min(...[...s.damage.bits.each()].map((p) => p.y))).toBeGreaterThan(4);
        if (i === 4) { expect(fell).toBe(0); expect(more).toBeCloseTo(0, 6); continue; } // through the hole into the room
        expect(more, `${i}`).toBeGreaterThan(0); expect(Math.abs(fell - 12 - 75 * Math.min(1, more / 1.2) - (i === 3 ? 18 : 0)), `${i}: ${fell} for ${more}`).toBeLessThan(0.51); // a dozen at least, then as much as has gone, and some more when it is through
      }
      rest(s); const all = [...s.damage.bits.each()]; expect(s.damage.bits.moving).toBe(0); expect(all.every((p) => p.lies && p.z > 0 && p.z < 9)).toBe(true); expect(all.every((p) => p.low < 0.45)).toBe(true); // on the ground, or on the heap
      sum += all.length; below += all.filter((p) => p.z < 3 && Math.abs(p.x) < 3).length;
      s.damage.clear(); expect(s.damage.bits.count).toBe(0); expect(s.damage.bits.mesh.count).toBe(0);
    }
    expect(below).toBeGreaterThan(sum * 0.6); // most of it right under the holes: 0.71 of it, and 0.04 more or less at a single one
  });
  it('lands on what sticks out of the wall', () => {
    const s = street(), sill = box(6, 0.1, 1.6, 0, 3, 0.8); s.house.parent!.add(sill); for (let i = 0; i < 4; i++) shoot(s, 0, 5);
    let was = [...s.damage.bits.each()]; expect(was.every((p) => p.y > 3.05)).toBe(true);
    // None goes through it. One that slides over its edge may bounce back below it.
    for (let t = 0; t < 8; t += 1 / 60) { rest(s, 1 / 60); const now = [...s.damage.bits.each()]; expect(now.length).toBe(was.length); now.forEach((p, i) => { if (was[i].y > 3.05 && p.y <= 3.05) expect(p.z > 1.6 || Math.abs(p.x) > 3, `${p.x} ${p.y} ${p.z}`).toBe(true); }); was = now; }
    expect(was.filter((p) => p.low > 3.04).length).toBeGreaterThan(was.length * 0.3);
  });
  it('never comes to more than there may be, however much one shoots', () => {
    const s = street(); for (let i = 0; i < 120; i++) { shoot(s, -8 + (i % 9) * 2, 3 + (i % 4) * 2); for (let k = 0; k < 8; k++) s.damage.update(V(0, 2, 12), 1 / 60); expect(s.damage.bits.count).toBeLessThanOrEqual(MANY.all); expect(s.damage.bits.moving).toBeLessThanOrEqual(MANY.moving); }
    expect(s.damage.bits.count).toBeGreaterThan(MANY.all * 0.6); rest(s, 4); expect(s.damage.bits.count).toBeLessThanOrEqual(MANY.all);
  });
  it('of a tram goes with it into the room, not through its walls, and is pushed aside by what drives there', () => {
    let before = 0, after = 0; const HOUSES = 5; // some 12 pieces lie in the way at each, but at a single one it may be 3
    for (let k = 0; k < HOUSES; k++) {
      const s = street(); expect(s.damage.open({ x: 0, y: 0, z: 0, nx: 0, nz: 1 }, 14, 0, -1, s.walls, 0.4)).toBe(true); s.damage.settle(); rest(s); const all = [...s.damage.bits.each()];
      expect(all.some((p) => p.z < -1)).toBe(true); expect(all.some((p) => p.z > 0.5)).toBe(true); expect(all.every((p) => p.z > -15.9)).toBe(true); expect(s.damage.bits.moving).toBe(0);
      const by = (l: typeof all) => l.filter((p) => Math.abs(p.x) < 0.8 && p.z > 0 && p.z < 4).length; before += by(all);
      for (let z = 6; z > -1; z -= 0.1) { s.damage.under = { ground: () => 0, movers: [0, 0, z, 1.4, 0, -6], many: 1 }; s.damage.update(V(0, 2, 12), 1 / 60); } s.damage.under = { ground: () => 0 }; rest(s, 5); after += by([...s.damage.bits.each()]);
    }
    expect(before).toBeGreaterThan(4 * HOUSES); expect(after).toBeLessThan(before / 2);
  });
});

describe('a tram with the boost on', () => {
  /** Houses in a row, one behind the other, whose fronts stand at these z and are so deep. */
  const row = (...houses: [number, number][]) => {
    const town = new THREE.Group(), walls = new Walls(), scene = new THREE.Scene(), all = houses.map(([z, deep]) => box(30, 12, deep, 0, 6, z - deep / 2)); town.add(...all); scene.add(town);
    for (const h of all) walls.addShape(h, h.geometry.attributes.position.array, h.geometry.index!.array, h.matrixWorld.elements); const damage = new Damage([town], () => 0); scene.add(damage.group); return { scene, walls, damage, all };
  };
  const drive = (s: ReturnType<typeof row>, v: number, turn = 0, train = false) => {
    const ground = { height: () => 0, touch: (...a: Parameters<Ground['touch']>) => s.walls.touch(...a) }, dx = Math.sin(turn), dz = -Math.cos(turn), from = (back: number) => ({ x: -dx * (8 + back), y: 0, z: -dz * (8 + back), dx, dz }), l = train ? new Train(ground, from, v, 'clear', MX6) : new Loose(ground, from, v); let boost = true;
    l.landed(); l.breaks = (w, speed) => { const way = l.v < 0 ? -1 : 1, p = l.pose(way > 0 ? 0 : TRAM.length), hard = boost && way > 0 ? Math.abs(l.v) : undefined, left = s.damage.ram(w, speed, p.dx * way, p.dz * way, s.walls, hard); return left ? Math.max(Math.abs(l.v) * left, hard === undefined ? 0 : HURT.boosted.least) : undefined; };
    const go = (gas: number, seconds: number, on = false, steer = 0) => { boost = on; let least = Infinity; for (let t = 0; t < seconds; t += 1 / 60) { l.step(1 / 60, { ...IDLE, gas, boost: on, turn: steer }); const p = l.pose(0); if (Math.abs(l.v) > 3 && s.damage.inside(p.x, p.z)) l.v *= Math.exp(-(on ? HURT.boosted.drag : HURT.drag) / 60); if (on && l.v > 0) l.v *= s.damage.ahead(p, l.v, p.dx, p.dz, s.walls) || 1; least = Math.min(least, l.v); } return least; };
    return { l, go };
  };
  it('goes in at the front, through the house and out at the back, and through one house after the other', () => {
    for (const train of [false, true]) for (const [v, turn] of [[12, 0], [50, 0], [25, 0.4], [30, -0.5]]) {
      const s = row([0, 16], [-16, 12], [-40, 14], [-55, 30]), d = drive(s, v, turn, train), where = `${train} ${v} ${turn}`; const least = d.go(1, 6, true); expect(least, where).toBeGreaterThan(5); expect(d.l.pose(0).z, where).toBeLessThan(-90);
      s.damage.settle(); s.scene.updateMatrixWorld(true); if (!turn) for (const y of [1, 2.5]) expect(strike(s.scene, V(0, y, 10), V(0, 0, -1), 105).map((h) => `${h.at.z.toFixed(2)} ${s.damage.group.children.indexOf(h.on)}`), where).toEqual([]); // one looks right through all of them
    }
  });
  it('gets out again after it has stopped in there, however it is steered', () => {
    for (const steer of [0, 1, -1]) for (const wait of [0.8, 1.5]) {
      const s = row([0, 40]), d = drive(s, 14); d.go(0.3, wait); d.go(0, 4); expect(Math.abs(d.l.v)).toBeLessThan(1); expect(s.damage.inside(d.l.pose(0).x, d.l.pose(0).z)).toBe(true);
      d.go(1, 7, true, steer); const p = d.l.pose(0); expect(p.z < -40 || Math.abs(p.x) > 15 || p.z > 0, `${steer} ${wait}: ${p.x.toFixed(1)} ${p.z.toFixed(1)}`).toBe(true);
    }
  });
  it('without it the tram may stay in there, and backs out', () => {
    const s = row([0, 40]), d = drive(s, 14); d.go(0.3, 4); expect(d.l.pose(0).z).toBeGreaterThan(-40); d.go(-1, 7); expect(d.l.pose(0).z).toBeGreaterThan(5);
  });
  it('slides on along a front, and does not break all of it', () => {
    const s = row([0, 16]), l = drive(s, 20, Math.PI / 2 - 0.12); l.go(1, 0.6, true); expect(s.damage.count).toBeLessThanOrEqual(1);
  });
  it('leaves all houses open on a long way, and they are whole again afterwards', () => {
    const s = row(...Array.from({ length: 14 }, (_, i): [number, number] => [-i * 26, 18])), d = drive(s, 40), whole = s.all.map((h) => area(h.geometry)); d.go(1, 12, true); expect(d.l.pose(0).z).toBeLessThan(-14 * 26);
    s.damage.settle(); s.scene.updateMatrixWorld(true); expect(strike(s.scene, V(0, 2, 10), V(0, 0, -1), 370)).toHaveLength(0); s.damage.clear(); s.all.forEach((h, i) => expect(area(h.geometry)).toBeCloseTo(whole[i], 3)); expect(s.walls.clear(0, 5, 0, -400, 2)).toBeLessThan(0.02);
  });
  it('is held by a hill, also in a house', () => {
    const s = row([0, 40]), damage = new Damage([s.scene.children[0]], (_x, z) => (z < -12 ? 6 : 0)); expect(damage.ram({ x: 0, y: 0, z: 0, nx: 0, nz: 1 }, 14, 0, -1, s.walls, 14)).toBeGreaterThan(0);
    expect(damage.ram({ x: 0, y: 0, z: -12, nx: 0, nz: 1 }, 14, 0, -1, s.walls, 14)).toBe(0);
  });
  it('is held by a tunnel or a bridge that runs through a house', () => {
    for (const z of [0, -9]) { const s = row([0, 40]); s.walls.add('bridge', -20, z + 0.05, 20, z + 0.05, -2, 8); const d = drive(s, 30); d.go(1, 5, true); expect(d.l.pose(0).z).toBeGreaterThan(z - 0.2); expect(s.walls.clear(0, z + 1, 0, z - 0.2, 2)).toBeLessThan(1); }
  });
  it('goes in round the corner from a room that is open already', () => {
    const s = row([0, 16]); s.damage.open({ x: 11, y: 0, z: 0, nx: 0, nz: 1 }, 20, 0, -1, s.walls, 0.3); expect(s.damage.inside(14, -6)).toBe(true);
    const side = { x: 15, y: 0, z: -6, nx: 1, nz: 0 }; expect(s.damage.ram(side, 6, -1, 0, s.walls)).toBe(0); expect(s.damage.ram(side, 0.2, -1, 0, s.walls, 0.2)).toBeGreaterThan(0);
  });
  /** A house whose walls stand along these corners, seen from above, running so that their fronts face out. */
  const built = (...plans: [number, number][][]) => {
    const town = new THREE.Group(), walls = new Walls(), scene = new THREE.Scene(); scene.add(town);
    for (const plan of plans) { const at: number[] = []; plan.forEach(([x, z], i) => { const [u, w] = plan[(i + 1) % plan.length]; at.push(x, -1, z, u, -1, w, u, 12, w, x, -1, z, u, 12, w, x, 12, z); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex([...Array(at.length / 3).keys()]); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); m.updateMatrixWorld(true); town.add(m); walls.addShape(m, at, g.index!.array, m.matrixWorld.elements); }
    const damage = new Damage([town], () => 0); scene.add(damage.group); return { scene, walls, damage };
  };
  const within = (plan: [number, number][], x: number, z: number) => { let odd = false; plan.forEach(([ax, az], i) => { const [bx, bz] = plan[(i + 1) % plan.length]; if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) odd = !odd; }); return odd; };
  it('the rooms in there never come out of the house, whatever its shape', () => {
    const plans: [number, number][][] = [[[-12, 0], [12, 0], [12, -5], [-12, -16]], [[-12, 0], [12, 0], [12, -18], [1, -18], [1, -8], [-12, -8]], [[-3, 0], [9, 0], [14, -14], [-8, -14]]];
    for (const [i, plan] of plans.entries()) for (const x of [-1, 0, 3]) {
      const s = built(plan); expect(s.damage.ram({ x, y: 0, z: 0, nx: 0, nz: 1 }, 30, 0, -1, s.walls, 30), `${i} ${x}`).toBeGreaterThan(0); s.damage.settle(); s.scene.updateMatrixWorld(true); let seen = 0;
      for (const o of s.damage.group.children) { const m = o as THREE.Mesh; if (!m.isMesh || m === s.damage.bits.mesh) continue; const p = m.geometry.attributes.position, q = V(0, 0, 0); for (let k = 0; k < p.count; k++) { q.fromBufferAttribute(p as THREE.BufferAttribute, k).applyMatrix4(m.matrixWorld); if (q.z > -1.4) continue; seen++; /* so far in are shop windows and their corners */ expect(within(plan, q.x, q.z), `${i} ${x}: ${q.x.toFixed(2)} ${q.z.toFixed(2)}`).toBe(true); } }
      expect(seen, `${i} ${x}`).toBeGreaterThan(50);
    }
  });
  it('goes into a house whose front is drawn before or behind the wall one bumps into', () => {
    for (const off of [2.2, 3.6, -2.6, -5.5]) {
      const s = street(); s.house.position.z += off; s.house.updateMatrixWorld(true); const whole = area(s.house.geometry);
      expect(s.damage.ram({ x: 0, y: 0, z: 0, nx: 0, nz: 1 }, 20, 0, -1, s.walls, 20), `${off}`).toBeGreaterThan(0); s.damage.settle();
      expect(whole - area(s.house.geometry), `${off}`).toBeGreaterThan(8); expect(s.walls.clear(0, 3, 0, -3, 2), `${off}`).toBe(1); expect(strike(s.scene, V(0, 1.5, 12), V(0, 0, -1), 60).at(-1)!.far, `${off}`).toBeGreaterThan(14);
    }
  });
  it('walls in a house that no one sees give way, but not one out in the open', () => {
    const s = street(), whole = area(s.house.geometry), add = (z: number, w = 18, x = 0) => { const b = box(w, 12, 6, x, 6, z - 3), g = b.geometry; s.walls.addShape(b, g.attributes.position.array, g.index!.array, b.matrixWorld.elements); return { x: 0, y: 0, z, nx: 0, nz: 1 }; };
    add(-3, 5, 5.5); add(-3, 5, -5.5); // two more beside the way there, so that one sees few backs of walls
    const inside = add(-8), outside = add(40); expect(s.walls.clear(0, -6, 0, -11, 2)).toBeLessThan(1);
    expect(s.damage.ram(inside, 20, 0, -1, s.walls, 20)).toBeGreaterThan(0); s.damage.settle(); expect(s.walls.clear(0, -6, 0, -11, 2)).toBe(1); expect(area(s.house.geometry)).toBeCloseTo(whole, 3); expect(s.damage.inside(0, -10)).toBe(true);
    expect(s.damage.ram(outside, 20, 0, -1, s.walls, 20)).toBe(0); expect(s.walls.clear(0, 42, 0, 38, 2)).toBeLessThan(1);
  });
  it('a wall round a yard has no room behind it', () => {
    const s = built([[-20, 0], [20, 0], [20, -0.3], [-20, -0.3]], [[-20, -14], [20, -14], [20, -30], [-20, -30]]); expect(s.damage.ram({ x: 0, y: 0, z: 0, nx: 0, nz: 1 }, 20, 0, -1, s.walls, 20)).toBeGreaterThan(0); expect(s.damage.inside(0, -4)).toBe(false); expect(s.walls.clear(0, 3, 0, -13, 2)).toBe(1); expect(s.walls.clear(0, 3, 0, -20, 2)).toBeLessThan(0.8);
  });
});
