import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Aboard } from '../src/car/aboard';
import { CityGround } from '../src/car/ground';
import type { Ground } from '../src/car/physics';
import { Walls } from '../src/car/walls';
import { Footing, HARD, LEAP, WALK, Walker } from '../src/car/walker';
import { Steps } from '../src/body/afoot';
import type { NetworkData } from '../src/map';
import { layout } from '../src/world/stops/layout';

const net: NetworkData = JSON.parse(readFileSync('public/map/network.json', 'utf8'));
const still = { ahead: 0, side: 0, run: false }, go = { ...still, ahead: 1 }, run = { ...go, run: true };
const on = (height: Ground['height'] = () => 1, walls = new Walls()): Ground => ({ height, touch: (...a) => walls.touch(...a) });
const some = (ground = on(), y = 1): Walker => { const w = new Walker(ground); w.place(0, y, 0, 0); return w; };
const walk = (w: Walker, c = go, seconds = 1, dt = 1 / 60): Walker => { for (let t = 0; t < seconds - 1e-9; t += dt) w.step(dt, c); return w; };
/** From the key to the ground again. */
const leap = (w: Walker, c = still, dt = 1 / 60) => { const from = { x: w.x, y: w.y, z: w.z }; let high = 0, t = 0; w.jump(); do { w.step(dt, c); t += dt; high = Math.max(high, w.y - from.y); } while (w.air && t < 9); return { high, t, far: Math.hypot(w.x - from.x, w.z - from.z) }; };

describe('a jump', () => {
  it('lifts a person as high as a person jumps, and a little higher and much further at a run', () => {
    const up = leap(some()), at = leap(walk(some(), run), run), strolled = leap(walk(some()), go);
    expect(up.high).toBeGreaterThan(0.45); expect(up.high).toBeLessThan(0.55); expect(up.far).toBeLessThan(1e-9);
    expect(up.t).toBeGreaterThan(0.6); expect(up.t).toBeLessThan(0.68); // as long as 9.81 m/s² make it
    expect(at.high).toBeGreaterThan(up.high + 0.04); expect(at.high).toBeLessThanOrEqual(0.6);
    expect(at.far).toBeGreaterThan(3.3); expect(at.far).toBeLessThan(4.2); expect(strolled.far).toBeGreaterThan(1.1); expect(strolled.far).toBeLessThan(1.6);
  });
  it('is the same with any number of pictures a second', () => {
    const all = [20, 30, 60, 144, 240].map((fps) => { const w = some(); w.thrown(0, -WALK.run); w.yaw = 0.7; return leap(w, run, 1 / fps); });
    for (const { high, far } of all) { expect(Math.abs(high - all[2].high)).toBeLessThan(0.015); expect(Math.abs(far - all[2].far)).toBeLessThan(0.3); }
    // In the air itself nothing is left to the pictures at all.
    const places = [20, 40, 100, 200].map((fps) => { const w = some(on(() => -50), 1); w.y = 1; w.thrown(1, -4); w.jump(); for (let i = 0; i < fps * 0.6; i++) w.step(1 / fps, { ...go, side: 1 }); return [w.x, w.y, w.z]; });
    for (const p of places) p.forEach((n, i) => expect(n).toBeCloseTo(places[0][i], 6));
  });
  it('cannot be repeated in the air, and a key pressed just before the ground or just after an edge counts', () => {
    const w = some(); w.jump(); walk(w, still, 0.25); const y = w.y; w.jump(); walk(w, still, 0.05); expect(w.y - y).toBeLessThan(0.05); walk(w, still, 0.6); expect([w.air, w.y]).toEqual([0, 1]);
    w.jump(); walk(w, still, 0.55); w.jump(); walk(w, still, 0.2); expect(w.air).toBeGreaterThan(0); // the second one follows at once
    walk(w, still, 2); expect(w.air).toBe(0); walk(w, still, 1); expect(w.y).toBe(1); // and no third one by itself
    const edge = some(on((_, z) => (z > -1 ? 4 : 1)), 4); while (!edge.air) edge.step(1 / 60, run); edge.step(1 / 60, run); const from = edge.y; edge.jump(); edge.step(1 / 60, run); walk(edge, run, 0.2); expect(edge.y).toBeGreaterThan(from + 0.2);
  });
  it('is steered a little, and not turned round', () => {
    const w = walk(some(), run); w.jump(); walk(w, { ...still, ahead: -1 }, 0.5); expect(w.pace.z).toBeLessThan(0); expect(-w.pace.z).toBeLessThan(WALK.run * 0.5);
    const up = leap(some(), go); expect(up.far).toBeGreaterThan(0.2); expect(up.far).toBeLessThan(0.7);
  });
  it('minds what is overhead', () => {
    const w = some(); w.over = (_x, y, _z, most) => Math.min(most, 1 + 1.8 + 0.2 - y); const { high } = leap(w); expect(high).toBeGreaterThan(0.15); expect(high).toBeLessThan(0.21);
  });
  it('goes over a low wall and not over a high one', () => {
    for (const [top, over] of [[0.75, true], [1.4, false]] as const) { const walls = new Walls(); walls.add('w', -9, -4, 9, -4, 0, 1 + top); const w = some(on(undefined, walls)); while (w.z > -2.9 && w.speed < 5.2) w.step(1 / 60, run); while (w.z > -2.6) w.step(1 / 60, run); leap(w, run); expect(w.z < -4, `${top}`).toBe(over); }
  });
  it('never leaves anybody between two walls with no room', () => {
    const walls = new Walls(); walls.add('fence', -9, -3, 9, -3, 0, 1.7); walls.add('house', -9, -3.35, 9, -3.35, 0, 9);
    const w = some(on(undefined, walls)); walk(w, run, 0.3); leap(w, run); for (let i = 0; i < 4; i++) leap(w, run); walk(w, still, 1);
    expect(w.free(w.x, w.z, w.y)).toBe(true); const { z } = w; walk(w, { ...still, ahead: -1 }, 1); expect(w.z).toBeGreaterThan(z + 1);
  });
});

