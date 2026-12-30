/** The outside cameras in the open (src/camera/clear.ts, roofs.ts): they keep the distance the player has set, look over the houses that are where they are, and never jump. */
import { BufferGeometry, BoxGeometry, Mesh, Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Clear, type Ask, type Course, type Spot, type Wish } from '../src/camera/clear';
import { Round } from '../src/camera/round';
import { Roofs } from '../src/camera/roofs';
import type { Tubes } from '../src/camera/tunnel';
import type { TramView } from '../src/world/traffic/drivers';

interface House { x0: number; x1: number; z0: number; z1: number; high: number }
const DT = 1 / 60, over = (houses: readonly House[], room = 0.6): Ask => (x, y, z) => { let h = 1; for (const b of houses) if (x > b.x0 - room && x < b.x1 + room && z > b.z0 - room && z < b.z1 + room) h = Math.max(h, b.high + 0.8); return Math.max(h, y > h ? h : y); };
const solid = (houses: readonly House[], p: Spot): boolean => p.y < 0.3 || houses.some((b) => p.x > b.x0 - 0.2 && p.x < b.x1 + 0.2 && p.z > b.z0 - 0.2 && p.z < b.z1 + 0.2 && p.y < b.high + 0.2);
/** Drives past houses, along -z, with the camera at `side` round from behind: its places as seen from the vehicle, and all that matters about them. */
function pass(houses: readonly House[], wish: Partial<Wish>, { side = 1.57, v = 12, secs = 30, turn = (_: number) => 0 } = {}) {
  const cam = new Clear(over(houses)), w: Wish = { pitch: 0.16, dist: 80, far: 3.5, v, ...wish }; let z = 60, was: number[] | undefined, speed: number[] | undefined;
  const out = { inside: 0, step: 0, push: 0, near: Infinity, far: 0, lifts: [] as number[], ups: 0 }; let dir = 0;
  for (let i = 0; i < secs * 60; i++) {
    z -= v * DT; const at = (t: number): Course => ({ x: 0, y: 1.8, z: z - v * t, yaw: side + turn(i * DT) }), e = cam.view(DT, at, w), rel = [e.x, e.y, e.z - z];
    if (solid(houses, e)) out.inside++;
    const d = Math.hypot(rel[0], rel[1] - 1.8, rel[2]); out.near = Math.min(out.near, d); out.far = Math.max(out.far, d);
    if (was) { const now = rel.map((a, k) => (a - was![k]) / DT); out.step = Math.max(out.step, Math.hypot(...now) * DT); if (speed) out.push = Math.max(out.push, Math.hypot(...now.map((a, k) => (a - speed![k]) / DT))); speed = now; if (now[1] > 0.5 && dir <= 0) { dir = 1; out.ups++; } else if (now[1] < -0.5) dir = -1; }
    was = rel; out.lifts.push(cam.lift);
  }
  return out;
}
/** A row of houses along the street with a gap after each. */
const row = (from: number, deep: number, high: (i: number) => number, gap = 6): House[] => Array.from({ length: 12 }, (_, i) => ({ x0: from, x1: from + deep, z0: -i * (16 + gap) - 16, z1: -i * (16 + gap), high: high(i) }));

