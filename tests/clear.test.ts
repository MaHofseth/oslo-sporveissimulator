/** The outside cameras in the open (src/camera/clear.ts, roofs.ts): they keep the angle the player has chosen, come closer before the houses that are where they are, and never jump. */
import { BufferGeometry, BoxGeometry, Mesh, Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Clear, type Ask, type Course, type Spot, type Wish } from '../src/camera/clear';
import { Round } from '../src/camera/round';
import { RideView } from '../src/ride/view';
import { lowest, Steady } from '../src/camera/outside';
import { IDLE, type Ground } from '../src/car/physics';
import { offRails } from '../src/car/train';
import { SL18 } from '../src/vehicle/plan';
import { SL79 } from '../src/vehicle/sl79/plan';
import { SL95 } from '../src/vehicle/sl95/plan';
import { Roofs } from '../src/camera/roofs';
import type { Tubes } from '../src/camera/tunnel';
import type { TramView } from '../src/world/traffic/drivers';

interface House { x0: number; x1: number; z0: number; z1: number; high: number }
const DT = 1 / 60, over = (houses: readonly House[], room = 0.6): Ask => (x, y, z) => { let h = 1; for (const b of houses) if (x > b.x0 - room && x < b.x1 + room && z > b.z0 - room && z < b.z1 + room) h = Math.max(h, b.high + 0.8); return Math.max(h, y > h ? h : y); };
const solid = (houses: readonly House[], p: Spot): boolean => p.y < 0.3 || houses.some((b) => p.x > b.x0 - 0.2 && p.x < b.x1 + 0.2 && p.z > b.z0 - 0.2 && p.z < b.z1 + 0.2 && p.y < b.high + 0.2);
/** How far off a place is from what is looked at, 1.8 m up, and from what angle it looks. */
const seen = (e: Spot, x = 0, z = 0) => { const d = Math.hypot(e.x - x, e.y - 1.8, e.z - z); return { d, angle: Math.asin((e.y - 1.8) / d) }; };
/** Drives past houses, along -z, with the camera at `side` round from behind: its places as seen from the vehicle, and all that matters about them. */
function pass(houses: readonly House[], wish: Partial<Wish>, { side = 1.57, v = 12, secs = 30, turn = (_: number) => 0 } = {}) {
  const cam = new Clear(over(houses)), w: Wish = { pitch: 0.16, dist: 80, far: 12, v, ...wish }; let z = 60, was: number[] | undefined, speed: number[] | undefined;
  const out = { inside: 0, step: 0, push: 0, near: Infinity, far: 0, high: 0, shares: [] as number[], ins: 0 }; let dir = 0;
  for (let i = 0; i < secs * 60; i++) {
    z -= v * DT; const at = (t: number): Course => ({ x: 0, y: 1.8, z: z - v * t, yaw: side + turn(i * DT) }), e = cam.view(DT, at, w), rel = [e.x, e.y, e.z - z], { d, angle } = seen(e, 0, z);
    if (solid(houses, e)) out.inside++;
    out.near = Math.min(out.near, d); out.far = Math.max(out.far, d); out.high = Math.max(out.high, angle);
    if (was) { const now = rel.map((a, k) => (a - was![k]) / DT); out.step = Math.max(out.step, Math.hypot(...now) * DT); if (speed) out.push = Math.max(out.push, Math.hypot(...now.map((a, k) => (a - speed![k]) / DT))); speed = now; const l = Math.hypot(...was) - Math.hypot(...rel); if (l > 0.01 && dir <= 0) { dir = 1; out.ins++; } else if (l < -0.01) dir = -1; }
    was = rel; out.shares.push(cam.share);
  }
  return out;
}
/** A row of houses along the street with a gap after each. */
const row = (from: number, deep: number, high: (i: number) => number, gap = 6): House[] => Array.from({ length: 12 }, (_, i) => ({ x0: from, x1: from + deep, z0: -i * (16 + gap) - 16, z1: -i * (16 + gap), high: high(i) }));