describe('a fall', () => {
  const drop = (h: number, dt = 1 / 60) => { const w = some(on((_, z) => (z > -1 ? 1 + h : 1)), 1 + h), hits: number[] = []; let dip = 0; w.onLand = (v) => { hits.push(v); }; for (let t = 0; t < 4; t += dt) { w.step(dt, w.z > -1.5 ? go : still); dip = Math.max(dip, w.dip); } return { w, hits, dip }; };
  it('takes as long as it does, is heard once, and the knees give the more the harder it was', () => {
    const [low, mid, high] = [1, 2, 5].map((h) => drop(h));
    for (const { w, hits } of [low, mid, high]) { expect(hits.length).toBe(1); expect(w.y).toBeCloseTo(1, 3); expect(w.dip).toBeLessThan(0.01); }
    expect(mid.hits[0]).toBeCloseTo(Math.sqrt(2 * 9.81 * 2), 0); expect(high.hits[0]).toBeGreaterThan(HARD); expect(mid.hits[0]).toBeLessThan(HARD);
    expect(low.dip).toBeLessThan(mid.dip); expect(mid.dip).toBeLessThan(high.dip); expect(high.dip).toBeLessThanOrEqual(0.6);
  });
  it('ends on a bridge or a platform on the way, however slow the computer', () => {
    for (const dt of [1 / 60, 0.05]) { const w = some(on((_x, _z, y) => (Math.abs(y - 5) < 0.6 ? 5 : 0)), 5); w.y = 30; w.step(dt, still); walk(w, still, 4, dt); expect(w.y).toBeCloseTo(5, 3); }
  });
  it('leaves one unsteady for a moment after a hard one, and then as before', () => {
    const w = some(on((_, z) => (z > -1 ? 6 : 1)), 6); let down = false; w.onLand = () => { down = true; }; while (!down) w.step(1 / 60, go); walk(w, run, 0.3); expect(w.speed).toBeLessThan(1); w.jump(); w.step(1 / 60, run); expect(w.air).toBe(0); walk(w, run, 1); expect(w.speed).toBeGreaterThan(5);
  });
});

describe('jumping where the trams are', () => {
  it('is lower in the saloon, on its floor, and the tram takes one along', () => {
    let s = 100; const tram = new Aboard(), w = some(); w.tram = tram; tram.stand((back) => ({ x: 0, y: 1, z: -(s - back), dx: 0, dz: -1 }), 1, 0); tram.rise(w); walk(w, still, 0.5);
    const floor = w.y, back = tram.back; let high = 0; w.jump();
    for (let i = 0; i < 60; i++) { s += 10 / 60; tram.ride(w, (b) => ({ x: 0, y: 1, z: -(s - b), dx: 0, dz: -1 }), 1, false, 1 / 60); w.step(1 / 60, still); high = Math.max(high, w.y - floor); }
    expect(high).toBeGreaterThan(0.2); expect(high).toBeLessThanOrEqual(LEAP.aboard); expect(w.y).toBeCloseTo(floor, 3); expect(tram.inside).toBe(true); expect(tram.back).toBeCloseTo(back, 6);
  });
  it('comes down on the platform again at every stop', () => {
    const platforms = layout(net), bad: string[] = []; let rail = 0; const footing = new Footing(new CityGround(net, platforms, () => rail - 0.05), platforms);
    for (const p of platforms) for (const r of p.runs) { const s = r[Math.floor(r.length / 2)], at = (s.e + s.w) / 2; rail = s.y; const w = new Walker(footing); w.place(s.x + s.nx * at, s.y + s.h, s.z + s.nz * at, 0); if (!w.free(w.x, w.z, w.y)) continue; const { y } = w; leap(w); walk(w, still, 0.3); if (Math.abs(w.y - y) > 0.05) bad.push(`${p.site.name} ${(w.y - y).toFixed(2)}`); }
    expect(bad).toEqual([]);
  });
});

describe('the body in the air', () => {
  it('takes no steps there, spreads the legs at a run, and is back on both feet', () => {
    const w = walk(some(), run), s = new Steps(); s.stand(w); for (let i = 0; i < 30; i++) { w.step(1 / 60, run); s.go(1 / 60, w); }
    const { walked } = w; w.jump(); for (let i = 0; i < 20; i++) { w.step(1 / 60, run); s.go(1 / 60, w); } expect(w.walked).toBe(walked);
    const z = s.feet.map((f) => f.z); expect(Math.abs(z[0] - z[1])).toBeGreaterThan(0.4); for (const f of s.feet) expect(f.lift).toBeGreaterThan(0.04);
    for (let i = 0; i < 240; i++) { w.step(1 / 60, still); s.go(1 / 60, w); } expect(s.still).toBe(true); for (const f of s.feet) expect(f.lift).toBeLessThan(0.01);
  });
});

it('Space jumps on foot, and what is in the hand has U and the click', () => {
  const main = readFileSync('src/main.ts', 'utf8'), feet = main.slice(main.indexOf('const footKeys'), main.indexOf('const rideKeys'));
  expect(feet).toMatch(/Space: \(\) => walker!\.jump\(\)/); expect(main).not.toMatch(/Space[^\n]*useHand/);
  expect(readFileSync('index.html', 'utf8')).toMatch(/id="foot-buttons">[\s\S]*data-hold="Space" id="jump">Jump[\s\S]*id="ride-buttons"/);
});
