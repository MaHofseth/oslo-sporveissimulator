import { describe, expect, it, vi } from 'vitest';
import { Climb, curve, EDGE, findEdge, type Town } from '../src/car/climb';
import type { Ground } from '../src/car/physics';
import { Tops, type Holder, type Lie, type Piece } from '../src/car/tops';
import { Walls } from '../src/car/walls';
import { WALK, Walker } from '../src/car/walker';

// The ground is at 0 here, which in town would be the fjord, and is not in the halls below it.
vi.mock('../src/world/areas/undergrounds/plans', async (real) => ({ ...await real<object>(), deep: () => true }));

type Box = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
/** Twelve triangles. */
const box = ([a, b, c, d, e, f]: Box): number[] => {
  const p = [[a, b, c], [d, b, c], [d, b, f], [a, b, f], [a, e, c], [d, e, c], [d, e, f], [a, e, f]];
  return [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]].flatMap(([i, j, k, l]) => [i, j, k, i, k, l].flatMap((n) => p[n]));
};
const still = { ahead: 0, side: 0, run: false }, go = { ...still, ahead: 1 }, run = { ...go, run: true }, back = { ...still, ahead: -1 };
const world = (pieces: readonly Piece[], walls = new Walls(), height: Ground['height'] = () => 0): Walker => { const w = new Walker({ height, touch: (...a) => walls.touch(...a) }); w.tops = new Tops(() => pieces); w.place(0, 0, 0, 0); return w; };
/** Something from `near` metres ahead that is so high and deep. */
const ahead = (high: number, near = 0.6, deep = 4, low = 0): Piece => ({ p: box([-3, low, -near - deep, 3, high, -near]) });
/** Presses the key and goes on until they stand or have given up. */
const climb = (w: Walker, c = go, dt = 1 / 60, most = 4) => { let t = 0, took = 0; w.jump(); do { w.step(dt, c); t += dt; if (w.climbing) took += dt; } while ((w.climbing || w.air) && t < most); return took; };