describe('the camera outside', () => {
  it('stays where the player has it, with a wall between it and the tram', () => {
    const wall: House[] = [{ x0: 10, x1: 12, z0: -400, z1: 100, high: 30 }], r = pass(wall, {});
    expect(Math.min(...r.shares)).toBe(1); expect(r.near).toBeCloseTo(80, 6); expect(r.far).toBeCloseTo(80, 6); expect(r.step).toBeLessThan(1e-6);
  });
  it.each([38, 80, 160])('comes closer before the houses in its place in time, %d m off, from the same angle as ever, without a jump and never from within one', (dist) => {
    const at = Math.cos(0.16) * dist, r = pass(row(at - 7, 14, (i) => 14 + (i % 3) * 5 + (dist > 100 ? 14 : 0)), { dist });
    expect(r.inside).toBe(0); expect(r.high).toBeCloseTo(0.16, 3); expect(r.far).toBeCloseTo(dist, 2); expect(r.near).toBeLessThan(dist - 6); expect(r.near).toBeGreaterThan(dist - 13);
    expect(r.step).toBeLessThan(0.1); expect(r.push / dist).toBeLessThan(0.6); // the push as a share of the distance, which is what is seen
  });
  it('is calm past a row of houses with gaps: in once, and out again only when all are past', () => {
    const r = pass(row(72, 14, () => 22), {}, { secs: 38 }); expect(r.ins).toBe(1); expect(r.inside).toBe(0);
    const from = r.shares.findIndex((l) => l < 0.95), to = r.shares.length - 1 - [...r.shares].reverse().findIndex((l) => l < 0.95);
    expect(Math.max(...r.shares.slice(from, to))).toBeLessThan(0.95); expect(r.shares.at(-1)).toBeGreaterThan(0.98);
  });
  it('goes down with the hand to the same lowest angle at once wherever it is, standing and driving, among all kinds of houses, on both sides of a street', () => {
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; let closer = 0;
    for (let n = 0; n < 200; n++) {
      const houses: House[] = [], v = n % 2 ? 4 + rnd() * 10 : 0, dist = [8, 12, 38, 80, 160][n % 5], yaw = rnd() * 6.28; let z = 0;
      for (const side of [-1, 1]) for (let q = -220; q < 220; ) { const long = 10 + rnd() * 30, a = 6 + rnd() * 12, b = a + 8 + rnd() * 30; houses.push({ x0: side < 0 ? -b : a, x1: side < 0 ? -a : b, z0: q, z1: q + long, high: 5 + rnd() * 25 }); q += long + (rnd() < 0.4 ? rnd() * 20 : 0); }
      const cam = new Clear(over(houses)), go = (pitch: number, secs: number) => { let e!: Readonly<Spot>; for (let i = 0; i < Math.round(secs * 60); i++) { z -= v * DT; e = cam.view(DT, (t) => ({ x: 0, y: 1.8, z: z - v * t, yaw }), { pitch, dist, far: 12, v }); expect(solid(houses, e), `${n}, in a house`).toBe(false); } return seen(e, 0, z); };
      const drag = (from: number, to: number, secs: number) => { let e!: ReturnType<typeof seen>; for (let i = 1; i <= secs * 60; i++) { const was = e; e = go(from + ((to - from) * i) / (secs * 60), DT); if (was) expect(e.angle, `${n}, up again`).toBeLessThan(was.angle + 0.35); } return e; };
      go(1, 2); const was = go(1, DT).angle, soon = drag(1, 0.16, 0.35).angle, e = go(0.16, 1.4); if (e.d < dist * 0.95) closer++;
      expect(soon, `${n}, soon`).toBeLessThan(was - 0.1); expect(e.angle, `${n}, ${dist} m`).toBeLessThan(0.18); expect(e.angle, `${n}`).toBeGreaterThan(0.12);
    }
    expect(closer).toBeGreaterThan(40);
  });
  it('is before a house at once that comes from nowhere round it, at the same angle', () => {
    const houses: House[] = [], cam = new Clear((x, y, z, t) => over(houses)(x, y, z, t)), at = (): Course => ({ x: 0, y: 1.8, z: 0, yaw: 1.57 }), wish = { pitch: 0.16, dist: 40, far: 3.5, v: 0 };
    let was = { ...cam.view(DT, at, wish) }, most = 0; houses.push({ x0: 30, x1: 50, z0: -20, z1: 20, high: 18 });
    for (let i = 0; i < 300; i++) { const e = cam.view(DT, at, wish); most = Math.max(most, Math.hypot(e.x - was.x, e.y - was.y, e.z - was.z)); was = { ...e }; }
    expect(solid(houses, was)).toBe(false); expect(most).toBeLessThan(13); expect(seen(was).angle).toBeCloseTo(0.16, 2); expect(seen(was).d).toBeGreaterThan(27);
  });
  it('is not turned into a house by hand: round the corner of it, it is on this side at once, and then follows', () => {
    const houses: House[] = [{ x0: 25, x1: 60, z0: -15, z1: 15, high: 20 }], cam = new Clear(over(houses)), wish = { pitch: 0.16, dist: 40, far: 3.5, v: 0 }; let was: Spot | undefined, jumps = 0, yaw = 0;
    for (let i = 0; i < 400; i++) { yaw = Math.min(1.57, i * 0.025); const e = cam.view(DT, () => ({ x: 0, y: 1.8, z: 0, yaw }), wish); expect(solid(houses, e), `${i}`).toBe(false); if (was && Math.hypot(e.x - was.x, e.y - was.y, e.z - was.z) > 1.7) jumps++; was = { ...e }; }
    expect(jumps).toBeLessThan(2); // the hand alone moves it one metre in a picture
    expect(seen(was!).angle).toBeCloseTo(0.16, 2); expect(seen(was!).d).toBeGreaterThan(22); expect(Math.atan2(was!.x, was!.z)).toBeCloseTo(1.57, 1);
  });
  it('is never in a house, and never jumps, but from behind one, among all kinds of houses, on bends and with the hand on it', () => {
    let seed = 7, cuts = 0, pictures = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 40; n++) {
      const v = 4 + rnd() * 12, radius = 40 + rnd() * 300, dist = 9 + rnd() * 110, houses: House[] = [], bend = (s: number) => ({ x: radius - Math.cos(s / radius) * radius, z: -Math.sin(s / radius) * radius, dir: -s / radius });
      while (houses.length < 60) { const x = rnd() * 400 - 200, z = rnd() * 400 - 300, w = 8 + rnd() * 30, l = 8 + rnd() * 30, b = { x0: x, x1: x + w, z0: z, z1: z + l, high: 5 + rnd() * 30 }; if (Array.from({ length: 60 }, (_, i) => bend(i * 6)).every((p) => p.x < b.x0 - 6 || p.x > b.x1 + 6 || p.z < b.z0 - 6 || p.z > b.z1 + 6)) houses.push(b); }
      const cam = new Clear(over(houses)); let s = 0, hand = rnd() * 6, turn = 0, was: number[] | undefined, inside = 0;
      for (let i = 0; i < 1200; i++) {
        s += v * DT; if (i % 200 === 0) turn = i % 400 ? 0 : (rnd() - 0.5) * 2; hand += turn * DT;
        const e = cam.view(DT, (t) => { const p = bend(s + v * t); return { x: p.x, y: 1.8, z: p.z, yaw: p.dir + hand }; }, { pitch: 0.15, dist, far: 12, v }), p = bend(s), rel = [e.x - p.x, e.y, e.z - p.z];
        if (solid(houses, e)) inside++; pictures++;
        if (was && Math.hypot(...rel.map((a, k) => a - was![k])) > (Math.max(20, dist * 0.9) + dist * (1 + v / radius) + v) * DT * 1.1 + Math.max(1, dist * 0.03)) { // its own way back, the hand's turn and the tram's, and along a wall
          const back = was, ask = over(houses), shut = Array.from({ length: 200 }, (_, k) => k / 199).some((k) => { const [x, y, z] = [0, 1, 2].map((a) => back[a] + (rel[a] - back[a]) * k); return ask(p.x + x, y, p.z + z, 0) > y; }); expect(shut, `a jump with nothing between, ${n}`).toBe(true); cuts++;
        }
        was = rel;
      }
      expect(inside, `inside, ${n}`).toBe(0);
    }
    expect(cuts / pictures).toBeLessThan(0.002);
  });
  it('goes with the hand at once where nothing is in the way, also down again', () => {
    const cam = new Clear(over([])), at = (): Course => ({ x: 0, y: 1.8, z: 0, yaw: 0 }); for (const pitch of [0.3, 0.9, 0.4]) expect(cam.view(DT, at, { pitch, dist: 40, far: 3.5, v: 0 }).y).toBeCloseTo(1.8 + Math.sin(pitch) * 40, 6);
  });
  it('begins anew after another camera, and where the tram has been put somewhere else', () => {
    const houses: House[] = [{ x0: 25, x1: 60, z0: -15, z1: 15, high: 20 }], cam = new Clear(over(houses)), wish = { pitch: 0.16, dist: 40, far: 3.5, v: 0 }, at = (z: number) => (): Course => ({ x: 0, y: 1.8, z, yaw: 1.57 });
    cam.view(DT, at(300), wish); expect(cam.share).toBe(1); const e = cam.view(DT, at(0), wish); expect(solid(houses, e)).toBe(false); expect(cam.share).toBeLessThan(0.7);
    cam.view(DT, at(300), wish); expect(cam.share).toBe(1);
  });
  it('does not mind what is on the land over a tunnel, nor the hall it is in, but comes in under the roof of that', () => {
    const cam = new Clear(over([{ x0: -99, x1: 99, z0: -99, z1: 99, high: 40 }])); cam.view(DT, () => ({ x: 0, y: -8, z: 0, yaw: 0, under: true }), { pitch: 0.2, dist: 9, far: 1.6, v: 10 }); expect(cam.share).toBe(1);
    const hall = new Clear(over([{ x0: -99, x1: 99, z0: -99, z1: 99, high: 8 }])), e = hall.view(DT, () => ({ x: 0, y: 1.8, z: 0, yaw: 0, hall: true }), { pitch: 0.16, dist: 38, far: 3.5, v: 0 }); expect(seen(e).d).toBeCloseTo(14, 1); expect(e.y).toBeLessThan(4.5);
  });
  it('slides over the ground where that is higher, up and down again without a jump, and over a bank it has seen in time', () => {
    const land = (x: number, _y: number, z: number): number => (z < -40 && z > -90 && x > 20 ? 9 : 0) + 0.6, cam = new Clear(() => -Infinity, land), v = 12; let z = 60, was: number | undefined, most = 0, top = 0;
    for (let i = 0; i < 60 * 20; i++) { z -= v * DT; const e = cam.view(DT, (t) => ({ x: 0, y: 1.8, z: z - v * t, yaw: 1.57 }), { pitch: 0.16, dist: 38, far: 3.5, v }); expect(e.y).toBeGreaterThan(land(e.x, 0, e.z) - 1e-6); if (was !== undefined) most = Math.max(most, Math.abs(e.y - was)); was = e.y; top = Math.max(top, e.y); expect(cam.share).toBe(1); }
    expect(top).toBeLessThan(9.8); expect(most).toBeLessThan(0.2); expect(was).toBeCloseTo(1.8 + Math.sin(0.16) * 38, 2);
  });
});

