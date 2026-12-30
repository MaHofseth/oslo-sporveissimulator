import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Afoot, STRIDE, Steps, type Walks } from '../src/body/afoot';
import { Driving } from '../src/body/driving';
import { Form, type Leg, SHOE, SHOULDER } from '../src/body/form';
import { type Arm, CAB_SHOULDER, lapped, Seated, SITS, stance } from '../src/body/seated';
import { Hands, type HandsHost } from '../src/hands';
import { LeverHand } from '../src/vehicle/cab/hand';
import { LEVER } from '../src/vehicle/cab/model';
import { follows, Part, shows } from '../src/body/veil';
import { DESK as SL79_DESK } from '../src/vehicle/sl79/desk';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EYES = V(0, 2.2, 0), CABS = Object.keys(SITS) as (keyof typeof SITS)[];
const corners = (g: THREE.BufferGeometry) => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => V().fromBufferAttribute(p, i)); };
/** How many of its triangles face the way their normals say. */
function facing(g: THREE.BufferGeometry): number {
  const p = corners(g), n = g.attributes.normal, i = g.index!, a = V(), b = V(), m = V(); let good = 0, all = 0;
  for (let k = 0; k < i.count; k += 3) {
    const [x, y, z] = [0, 1, 2].map((j) => p[i.getX(k + j)]); a.subVectors(y, x); b.subVectors(z, x); a.cross(b); if (a.lengthSq() < 1e-16) continue;
    all++; if (a.dot(m.fromBufferAttribute(n, i.getX(k))) > 0) good++;
  }
  return good / all;
}
const tram = (notch: number, v = 0) => ({ notch, v, farebrems: false });
const walks = (more: Partial<Walks> = {}): Walks => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: -1.2, walked: 0, speed: 0, pace: { x: 0, z: 0 }, under: () => 0, ...more });
/** Walks for so long the way it looks. */
function walk(w: Walks, seconds: number, v: number, each: (dt: number) => void, dt = 1 / 60): void {
  w.speed = v; w.pace = { x: -Math.sin(w.yaw) * v, z: -Math.cos(w.yaw) * v };
  for (let t = 0; t < seconds; t += dt) { w.x += w.pace.x * dt; w.z += w.pace.z * dt; w.walked += v * dt; each(dt); }
}

