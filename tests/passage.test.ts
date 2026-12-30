import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Aboard } from '../src/car/aboard';
import { atRear, canWalkTo, getUp, SEAT, sitDown, towards, type Passage, type Pose } from '../src/car/passage';
import { WALK, Walker } from '../src/car/walker';
import { CabDoor } from '../src/vehicle/door';
import { awayFromLeaf, GATE_TIME, inSwing, looksAt, seenBy, turned, type Gate } from '../src/vehicle/gate';
import { KINDS, MX6_KIND, drawnAs, type TramKind } from '../src/vehicle/kinds';
import { lay, frames } from '../src/vehicle/plan';
import type { Pose as At } from '../src/sim/types';
import { CEILING, FLOOR, WALL } from '../src/vehicle/sl79/plan';
import { SCREEN } from '../src/vehicle/sl79/screen';

const ALL: [string, TramKind][] = [...Object.entries(KINDS), ['sl79 as new', drawnAs('original79')], ['mx3000, six cars', MX6_KIND]];
/** All but the SL79 have a door to the cab. There one gets up through the gap beside the seat. */
const DOORED = ALL.filter(([, k]) => k.plan.gate), OPEN = ALL.filter(([, k]) => !k.plan.gate);
const TRACKS: Record<string, (back: number) => At> = {
  straight: (b) => ({ x: 5, y: 2, z: b, dx: 0, dz: -1 }),
  curve: (b) => { const a = b / 25; return { x: 25 * Math.cos(a), y: 2, z: 25 * Math.sin(a), dx: Math.sin(a), dz: -Math.cos(a) }; },
  hill: (b) => ({ x: 5, y: 20 - b * 0.08, z: b, dx: 0, dz: -1 }),
};
const nowhere = { height: () => 0, touch: () => undefined };
const LOOKS = [{ turn: 0, pitch: -SEAT.down }, { turn: 2, pitch: 0.4 }, { turn: -2, pitch: -1 }];
/** Where the eyes are in the world, and which way they look, as main.ts puts the camera. */
function eyes(tram: Aboard, p: Pose, rear = false) { const at = tram.at(p.x, p.d, undefined, p.base); return { x: at.x, y: at.y + p.up, z: at.z, yaw: at.yaw + p.turn, pitch: p.pitch + (rear ? -1 : 1) * p.hold * tram.climbs(p.d) }; }
/** The driver's view from the seat, as vehicle.ts and main.ts make it. */
function driver(kind: TramKind, pose: (b: number) => At, { turn, pitch }: { turn: number; pitch: number }, rear = false) {
  const { plan } = kind, f = frames(plan); lay(pose, f, plan);
  const i = rear ? plan.sections.length - 1 : 0, [x, d] = rear ? plan.shunt! : plan.eye, cab = new THREE.Group(); cab.rotation.order = 'YXZ';
  cab.position.set(f[i].x, f[i].y, f[i].z); cab.rotation.set(f[i].pitch, f[i].yaw, 0); cab.translateX(x).translateZ(d - plan.sections[i].centre);
  if (rear) cab.rotation.set(-f[i].pitch, f[i].yaw + Math.PI, 0);
  cab.updateMatrixWorld(true); const eye = cab.localToWorld(new THREE.Vector3(0, SEAT.eye, 0));
  return { x: eye.x, y: eye.y, z: eye.z, yaw: cab.rotation.y + turn, pitch: cab.rotation.x + pitch };
}
type Eyes = ReturnType<typeof eyes>;
function same(a: Eyes, b: Eyes, what: string) {
  for (const k of ['x', 'y', 'z', 'pitch'] as const) expect(a[k], `${what} ${k}`).toBeCloseTo(b[k], 4);
  expect(Math.cos(a.yaw - b.yaw), `${what} yaw`).toBeCloseTo(1, 6);
}
/** From the frame of the leaf, where it stands across, to the tram's: the same, but for a door that is shut at a slant. */
const place = ({ stands = 0, swings }: Gate, x: number, d: number): [number, number] => { const { x: hx, d: hd } = swings, c = Math.cos(stands), s = Math.sin(stands), a = x - hx, b = d - hd; return [hx + a * c + b * s, hd - a * s + b * c]; };
const STEP = 1 / 60;
/** No jump, no rush, never beyond a wall, and well clear of the leaf. */
function smooth(p: Passage, kind: TramKind, name: string) {
  const gate = kind.plan.gate!, leaf = gate.leaf, wall = (gate.leaf.d[0] + gate.leaf.d[1]) / 2, slack = 0.16;
  let was = p.at(0), fast = 0, spin = 0, near = Infinity;
  for (let t = STEP; t <= p.seconds + STEP; t += STEP) {
    const q = p.at(t), high = q.base + q.up, [qx, qd] = seenBy(gate, 0, q.x, q.d);
    fast = Math.max(fast, Math.hypot(q.x - was.x, q.d - was.d, high - was.base - was.up) / STEP); spin = Math.max(spin, Math.abs(q.turn - was.turn) / STEP, Math.abs(q.pitch - was.pitch) / STEP);
    if (!kind.plan.booth && Math.abs(qd - wall) < 0.14) { // in the doorway: between its posts, under its top, and only once it is open
      expect(qx, `${name} ${t.toFixed(2)} s in the doorway`).toBeGreaterThan(leaf.x[0] + slack); expect(qx, `${name} ${t.toFixed(2)} s in the doorway`).toBeLessThan(leaf.x[1] - slack);
      expect(high, name).toBeLessThan(leaf.y[1] - 0.08); expect(q.door, name).toBeGreaterThan(0.55);
    }
    near = Math.min(near, awayFromLeaf(gate, q.door, q.x, q.d));
    was = q;
  }
  expect(fast, `${name}: metres a second`).toBeLessThan(2.6); expect(spin, `${name}: radians a second`).toBeLessThan(6);
  expect(near, `${name}: metres from the leaf`).toBeGreaterThan(0.1);
}

