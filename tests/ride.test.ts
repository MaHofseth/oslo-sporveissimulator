import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Ground } from '../src/car/physics';
import { Walls } from '../src/car/walls';
import type { NetworkData } from '../src/map';
import { BODY, COAST, MAKES, Rails, Ride, SKID, type Make, type Wants } from '../src/ride/physics';
import type { Weather } from '../src/sim/tram';

const net: NetworkData = JSON.parse(readFileSync('public/map/network.json', 'utf8'));
const MAKE: Make[] = ['scooter', 'bike'], WEATHERS: Weather[] = ['clear', 'rain', 'snow'];
const GO: Wants = { ...COAST, go: 1 }, FAST: Wants = { ...GO, boost: true }, STOP: Wants = { ...COAST, go: -1 };
const flat: Ground = { height: () => 1, touch: () => undefined };
const hill = (by: number): Ground => ({ height: (_, z) => 100 - z * by, touch: () => undefined }); // up to the north
const on = (walls: Walls, height: Ground['height'] = () => 1): Ground => ({ height, touch: (...a) => walls.touch(...a) });
const fresh = (make: Make, ground: Ground = flat, w: Weather = 'clear', rails?: ConstructorParameters<typeof Ride>[2]) => { const r = new Ride(make, ground, rails, w); r.place(0, ground.height(0, 0, 100) ?? 1, 0, 0); return r; };
const go = (r: Ride, c: Wants = GO, seconds = 3, each: () => void = () => {}, dt = 1 / 30) => { for (let t = 0; t < seconds - 1e-9; t += dt) { r.step(dt, c); each(); } return r; };