describe('the body in a seat', () => {
  it.each(CABS)('of the %s is out of the way of the eyes, wherever they look', (k) => {
    const s = new Seated(SITS[k], new THREE.MeshBasicMaterial()), near = 0.15, way = V();
    for (const m of [s.body, s.right]) for (const p of corners(m.geometry)) {
      p.sub(EYES); expect(p.y).toBeLessThan(-0.13);
      // As far ahead as the picture begins, so that nothing of it is cut open, looking any way down to where the mouse stops.
      for (const pitch of [-0.1, -0.7, -1.3]) for (const yaw of [0, 1, 2, 3]) {
        way.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); const deep = p.dot(way), across = Math.sqrt(Math.max(0, p.lengthSq() - deep * deep));
        if (across < deep * Math.tan(0.65)) expect(deep, `${k} ${pitch} ${yaw}`).toBeGreaterThan(near);
      }
    }
  });
  it.each(CABS)('of the %s sits on it with the feet on the floor or the pedals, and with hands on the thighs', (k) => {
    const { shoulder, hip, legs } = stance(SITS[k]), a = lapped(SITS[k]);
    expect(Math.hypot(shoulder.y - CAB_SHOULDER[0], shoulder.z - CAB_SHOULDER[1])).toBeLessThan(0.03); expect(shoulder.distanceTo(hip)).toBeGreaterThan(0.32);
    for (const l of legs) {
      expect(l.hip.distanceTo(l.knee)).toBeGreaterThan(0.38); expect(l.hip.distanceTo(l.knee)).toBeLessThan(0.52);
      expect(l.knee.distanceTo(l.ankle)).toBeGreaterThan(0.38); expect(l.knee.distanceTo(l.ankle)).toBeLessThan(0.58);
      expect(l.heel.y + l.along.y * SHOE).toBeCloseTo(SITS[k].toe[0], 1);
    }
    const on = legs[1].hip.clone().lerp(legs[1].knee, SITS[k].lap); expect(a.wrist.distanceTo(on)).toBeLessThan(0.13); expect(a.wrist.y).toBeGreaterThan(on.y);
  });
  it('has its skin and cloth outwards, and the pieces are where they belong', () => {
    const { body, right } = new Seated(SITS.sl18, new THREE.MeshBasicMaterial());
    expect(facing(body.geometry)).toBeGreaterThan(0.97); expect(facing(right.geometry)).toBeGreaterThan(0.97);
    const chest = new THREE.Raycaster(V(0.03, 1.8, -1), V(0, 0, 1)).intersectObject(new THREE.Mesh(body.geometry))[0]; expect(chest.point.z).toBeLessThan(0.05); expect(chest.face!.normal.z).toBeLessThan(-0.5);
  });
  it('has the arm that moves the controller on its shoulder, and lies it on the thigh when it is not needed', () => {
    const hand = new LeverHand({ hinge: LEVER, r: 0.0235, reach: 0.138 }, SITS.sl18), mesh = hand.wear(new THREE.MeshStandardMaterial());
    hand.follow(0); expect(mesh.visible).toBe(false); expect(hand.body).toBeUndefined(); // nobody has sat down yet
    hand.step(0.1, tram(0), false); hand.follow(0); expect(mesh.visible).toBe(true); expect(hand.held).toBe(0);
    const rest = hand.wrist.clone(); expect(rest.distanceTo(hand.body!.arm.wrist)).toBeLessThan(1e-6); expect(hand.turn.angleTo(hand.body!.arm.turn)).toBeLessThan(1e-3);
    // No corner on the way there, and the shoulder within the cloth of the jacket all the time.
    const was = rest.clone(); let far = 0;
    for (let i = 0; i < 60; i++) { hand.step(0.01, tram(1), false); hand.follow(0); far = Math.max(far, was.distanceTo(hand.wrist)); was.copy(hand.wrist); expect(hand.shoulder.distanceTo(V(SHOULDER, ...CAB_SHOULDER))).toBeLessThan(0.12); }
    expect(far).toBeLessThan(0.05); expect(hand.held).toBe(1);
    hand.show(false); expect(mesh.visible).toBe(false); hand.show(true); expect(mesh.visible).toBe(true); hand.away(); expect(mesh.visible).toBe(false); hand.show(true); expect(mesh.visible).toBe(false);
  });
  it('holds the wheel of the car wherever it is turned', () => {
    const middle = V(-0.41, 0.985, -0.95), d = new Driving({ middle, lean: -0.42, r: 0.185 }, -0.41), back = new THREE.Matrix4().makeRotationX(-0.42).setPosition(middle).invert(), hands = d.group.children.filter((c) => c !== d.group.children[0]) as THREE.Mesh[];
    for (const turned of [-4, -1, 0, 0.5, 2.5]) {
      d.steer(turned);
      hands.forEach((m) => {
        // How far the skin is from the middle of the rim: round it, and not in it.
        let near = Infinity; for (const p of corners(m.geometry)) { p.add(m.position).applyMatrix4(back); near = Math.min(near, Math.hypot(Math.hypot(p.x, p.y) - 0.185, p.z)); }
        expect(near, `at ${turned}`).toBeGreaterThan(0.007); expect(near, `at ${turned}`).toBeLessThan(0.02);
      });
    }
  });
});

