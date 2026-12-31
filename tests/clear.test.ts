/** The outside cameras (src/camera/clear.ts, round.ts): they stay as far off and at the angle the player has set, whatever stands in their way, and follow smoothly. What gives way instead is in aside.test.ts, and the real lines are in steadycam.test.ts. */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Clear, type Course, type Spot } from '../src/camera/clear';
import { Narrow, Steady } from '../src/camera/outside';
import { Round } from '../src/camera/round';
import { RideView } from '../src/ride/view';
import { IDLE, type Ground } from '../src/car/physics';
import { offRails } from '../src/car/train';
import { SL18 } from '../src/vehicle/plan';
import { SL79 } from '../src/vehicle/sl79/plan';
import { SL95 } from '../src/vehicle/sl95/plan';
import type { Tubes } from '../src/camera/tunnel';
import type { TramView } from '../src/world/traffic/drivers';

const DT = 1 / 60;
/** How far off a place is from what is looked at, 1.8 m up, and from what angle it looks. */
const seen = (e: Spot, x = 0, z = 0) => { const d = Math.hypot(e.x - x, e.y - 1.8, e.z - z); return { d, angle: Math.asin((e.y - 1.8) / d) }; };

describe('the camera outside', () => {
  it('stays exactly where the player has it while the tram drives, stands and turns', () => {
    for (const [pitch, dist] of [[0.16, 38], [0.3, 38], [0.2, 80], [0.9, 12]]) { const cam = new Clear(() => 0.6); let z = 0, v = 0; for (let i = 0; i < 1800; i++) { v = Math.max(0, 9 * Math.sin(i / 200)); z -= v * DT; const yaw = Math.sin(i / 300), e = cam.view(DT, (t) => ({ x: 0, y: 1.8, z: z - v * t, yaw }), { pitch, dist, far: 1.6, v }), s = seen(e, 0, z); expect(s.d).toBeCloseTo(dist, 6); expect(s.angle).toBeCloseTo(pitch, 6); expect(Math.atan2(e.x, e.z - z)).toBeCloseTo(yaw, 6); } }
  });
  it('goes with the hand at once, also down again, and with the wheel within half a second', () => {
    const cam = new Clear(), at = (): Course => ({ x: 0, y: 1.8, z: 0, yaw: 0 }); for (const pitch of [0.3, 0.9, 0.4]) expect(cam.view(DT, at, { pitch, dist: 40, far: 1.6, v: 0 }).y).toBeCloseTo(1.8 + Math.sin(pitch) * 40, 6);
    let was = 40, e!: ReturnType<typeof seen>; for (let i = 0; i < 30; i++) { e = seen(cam.view(DT, at, { pitch: 0.4, dist: 20, far: 1.6, v: 0 })); expect(e.d).toBeLessThan(was); was = e.d; } expect(e.d).toBeLessThan(20.1); expect(e.d).toBeGreaterThan(20);
  });
  it('is there at once after another camera, and where the tram has been put somewhere else', () => {
    const cam = new Clear((x) => (x > 200 ? 30 : 0)), wish = { pitch: 0.16, dist: 40, far: 1.6, v: 0 }, at = (x: number) => (): Course => ({ x, y: 1.8, z: 0, yaw: 0 }); expect(cam.view(DT, at(0), wish).y).toBeCloseTo(1.8 + Math.sin(0.16) * 40, 6); expect(cam.view(DT, at(300), wish).y).toBeCloseTo(30, 6); cam.rest(); expect(cam.view(DT, at(0), { ...wish, dist: 20 }).z).toBeCloseTo(Math.cos(0.16) * 20, 6);
  });
  it('slides over the ground where that is higher, up and down again without a jump, and over a bank it has seen in time', () => {
    const land = (x: number, _y: number, z: number): number => (z < -40 && z > -90 && x > 20 ? 9 : 0) + 0.6, cam = new Clear(land), v = 12; let z = 60, was: number | undefined, most = 0, top = 0;
    for (let i = 0; i < 60 * 20; i++) { z -= v * DT; const e = cam.view(DT, (t) => ({ x: 0, y: 1.8, z: z - v * t, yaw: 1.57 }), { pitch: 0.16, dist: 38, far: 3.5, v }); expect(e.y).toBeGreaterThan(land(e.x, 0, e.z) - 1e-6); if (was !== undefined) most = Math.max(most, Math.abs(e.y - was)); was = e.y; top = Math.max(top, e.y); }
    expect(top).toBeLessThan(9.8); expect(most).toBeLessThan(0.2); expect(was).toBeCloseTo(1.8 + Math.sin(0.16) * 38, 2);
  });
});
describe('in a tunnel, behind the van and on foot', () => {
  const drive = (dist: number, under: (t: number) => boolean, secs = 40) => { const n = new Narrow(), l: number[] = []; for (let i = 0; i < secs * 60; i++) l.push(n.view(DT, under(i * DT), dist)); return l; };
  const turns = (l: number[]): number => { let dir = 0, n = 0; for (let i = 1; i < l.length; i++) { const d = Math.sign(l[i] - l[i - 1]); if (d && d !== dir) { n++; dir = d; } } return n; };
  it('comes in once and goes out once, slowly, also where there is a gap between two tunnels', () => {
    for (const under of [(t: number) => t > 5 && t < 20, (t: number) => (t > 5 && t < 10) || (t > 12.5 && t < 20)]) { const l = drive(20, under); expect(turns(l)).toBe(2); expect(Math.min(...l)).toBeCloseTo(9, 6); expect(l.at(-1)).toBeCloseTo(20, 6); for (let i = 1; i < l.length; i++) expect(Math.abs(l[i] - l[i - 1]) / DT).toBeLessThan(7); }
  });
  it('changes nothing where it would be by less than a tenth, nor up in the open', () => { for (const [dist, under] of [[9.8, true], [6, true], [40, false]] as const) expect(new Set(drive(dist, (t) => under && t > 5)).size).toBe(1); });
});