describe('pulling oneself up', () => {
  it('gets one onto everything from a bench to an edge out of reach, and quicker the lower it is', () => {
    const took: number[] = [];
    for (const high of [0.6, 0.9, 1.12, 1.3, 1.7, 2, 2.3, 2.45]) { const w = world([ahead(high)]), t = climb(w); expect(w.y, `${high}`).toBeCloseTo(high, 2); expect(w.z, `${high}`).toBeLessThan(-0.75); expect(w.perched).toBe(true); took.push(t); for (let i = 0; i < 90; i++) w.step(1 / 60, still); expect(w.y).toBeCloseTo(high, 3); }
    for (const t of took.slice(0, 3)) { expect(t).toBeGreaterThan(0.4); expect(t).toBeLessThan(0.85); }
    for (const t of took.slice(3)) { expect(t).toBeGreaterThan(0.8); expect(t).toBeLessThan(1.35); } expect(took[3]).toBeLessThan(took[7]);
    const w = world([ahead(2.75)]); climb(w); expect([w.y, w.perched]).toEqual([0, false]);
  });
  it('leaves one who rides on a roof behind at a bridge that is lower than they are tall, and not at one that is higher', () => {
    for (const [low, stays] of [[4.6, false], [5.6, true]] as const) {
      const lie: Lie = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, roof: Piece = { holder: { lies: () => lie }, p: box([-1.3, 1, -20, 1.3, 3.6, 20]) }, beam: Piece = { p: box([-5, low, -31, 5, low + 2, -30]) }, w = world([roof, beam]), hard: number[] = []; w.onLand = (v) => { hard.push(v); };
      w.y = 3.7; for (let i = 0; i < 30; i++) w.step(1 / 60, still); expect(w.perched).toBe(true); hard.length = 0;
      for (let i = 0; i < 60 * 6; i++) { lie.z -= 10 / 60; w.step(1 / 60, still); } if (stays) { expect(w.perched).toBe(true); expect(w.z).toBeLessThan(-50); expect(hard).toHaveLength(0); }
      else { expect(w.z).toBeLessThan(-29); expect(w.z).toBeGreaterThan(-30); expect(w.y).toBe(0); expect(w.perched).toBe(false); expect(hard[0]).toBeCloseTo(7, 5); expect(hard).toHaveLength(2); } // against it, and down on the track
    }
  });
  it('does not get one through the bars of a railing on a wall, but over it where that can be reached', () => {
    const bars = (top: number): Piece => ({ p: [...Array.from({ length: 41 }, (_, i) => box([-3 + i * 0.15 + 0.05, 1.4, -0.7, -3 + i * 0.15 + 0.08, top, -0.67])).flat(), ...box([-3, top - 0.04, -0.7, 3.2, top, -0.67])] });
    for (const top of [2.3, 3.4]) { const w = world([ahead(1.4), bars(top)]); const eyes: number[] = []; w.jump(); for (let i = 0; i < 200; i++) { const { z, climbing } = w; w.step(1 / 60, go); if (climbing && z > -0.68 && w.z <= -0.68) eyes.push(w.y + WALK.eye); } for (const y of eyes) expect(y, `${top}`).toBeGreaterThan(top + 0.4); expect(eyes).toHaveLength(top < 3 ? 1 : 0); }
  });
  it('gets one onto the roof of a metro train from the platform, but not onto a wall as high as that', () => {
    const lie: Lie = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, holder: Holder = { lies: () => lie }; for (const high of [2.62, 2.69]) { const w = world([{ ...ahead(high), holder }]); climb(w); expect(w.y).toBeCloseTo(high, 2); expect(w.perched).toBe(true); const wall = world([ahead(high)]); climb(wall); expect(wall.y).toBe(0); }
    const tram = world([{ ...ahead(3.3), holder }]); climb(tram); expect(tram.y).toBe(0);
  });
  it('takes as long and ends at the same place with any number of pictures a second', () => {
    const all = [20, 30, 60, 144].map((fps) => { const w = world([ahead(2)]); const t = climb(w, go, 1 / fps); return [w.x, w.y, w.z, t]; }); for (const a of all) { expect(a[1]).toBeCloseTo(2, 4); expect(a[2]).toBeCloseTo(all[0][2], 3); expect(Math.abs(a[3] - all[3][3])).toBeLessThan(0.08); }
  });
  it('begins in the air too, at a run and from the side, and not when one only jumps', () => {
    const w = world([ahead(2.1, 3)]); for (let i = 0; i < 20; i++) w.step(1 / 60, run); climb(w, run); expect(w.z).toBeLessThan(-3); expect(w.y).toBeCloseTo(2.1, 2);
    const askew = world([ahead(1.6)]); askew.yaw = 0.6; climb(askew); expect(askew.y).toBeCloseTo(1.6, 2); expect(Math.abs(askew.yaw)).toBeLessThan(0.1); // and has turned to it
    const up = world([ahead(2)]); climb(up, still); expect(up.y).toBe(0); // with nothing but the key
    const held = world([ahead(2)]); climb(held, { ...still, hold: true } as typeof still); expect(held.y).toBeCloseTo(2, 2);
    const away = world([ahead(2)]); away.yaw = Math.PI; climb(away); expect(away.y).toBe(0);
  });
  it('hangs for as long as one likes, and lets go with S or by looking away', () => {
    const hangs = () => { const w = world([ahead(2.2)]); w.jump(); for (let i = 0; i < 6; i++) w.step(1 / 60, go); for (let i = 0; i < 120; i++) w.step(1 / 60, still); expect(w.climbing?.hanging).toBe(true); return w; };
    const w = hangs(); w.step(1 / 60, back); expect(w.climbing).toBeUndefined(); for (let i = 0; i < 60; i++) w.step(1 / 60, still); expect(w.y).toBe(0); expect(w.z).toBeGreaterThan(-0.4);
    const turned = hangs(); turned.yaw += 2.4; turned.step(1 / 60, still); expect(turned.climbing).toBeUndefined();
    const on = hangs(); for (let i = 0; i < 80; i++) on.step(1 / 60, go); expect(on.y).toBeCloseTo(2.2, 2);
  });
  it('is not for places without room: under a roof, at a shelf, through a window, behind a wall', () => {
    for (const [what, pieces] of [['roof', [ahead(1.5), ahead(2.7, 0.6, 4, 2.5)]], ['ceiling', [ahead(1.8), ahead(3, -2, 9, 2.4)]], ['shelf', [{ p: box([-3, 1.4, -0.75, 3, 1.5, -0.6]) }, { p: box([-3, 0, -5, 3, 9, -0.75]) }]], ['pane', [ahead(0.9), { p: box([-3, 0.9, -0.7, 3, 4, -0.68]) }]]] as const) { const w = world(pieces as readonly Piece[]); climb(w); expect(w.y, what).toBe(0); }
    const walls = new Walls(); walls.add('house', -9, -0.8, 9, -0.8, 0, 9); const w = world([ahead(1.5)], walls); climb(w); expect(w.y).toBe(0);
  });
  it('goes over a fence and down on the other side, but not into a shaft or where there is nothing', () => {
    const fence = { p: box([-3, 0, -0.64, 3, 1.6, -0.6]) }, w = world([fence]); climb(w); for (let i = 0; i < 60; i++) w.step(1 / 60, still); expect(w.y).toBeCloseTo(0, 3); expect(w.z).toBeLessThan(-1);
    const pane = world([{ p: [-3, 0, -0.6, 3, 0, -0.6, 3, 1.6, -0.6, -3, 0, -0.6, 3, 1.6, -0.6, -3, 1.6, -0.6] }]); climb(pane); for (let i = 0; i < 60; i++) pane.step(1 / 60, still); expect(pane.z).toBeLessThan(-1);
    for (const h of [-6, undefined]) { const v = world([fence], new Walls(), (_x, z) => (z < -0.62 ? h : 0)); climb(v); expect(v.z).toBeGreaterThan(-0.62); }
  });
  it('takes the platform and not the third rail in front of it, whose cover is a rest for the feet', () => {
    const rail = { p: box([-3, 0.5, -0.6, 3, 0.63, -0.35]) }, w = world([rail, ahead(1.38, 0.75)]); w.jump(); w.step(1 / 60, go); const k = w.climbing!; expect(k.now.y).toBeCloseTo(1.38, 2); expect(k.vault).toBe(false);
    for (let t = k.hang![0]; t < k.hang![1]; t += 0.02) for (const f of k.pose(t).feet) expect(f.y).toBeGreaterThan(0.62); climb(w); expect(w.y).toBeCloseTo(1.38, 2);
    const low = world([rail]); climb(low); expect(low.y).toBeCloseTo(0.63, 2); const under = world([rail, ahead(2.9, 0.75)]); climb(under); expect(under.y).toBeLessThan(0.7); // nobody reaches that one
  });
  it('stands on a wall no wider than a brick is long', () => { const w = world([{ p: box([-3, 0, -0.85, 3, 1.4, -0.6]) }]); climb(w); expect(w.y).toBeCloseTo(1.4, 2); expect(w.perched).toBe(true); });
  it('never takes the eyes through the wall, and has the hands on the edge', () => {
    for (const high of [0.7, 1.1, 1.4, 1.9, 2.3, 2.5]) for (const near of [0.32, 0.6, 0.9]) {
      const w = world([ahead(high, near)]); w.jump(); w.step(1 / 60, go); const k = w.climbing!; expect(k, `${high} ${near}`).toBeDefined(); let last = k.pose(0).eye;
      for (let t = 0; t <= k.seconds; t += 0.01) {
        const { eye, hands, feet } = k.pose(t), inside = -near - eye.z; if (eye.y < high + 0.2) expect(inside, `${high} ${near} ${t}`).toBeLessThan(-0.15);
        expect(Math.hypot(eye.x - last.x, eye.y - last.y, eye.z - last.z)).toBeLessThan(0.09); last = eye;
        for (const h of hands) if (h.holds > 0.5) { expect(h.y).toBeCloseTo(high, 2); expect(h.z).toBeCloseTo(-near, 2); }
        for (const f of feet) if (f.z < -near - 0.02) expect(f.y).toBeGreaterThan(high - 0.03);
      }
    }
  });
  it('has the hands along an edge that runs askew', () => {
    const p = [-3, 1.5, -0.3, 3, 1.5, -1.3, 3, 1.5, -9, -3, 1.5, -0.3, 3, 1.5, -9, -3, 1.5, -9], w = world([{ p }]); w.jump(); w.step(1 / 60, go); const { hands } = w.climbing!.pose(0.5); for (const h of hands) expect(h.z).toBeCloseTo(-0.3 - (h.x + 3) / 6, 1);
  });
});