describe('what is seen of it', () => {
  /** Every corner in the world of what somebody has on, with the part it belongs to. */
  const all = (meshes: readonly THREE.Object3D[]) => meshes.flatMap((o) => { const m = o as THREE.Mesh, { part, turns } = m.geometry.attributes; m.updateWorldMatrix(true, false); return corners(m.geometry).map((p, i) => ({ p: p.applyMatrix4(m.matrixWorld), part: part?.getX(i) ?? Part.Arm, turns: turns?.getX(i) ?? 0 })); });
  const wheel = { middle: V(-0.41, 0.985, -0.95), lean: -0.42, r: 0.185 };
  const lever = (k: keyof typeof SITS) => { const hand = new LeverHand({ hinge: LEVER, r: 0.0235, reach: 0.138 }, SITS[k]), mesh = hand.wear(new THREE.MeshStandardMaterial()); for (let i = 0; i < 40; i++) hand.step(0.05, tram(1), false); hand.follow(0); return [mesh, ...mesh.children]; };
  const places: [string, THREE.Vector3, number, () => THREE.Object3D[]][] = [
    ...CABS.map((k) => [k, EYES, SITS[k].shoulder[0], () => (k === 'shunt' ? (({ body, right }) => [body, right])(new Seated(SITS[k], new THREE.MeshBasicMaterial())) : lever(k))] as [string, THREE.Vector3, number, () => THREE.Object3D[]]),
    ['van', V(-0.41, 1.5, -0.4), 1.25, () => { const d = new Driving(wheel, -0.41); d.steer(0.6); return [...d.group.children]; }],
    ['foot', V(0, 1.65, 0), 1.4, () => { const b = new Afoot(); b.update(0.016, walks(), 1.65); return [...b.group.children]; }],
  ];
  const lean = (eyes: THREE.Vector3, y: number) => { const s = eyes === EYES ? CABS.map((k) => stance(SITS[k])).find((c) => c.shoulder.y === y)! : undefined; return s ?? (y === 1.4 ? { shoulder: V(0, 1.4, 0.17), hip: V(0, 0.925, 0.17) } : { shoulder: V(-0.41, 1.25, -0.345), hip: V(-0.41, 0.785, -0.12) }); };
  it.each(places)('from the eyes in the %s has neither neck, collar nor the top of a shoulder in it, wherever the head turns', (_, eyes, shoulder, on) => {
    // The chest straight below the chin may be there while one looks ahead, but nothing of the collar or the neck:
    // the collar began 45 mm over the shoulders, along the way the body leans.
    const { shoulder: from, hip } = lean(eyes, shoulder), rise = from.clone().sub(hip).normalize();
    for (const { p, part } of all(on())) if (part >= Part.Chest && part < 1.5) expect(p.sub(from).dot(rise)).toBeLessThan(0.045);
    const camera = new THREE.PerspectiveCamera(100, 2.4, 0.05, 10), high = all(on()).filter(({ p, part }) => p.z > eyes.z - 0.3 && p.y > shoulder - (part < 0.5 ? 0.02 : 0.05) && (part < 0.5 || part > 1.3)), q = V(); let met = 0;
    expect(high.length).toBeGreaterThan(100);
    for (let yaw = -3.1; yaw < 3.2; yaw += 0.2) for (let pitch = -1.55; pitch < 0.7; pitch += 0.15) {
      camera.position.copy(eyes); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld();
      for (const c of high) { const { part } = c, p = follows(c.p.clone(), c.turns, eyes, yaw); q.copy(p).project(camera); if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || Math.abs(q.z) > 1) continue; met++; if (shows(part, p.distanceTo(eyes), yaw, pitch)) throw new Error(`${yaw.toFixed(1)} ${pitch.toFixed(2)}: ${p.toArray().map((v) => v.toFixed(2))} at ${p.distanceTo(eyes).toFixed(3)}`); }
    }
    expect(met).toBeGreaterThan(0);
  });
  it('is the lap, the shins, the hands and the chest, wherever one looks', () => {
    const parts = all(lever('sl79')), is = (yaw: number, part: Part) => parts.filter((c) => Math.floor(c.part) === part && shows(c.part, follows(c.p.clone(), c.turns, EYES, yaw).distanceTo(EYES), yaw) === 1);
    expect(is(0, Part.Chest).some(({ p }) => p.y > 1.85 && p.z < 0)).toBe(true); for (const yaw of [0.7, 1.2, 1.9]) expect(is(yaw, Part.Chest).filter((c) => c.part < 1.25).length).toBe(parts.filter((c) => c.part >= Part.Chest && c.part < 1.25).length);
    for (const yaw of [0, 1.9]) { expect(is(yaw, Part.Lap).length).toBe(parts.filter((c) => c.part === Part.Lap).length); expect(is(yaw, Part.Arm).length).toBeGreaterThan(100); }
  });
  it('turns its shoulders with the head and leaves its hips where they are, so that one looks down one\'s own front', () => {
    for (const [name, eyes, shoulder, on] of places) {
      const parts = all(on()), { shoulder: from, hip } = lean(eyes, shoulder), rise = from.clone().sub(hip).normalize(), up = (p: THREE.Vector3) => p.clone().sub(from).dot(rise), way = V();
      const chest = parts.filter((c) => c.part >= Part.Chest && c.part < 1.1 && Math.abs(up(c.p) + 0.05) < 0.05);
      expect(chest.length, name).toBeGreaterThan(20);
      for (const yaw of [-2, -0.8, 0.8, 1.6, 2]) {
        const lag = chest.map(({ p, turns }) => { way.copy(p).sub(eyes).setY(0); const a = Math.atan2(way.x, way.z); way.copy(follows(p.clone(), turns, eyes, yaw)).sub(eyes).setY(0); const d = Math.atan2(way.x, way.z) - a - yaw; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); });
        expect(Math.max(...lag), `${name} ${yaw}`).toBeLessThan(0.3);
      }
      for (const c of parts) if (c.part < 0.5 || up(c.p) < -from.distanceTo(hip)) expect(c.turns).toBeLessThan(0.01);
    }
  });
  it.each(places.filter(([n]) => n !== 'foot'))('is never open: from the eyes in the %s one sees no inside of the clothes, and nothing half clear in the middle of the chest', (_, eyes, __, on) => {
    const parts = on() as THREE.Mesh[], ray = new THREE.Raycaster(), to = V(); let met = 0;
    for (const o of parts) { o.updateWorldMatrix(true, false); (o.material as THREE.Material).side = THREE.DoubleSide; }
    const bodies = parts.filter((o) => o.geometry.attributes.turns).map((o) => ({ o, was: all([o]), back: o.matrixWorld.clone().invert() }));
    expect(bodies.length).toBe(1);
    for (const yaw of [-1.9, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.9]) {
      for (const { o, was, back } of bodies) { const { position } = o.geometry.attributes; was.forEach((c, i) => { follows(to.copy(c.p), c.turns, eyes, yaw).applyMatrix4(back); position.setXYZ(i, to.x, to.y, to.z); }); o.geometry.computeBoundingSphere(); }
      for (let up = -1.5; up < -0.6; up += 0.09) for (let aside = -0.5; aside < 0.55; aside += 0.125) {
        ray.set(eyes, to.set(aside, 0, -1).applyEuler(new THREE.Euler(up, yaw, 0, 'YXZ')).normalize());
        const hit = bodies.flatMap(({ o }) => ray.intersectObject(o, false)).map((k) => { const { part } = (k.object as THREE.Mesh).geometry.attributes, f = k.face!; return { far: k.distance, part: Math.max(...[f.a, f.b, f.c].map((v) => part.getX(v))), out: f.normal.dot(ray.ray.direction) < 0, at: k.point }; }).filter((k) => shows(k.part, k.far, yaw, up) > 0.01).sort((a, b) => a.far - b.far)[0];
        if (!hit) continue; met++;
        // At the edge of a shoulder that fades there may be a little of its inside, which is dark.
        if (hit.part < 1.25 || hit.part === Part.Lap) expect(hit.out, `${yaw} ${up.toFixed(2)} ${aside} ${hit.part} ${hit.at.toArray().map((v) => v.toFixed(2))}`).toBe(true);
        if (hit.part >= Part.Chest && hit.part < 1.25) expect(shows(hit.part, hit.far, yaw, up)).toBe(1);
      }
    }
    expect(met).toBeGreaterThan(30);
  });
  it('has whole forearms where the head is turned, which fade from the elbow up without an end', () => {
    for (const k of ['sl18', 'sl79', 'sl95', 'mx3000'] as const) {
      const arms = all(lever(k)).filter((c) => c.part < 0.5).map((c) => ({ ...c, up: c.part / 0.24 })); expect(Math.max(...arms.map((c) => c.up))).toBeGreaterThan(1.9);
      for (const [yaw, pitch] of [[1.2, -0.8], [1.9, -0.7], [-1.6, 0], [0, -1.2]]) {
        const drawn = (from: number, to: number) => arms.filter((c) => c.up >= from && c.up < to).map((c) => shows(c.part, c.p.distanceTo(EYES), yaw, pitch));
        expect(Math.min(...drawn(0, 0.7)), `${k} ${yaw}`).toBeGreaterThan(0.95); expect(Math.max(...drawn(1.36, 3)), `${k} ${yaw}`).toBe(0);
        expect(drawn(0.8, 1.3).filter((n) => n > 0.1 && n < 0.9).length, `${k} ${yaw}`).toBeGreaterThan(10);
      }
    }
  });
  it('leaves the lamps for low sand and the air gauge in the SL79 in sight', () => {
    const { m, w, h } = SL79_DESK.faces.rear, ray = new THREE.Raycaster(), to = V(), on = lever('sl79') as THREE.Mesh[], was = on.map((o) => all([o])); for (const o of on) { o.updateMatrixWorld(true); (o.material as THREE.Material).side = THREE.DoubleSide; }
    for (const u of [0.05, 0.25, 0.5, 0.75, 0.95]) for (const v of [0.2, 0.5, 0.8]) {
      to.set((u - 0.5) * w, (0.5 - v) * h, 0).applyMatrix4(m).sub(EYES); const far = to.length(), yaw = Math.atan2(-to.x, -to.z); on.forEach((o, i) => { const { position, turns } = o.geometry.attributes, back = o.matrixWorld.clone().invert(); if (turns) was[i].forEach((c, k) => { const p = follows(c.p.clone(), c.turns, EYES, yaw).applyMatrix4(back); position.setXYZ(k, p.x, p.y, p.z); }); o.geometry.computeBoundingSphere(); }); ray.set(EYES, to.normalize());
      const met = ray.intersectObjects(on, false).filter((k) => k.distance < far && shows((k.object as THREE.Mesh).geometry.attributes.part?.getX(k.face!.a) ?? Part.Arm, k.distance, yaw));
      expect(met.map((k) => `${u} ${v} ${k.point.toArray().map((x) => x.toFixed(2))} ${yaw.toFixed(2)}`)).toEqual([]);
    }
  });
});