describe('the camera outside', () => {
  it('stays where the player has it, with a wall between it and the tram', () => {
    const wall: House[] = [{ x0: 10, x1: 12, z0: -400, z1: 100, high: 30 }], r = pass(wall, {});
    expect(Math.max(...r.lifts)).toBe(0); expect(r.near).toBeCloseTo(80, 6); expect(r.far).toBeCloseTo(80, 6); expect(r.step).toBeLessThan(1e-6);
  });
  it.each([38, 80, 160])('looks over the houses in its place in time, %d m off, as far off as ever, without a jump and never from within one', (dist) => {
    const at = Math.cos(0.16) * dist, r = pass(row(at - 7, 14, (i) => 14 + (i % 3) * 5 + (dist > 100 ? 14 : 0)), { dist });
    expect(r.inside).toBe(0); expect(r.near).toBeCloseTo(dist, 3); expect(r.far).toBeCloseTo(dist, 3);
    expect(Math.max(...r.lifts)).toBeGreaterThan(0.03); expect(r.step).toBeLessThan(0.45); expect(r.push / dist).toBeLessThan(0.6); // as an angle, which is what is seen
  });
  it('is calm past a row of houses with gaps: up once, and down again only when all are past', () => {
    const r = pass(row(72, 14, () => 22), {}, { secs: 38 }); expect(r.ups).toBe(1); expect(r.inside).toBe(0);
    const up = r.lifts.findIndex((l) => l > 0.05), down = r.lifts.length - 1 - [...r.lifts].reverse().findIndex((l) => l > 0.05);
    expect(Math.min(...r.lifts.slice(up, down))).toBeGreaterThan(0.05); expect(r.lifts.at(-1)).toBeLessThan(0.02);
  });
  it('rises over a house that comes from nowhere quickly, but without a jump', () => {
    const houses: House[] = [], cam = new Clear((x, y, z, t) => over(houses)(x, y, z, t)), at = (): Course => ({ x: 0, y: 1.8, z: 0, yaw: 1.57 }), wish = { pitch: 0.16, dist: 40, far: 3.5, v: 0 };
    let was = { ...cam.view(DT, at, wish) }, most = 0; houses.push({ x0: 30, x1: 50, z0: -20, z1: 20, high: 18 });
    for (let i = 0; i < 240; i++) { const e = cam.view(DT, at, wish); most = Math.max(most, Math.hypot(e.x - was.x, e.y - was.y, e.z - was.z)); was = { ...e }; }
    expect(solid(houses, was)).toBe(false); expect(most).toBeLessThan(1);
  });
  it('is not turned into a house by hand: it waits outside, rises, and follows', () => {
    const houses: House[] = [{ x0: 25, x1: 60, z0: -15, z1: 15, high: 20 }], cam = new Clear(over(houses)), wish = { pitch: 0.16, dist: 40, far: 3.5, v: 0 }; let was: Spot | undefined, most = 0, yaw = 0;
    for (let i = 0; i < 300; i++) { yaw = Math.min(1.57, i * 0.025); const e = cam.view(DT, () => ({ x: 0, y: 1.8, z: 0, yaw }), wish); expect(solid(houses, e), `${i}`).toBe(false); if (was) most = Math.max(most, Math.hypot(e.x - was.x, e.y - was.y, e.z - was.z)); was = { ...e }; }
    expect(most).toBeLessThan(1.7); // the hand alone moves it one metre in a picture
    expect(Math.hypot(was!.x, was!.y - 1.8, was!.z)).toBeCloseTo(40, 1); expect(Math.atan2(was!.x, was!.z)).toBeCloseTo(1.57, 1);
  });
  it('is never in a house, and never jumps, among all kinds of houses, on bends and with the hand on it', () => {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 40; n++) {
      const v = 4 + rnd() * 12, radius = 40 + rnd() * 300, dist = 9 + rnd() * 110, houses: House[] = [], bend = (s: number) => ({ x: radius - Math.cos(s / radius) * radius, z: -Math.sin(s / radius) * radius, dir: -s / radius });
      while (houses.length < 60) { const x = rnd() * 400 - 200, z = rnd() * 400 - 300, w = 8 + rnd() * 30, l = 8 + rnd() * 30, b = { x0: x, x1: x + w, z0: z, z1: z + l, high: 5 + rnd() * 30 }; if (Array.from({ length: 60 }, (_, i) => bend(i * 6)).every((p) => p.x < b.x0 - 6 || p.x > b.x1 + 6 || p.z < b.z0 - 6 || p.z > b.z1 + 6)) houses.push(b); }
      const cam = new Clear(over(houses)); let s = 0, hand = rnd() * 6, turn = 0, was: number[] | undefined, inside = 0, step = 0;
      for (let i = 0; i < 1200; i++) {
        s += v * DT; if (i % 200 === 0) turn = i % 400 ? 0 : (rnd() - 0.5) * 2; hand += turn * DT;
        const e = cam.view(DT, (t) => { const p = bend(s + v * t); return { x: p.x, y: 1.8, z: p.z, yaw: p.dir + hand }; }, { pitch: 0.15, dist, far: 3.5, v }), p = bend(s), rel = [e.x - p.x, e.y, e.z - p.z];
        if (solid(houses, e)) inside++; if (was) step = Math.max(step, Math.hypot(...rel.map((a, k) => a - was![k]))); was = rel;
      }
      expect(inside, `inside, ${n}`).toBe(0); expect(step, `step, ${n}, ${dist} m`).toBeLessThan((Math.max(12, dist * 0.9) + dist * (1 + v / radius) + v) * DT * 1.1); // its own way back, the hand's turn and the tram's
    }
  });
  it('goes with the hand at once where nothing is in the way, also down again', () => {
    const cam = new Clear(over([])), at = (): Course => ({ x: 0, y: 1.8, z: 0, yaw: 0 }); for (const pitch of [0.3, 0.9, 0.4]) expect(cam.view(DT, at, { pitch, dist: 40, far: 3.5, v: 0 }).y).toBeCloseTo(1.8 + Math.sin(pitch) * 40, 6);
  });
  it('begins anew after another camera, and where the tram has been put somewhere else', () => {
    const houses: House[] = [{ x0: 25, x1: 60, z0: -15, z1: 15, high: 20 }], cam = new Clear(over(houses)), wish = { pitch: 0.16, dist: 40, far: 3.5, v: 0 }, at = (z: number) => (): Course => ({ x: 0, y: 1.8, z, yaw: 1.57 });
    cam.view(DT, at(300), wish); expect(cam.lift).toBe(0); const e = cam.view(DT, at(0), wish); expect(solid(houses, e)).toBe(false); expect(cam.lift).toBeGreaterThan(0.2);
    cam.view(DT, at(300), wish); expect(cam.lift).toBe(0);
  });
  it('does not mind what is on the land over a tunnel', () => {
    const cam = new Clear(over([{ x0: -99, x1: 99, z0: -99, z1: 99, high: 40 }])); cam.view(DT, () => ({ x: 0, y: -8, z: 0, yaw: 0, under: true }), { pitch: 0.2, dist: 9, far: 1.6, v: 10 }); expect(cam.lift).toBe(0);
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

it('no camera is within a tram beside it', () => {
  const tram: TramView = { body: Array.from({ length: 23 }, (_, i) => ({ x: 6, y: 0, z: i * 1.5 - 16 })), ahead: [], dx: 0, dz: -1, v: 0 }, tubes = { inside: () => undefined } as unknown as Tubes;
  const round = new Round({ height: () => 0, solids: () => [] }, tubes), eye = new Vector3(), see = (trams: TramView[]) => { round.begin(); round.begin(); round.place(eye, DT, () => ({ x: 0, y: 1.25, z: 0, yaw: 1.57 }), { pitch: 0.2, dist: 6, far: 1.2, v: 0 }, { trams, land: 0.4 }); return { ...eye }; };
  expect(see([]).y).toBeLessThan(3); const e = see([tram]); expect(e.y > 4.4 || e.x < 4).toBe(true); expect(Math.hypot(e.x, e.y - 1.25, e.z)).toBeCloseTo(6, 6);
});