describe('out of the cab and into it', () => {
  for (const [name, kind] of ALL) {
    const { plan } = kind;
    it(`${name}: begins as one sits and ends as one stands, on level track, in a bend and on a hill`, () => {
      for (const [track, pose] of Object.entries(TRACKS)) for (const look of LOOKS) for (const door of [0, 1]) {
        const tram = new Aboard(plan), w = new Walker(nowhere); tram.stand(pose, 1, 0); tram.rise(w);
        const p = getUp(plan, look, door), end = eyes(tram, p.at(p.seconds));
        same(eyes(tram, p.at(0)), driver(kind, pose, look), `${track}, seat`);
        same(end, { x: w.x, y: w.y + WALK.eye, z: w.z, yaw: w.yaw, pitch: w.pitch }, `${track}, saloon`);
        expect(p.at(p.seconds).door).toBe(plan.booth || plan.out ? door : 1); expect(p.at(0).door).toBe(door);
        expect(p.seconds).toBeGreaterThan(plan.booth ? 1.3 : 1.8); expect(p.seconds).toBeLessThan(plan.booth ? 1.8 : 3.1);
      }
    });
  }
  for (const [name, kind] of DOORED) {
    const { plan } = kind, gate = plan.gate!;
    if (!plan.booth) {
    it(`${name}: and back again, from wherever one stands close by`, () => {
      const { clear, way } = gate; let tried = 0;
      for (const [track, pose] of Object.entries(TRACKS)) for (const [dx, dd] of [[0, 0], [0.15, 0.3], [-0.2, 0.6], [0.1, 1]]) for (const turn of [0, 0.8, Math.PI, -2.5]) for (const door of [0, 1]) {
        const tram = new Aboard(plan), w = new Walker(nowhere), x = plan.up[0] + dx, d = plan.up[1] + dd; tram.stand(pose, 1, 0); if (!canWalkTo((a, b) => tram.free(a, b), { x, d }, door ? plan.up : clear)) continue;
        tram.enter(w, x, d, turn); w.pitch = 0.2; tried++;
        const p = sitDown(plan, { x, d, turn: tram.turn(w), pitch: w.pitch }, door);
        same(eyes(tram, p.at(0)), { x: w.x, y: w.y + WALK.eye, z: w.z, yaw: w.yaw, pitch: w.pitch }, `${track}, saloon`);
        same(eyes(tram, p.at(p.seconds)), driver(kind, pose, { turn: 0, pitch: -SEAT.down }), `${track}, seat`);
        expect(p.at(p.seconds).door, 'the door behind them').toBe(1);
        smooth(p, kind, `${name} in from ${x.toFixed(2)} ${d.toFixed(2)} turned ${turn}, door ${door}`); expect(p.seconds).toBeLessThan(5.2);
      }
      expect(tried, 'places tried').toBeGreaterThanOrEqual(12); expect(way!.length).toBe(3);
    });
    it(`${name}: goes through the door and not through the wall, without a jump`, () => { for (const look of LOOKS) for (const door of [0, 0.4, 1]) smooth(getUp(plan, look, door), kind, `${name} out, looking ${look.turn}, door ${door}`); });
    }
    it(`${name}: one can stand where one waits for the door, clear of it`, () => {
      const tram = new Aboard(plan), { clear } = gate; expect(tram.free(...clear)).toBe(true); expect(inSwing(gate, ...clear, 0.1)).toBe(false);
      expect(canWalkTo((a, b) => tram.free(a, b), { x: plan.up[0], d: plan.up[1] }, clear)).toBe(true);
    });
    it(`${name}: one who looks at the door sees it, shut or open, and not elsewhere`, () => {
      const { floor, up } = plan, mid = (gate.leaf.x[0] + gate.leaf.x[1]) / 2, y = floor(...up) + WALK.eye, slant = gate.stands ?? 0, [ex, ed] = place(gate, mid, gate.leaf.d[1] + 0.6), eye = { x: ex, y, d: ed };
      expect(looksAt(gate, 0, eye, slant, -0.2)).toBe(true); expect(looksAt(gate, 0, eye, slant + Math.PI, -0.2)).toBe(false); expect(looksAt(gate, 1, eye, slant, -0.2)).toBe(false);
      // Open, its middle is where it has gone.
      const yaw = turned(gate, 1) + slant, h = gate.swings, r = mid - h.x, px = h.x + Math.cos(yaw) * r, pd = h.d - Math.sin(yaw) * r;
      expect(looksAt(gate, 1, eye, Math.atan2(eye.x - px, eye.d - pd), -0.1), `at ${px.toFixed(2)} ${pd.toFixed(2)}`).toBe(true);
      expect(GATE_TIME).toBeLessThan(1);
    });
  }
  for (const [name, kind] of DOORED) it(`${name}: the open door is something one walks round, and it shuts nobody in`, () => {
    const { plan } = kind, gate = plan.gate!, tram = new Aboard(plan), w = new Walker(nowhere), step = 0.04, end = Math.round(8 / step), key = (i: number, j: number) => i * 1000 + j; tram.stand(TRACKS.straight, 1, 0);
    const room = () => { const seen = new Set<number>(), todo: [number, number][] = [[Math.round(plan.up[0] / step), Math.round(plan.up[1] / step)]]; while (todo.length) { const [i, j] = todo.pop()!; if (j > end || seen.has(key(i, j)) || !tram.free(i * step, j * step)) continue; seen.add(key(i, j)); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } return seen; };
    tram.leaf = 0; const shut = room(); tram.leaf = 1; const open = room(), lost: string[] = [], caught: string[] = [];
    expect(tram.free(...plan.up), 'where one ends').toBe(true); expect([...shut].filter((k) => !open.has(k)).length, 'takes some room').toBeGreaterThan(20);
    for (let i = -40; i <= 40; i++) for (let j = 0; j <= end; j++) {
      const x = i * step, d = j * step; if (!shut.has(key(i, j)) || open.has(key(i, j))) continue;
      const barred = () => inSwing(plan.gate, tram.x, tram.back) || tram.cornered(); tram.leaf = 0; tram.enter(w, x, d, 0);
      if (!barred()) { lost.push(`${x.toFixed(2)} ${d.toFixed(2)}`); continue; }
      // The door waits while one steps back from it, as in main.ts. Where there is no room to, it opens against them, and then some way leads off, never through it.
      const [cx, cd] = gate.clear;
      for (let n = 0; n < 200 && barred(); n++) { const l = Math.hypot(cx - tram.x, cd - tram.back), go = Math.min(l, 0.028); if (l < 0.03 || tram.walk(w, ((cx - tram.x) / l) * go, ((cd - tram.back) / l) * go, () => false) < go * 0.2) break; }
      if (inSwing(plan.gate, x, d) === false) expect(tram.cornered(), `out of the corner from ${x.toFixed(2)} ${d.toFixed(2)}`).toBe(false);
      const { x: bx, back: bd } = tram; tram.leaf = 1;
      const there = () => tram.free(tram.x, tram.back) && [0, 1].some((a) => [0, 1].some((b) => open.has(key(Math.floor(tram.x / step) + a, Math.floor(tram.back / step) + b))));
      const off = [...Array(16).keys()].some((k) => { tram.enter(w, bx, bd, 0); const a = (k * Math.PI) / 8; for (let n = 0; n < 30; n++) { if (there()) return true; tram.walk(w, Math.sin(a) * 0.03, Math.cos(a) * 0.03, () => false); } return false; });
      if (!off) caught.push(`${x.toFixed(2)} ${d.toFixed(2)}`);
    }
    expect(lost, 'cut off').toEqual([]); expect(caught, 'caught').toEqual([]);
    // Straight at it from in front of its flat side, one stops.
    const { swings: h, leaf } = gate, long = Math.abs(h.x - leaf.x[0]) > Math.abs(h.x - leaf.x[1]) ? leaf.x[0] - h.x : leaf.x[1] - h.x, yaw = turned(gate, 1) + (gate.stands ?? 0), at = [h.x + Math.cos(yaw) * long * 0.6, h.d - Math.sin(yaw) * long * 0.6];
    for (const s of [1, -1]) { const nx = Math.sin(yaw) * s, nd = Math.cos(yaw) * s, x = at[0] + nx * 0.4, d = at[1] + nd * 0.4; if (!tram.free(x, d)) continue; tram.enter(w, x, d, 0); for (let n = 0; n < 40; n++) tram.walk(w, -nx * 0.03, -nd * 0.03, () => false); expect((tram.x - at[0]) * nx + (tram.back - at[1]) * nd, `side ${s}`).toBeGreaterThan(0.1); }
  });
  // The SL95 has room to stand in the cab: one gets up there, and goes through the door oneself.
  const { plan: own } = KINDS.sl95, latch = own.gate!, booth = own.booth!, ahead = Math.PI + 0.45; // the way out, as the shut door faces
  const aboard = (leaf: number, x: number, d: number, turn = 0) => { const tram = new Aboard(own), w = new Walker(nowhere); tram.stand(TRACKS.straight, 1, 0); tram.leaf = leaf; tram.enter(w, x, d, turn); return { tram, w }; };
  /** Walks on with the face that way, for so many metres. */
  const go = ({ tram, w }: ReturnType<typeof aboard>, turn: number, metres = 1.5, by = 0.03) => { for (let k = 0; k < metres / by; k++) tram.walk(w, -Math.sin(turn) * by, -Math.cos(turn) * by, () => false); return tram; };
  /** All one can walk to in the front of the tram. */
  const reach = (tram: Aboard, x: number, d: number) => {
    const step = 0.03, seen = new Map<string, [number, number]>(), todo = [[0, 0]], w = new Walker(nowhere);
    while (todo.length) { const [i, j] = todo.pop()!, at: [number, number] = [x + i * step, d + j * step], key = `${i} ${j}`; if (seen.has(key) || at[1] > 5) continue; if (!tram.free(...at)) continue; tram.enter(w, ...at, 0); seen.set(key, at); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
    return [...seen.values()];
  };
  it('only the SL95 has room to stand in its cab', () => expect(ALL.filter(([, k]) => k.plan.booth).map(([n]) => n)).toEqual(['sl95']));
  it('sl95: gets up inside the cab and sits down from there, and the door is left as it is', () => {
    let tried = 0;
    for (const [track, pose] of Object.entries(TRACKS)) for (const door of [0, 0.4, 1]) {
      for (const look of LOOKS) { const p = getUp(own, look, door); for (let t = 0; t <= p.seconds; t += STEP) { const q = p.at(t); expect(booth.holds(q.x, q.d), `${t}`).toBe(true); expect(q.door).toBe(door); } smooth(p, KINDS.sl95, `sl95 up, looking ${look.turn}, door ${door}`); expect(p.noises.every((n) => n.what !== 'open')).toBe(true); }
      const { tram, w } = aboard(door, ...booth.stand); tram.stand(pose, 1, 0);
      for (const [x, d] of reach(tram, ...booth.stand).filter(([x, d], i) => booth.holds(x, d) && i % 7 === 0)) for (const turn of [0, 0.8, Math.PI, -2.5]) {
        tram.enter(w, x, d, turn); w.pitch = 0.2; tried++; const p = sitDown(own, { x, d, turn: tram.turn(w), pitch: w.pitch }, door), what = `sl95 down from ${x.toFixed(2)} ${d.toFixed(2)} turned ${turn}, door ${door}`;
        same(eyes(tram, p.at(0)), { x: w.x, y: w.y + WALK.eye, z: w.z, yaw: w.yaw, pitch: w.pitch }, `${track}, cab`); same(eyes(tram, p.at(p.seconds)), driver(KINDS.sl95, pose, { turn: 0, pitch: -SEAT.down }), `${track}, seat`);
        for (let t = 0; t <= p.seconds; t += STEP) { const q = p.at(t); expect(booth.holds(q.x, q.d), what).toBe(true); expect(q.door).toBe(door); } smooth(p, KINDS.sl95, what); expect(p.seconds).toBeLessThan(2.2);
      }
    }
    expect(tried).toBeGreaterThan(100);
  });
  it('sl95: one gets up with the door before one\'s eyes, and it opens at once', () => {
    const { tram, w } = aboard(0, 0, 4); tram.rise(w); expect([tram.x, tram.back]).toEqual([...booth.stand]); expect(tram.inCab).toBe(true); expect(tram.atCab(w)).toBe(true);
    expect(looksAt(latch, 0, { x: tram.x, y: own.floor(tram.x, tram.back) + WALK.eye, d: tram.back }, tram.turn(w), w.pitch)).toBe(true);
    expect(inSwing(latch, ...booth.stand)).toBe(false); expect(tram.cornered()).toBe(false); expect(tram.refuge).toEqual(booth.stand);
    expect(w.y - tram.at(0, 3.26).y, 'a step over the way in').toBeCloseTo(0.82 - 0.63, 6);
  });
  it('sl95: shut, the door keeps one in the cab or out of it, whichever way and however fast one walks', () => {
    const inside = reach(aboard(0, ...booth.stand).tram, ...booth.stand), out = reach(aboard(0, 0, 3.2).tram, 0, 3.2);
    expect(inside.length).toBeGreaterThan(60); expect(inside.every((p) => booth.holds(...p))).toBe(true); expect(out.some((p) => booth.holds(...p))).toBe(false);
    for (const by of [0.03, 0.2, 0.54]) for (let k = 0; k < 32; k++) {
      for (const p of inside.filter((_, i) => i % 9 === 0)) expect(go(aboard(0, ...p), (k * Math.PI) / 16, 1.5, by).inCab, `out from ${p} by ${by}, ${k}`).toBe(true);
      for (const p of out.filter(([, d], i) => d < 3.2 && i % 23 === 0)) expect(go(aboard(0, ...p), (k * Math.PI) / 16, 1.5, by).inCab, `in from ${p} by ${by}, ${k}`).toBe(false);
    }
    expect(aboard(0, 0.3, 2.35).tram.atCab(new Walker(nowhere)), 'no seat through the door').toBe(false);
  });
  it('sl95: open, one walks out through it and in again, and nowhere else', () => {
    const all = reach(aboard(1, ...booth.stand).tram, ...booth.stand); expect(all.some(([x, d]) => d > 4 && Math.abs(x) < 0.1)).toBe(true); expect(all.some((p) => booth.holds(...p))).toBe(true);
    // Straight ahead from where one stands, with the face to the door, and back with the face to the desk.
    const a = aboard(1, ...booth.stand); go(a, Math.PI, 0.5); go(a, ahead, 0.6); expect(a.tram.inCab).toBe(false); go(a, Math.PI, 1.5); expect(a.tram.back).toBeGreaterThan(3);
    const b = aboard(1, 0.35, 2.4); go(b, ahead - Math.PI, 0.5); expect(b.tram.inCab).toBe(true); go(b, 0, 1); expect(b.tram.inCab).toBe(true); expect(b.tram.back).toBeLessThan(1.7);
    for (const by of [0.2, 0.54]) for (const p of [[0.6, 1.6], [0.56, 1.8], [0.6, 1.9]] as const) for (const turn of [Math.PI / 2, 1.2, 1.9]) { const { tram, w } = aboard(1, p[0], p[1]), was = tram.inCab; go({ tram, w }, turn, by, by); expect(was || tram.inCab, `through the counter from ${p}`).toBe(false); }
  });
  it('sl95: it never shuts on anybody: they step back to their own side of it', () => {
    let tried = 0;
    for (const [x, d] of reach(aboard(1, ...booth.stand).tram, ...booth.stand).filter(([, d]) => d < 3.4)) {
      const { tram, w } = aboard(1, x, d), side = tram.inCab; if (!inSwing(latch, x, d)) continue; tried++;
      for (let n = 0; n < 200 && inSwing(latch, tram.x, tram.back); n++) { const [cx, cd] = tram.refuge, l = Math.hypot(cx - tram.x, cd - tram.back), to = Math.min(l, 0.028); if (l < 0.03 || tram.walk(w, ((cx - tram.x) / l) * to, ((cd - tram.back) / l) * to, () => false) < to * 0.2) break; }
      expect(inSwing(latch, tram.x, tram.back), `clear of it from ${x.toFixed(2)} ${d.toFixed(2)}, now ${tram.x.toFixed(2)} ${tram.back.toFixed(2)}`).toBe(false); expect(tram.inCab).toBe(side);
    }
    expect(tried).toBeGreaterThan(100);
  });
  it('sl95: the floor is that of the cab inside, that of the way in outside, and no step is higher than the real one', () => {
    for (const [x, d] of reach(aboard(1, ...booth.stand).tram, ...booth.stand)) { const h = own.floor(x, d), past = seenBy(latch, 0, x, d)[1] - latch.swings.d; if (d < 2.9) expect(h).toBeCloseTo(past < -0.1 && booth.holds(x, d) ? 0.82 : past > 0.1 || !booth.holds(x, d) && past < -0.1 ? 0.63 : h, 6); expect(h).toBeGreaterThanOrEqual(0.4); expect(h).toBeLessThanOrEqual(0.82); }
    // What is drawn there is as high.
    const { trim } = KINDS.sl95.model(), o = new THREE.Mesh(trim, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(new THREE.Vector3(booth.stand[0] - own.eye[0], 1.2, booth.stand[1] - own.eye[1]), new THREE.Vector3(0, -1, 0)); o.updateMatrixWorld(true);
    expect(1.2 - ray.intersectObject(o)[0].distance).toBeCloseTo(own.floor(...booth.stand), 3);
  });
  it('sl95: no passenger is ever in the cab', () => { const { blocks } = own; for (let x = -1.2; x < 0.5; x += 0.02) for (let d = 1.4; d < 2.44; d += 0.02) if (booth.holds(x, d) && seenBy(latch, 0, x, d)[1] < latch.swings.d - 0.02) expect(blocks.some((b) => Math.abs(x - b.x) < b.wide / 2 + 0.2 && Math.abs(d - b.d) < b.long / 2 + 0.2), `${x.toFixed(2)} ${d.toFixed(2)}`).toBe(true); });
  it('only the SL79 has no door to the cab', () => expect(OPEN.map(([n]) => n)).toEqual(['sl79', 'sl79 as new']));
  for (const [name, kind] of OPEN) {
    const { plan } = kind, { up, out } = plan, [, gap, beside, past] = out!, cab = plan.blocks[0], front = SCREEN.d[0], tram = new Aboard(plan), free = (x: number, d: number) => tram.free(x, d);
    /** Out by the gap in front of the screen, and nowhere else; no jump, no rush, and on the floor clear of all there is to walk into. */
    const course = (p: Passage, what: string) => {
      let was = p.at(0), fast = 0, spin = 0, gone = 0;
      for (let t = STEP; t <= p.seconds + STEP; t += STEP) {
        const q = p.at(t), high = q.base + q.up; fast = Math.max(fast, Math.hypot(q.x - was.x, q.d - was.d, high - was.base - was.up) / STEP); spin = Math.max(spin, Math.abs(q.turn - was.turn) / STEP, Math.abs(q.pitch - was.pitch) / STEP);
        expect(high, what).toBeLessThan(CEILING - 0.35);
        if ((q.x - WALL.end) * (was.x - WALL.end) <= 0 && q.x !== was.x && q.d < WALL.back + 0.2) { gone++; expect(q.d, `${what}: in front of the screen`).toBeLessThan(front - 0.15); expect(q.d, `${what}: and behind the desk`).toBeGreaterThan(plan.eye[1] - 0.4); }
        if (q.x < WALL.end) expect(q.d < front - 0.15 || q.d > WALL.back + 0.15 || q.x < SCREEN.x - 0.2 && q.d < WALL.front - 0.3, `${what}: through the wall at ${q.x.toFixed(2)} ${q.d.toFixed(2)}`).toBe(true);
        else if (Math.abs(q.x - was.x) < 1e-3 || q.x > cab.x + cab.wide / 2 + 0.2) expect(tram.free(q.x, q.d), `${what}: free at ${q.x.toFixed(2)} ${q.d.toFixed(2)}`).toBe(true);
        was = q;
      }
      expect(gone, `${what}: through the gap once`).toBe(1); expect(fast, `${what}: metres a second`).toBeLessThan(2.6); expect(spin, `${what}: radians a second`).toBeLessThan(6);
      expect(p.noises.every((n) => n.what !== 'open'), 'no door is heard').toBe(true); expect(p.noises.filter((n) => n.what === 'step').length).toBeGreaterThan(1);
    };
    it(`${name}: gets up through the gap beside the seat, whichever way one looked`, () => { for (const look of LOOKS) course(getUp(plan, look, 1), `out, looking ${look.turn}`); expect(gap[0]).toBe(WALL.end); expect(canWalkTo(free, { x: past[0], d: past[1] }, beside)).toBe(true); expect(canWalkTo(free, { x: up[0], d: up[1] }, past)).toBe(true); });
    it(`${name}: and sits down again from the saloon, from the way in and from the steps`, () => {
      let tried = 0;
      for (const [track, pose] of Object.entries(TRACKS)) for (const [x, d] of [up, [0, 3], [-0.1, 3.3], [0, 4], past, [0.36, 1.9], beside, [0.36, 1.3], [0.6, 1.1], [0.75, 1.2]]) for (const turn of [0, 0.8, Math.PI, -2.5]) {
        const w = new Walker(nowhere); tram.stand(pose, 1, 0); expect(tram.free(x, d), `${x} ${d}`).toBe(true); expect(canWalkTo(free, { x, d }, towards(plan, d, 1)), `straight on from ${x} ${d}`).toBe(true);
        tram.enter(w, x, d, turn); w.pitch = 0.2; tried++; const p = sitDown(plan, { x, d, turn: tram.turn(w), pitch: w.pitch }, 1);
        same(eyes(tram, p.at(0)), { x: w.x, y: w.y + WALK.eye, z: w.z, yaw: w.yaw, pitch: w.pitch }, `${track}, saloon`); same(eyes(tram, p.at(p.seconds)), driver(kind, pose, { turn: 0, pitch: -SEAT.down }), `${track}, seat`);
        course(p, `${name} in from ${x} ${d} turned ${turn}`); expect(p.seconds).toBeLessThan(5.2); if (Math.cos(turn) > 0.3 && d < plan.cab + 1.3) expect(tram.atCab(w)).toBe(true);
      }
      expect(tried).toBe(120);
    });
    it(`${name}: has no door to open, to be shut in by or to wait for`, () => {
      const w = new Walker(nowhere); tram.stand(TRACKS.straight, 1, 0); tram.leaf = 1; tram.enter(w, ...up, 0);
      for (const open of [0, 1]) for (let turn = -3; turn <= 3; turn += 0.5) expect(looksAt(plan.gate, open, { x: up[0], y: 2.5, d: up[1] }, turn, 0)).toBe(false);
      expect(inSwing(plan.gate, ...up)).toBe(false); expect(tram.cornered()).toBe(false); expect(tram.refuge).toEqual(up); expect(awayFromLeaf(plan.gate, 1, ...up)).toBe(Infinity);
    });
    it(`${name}: behind the driver is a wall all the way, and beside them it is open in front of the screen`, () => {
      const { sections: [{ centre }], eye } = plan, m = kind.model(), section = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), ray = new THREE.Raycaster();
      const add = (g: THREE.BufferGeometry, x = 0, z = 0) => { const o = new THREE.Mesh(g, mat); o.position.set(x, 0, z); section.add(o); }; add(m.trim, eye[0], eye[1] - centre); add(m.parts[0].lit); add(m.parts[0].glass); section.updateMatrixWorld(true);
      const hits = (from: [number, number, number], way: [number, number, number], far: number) => { ray.set(new THREE.Vector3(from[0], from[1], from[2] - centre), new THREE.Vector3(...way)); ray.far = far; return ray.intersectObject(section, true).length > 0; };
      for (let x = -1.1; x < WALL.end - 0.02; x += 0.06) for (let y = FLOOR + 0.05; y < CEILING - 0.05; y += 0.1) { expect(hits([x, y, WALL.front - 0.05], [0, 0, 1], 0.12), `from the cab ${x.toFixed(2)} ${y.toFixed(2)}`).toBe(true); expect(hits([x, y, WALL.back + 0.03], [0, 0, -1], 0.05), `from the saloon ${x.toFixed(2)} ${y.toFixed(2)}`).toBe(true); }
      for (let d = plan.eye[1] - 0.3; d < front - 0.03; d += 0.05) for (let y = FLOOR + 0.05; y < CEILING - 0.3; y += 0.1) expect(hits([WALL.end - 0.12, y, d], [1, 0, 0], 0.3), `the gap at ${d.toFixed(2)} ${y.toFixed(2)}`).toBe(false);
      for (let d = SCREEN.d[1] + 0.12; d < SCREEN.d[2] - 0.02; d += 0.05) expect(hits([WALL.end - 0.12, 2, d], [1, 0, 0], 0.3), 'the screen').toBe(true);
    });
  }
  it('turns away from the desk at the back of the SL79, and to it again', () => {
    for (const kind of [KINDS.sl79, drawnAs('original79')]) for (const pose of Object.values(TRACKS)) for (const look of LOOKS) {
      const { plan } = kind, tram = new Aboard(plan), w = new Walker(nowhere), [x, d] = plan.shunt!; tram.stand(pose, 1, 0); tram.rise(w, true);
      const out = atRear(plan, { x, d, turn: Math.PI + look.turn, pitch: look.pitch }, true), foot = { x: w.x, y: w.y + WALK.eye, z: w.z, yaw: w.yaw, pitch: w.pitch };
      same(eyes(tram, out.at(0), true), driver(kind, pose, look, true), 'desk'); same(eyes(tram, out.at(out.seconds), true), foot, 'saloon');
      const back = atRear(plan, { x: tram.x, d: tram.back, turn: tram.turn(w), pitch: w.pitch }, false);
      same(eyes(tram, back.at(0), true), foot, 'saloon'); same(eyes(tram, back.at(back.seconds), true), driver(kind, pose, { turn: 0, pitch: -SEAT.rear }, true), 'desk');
      for (const p of [out, back]) { let was = p.at(0); for (let t = STEP; t < p.seconds; t += STEP) { const q = p.at(t); expect(Math.abs(q.turn - was.turn) / STEP).toBeLessThan(9); expect(Math.abs(q.base + q.up - was.base - was.up) / STEP).toBeLessThan(2); was = q; } }
    }
  });
  for (const [name, kind] of DOORED) it(`${name}: the door shuts off the doorway from both sides, and leaves it clear when it is open`, () => {
    const { plan } = kind, gate = plan.gate!, { eye, sections: [{ centre }] } = plan, model = kind.model(), door = new CabDoor(gate, centre), section = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const add = (g: THREE.BufferGeometry, x = 0, z = 0) => { const o = new THREE.Mesh(g, mat); o.position.set(x, 0, z); section.add(o); door.take(o, x, z); };
    add(model.trim, eye[0], eye[1] - centre); add(model.parts[0].lit); add(model.parts[0].glass);
    const { x: [x0, x1], y: [y0, y1], d: [d0, d1] } = gate.leaf, ray = new THREE.Raycaster(), floor = Math.max(plan.floor(...plan.up), name === 'sl18' ? 0.95 : name === 'sl95' ? 0.82 : 0);
    const meets = (open: number, way: 1 | -1) => {
      door.set(open, section); section.updateMatrixWorld(true); door.group.updateMatrixWorld(true); let hits = 0, all = 0; const e = open ? 0.05 : 0.021; // open, the frame and the edge of the leaf at its hinges stay
      for (let i = 0; i <= 12; i++) for (let j = 0; j <= 30; j++) {
        const [fx, fd] = place(gate, x0 + e + ((x1 - x0 - 2 * e) * i) / 12, way > 0 ? d0 - 0.02 : d1 + 0.02), slant = gate.stands ?? 0;
        const from = new THREE.Vector3(fx, Math.max(y0, floor) + 0.03 + ((y1 - Math.max(y0, floor) - 0.03 - e) * j) / 30, fd - centre);
        ray.set(from, new THREE.Vector3(way * Math.sin(slant), 0, way * Math.cos(slant))); ray.far = d1 - d0 + 0.04; all++;
        if (ray.intersectObjects([section, door.group]).some((h) => h.object.visible && (door.group.visible || h.object.parent === section))) hits++;
      }
      return hits / all;
    };
    for (const way of [1, -1] as const) { expect(meets(0, way), `shut ${way}`).toBe(1); expect(meets(1, way), `open ${way}`).toBe(0); expect(meets(0, way), `shut again ${way}`).toBe(1); }
  });
});