describe('on what moves', () => {
  const car = (v: { x: number; yaw?: number }) => { const lie: Lie = { x: 0, y: 0, z: -2, yaw: 0, pitch: 0 }, holder: Holder = { lies: () => ({ ...lie }) }; return { lie, piece: { holder, p: box([-3, 0, -1, 3, 1.4, 1.4]) }, go: (dt: number) => { lie.x += v.x * dt; lie.yaw += (v.yaw ?? 0) * dt; } }; };
  it('goes along while pulling oneself up and while standing there, and turns with it', () => {
    const c = car({ x: 1 }), w = world([c.piece]); w.jump(); for (let i = 0; i < 180; i++) { c.go(1 / 60); w.step(1 / 60, i < 70 ? go : still); } expect(w.perched).toBe(true); expect(w.y).toBeCloseTo(1.4, 2); const off = w.x - c.lie.x; for (let i = 0; i < 60; i++) { c.go(1 / 60); w.step(1 / 60, still); } expect(w.x - c.lie.x).toBeCloseTo(off, 3);
    const t = car({ x: 0, yaw: 0.5 }), v = world([t.piece]); climb(v); const yaw = v.yaw; for (let i = 0; i < 60; i++) { t.go(1 / 60); v.step(1 / 60, still); } expect(v.yaw - yaw).toBeCloseTo(0.5, 1); expect(v.y).toBeCloseTo(1.4, 2);
  });
  it('jumps with the speed it has, and lands on it again', () => {
    const c = car({ x: 9 }), w = world([c.piece]); w.y = 1.4; w.place(0, 0, -2, 0); w.y = 1.4; w.jump(); for (let i = 0; i < 90; i++) { c.go(1 / 60); w.step(1 / 60, still); } if (!w.perched) { w.place(c.lie.x, 0, -2, 0); w.y = 1.5; w.thrown(9, 0); w.jump(); for (let i = 0; i < 90; i++) { c.go(1 / 60); w.step(1 / 60, still); } }
    expect(w.perched).toBe(true); const off = w.x - c.lie.x; w.jump(); let high = 0; for (let i = 0; i < 60; i++) { c.go(1 / 60); w.step(1 / 60, still); high = Math.max(high, w.y); } expect(high).toBeGreaterThan(1.8); expect(w.y).toBeCloseTo(1.4, 2); expect(Math.abs(w.x - c.lie.x - off)).toBeLessThan(0.35);
  });
  it('is not taken hold of when it goes fast, and drops one when it is gone', () => {
    const c = car({ x: 6 }), w = world([c.piece]); w.tops!.near(w); for (let i = 0; i < 5; i++) { c.go(1 / 60); w.tops!.step(1 / 60); } w.jump(); w.step(1 / 60, go); expect(w.climbing).toBeUndefined();
    let there = true; const v = world([{ holder: { lies: () => (there ? HERE : undefined) }, p: box([-3, 0, -4, 3, 1.4, -0.6]) }]); climb(v); expect(v.y).toBeCloseTo(1.4, 2); there = false; for (let i = 0; i < 90; i++) v.step(1 / 60, still); expect([v.y, v.perched]).toEqual([0, false]);
  });
  it('leaves one where one stands when a tram changes its ends, and its parts are counted from the other', () => {
    const lie: Lie = { x: 0, y: 0, z: -2, yaw: 0, pitch: 0 }, w = world([]); let p = box([-3, 0, -1, 3, 1.4, 1.4]); w.tops = new Tops(() => [{ holder, p }]); const holder: Holder = { lies: () => ({ ...lie }) }; climb(w); const at = [w.x, w.z]; expect(w.perched).toBe(true);
    lie.yaw = Math.PI; lie.z = -12; p = box([-3, 0, -11.4, 3, 1.4, -9]); w.afresh(); for (let i = 0; i < 30; i++) w.step(1 / 60, still); expect(w.perched).toBe(true); expect(w.y).toBeCloseTo(1.4, 2); expect(w.x).toBeCloseTo(at[0], 2); expect(w.z).toBeCloseTo(at[1], 2);
  });
  const HERE: Lie = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
});