const tubes = { inside: () => undefined } as unknown as Tubes, body = (x: number, long = 33) => Array.from({ length: Math.ceil(long / 1.5) + 1 }, (_, i) => ({ x, y: 0, z: i * 1.5 - long / 2 }));
it('the camera round a tram slides over the roof of that very tram, all the way round and at any zoom', () => {
  const own: TramView = { body: body(0), ahead: [], dx: 0, dz: -1, v: 0 }, round = new Round({ height: () => 0 }, tubes), eye = new Vector3(); let was: number | undefined;
  for (const dist of [12, 16, 20, 38]) { was = undefined; round.rest(); for (let yaw = 0; yaw < 6.3; yaw += 0.02) {
    round.begin(); round.place(eye, DT, () => ({ x: 0, y: 1.8, z: 0, yaw }), { pitch: 0.16, dist, far: 3.5, v: 0 }, { own, land: 0.6, tube: true });
    expect(own.body.some((p) => Math.hypot(p.x - eye.x, p.z - eye.z) < 1.4 && eye.y < 3.9), `${dist} m, ${yaw}`).toBe(false); expect(eye.y).toBeLessThan(Math.max(4.21, 1.81 + Math.sin(0.16) * dist)); if (was !== undefined) expect(Math.abs(eye.y - was)).toBeLessThan(0.9); was = eye.y;
  } }
});
it('behind a ride the hand has no way to go that does nothing: at its lowest the camera is half a metre over the ground, at any distance', () => {
  const view = new RideView(); for (const dist of [2.6, 4.4, 12]) { view.dist = dist; const pitch = 0.24 - view.steepest, y = 1.25 + 0.15 + Math.sin(pitch) * dist * 0.91; expect(y).toBeCloseTo(0.5, 6); }
});
it('takes a real jump of a tram calmly, at the lowest angle and far off', () => {
  const ramp = (s: number): number => (s > 0 ? 0 : Math.max(0, 2 + s * 0.176)), ground: Ground = { height: (_, z) => ramp(-z), floor: (_, z) => ramp(-z), water: () => undefined, touch: () => undefined }, v = 22.2;
  for (const [name, plan] of [['SL18', SL18], ['SL95', SL95], ['SL79', SL79]] as const) {
    const l = offRails(ground, (b) => ({ x: 0, y: ramp(-40 - b), z: 40 + b, dx: 0, dz: -1 }), v, 'clear', plan), calm = new Steady(), eased: number[] = [], raw: number[] = []; l.landed(); let down = 0; l.onLand = () => { down++; };
    for (let i = 0; i < 60 * 6; i++) {
      if (!l.flying) l.v = v; l.step(DT, IDLE); const half = plan.length / 2, y = l.pose(half).y;
      raw.push(y); eased.push(calm.view(DT, Math.min(1, i / 40 + 0.01), y));
    }
    const jerk = (of: number[]): number => Math.max(...of.slice(62).map((_, i) => Math.abs(of[i + 62] - 2 * of[i + 61] + of[i + 60]) / DT));
    expect(l.fall, name).toBeUndefined(); expect(down, name).toBeGreaterThan(0); expect(jerk(raw), `${name}, as it is`).toBeGreaterThan(1.5); expect(jerk(eased), name).toBeLessThan(0.6 * jerk(raw)); expect(eased.at(-1), name).toBeCloseTo(raw.at(-1)!, 1);
  }
});