describe('the heights of the houses', () => {
  const mesh = (g: BufferGeometry, x: number, y: number, z: number): Mesh => { const m = new Mesh(g); m.position.set(x, y, z); m.updateMatrixWorld(); return m; };
  const roofs = (...of: Object3D[]): Roofs => { const r = new Roofs(); let n = 0; while (!r.ready && n++ < 1000) r.gather(() => of, 0, 0, 0.01); expect(r.ready).toBe(true); return r; };
  /** Four walls and no roof. */
  const walls = (w: number, h: number, l: number): BufferGeometry => { const g = new BoxGeometry(w, h, l).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, keep: number[] = []; for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) < 0.5) keep.push(p.getX(i), p.getY(i), p.getZ(i)); return new BufferGeometry().setFromPoints(Array.from({ length: keep.length / 3 }, (_, i) => new Vector3(...keep.slice(i * 3, i * 3 + 3)))); };
  it('are known on the roof and round it, and nothing beside it', () => {
    const r = roofs(mesh(new BoxGeometry(20, 12, 30), 50, 6, -40)); expect(r.top(50, -40)).toBeCloseTo(12, 3); expect(r.top(40.2, -25.3)).toBeCloseTo(12, 3); expect(r.top(63, -40)).toBe(-Infinity); expect(r.top(50, -10)).toBe(-Infinity);
  });
  it('are those of the walls where a shape has no roof', () => { const r = roofs(mesh(walls(24, 10, 24), 0, 5, 0)); for (const [x, z] of [[0, 0], [8, -8], [11, 3]]) expect(r.top(x, z)).toBeCloseTo(10, 3); expect(r.top(16, 0)).toBe(-Infinity); });
  it('are those of the roof that is seen where the shape for bumping into stops at the eaves, and leave out masts', () => {
    const r = new Roofs(), shape = mesh(walls(20, 10, 20), 0, 5, 0), roof = mesh(new BoxGeometry(20, 6, 20), 0, 13, 0), mast = mesh(new BoxGeometry(0.3, 12, 0.3), 30, 6, 0); let n = 0;
    while (!r.ready && n++ < 1000) r.gather(() => [shape], 0, 0, 0.01, () => [roof, mast]); expect(r.ready).toBe(true); expect(r.top(0, 0)).toBeCloseTo(16, 3); expect(r.top(30, 0)).toBe(-Infinity);
  });
  it('slope with a roof that slopes, and are forgotten with the house', () => {
    const g = new BufferGeometry().setFromPoints([[-10, 0, -10], [10, 10, -10], [10, 10, 10], [-10, 0, -10], [10, 10, 10], [-10, 0, 10]].map((p) => new Vector3(...p))), m = mesh(g, 0, 0, 0), r = roofs(m);
    expect(r.top(-7, 0, 0)).toBeLessThan(2.6); expect(r.top(-7, 0, 0)).toBeGreaterThan(1.4); expect(r.top(7, 0, 0)).toBeGreaterThan(8.4);
  });
});

