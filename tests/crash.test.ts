import { describe, expect, it } from 'vitest';
import { Blow } from '../src/camera/blow';
import { Drivers, type Kind, type Wreck } from '../src/world/traffic/drivers';

const GROUND = 5, FRAME = 1 / 60, HALF_TRAM = 1.33;
/** A straight tram of a length that drives over something that stands in its way, until that has blown up or lies still. */
function crash(kind: Kind, v: number, o: { x?: number; yaw?: number; length?: number; seed?: number } = {}) {
  let head = 0, seed = o.seed ?? 5, t = 0, hitAt = 0, boom = 0, top = 0, low = 0, inside = 0, out = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, lands: number[] = [], length = o.length ?? 34;
  const d = new Drivers({ streets: () => [], height: () => GROUND, blocked: () => false, barriers: [], tracks: [] } as never, random);
  (d as unknown as { populate(): void }).populate = () => {};
  let first: Wreck | undefined;
  d.onCrash = (w) => { first = w; hitAt = t; }; d.onExplode = () => { boom = t - hitAt; }; d.onLand = (_, hard) => lands.push(hard);
  d.parked.push({ kind, color: 0.5, x: o.x ?? 0, y: GROUND, z: -8, yaw: o.yaw ?? 1.57, pitch: 0, roll: 0, group: 1 });
  for (; t < 8 / Math.max(v, 0.5) + 6 && !(first && !d.wrecks.length); t += FRAME) {
    head += v * FRAME;
    d.step(FRAME, { x: 0, z: 0 }, { body: Array.from({ length: Math.floor((length - 2.4) / 1.5) + 1 }, (_, i) => ({ x: 0, y: GROUND, z: 1.2 + i * 1.5 - head })), ahead: [], dx: 0, dz: -1, v });
    const [w] = d.wrecks;
    if (!w) continue;
    expect(Number.isFinite(w.x + w.y + w.z + w.yaw + w.pitch + w.roll)).toBe(true);
    top = Math.max(top, w.y - GROUND); low = Math.min(low, w.y - GROUND); out = Math.hypot(w.vx, w.vz);
    if (t - hitAt > 0.1 && w.z > -head && w.z < length - head) inside = Math.max(inside, HALF_TRAM - Math.abs(w.x));
  }
  return { d, w: first!, boom, top, low, inside, out, lands };
}

describe('something hit by a tram', () => {
  it('goes the harder the faster the tram was, and at a walking pace is only shoved aside', () => {
    const [slow, town, fast] = [1.5, 8, 20].map((v) => crash('car', v));
    expect(slow.top).toBeLessThan(0.1); expect(slow.lands).toEqual([]);
    expect(town.top).toBeGreaterThan(0.3); expect(town.top).toBeLessThan(1.6);
    expect(fast.top).toBeGreaterThan(town.top); expect(fast.top).toBeLessThan(4);
    expect(Math.max(...fast.lands)).toBeGreaterThan(3);
    expect(slow.w.blow!.hard).toBeLessThan(town.w.blow!.hard); expect(town.w.blow!.hard).toBeLessThan(fast.w.blow!.hard);
    expect(slow.w.blow!.wide).toBeGreaterThan(fast.w.blow!.wide); // more of a dent
  });
  it('is out of the way of trams of every length, wherever they hit it, and does not sink into the road', () => {
    for (const kind of ['car', 'van', 'scooter', 'bike'] as const) for (const v of [-6, 0.6, 1.5, 5, 11, 20, 33]) for (const x of [-1.4, 0, 0.9]) for (const yaw of [0, 0.8, 1.57]) for (const length of [22, 109]) {
      if (v < 0 && kind !== 'car') continue;
      const way = `${kind} at ${v} m/s, ${x} m to the side, turned ${yaw}, ${length} m`, r = crash(kind, v, { x, yaw, length });
      if (!r.w) { expect(v, way).toBeLessThan(0); continue; }
      expect(r.inside, way).toBeLessThan(0.5);
      expect(r.low, way).toBeGreaterThan(-0.6); // a scooter on its side has its middle there
      expect(r.d.wrecks.length, way).toBe(0);
      if (kind !== 'bike') { expect(r.boom, way).toBeGreaterThan(1.4); expect(r.boom, way).toBeLessThan(2.5); }
    }
  });
  it('leaves a bicycle lying beside the track, to be picked up again', () => {
    for (const v of [1.5, 5, 11, 20]) for (let seed = 1; seed < 8; seed++) {
      const { d, boom, top } = crash('bike', v, { seed }), [bike] = d.parked;
      expect(boom).toBe(0); expect(top).toBeLessThan(2);
      expect(Math.abs(bike.roll)).toBeCloseTo(1.42); expect(bike.pitch).toBe(0); expect(bike.y - GROUND).toBeLessThan(0.15);
      expect(Math.abs(bike.x)).toBeGreaterThan(HALF_TRAM + 0.3);
    }
  });
  it('tells whose tram it was, and is not thrown about by one that stands still', () => {
    const { w, top } = crash('car', 0.01, { x: 2 });
    if (w) expect(top).toBeLessThan(0.1);
    expect(crash('car', 8).w.blow!.own).toBe(true);
  });
});

describe('what is felt of it on board', () => {
  it('is one nod, and then the view is exactly where it was', () => {
    for (const fps of [20, 60, 144]) {
      const blow = new Blow(); let most = 0, back = 0, t = 0;
      blow.hit(1);
      for (; t < 3 && (blow.at || !t); t += 1 / fps) { blow.step(1 / fps); most = Math.max(most, blow.at); back = Math.min(back, blow.at); }
      expect(most).toBeGreaterThan(0.75); expect(most).toBeLessThan(1.05); expect(back).toBeGreaterThan(-0.2);
      expect(blow.at).toBe(0); expect(t).toBeLessThan(1.1);
    }
  });
  it('does not add up without end', () => {
    const blow = new Blow(); let most = 0;
    for (let i = 0; i < 60; i++) { blow.hit(1); blow.step(1 / 60); most = Math.max(most, blow.at); }
    expect(most).toBeLessThan(1.31);
  });
});