describe('up there', () => {
  it('one walks about, down over the edge, and is stopped by what stands there', () => {
    const w = world([ahead(1.8, 0.6, 4), { p: box([-3, 1.8, -3.2, 3, 3.4, -3]) }]); climb(w); for (let i = 0; i < 180; i++) w.step(1 / 60, go); expect(w.z).toBeGreaterThan(-3); expect(w.z).toBeLessThan(-2.6); expect(w.y).toBeCloseTo(1.8, 2);
    let hard = 0; w.onLand = (v) => { hard = v; }; for (let i = 0; i < 240; i++) w.step(1 / 60, back); expect(w.y).toBe(0); expect(w.z).toBeGreaterThan(0); expect(hard).toBeGreaterThan(5); expect(w.perched).toBe(false);
  });
  it('one lands on what one jumps onto', () => { const w = world([ahead(0.42, 0.7, 2)]); w.thrown(0, -2); climb(w); expect(w.y).toBeCloseTo(0.42, 2); expect(w.speed).toBeLessThanOrEqual(WALK.speed + 0.1); });
  it('is nothing but the street while one walks there', () => { let asked = 0; const w = new Walker({ height: () => 0, touch: () => undefined }); w.tops = new Tops(() => { asked++; return []; }); w.place(0, 0, 0, 0); for (let i = 0; i < 100; i++) w.step(1 / 60, run); expect(asked).toBe(0); });
});

it('passes over a ledge too narrow to stand on for the next edge', () => {
  const town: Town = { free: () => true, ground: () => 0 }, tops = new Tops(() => [ahead(1), ahead(2.2, 0.8)]); tops.near({ x: 0, y: 0, z: 0 }); const e = findEdge(tops, { x: 0, y: 0, z: 0 }, 0, -1, EDGE.low, EDGE.high, town); expect(e?.y).toBeCloseTo(2.2, 6); if (e) expect(new Climb(e, { x: 0, y: 0, z: 0 }).seconds).toBeLessThan(1.35);
});
it('goes through its keys and never past them', () => { const f = curve([[0, 0], [1, 2], [2, 2], [3, -1]], 50); for (const [t, y] of [[0, 0], [1, 2], [2, 2], [3, -1]]) expect(f(t)).toBeCloseTo(y, 9); for (let t = 0; t <= 3; t += 0.01) { expect(f(t)).toBeLessThanOrEqual(2 + 1e-9); expect(f(t)).toBeGreaterThanOrEqual(-1 - 1e-9); } });