describe('the body on foot', () => {
  it('puts a foot down for every step that is heard, and leaves it there while the body goes on', () => {
    const w = walks({ yaw: 0.7 }), s = new Steps(); s.go(0.016, w); let slid = 0, landed = 0, since = 0, up: number | undefined;
    const was = s.feet.map((f) => ({ x: f.x, z: f.z }));
    walk(w, 1, 2, (dt) => s.go(dt, w)); walk(w, 8, 2, (dt) => {
      s.go(dt, w); const high = s.feet[0].lift > s.feet[1].lift ? 0 : 1, down = 1 - high; if (up !== undefined && up !== high) { landed++; since = 0; } else if (up !== undefined && since++ > 3) { const f = s.feet[down]; slid = Math.max(slid, Math.hypot(w.x + f.x - was[down].x, w.z + f.z - was[down].z)); } up = high;
      s.feet.forEach((f, i) => { was[i] = { x: w.x + f.x, z: w.z + f.z }; expect(Math.hypot(f.x, f.z)).toBeLessThan(STRIDE * 0.75); });
    });
    expect(Math.abs(landed - 16 / STRIDE)).toBeLessThan(2); expect(slid).toBeLessThan(0.002);
  });
  it('can be made ahead of time, a piece at a time, and is the same then', () => {
    const whole = new Afoot(), pieces = new Afoot(), all = (b: Afoot) => b.group.children.map((o) => Array.from((o as THREE.Mesh).geometry.attributes.position.array)); let n = 0;
    while (!pieces.ready) { pieces.prepare(); n++; expect(pieces.group.visible).toBe(false); expect(n).toBeLessThan(10); }
    expect(n).toBeGreaterThan(2); expect(pieces.group.children.length).toBe(3); const made = [...pieces.group.children];
    for (const b of [whole, pieces]) b.update(0.016, walks(), 1.65);
    expect(pieces.group.children).toEqual(made); expect(all(pieces)).toEqual(all(whole)); expect(pieces.group.children.every((o) => !o.frustumCulled)).toBe(true);
  });
  it('stands still when the player does, with both feet under it', () => {
    const w = walks(), s = new Steps(); s.go(0.016, w); walk(w, 2.13, 2, (dt) => s.go(dt, w)); walk(w, 1.5, 0, (dt) => s.go(dt, w));
    expect(s.still).toBe(true); const was = JSON.stringify(s.feet); walk(w, 1, 0, (dt) => s.go(dt, w)); expect(JSON.stringify(s.feet)).toBe(was);
    s.feet.forEach((f, i) => { expect(f.lift).toBeLessThan(0.005); expect(f.x).toBeCloseTo(i ? 0.1 : -0.1, 1); expect(Math.abs(f.z)).toBeLessThan(0.06); });
  });
  it('turns with the eyes, a little behind them, and never so far that it would be seen from the side', () => {
    const w = walks(), s = new Steps(); s.go(0.016, w); w.yaw = 1.5; s.go(0.016, w); expect(1.5 - s.yaw).toBeGreaterThan(0.3); expect(1.5 - s.yaw).toBeLessThan(0.56);
    walk(w, 2, 0, (dt) => s.go(dt, w)); expect(s.yaw).toBeCloseTo(1.5, 2); for (const f of s.feet) expect(Math.abs(f.yaw - 1.5)).toBeLessThan(0.45);
  });
  it('has no shoe down in a step, up or down the stairs, once it stands', () => {
    const stair = (_: number, z: number) => Math.max(0, Math.min(15, Math.floor(-z / 0.3))) * 0.17; let stood = 0;
    for (const way of [1, -1]) {
      const from = way > 0 ? 0.5 : -5, w = walks({ under: stair, z: from, yaw: way > 0 ? 0 : Math.PI }), b = new Afoot(), dt = 1 / 60, still = [0, 0], was = [NaN, NaN]; w.y = stair(0, from);
      for (let i = 0; i < 260; i++) {
        w.speed = 1.3; w.pace = { x: 0, z: -1.3 * way }; w.z -= way * 1.3 * dt; w.walked += 1.3 * dt; w.y += (stair(0, w.z) - w.y) * Math.min(1, dt * 14); b.update(dt, w, w.y + 1.65);
        b.steps.feet.forEach((f, k) => {
          const at = w.z + f.z; still[k] = Math.abs(at - was[k]) < 1e-6 ? still[k] + 1 : 0; was[k] = at; if (still[k] < 10 || Math.abs(f.pitch) > 0.02) return;
          const l = (b as unknown as { legs: Leg[] }).legs[k]; stood++;
          for (const u of [0, 0.12, 0.24]) { const p = l.heel.clone().addScaledVector(l.along, u).applyMatrix4(b.group.matrixWorld); expect(p.y - stair(0, p.z), `${way} foot ${k} at ${p.z.toFixed(2)}, ${u}`).toBeGreaterThan(-0.03); }
        });
      }
    }
    expect(stood).toBeGreaterThan(60);
  });
  it('has its soles on the ground, on stairs too, and is all below the eyes', () => {
    const stair = (_: number, z: number) => Math.max(0, Math.floor(-z / 0.3)) * 0.16, w = walks({ under: stair }), b = new Afoot(), v = V();
    b.update(0.016, w, 1.65);
    walk(w, 4, 1.4, (dt) => {
      w.y += (stair(0, w.z) - w.y) * Math.min(1, dt * 14); const a = b.update(dt, w, w.y + 1.65);
      let low = Infinity, high = -Infinity; const p = (b.group.children[0] as THREE.Mesh).geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i); low = Math.min(low, v.y); high = Math.max(high, v.y); }
      const lowest = Math.min(...b.steps.feet.map((f) => stair(0, w.z + f.z))) - w.y;
      expect(low).toBeGreaterThan(lowest - 0.03); expect(low).toBeLessThan(lowest + 0.2); expect(high).toBeLessThan(1.5); expect(a.shoulder.y).toBeCloseTo(w.y + 1.4, 3);
    });
  });
  it('has its cloth outwards, and is only drawn when one looks down', () => {
    const b = new Afoot(), w = walks(); b.update(0.016, w, 1.65); expect(b.group.visible).toBe(true); expect(facing((b.group.children[0] as THREE.Mesh).geometry)).toBeGreaterThan(0.97);
    w.pitch = 0; b.update(0.016, w, 1.65); expect(b.group.visible).toBe(false);
  });
  it('has the shape of a Form for any legs', () => { const { shoulder, hip, legs } = stance(SITS.shunt); expect(facing(new Form({ shoulder, hip, legs }).geometry)).toBeGreaterThan(0.97); });
});