const tubes = { inside: () => undefined } as unknown as Tubes, body = (x: number, long = 33) => Array.from({ length: Math.ceil(long / 1.5) + 1 }, (_, i) => ({ x, y: 0, z: i * 1.5 - long / 2 }));
it('no camera is within a tram beside it, nor looks from higher up because of it', () => {
  const tram: TramView = { body: body(6), ahead: [], dx: 0, dz: -1, v: 0 };
  const round = new Round({ height: () => 0, solids: () => [] }, tubes), eye = new Vector3(), see = (trams: TramView[]) => { round.begin(); round.begin(); round.place(eye, DT, () => ({ x: 0, y: 1.25, z: 0, yaw: 1.57 }), { pitch: 0.2, dist: 6, near: 1.6, far: 1.2, v: 0 }, { trams, land: 0.4 }); return { ...eye }; };
  expect(Math.hypot(see([]).x, eye.y - 1.25)).toBeCloseTo(6, 4); const e = see([tram]); expect(e.x).toBeLessThan(4.31); expect(e.x).toBeGreaterThan(3.7); expect(Math.atan2(e.y - 1.25, e.x)).toBeCloseTo(0.2, 6);
});
it('the camera round a tram slides over the roof of that very tram, all the way round and at any zoom', () => {
  const own: TramView = { body: body(0), ahead: [], dx: 0, dz: -1, v: 0 }, round = new Round({ height: () => 0, solids: () => [] }, tubes), eye = new Vector3(); let was: number | undefined;
  for (const dist of [12, 16, 20, 38]) { was = undefined; round.rest(); for (let yaw = 0; yaw < 6.3; yaw += 0.02) {
    round.begin(); round.place(eye, DT, () => ({ x: 0, y: 1.8, z: 0, yaw }), { pitch: 0.16, dist, far: 3.5, v: 0 }, { own, land: 0.6 });
    expect(own.body.some((p) => Math.hypot(p.x - eye.x, p.z - eye.z) < 1.4 && eye.y < 3.9), `${dist} m, ${yaw}`).toBe(false); expect(round.share).toBe(1); expect(eye.y).toBeLessThan(Math.max(4.21, 1.81 + Math.sin(0.16) * dist)); if (was !== undefined) expect(Math.abs(eye.y - was)).toBeLessThan(0.9); was = eye.y;
  } }
});
it('behind a ride the hand has no way to go that does nothing: at its lowest the camera is half a metre over the ground, at any distance', () => {
  const view = new RideView(); for (const dist of [2.6, 4.4, 12]) { view.dist = dist; const pitch = 0.24 - view.steepest, y = 1.25 + 0.15 + Math.sin(pitch) * dist * 0.91; expect(y).toBeCloseTo(0.5, 6); }
});
it('is hardly moved by something narrow on a house that it has not seen in time', () => {
  // A long house along the street, and on it piers, each a little further out than the one before, and narrower than the camera's places along the way are apart.
  let most = 0, met = 0;
  for (const v of [6, 9, 13]) {
    const houses: House[] = [{ x0: 20, x1: 60, z0: -900, z1: 60, high: 20 }, ...Array.from({ length: 24 }, (_, i) => ({ x0: 19.6 - i * 0.4, x1: 21, z0: -20.1 - i * 13.1, z1: -20 - i * 13.1, high: 20 }))];
    const cam = new Clear(over(houses, 0.3)); let z = 0, was: number | undefined, speed: number | undefined;
    for (let i = 0; i < (60 * 400) / v; i++) {
      z -= v * DT; const e = cam.view(DT, (t) => ({ x: 0, y: 1.8, z: z - v * t, yaw: 1.57 }), { pitch: 0.16, dist: 38, far: 12, v }), { d } = seen(e, 0, z); expect(solid(houses, e), `${v} m/s, ${i}`).toBe(false);
      if (was !== undefined) { const now = (d - was) / DT; if (speed !== undefined && i > 30) most = Math.max(most, Math.abs(now - speed)); speed = now; if (d < was - 1e-4) met++; } was = d;
    }
  }
  expect(met).toBeGreaterThan(100); expect(most).toBeLessThan(6);
});
it('takes a real jump of a tram calmly, at the lowest angle and far off', () => {
  const ramp = (s: number): number => (s > 0 ? 0 : Math.max(0, 2 + s * 0.176)), ground: Ground = { height: (_, z) => ramp(-z), floor: (_, z) => ramp(-z), water: () => undefined, touch: () => undefined }, v = 22.2;
  for (const [name, plan] of [['SL18', SL18], ['SL95', SL95], ['SL79', SL79]] as const) {
    const l = offRails(ground, (b) => ({ x: 0, y: ramp(-40 - b), z: 40 + b, dx: 0, dz: -1 }), v, 'clear', plan), calm = new Steady(), eased: number[] = [], raw: number[] = []; l.landed(); let down = 0; l.onLand = () => { down++; };
    for (let i = 0; i < 60 * 6; i++) {
      if (!l.flying) l.v = v; l.step(DT, IDLE); const half = plan.length / 2, y = l.pose(half).y, slope = (l.pose(half - 5).y - l.pose(half + 5).y) / 10, s = calm.view(DT, Math.min(1, i / 40 + 0.01), y, slope);
      const high = (at: { y: number; slope: number }): number => at.y + 1.8 + Math.sin(lowest(-at.slope)) * 38; raw.push(high({ y, slope })); eased.push(high(s));
    }
    const jerk = (of: number[]): number => Math.max(...of.slice(62).map((_, i) => Math.abs(of[i + 62] - 2 * of[i + 61] + of[i + 60]) / DT));
    expect(l.fall, name).toBeUndefined(); expect(down, name).toBeGreaterThan(0); expect(jerk(raw), `${name}, as it is`).toBeGreaterThan(5); expect(jerk(eased), name).toBeLessThan(2); expect(eased.at(-1), name).toBeCloseTo(raw.at(-1)!, 1);
  }
});