describe('riding', () => {
  it('goes as fast as it should, and faster with Shift', () => {
    const top = (m: Make, c: Wants) => go(fresh(m), c, 25).kmh;
    expect(top('scooter', GO)).toBeGreaterThan(19); expect(top('scooter', GO)).toBeLessThan(20.5);
    expect(top('bike', GO)).toBeGreaterThan(24); expect(top('bike', GO)).toBeLessThan(26);
    expect(top('scooter', FAST)).toBeGreaterThan(31); expect(top('scooter', FAST)).toBeLessThan(40); expect(top('bike', FAST)).toBeGreaterThan(40); expect(top('bike', FAST)).toBeLessThan(43);
    // Both are off at once, and neither rolls on for ever.
    for (const m of MAKE) { expect(go(fresh(m), GO, 3).kmh, m).toBeGreaterThan(18.5); expect(go(fresh(m), FAST, 3).kmh, m).toBeGreaterThan(30); }
    const free = fresh('bike'); free.v = 7; go(free, COAST, 14); expect(free.v).toBe(0); expect(-free.z).toBeGreaterThan(20); expect(-free.z).toBeLessThan(45);
    const r = go(fresh('bike'), GO, 5); expect(r.z).toBeLessThan(-15); expect(Math.abs(r.x)).toBeLessThan(1e-6); expect(r.crank).toBeGreaterThan(10);
  });
  it('is slower uphill and faster downhill on a bicycle, and held back on a scooter', () => {
    const up = go(fresh('bike', hill(0.07)), GO, 20).kmh, down = go(fresh('bike', hill(-0.07)), COAST, 20);
    expect(up).toBeGreaterThan(17); expect(up).toBeLessThan(23); expect(down.kmh).toBe(0); // a foot down, until it is let go
    const roll = fresh('bike', hill(-0.07)); roll.v = 2; go(roll, COAST, 20); expect(roll.kmh).toBeGreaterThan(27); expect(roll.pedalling).toBe(false);
    expect(go(fresh('scooter', hill(0.07)), GO, 20).kmh).toBeGreaterThan(17); expect(go(fresh('scooter', hill(-0.1)), GO, 20).kmh).toBeLessThan(24);
    expect(up).toBeGreaterThan(go(fresh('bike', hill(0.14)), GO, 20).kmh);
  });
  it('brakes, longer in rain and snow, and goes backwards at a walk', () => {
    for (const m of MAKE) {
      const far = WEATHERS.map((w) => { const r = fresh(m, flat, w); r.v = 7; go(r, STOP, 0.2); while (r.v > 0.05) r.step(1 / 60, STOP); return -r.z; });
      expect(far[0]).toBeLessThan(6); expect(far[1]).toBeGreaterThan(far[0]); expect(far[2]).toBeGreaterThan(far[1] * 1.2); expect(far[2]).toBeLessThan(13);
      const r = go(fresh(m), STOP, 4); expect(r.v).toBeLessThan(-0.9); expect(r.v).toBeGreaterThan(-1.3);
      expect(go(r, COAST, 1).v).toBe(0);
    }
  });
  it('turns on a small spot when slow, keeps steady when fast, and leans into it', () => {
    for (const m of MAKE) {
      const slow = fresh(m); slow.v = 2; let turned = 0; const was = slow.yaw; go(slow, { ...COAST, go: 0.0001, turn: 1 }, 1); turned = was - slow.yaw;
      expect(turned).toBeGreaterThan(0.8); expect(slow.x).toBeGreaterThan(0); expect(slow.lean).toBeGreaterThan(0.05);
      const quick = go(fresh(m), FAST, 20), yaw = quick.yaw; go(quick, { ...FAST, turn: 1 }, 1);
      expect(yaw - quick.yaw).toBeGreaterThan(0.25); expect(yaw - quick.yaw).toBeLessThan(0.75); expect(quick.lean).toBeGreaterThan(0.45); expect(quick.lean).toBeLessThan(0.75);
      go(quick, GO, 2); expect(Math.abs(quick.lean)).toBeLessThan(0.03);
    }
  });
  it('answers at once: into a bend, over to the other side, and out of it', () => {
    for (const m of MAKE) for (const v of [4, 7, 10]) {
      const r = fresh(m); r.v = v; const c = { ...COAST, go: 0.0001 }, hold = () => { r.v = v; };
      go(r, { ...c, turn: 1 }, 0.3, hold, 1 / 60); const { lean } = r; expect(lean, `${m} ${v}`).toBeGreaterThan(0.48);
      go(r, { ...c, turn: -1 }, 0.35, hold, 1 / 60); expect(r.lean, `${m} ${v}`).toBeLessThan(-0.45);
      go(r, c, 0.3, hold, 1 / 60); expect(Math.abs(r.lean), `${m} ${v}`).toBeLessThan(0.06);
    }
  });
  it('slides a little by itself in rain and snow, hardly at all when it is dry, and comes straight again', () => {
    for (const w of WEATHERS) {
      const r = go(fresh('bike', flat, w), GO, 12); let slid = 0; go(r, { ...GO, turn: 1 }, 1, () => { slid = Math.max(slid, Math.abs(r.tail)); });
      if (w === 'clear') expect(slid).toBeLessThan(0.05); else { expect(slid).toBeGreaterThan(0.06); expect(slid).toBeLessThan(0.3); }
      go(r, GO, 1.5); expect(Math.abs(r.tail)).toBeLessThan(0.02); expect(r.slide).toBeLessThan(0.05);
    }
  });
  it('slides on the rear wheel with Space in a turn, nose into the bend, and rides on where the nose points', () => {
    for (const m of MAKE) for (const w of WEATHERS) for (const turn of [1, -1]) {
      const name = `${m} ${w} ${turn}`, r = fresh(m, flat, w); r.v = 8;
      go(r, { ...GO, turn, brake: true }, 0.7, undefined, 1 / 60);
      const out = SKID.out[w] * (m === 'bike' ? 1 : 0.75), way = () => Math.atan2(-r.vx, -r.vz);
      expect(r.skidding, name).toBe(true); expect(r.tail * turn, name).toBeGreaterThan(out * 0.9); expect(r.tail * turn, name).toBeLessThan(out * 1.02);
      expect((way() - r.yaw) * turn, name).toBeGreaterThan(0.4); // the nose is further round than the way it goes, and that is no trick of the picture
      const { yaw, v } = r; expect(-yaw * turn, name).toBeGreaterThan(0.7); expect(v, name).toBeGreaterThan(4.5);
      go(r, GO, 0.6, undefined, 1 / 60);
      expect(r.skidding, name).toBe(false); expect(Math.abs(r.tail), name).toBeLessThan(0.03); expect(Math.abs(way() - yaw), name).toBeLessThan(0.25); expect(r.v, name).toBeGreaterThan(v - 0.7);
    }
    // Straight ahead Space is only a brake, and the other way round it swings right over.
    const r = fresh('bike'); r.v = 8; go(r, { ...COAST, brake: true }, 0.8); expect(r.skidding).toBe(false); expect(Math.abs(r.yaw)).toBeLessThan(0.06);
    const s = fresh('bike'); s.v = 9; go(s, { ...GO, turn: 1, brake: true }, 0.6); expect(s.tail).toBeGreaterThan(0.6); go(s, { ...GO, turn: -1, brake: true }, 0.6); expect(s.tail).toBeLessThan(-0.6); expect(s.v).toBeGreaterThan(4);
  });
  it('keeps to the road down a hill, and leaves it over a crest taken fast, but not for long', () => {
    const crest = (_: number, z: number) => { const d = -z - 20; return d < 0 ? 1 : d < 15 ? 1 + d * 0.15 : d < 30 ? 3.25 - (d - 15) * 0.15 : 1; };
    const over = (height: (x: number, z: number) => number, v: number) => { const r = fresh('bike', { height, touch: () => undefined }); r.v = v; let high = 0, air = 0; go(r, GO, 6, () => { r.v = v; if (-r.z < 8) return; const road = (height(0, r.z - 0.58) + height(0, r.z + 0.5)) / 2; high = Math.max(high, r.y - road); if (r.y - road > 0.02) air += 1 / 60; expect(r.y).toBeGreaterThan(road - 0.02); }, 1 / 60); return { high, air }; };
    for (const v of [4, 7, 11]) expect(over((_, z) => 100 + z * 0.12, v).high, `down at ${v}`).toBeLessThan(0.01);
    const slow = over(crest, 4), fast = over(crest, 11);
    expect(slow.high).toBeLessThan(0.02); expect(fast.high).toBeGreaterThan(0.05); expect(fast.high).toBeLessThan(0.6); expect(fast.air).toBeLessThan(0.6);
  });
  it('rides up and down kerbs with a small bump', () => {
    for (const m of MAKE) for (const ramp of [0, 0.25]) {
      const height = (_: number, z: number) => 1 + 0.12 * Math.max(0, Math.min(1, ramp ? (-z - 5) / ramp : -z > 5 ? 1 : 0)) - (-z > 12 ? 0.12 : 0);
      const r = fresh(m, { height, touch: () => undefined }); let high = 0, kerbs = 0, jolt = 0; r.onKerb = () => kerbs++;
      go(r, GO, 6, () => { high = Math.max(high, r.y); jolt = Math.max(jolt, Math.abs(r.jolt)); expect(Math.abs(r.y - height(0, r.z))).toBeLessThan(0.16); }, 1 / 60);
      expect(-r.z).toBeGreaterThan(18); expect(high).toBeGreaterThan(1.1); expect(high).toBeLessThan(1.2); expect(kerbs).toBeGreaterThan(0); expect(kerbs).toBeLessThan(26); expect(jolt).toBeGreaterThan(0.004); expect(jolt).toBeLessThan(0.071); expect(r.y).toBeCloseTo(1, 2);
    }
    // But not up a wall, and not into the fjord.
    const wall = go(fresh('bike', { height: (_, z) => (z < -6 ? 1.8 : 1), touch: () => undefined }), GO, 6); expect(wall.z).toBeGreaterThan(-6); expect(wall.v).toBeLessThan(0.5);
    const shore = go(fresh('bike', { height: (_, z) => (z < -6 ? 0.1 : 1), touch: () => undefined }), GO, 6); expect(shore.z).toBeGreaterThan(-6); go(shore, STOP, 4); expect(shore.z).toBeGreaterThan(-4.5);
    // Along the water on a slope it comes away again, whichever way it points.
    const bank: Ground = { height: (x) => 0.2 + x * 0.3, touch: () => undefined };
    for (const yaw of [0, 0.4, 1.5, 3.1]) for (const turn of [1, -1]) { const r = new Ride('bike', bank); r.place(0.2, 0.26, 0, yaw); let far = 0, fast = 0; const each = () => { far = Math.max(far, Math.hypot(r.x - 0.2, r.z)); fast = Math.max(fast, r.speed); }; go(r, { ...GO, go: -1, turn }, 4, each); expect(far, `${yaw} ${turn}`).toBeGreaterThan(0.6); fast = 0; go(r, { ...GO, turn }, 8, each); expect(r.x).toBeGreaterThan(0.3); go(r, { ...GO, turn }, 8, each); expect(far, `${yaw} ${turn}`).toBeGreaterThan(1.4); expect(fast, `${yaw} ${turn}`).toBeGreaterThan(1.5); }
  });
  it('never gets through a wall or stuck at one, at any angle and with a slow computer', () => {
    const walls = new Walls(), box = [[-8, -8], [8, -8], [8, 8], [-8, 8]]; box.forEach(([x, z], i) => { const [a, b] = box[(i + 1) % 4]; walls.add('box', x, z, a, b, 0, 5); });
    for (const m of MAKE) for (let i = 0; i < 24; i++) {
      const r = fresh(m, on(walls)); r.place(0, 1, 0, (i / 24) * Math.PI * 2);
      for (const dt of [1 / 60, 0.1]) {
        const within = () => { expect(Math.max(Math.abs(r.x), Math.abs(r.z))).toBeLessThan(8 - BODY.r + 0.02); };
        r.v = 9; go(r, { ...FAST, turn: i % 2 ? 1 : -1, brake: true }, 2, within, dt); // sliding
        go(r, FAST, 4, within, dt);
        const { x, z } = r; let far = 0; // back, or ahead again the other way
        for (const c of [{ ...STOP, turn: 1 }, { ...GO, turn: -1 }]) go(r, c, 4, () => { far = Math.max(far, Math.hypot(r.x - x, r.z - z)); }, dt);
        expect(far).toBeGreaterThan(0.8);
      }
    }
  });
  it('follows a wall met at a small angle instead of stopping', () => {
    const walls = new Walls(); walls.add('w', 1.5, 50, 1.5, -200, 0, 5);
    const r = fresh('bike', on(walls)); r.place(0, 1, 0, -0.25); let hit = 0; r.onBump = (v) => { hit = Math.max(hit, v); };
    go(r, GO, 8); expect(-r.z).toBeGreaterThan(22); expect(r.v).toBeGreaterThan(4); expect(hit).toBeLessThan(2.5);
  });
  it('wobbles over rails taken flat, not over those taken square, and stays on either way', () => {
    const p: number[] = []; for (let z = 10; z >= -200; z -= 2) p.push(4, z);
    const rails = new Rails({ edges: [{ p }] as never }), take = (yaw: number) => { const r = fresh('bike', flat, 'clear', rails); r.place(0, 1, 0, yaw); r.v = 6; let most = 0, times = 0; r.onRail = () => times++; go(r, GO, 6, () => { most = Math.max(most, r.wobble); expect(Math.abs(r.lean)).toBeLessThan(0.5); }); return { r, most, times }; };
    const flatly = take(-0.2), square = take(-Math.PI / 2);
    expect(flatly.most).toBeGreaterThan(0.4); expect(flatly.times).toBeGreaterThanOrEqual(1); expect(flatly.r.wobble).toBeLessThan(0.1); expect(flatly.r.v).toBeGreaterThan(4);
    expect(square.times).toBe(0); expect(square.most).toBe(0); expect(square.r.x).toBeGreaterThan(20);
  });
  it('knows the real rails', () => {
    const rails = new Rails(net), e = net.edges.find((o) => !o.tunnel && !o.bridge && o.length > 60)!, [x, z, a, b] = e.p.slice(20, 24), l = Math.hypot(a - x, b - z), nx = -(b - z) / l, nz = (a - x) / l;
    expect(rails.away((x + a) / 2 + nx * 2, (z + b) / 2 + nz * 2)).toBeLessThan(2.05);
    let over = 0; const mx = (x + a) / 2, mz = (z + b) / 2; for (let d = -1; d < 1; d += 0.1) if (rails.cross(mx + nx * d, mz + nz * d, mx + nx * (d + 0.1), mz + nz * (d + 0.1))! > 0.95) over++;
    expect(over).toBeGreaterThanOrEqual(2);
  });
  it('finds room where there is room', () => {
    const walls = new Walls(); walls.add('w', -5, -1, 5, -1, 0, 5); const r = fresh('bike', on(walls));
    expect(r.free(0, 0, 0, 1)).toBe(true); expect(r.free(0, -0.3, 0, 1)).toBe(false); expect(r.free(0, -0.3, Math.PI / 2, 1)).toBe(true); expect(MAKES.bike.front).toBeGreaterThan(0.5);
  });
});