describe('the hand and the body', () => {
  beforeAll(() => { const el: object = new Proxy(function () { /* a page with nothing on it */ }, { get: (t, k) => (k === 'querySelectorAll' ? () => Array.from({ length: 8 }, () => el) : k === 'width' || k === 'height' ? 1 : k === Symbol.toPrimitive ? () => '' : k === 'prototype' ? (t as { prototype: object }).prototype : el), set: () => true, apply: () => el }); vi.stubGlobal('document', { createElement: () => el }); vi.stubGlobal('addEventListener', () => undefined); vi.stubGlobal('matchMedia', () => ({ matches: false })); });
  afterAll(() => vi.unstubAllGlobals());
  const host = { notice() {}, sound() {}, fire() {}, changed() {}, greet() {}, named() {}, town: () => ({ height: () => 0, feet: { x: 0, y: 0, z: 0 } }), soak() {} } as unknown as HandsHost;
  it.each([['gun', 0], ['wave', 0], ['beer', -1], ['gun', -1], ['cigarette', -1.2]] as const)('comes from where the arm rests with the %s, looking %f, and goes back there without a jump, on the same shoulder', (what, pitch) => {
    const hands = new Hands(host), camera = new THREE.PerspectiveCamera(62, 1.77, 0.15, 100), b = new Afoot(), w = walks({ pitch }), at = V(), dt = 1 / 60;
    camera.position.set(0, 1.65, 0); camera.rotation.set(pitch, 0, 0, 'YXZ'); camera.updateMatrixWorld();
    const frame = (): Arm => { const a = b.update(dt, w, 1.65); hands.update(dt, camera, { walked: 0, seat: false, eyes: true, arm: a }); return a; };
    /** The nearest and the farthest of what is seen from a place, and the middle of the hand. */
    const seen = (from: THREE.Vector3) => { let near = Infinity; const c = V(); let n = 0; const o = (hands.group.children[['finger', 'cigarette', 'beer', 'wave', 'gun', 'water'].indexOf(what)] as THREE.Group & { hand: THREE.Mesh }).hand, p = o.geometry.attributes.position; o.updateWorldMatrix(true, false); for (let i = 0; i < p.count; i++) { at.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); near = Math.min(near, at.distanceTo(from)); if (i < 300) { c.add(at); n++; } } return { near, c: c.divideScalar(n) }; };
    for (let i = 0; i < 5; i++) frame(); expect(hands.out).toBe(false);
    hands.take(what); let was: THREE.Vector3 | undefined, far = 0; const go = (n: number) => { for (let i = 0; i < n; i++) { const a = frame(); if (!hands.out) return; const { near, c } = seen(a.shoulder); expect(near).toBeLessThan(0.08); if (was) far = Math.max(far, c.distanceTo(was)); else expect(c.distanceTo(a.wrist)).toBeLessThan(0.17); was = c; } };
    go(60); expect(hands.out).toBe(true); expect(was!.clone().project(camera).z).toBeLessThan(1); const p = was!.clone().project(camera); expect(Math.abs(p.x)).toBeLessThan(0.8); expect(Math.abs(p.y)).toBeLessThan(1);
    hands.take(); go(60); expect(hands.out).toBe(false); expect(far).toBeLessThan(0.12);
  });
  it('presses with a whole sleeve wherever the head is turned: none of it is cut open where the picture begins', () => {
    const rest = lapped(SITS.sl95), tall = 0.6, across = tall * 1.77, near = 0.15, torn: string[] = [], p = V(), q = V();
    for (let yaw = -1; yaw < 2.5; yaw += 0.25) for (const pitch of [-0.4, 0, 0.5]) {
      const hands = new Hands(host), camera = new THREE.PerspectiveCamera(62, 1.77, near, 100), dt = 1 / 60; let landed = false;
      camera.position.copy(EYES); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld();
      const spot = new THREE.Matrix4().makeTranslation(0, 0, -0.75).premultiply(camera.matrixWorld);
      hands.press({ sort: 'push', at: (m: THREE.Matrix4) => m.copy(spot) } as never, () => { landed = true; }, () => undefined);
      for (let k = 0; k < 20; k++) {
        hands.update(dt, camera, { walked: 0, seat: true, eyes: true, arm: rest }); if (k < 3) continue; // on its way up from the thigh
        const o = hands.group.children.map((g) => g as THREE.Group & { hand?: THREE.Mesh }).find((g) => g.visible && g.hand)!.hand!, at = o.geometry.attributes.position, i = o.geometry.index!;
        o.parent!.updateMatrixWorld(true);
        const seen = (to: THREE.Vector3, n: number) => to.fromBufferAttribute(at, n).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        for (let e = 0; e + 1 < i.count; e++) if (e % 3 < 2) { seen(p, i.getX(e)); seen(q, i.getX(e + 1)); if (p.z > -near === q.z > -near) continue; p.lerp(q, (-near - p.z) / (q.z - p.z)); if (Math.abs(p.y) < near * tall && Math.abs(p.x) < near * across) { torn.push(`${yaw.toFixed(2)} ${pitch} at ${k}`); break; } }
      }
      expect(landed).toBe(true);
    }
    expect([...new Set(torn)]).toEqual([]);
  });
});
