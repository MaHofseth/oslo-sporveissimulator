import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ARCH, AXLES, BOTTOM, FRONT, HOLES, HUB, REAR, SCREEN, WELL, WHEEL, mirrored, shell, side, spot, surround, windscreen } from '../src/car/body';
import { decals } from '../src/car/livery';
import { alloy, backLamps, beacons, clearGlass, covers, darkGlass, dayLamps, dullParts, hub, paintwork, seats, stopLamps, tyre } from '../src/car/trim';
import { bases } from '../src/car/bases';
import { Company } from '../src/car/company';
import { CityGround } from '../src/car/ground';
import { AIR, CAR, Car, DRIFT, follow, HULL, IDLE, type Contact, type Controls, type Ground } from '../src/car/physics';
import { Walls } from '../src/car/walls';
import type { NetworkData } from '../src/map';
import { Network } from '../src/sim/network';
import type { Weather } from '../src/sim/tram';
import { Traffic } from '../src/world/traffic';

const net: NetworkData = JSON.parse(readFileSync('public/map/network.json', 'utf8')), network = new Network(net);
const flat: Ground = { height: () => 0, touch: () => undefined };
const GAS: Controls = { ...IDLE, gas: 1 }, BRAKE: Controls = { ...IDLE, gas: -1 }, BOOST: Controls = { ...GAS, boost: true };
const WEATHERS: Weather[] = ['clear', 'rain', 'snow'];
function run(car: Car, c: Controls, seconds: number, each: () => void = () => {}): Car { for (let t = 0; t < seconds; t += 0.05) { car.step(0.05, c); each(); } return car; }
const fresh = (ground: Ground = flat, w: Weather = 'clear') => { const c = new Car(ground, w); c.place(0, 0, 0, 0); return c; };

describe('van', () => {
  it('gets going, keeps to its top speed, and stands still when left alone', () => {
    const car = run(fresh(), GAS, 6);
    expect(car.kmh).toBeGreaterThan(70);
    expect(car.z).toBeLessThan(-40); // yaw 0 is north
    expect(Math.abs(car.x)).toBeLessThan(1e-6);
    expect(run(car, GAS, 90).speed).toBeLessThanOrEqual(CAR.top + 0.2);
    const rest = run(fresh(), IDLE, 5);
    expect([rest.x, rest.z, rest.speed].map(Math.abs)).toEqual([0, 0, 0]);
  });

  it('pitches softly over the crease between two flat triangles of the ground', () => {
    // As the ground is drawn: level, and from there on up. Neither how it lies nor how fast it pitches may jump.
    const car = fresh({ height: (_, z) => Math.max(0, -z - 12) * 0.2, touch: () => undefined }); car.vz = -8; let was = car.pitch, rate = 0, most = 0, y = car.y;
    for (let i = 0; i < 180; i++) { car.step(1 / 60, GAS); const now = (car.pitch - was) * 60; most = Math.max(most, Math.abs(now - rate)); rate = now; was = car.pitch; expect(car.y - y).toBeLessThan(0.08); y = car.y; }
    expect(car.pitch).toBeCloseTo(Math.atan(0.2), 2); expect(most).toBeLessThan(0.6);
    // The same at any frame rate.
    const go = (n: number) => { let q: [number, number] = [0, 0]; for (let i = 0; i < n; i++) q = follow(q[0], q[1], 1, 14, 0.1 / n); return q[0]; };
    expect(go(60)).toBeCloseTo(go(3), 6); expect(go(6)).toBeGreaterThan(0.7); expect(go(6)).toBeLessThan(1);
  });

  it('brakes to a stop and then reverses, no faster than it should', () => {
    const car = run(fresh(), GAS, 5);
    run(car, BRAKE, 12);
    expect(car.along).toBeLessThan(-3);
    expect(car.along).toBeGreaterThanOrEqual(-CAR.reverse - 0.2);
  });

  it('needs more road to stop in rain, and more still in snow', () => {
    const stop = WEATHERS.map((w) => {
      const car = fresh(flat, w);
      car.vz = -20;
      for (let i = 0; i < 2000 && car.along > 0.3; i++) car.step(0.02, BRAKE);
      return -car.z;
    });
    expect(stop[0]).toBeLessThan(30);
    expect(stop[1]).toBeGreaterThan(stop[0] * 1.2);
    expect(stop[2]).toBeGreaterThan(stop[1] * 1.5);
  });

  it('turns the way it is steered, and wider on snow', () => {
    const turned = WEATHERS.map((w) => { const car = fresh(flat, w); car.vz = -14; run(car, { ...GAS, turn: 1 }, 1.5); return car; });
    for (const c of turned) { expect(c.yaw).toBeLessThan(0); expect(c.x).toBeGreaterThan(0); }
    expect(Math.abs(turned[0].yaw)).toBeGreaterThan(Math.abs(turned[2].yaw) * 1.5);
  });

  it('slides on the handbrake and can be caught again', () => {
    const car = fresh(); car.vz = -18;
    let slid = 0;
    run(car, { ...IDLE, turn: 1, handbrake: true }, 1, () => { slid = Math.max(slid, car.slide); });
    expect(slid).toBeGreaterThan(0.3);
    run(car, GAS, 2);
    expect(car.slide).toBeLessThan(0.1);
  });

  it('boosts past its own top speed, but not without end', () => {
    const car = run(fresh(), BOOST, 20);
    expect(car.speed).toBeGreaterThan(CAR.top + 5);
    expect(car.speed).toBeLessThan(CAR.boostTop + 1);
  });

  it('drives past 200 km/h by itself, and well past it on boost', () => {
    expect(run(fresh(), GAS, 60).kmh).toBeGreaterThan(210);
    expect(run(fresh(), { ...GAS, boost: true }, 20).kmh).toBeGreaterThan(330);
  });

  it('stops on the handbrake alone from high speed, and the harder the faster it goes', () => {
    const slowing = (v: number, weather: 'clear' | 'snow' = 'clear') => { const car = fresh(undefined, weather); car.vz = -v; run(car, { ...IDLE, handbrake: true }, 0.25); return (v - car.speed) / 0.25; };
    expect(slowing(60)).toBeGreaterThan(slowing(10) * 1.8);
    expect(slowing(60)).toBeGreaterThan(15);
    expect(slowing(60, 'snow')).toBeGreaterThan(6);
  });

  it('holds the road at any speed on the steering alone, and throws its tail out on the handbrake', () => {
    for (const v of [20, 40, 60, 90]) {
      const car = fresh(); car.vz = -v; run(car, { ...GAS, turn: 1 }, 1); expect(car.slide, `${v} m/s`).toBeLessThan(0.35);
      const thrown = fresh(); thrown.vz = -v; run(thrown, { ...IDLE, handbrake: true, turn: 1 }, 0.8); expect(thrown.slide, `${v} m/s on the handbrake`).toBeGreaterThan(0.6);
      run(thrown, GAS, 1.5); expect(thrown.slide, 'caught again').toBeLessThan(0.1);
    }
  });

  it('lies on the slope it drives on', () => {
    const hill: Ground = { height: (_, z) => -z * 0.1, touch: () => undefined }, car = run(fresh(hill), GAS, 3);
    expect(car.pitch).toBeCloseTo(Math.atan(0.1), 1);
    expect(car.y).toBeCloseTo(-car.z * 0.1, 0);
  });
});

describe('van in a slide', () => {
  const DEG = 180 / Math.PI, STEP = 1 / 60;
  /** How far the nose points off the way it goes, degrees, to the left if positive. */
  const askew = (car: Car) => { const a = car.yaw - Math.atan2(-car.vx, -car.vz); return Math.atan2(Math.sin(a), Math.cos(a)) * DEG; };
  const drive = (car: Car, c: Partial<Controls>, seconds: number, each: () => void = () => {}, dt = STEP) => { for (let i = 0; i < Math.round(seconds / dt); i++) { car.step(dt, { ...IDLE, ...c }); each(); } return car; };
  const off = (v: number, w: Weather = 'clear') => { const car = fresh(flat, w); car.vz = -v; return car; };

  it('is held on the handbrake and the gas for as long as one likes, without spinning round or stopping', () => {
    for (const w of WEATHERS) for (const v of [10, 20, 35]) for (const turn of [1, -1]) {
      const car = drive(off(v, w), { gas: 1, turn, handbrake: true }, 1), name = `${w} ${v} ${turn}`;
      drive(car, { gas: 1, turn, handbrake: true }, 5, () => { expect(askew(car) * -turn, name).toBeGreaterThan(45); expect(askew(car) * -turn, name).toBeLessThan(DRIFT.most * DEG + 5); });
      expect(car.speed, name).toBeGreaterThan(v * 0.85);
      expect(car.yaw * -turn, name).toBeGreaterThan(1.5);
    }
  });

  it('goes on after a tug on the handbrake while steered into it on the gas, and gathers itself up when let go of', () => {
    for (const v of [12, 20, 35]) {
      const car = drive(off(v), { gas: 1, turn: 1, handbrake: true }, 0.4);
      drive(car, { gas: 1, turn: 1 }, 2);
      expect(-askew(car), `${v}`).toBeGreaterThan(30); expect(-askew(car), `${v}`).toBeLessThan(45);
      const { speed } = car;
      drive(car, { gas: 1 }, 0.8);
      expect(car.drifting).toBe(false); expect(Math.abs(askew(car))).toBeLessThan(3); expect(car.speed).toBeGreaterThan(speed - 0.5); // and it costs no speed
    }
  });

  it('is thrown over to the other side', () => {
    const car = drive(off(22), { gas: 1, turn: 1, handbrake: true }, 1);
    expect(-askew(car)).toBeGreaterThan(45);
    drive(car, { gas: 1, turn: -1, handbrake: true }, 0.9);
    expect(askew(car)).toBeGreaterThan(35); expect(car.speed).toBeGreaterThan(18);
    drive(car, { gas: 1, turn: 1, handbrake: true }, 0.15); drive(car, { gas: 1, turn: 1 }, 1); // a tug is enough
    expect(-askew(car)).toBeGreaterThan(25);
  });

  it('is only there when asked for: steering, gas and brake alone never start one', () => {
    for (const c of [{ gas: 1, turn: 1 }, { gas: -1, turn: 1 }, { turn: -1 }, { gas: 1, turn: 1, boost: true }]) for (const w of WEATHERS) { const car = off(25, w); drive(car, c, 1.5, () => expect(car.drifting).toBe(false)); }
  });

  it('goes the same way whatever the frame rate', () => {
    const ends = [30, 60, 144].map((fps) => { const car = off(20), dt = 1 / fps; drive(car, { gas: 1, turn: 1, handbrake: true }, 0.5, undefined, dt); drive(car, { gas: 1, turn: 1 }, 1, undefined, dt); return drive(car, { gas: 1, turn: -0.5 }, 1.5, undefined, dt); });
    for (const e of ends) { expect(Math.hypot(e.x - ends[1].x, e.z - ends[1].z)).toBeLessThan(1); expect(Math.abs(e.yaw - ends[1].yaw)).toBeLessThan(0.05); }
  });
});

describe('van on its springs', () => {
  it('bumps over a kerb at any speed without taking off, up and down', () => {
    for (const h of [0.12, -0.12]) for (const v of [3, 8, 15, 30]) {
      const g: Ground = { height: (_, z) => (z < -10 ? h : 0), touch: () => undefined }, car = fresh(g); car.vz = -v;
      let air = 0, moved = 0;
      for (let i = 0; i < 300; i++) { car.step(1 / 60, { ...IDLE, gas: car.speed < v ? 1 : 0 }); if (car.airborne) air++; moved = Math.max(moved, Math.abs(car.heave)); }
      expect(air, `${h} at ${v}`).toBe(0); expect(moved).toBeGreaterThan(0.004); expect(Math.abs(car.heave)).toBeLessThan(0.002);
    }
  });
  it('still flies off a crest taken fast, sinks on landing and settles', () => {
    const g: Ground = { height: (_, z) => (z > -30 ? 0 : z > -60 ? (-z - 30) * 0.12 : Math.max(0, 3.6 + (z + 60) * 0.12)), touch: () => undefined }, car = fresh(g); car.vz = -30;
    let air = 0, low = 0;
    for (let i = 0; i < 480; i++) { car.step(1 / 60, { ...IDLE, gas: car.speed < 30 ? 1 : 0 }); if (car.airborne) air += 1 / 60; low = Math.min(low, car.heave); }
    expect(air).toBeGreaterThan(0.8); expect(low).toBeLessThan(-0.015); expect(car.airborne).toBe(false); expect(Math.abs(car.heave)).toBeLessThan(0.002);
  });
});

describe('van in the air', () => {
  /** Thrown up at 20 m/s north, for some two seconds. */
  const thrown = (set: Partial<Car> = {}) => { const car = fresh(); Object.assign(car, { y: 1, vz: -20, vy: 10, airborne: true }, set); return car; };
  const heading = (car: Car) => Math.atan2(-car.vx, -car.vz);

  it('turns its path and its nose together, the way it is steered', () => {
    for (const turn of [1, -1]) {
      const car = run(thrown(), { ...IDLE, turn }, 1);
      expect(car.airborne).toBe(true);
      expect(car.x * turn).toBeGreaterThan(4);
      expect(heading(car) * turn).toBeLessThan(-0.5);
      expect(Math.abs(heading(car) - car.yaw)).toBeLessThan(0.25);
      expect(car.speed).toBeCloseTo(20, 1); // turning costs nothing
    }
    const fast = run(thrown({ vz: -90 }), { ...IDLE, turn: 1 }, 1);
    expect(-heading(fast)).toBeLessThanOrEqual(AIR.side / 90 + 0.01); // and it does not twitch at speed
  });

  it('flies straight on when left alone, even if it took off spinning', () => {
    const car = run(thrown({ spin: 1.5 }), IDLE, 1.2);
    expect(car.airborne).toBe(true);
    expect(Math.abs(car.x)).toBeLessThan(1e-6);
    expect(car.speed).toBeCloseTo(20, 5);
    expect(Math.abs(car.yaw)).toBeLessThan(0.1);
    expect(Math.abs(car.spin)).toBeLessThan(0.3);
  });

  it('lands shorter on the brake and further on the gas', () => {
    const land = (c: Controls) => { const car = thrown(); for (let i = 0; i < 400 && car.airborne; i++) car.step(0.01, c); expect(car.airborne).toBe(false); return -car.z; };
    const alone = land(IDLE);
    expect(land(BRAKE)).toBeLessThan(alone - 10);
    expect(land(GAS)).toBeGreaterThan(alone + 3);
    const braked = run(thrown({ vz: -3 }), { ...IDLE, handbrake: true }, 1);
    expect(braked.speed).toBeLessThan(1e-6); // stops, and does not go backwards
  });

  it('levels out before it lands', () => {
    const car = run(thrown({ pitch: 0.5, roll: -0.4 }), IDLE, 1.5);
    expect(car.airborne).toBe(true);
    expect(Math.abs(car.pitch)).toBeLessThan(0.05);
    expect(Math.abs(car.roll)).toBeLessThan(0.05);
  });

  it('keeps going where a tram threw it, sideways', () => {
    const car = run(thrown({ vz: 0, vx: 12, spin: 2 }), IDLE, 1);
    expect(car.vx).toBeCloseTo(12, 5);
    expect(car.vz).toBeCloseTo(0, 5);
  });
});

describe('walls', () => {
  const inWall = (g: Ground, car: Car) => Math.max(0, ...HULL.at.map((f) => g.touch(car.x + car.dx * f, car.z + car.dz * f, HULL.r, 0.4, 2)?.depth ?? 0));
  const box = (walls: Walls, m: number[]) => walls.addShape('box', // a box with a floor and a roof, 10 x 4 x 10
    [-5, 0, -5, 5, 0, -5, 5, 0, 5, -5, 0, 5, -5, 4, -5, 5, 4, -5, 5, 4, 5, -5, 4, 5],
    [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7], m);
  const at = (x: number, y: number, z: number) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];

  it('takes the upright sides of a shape and forgets them again', () => {
    const walls = new Walls();
    box(walls, at(100, 0, 100));
    const hit = walls.touch(100, 94.5, 1, 0.4, 2) as Contact;
    expect(hit.depth).toBeCloseTo(0.5);
    expect(hit.nz).toBeCloseTo(-1);
    expect(walls.touch(100, 100, 1, 0.4, 2)).toBeUndefined(); // no wall in the middle
    expect(walls.touch(100, 94.5, 1, 5, 7)).toBeUndefined(); // over the roof
    expect(walls.clear(100, 80, 100, 100, 1)).toBeCloseTo(0.75);
    walls.remove('box');
    expect(walls.has('box')).toBe(false);
    expect(walls.touch(100, 94.5, 1, 0.4, 2)).toBeUndefined();
  });

  it('never lets the van through, at any angle, even on boost', () => {
    for (let i = 0; i < 24; i++) {
      const walls = new Walls(), g: Ground = { height: () => 0, touch: (...a) => walls.touch(...a) }, car = new Car(g), a = (i / 24) * Math.PI * 2;
      box(walls, at(0, 0, 0));
      car.place(Math.sin(a) * 45, 0, Math.cos(a) * 45, a); // aimed at the middle
      let bumped = 0;
      car.onBump = (v) => { bumped = Math.max(bumped, v); };
      for (let t = 0; t < 8; t += 0.1) {
        car.step(0.1, BOOST);
        expect(Math.max(Math.abs(car.x), Math.abs(car.z))).toBeGreaterThan(5);
        expect(inWall(g, car)).toBeLessThan(0.6);
      }
      expect(bumped).toBeGreaterThan(10);
    }
  });

  it('does not throw the van into the air at the foot of a slope', () => {
    const walls = new Walls(), g: Ground = { height: (_, z) => z * 0.4, touch: (...a) => walls.touch(...a) }, car = new Car(g);
    walls.add('bank', -20, -20, 20, -20, -20, -6.85); // so low that the bumper comes below its top only when well into it
    car.place(0, 0, 0, 0);
    let high = 0;
    run(car, GAS, 8, () => { high = Math.max(high, car.y - car.z * 0.4); expect(car.z).toBeGreaterThan(-20); });
    expect(high).toBeLessThan(0.6);
  });

  it('is stopped by the trunk of a tree', () => {
    const walls = new Walls(), g: Ground = { height: () => 0, touch: (...a) => walls.touch(...a) };
    walls.addPost('tree', 0, -20, 0, 3);
    expect(run(fresh(g), GAS, 6).z).toBeGreaterThan(-18);
  });
});

describe('ground', () => {
  it('carries the van down a steep bank without throwing it up, also where the land under its upper wheels is out of its middle\'s reach', () => {
    for (const steep of [0.5, 0.6, 0.65, 0.7, 0.8]) for (const way of [0, Math.PI]) { // nose first and tail first
      const land = (z: number) => steep * Math.max(0, z + 12), bank: Ground = { height: (_x, z, y) => (land(z) - y > 1 ? undefined : land(z)), touch: () => undefined }, car = new Car(bank);
      car.place(0, land(0), 0, way);
      expect(Math.abs(car.pitch), `lies on ${steep}`).toBeCloseTo(Math.atan(steep), 2);
      for (let t = 0; t < 6; t += 1 / 60) { car.step(1 / 60, { ...IDLE, gas: car.z < -14 ? 0 : way ? -0.3 : 0.3 }); expect(car.vy, `${steep}, ${way ? 'tail' : 'nose'} first, at ${car.z.toFixed(1)}`).toBeLessThan(0.5); }
      expect(car.z).toBeLessThan(-12);
    }
  });
  it('carries the van on a bridge, and lets it pass below', () => {
    const e = net.edges.filter((x) => x.bridge).sort((a, b) => b.length - a.length)[0], i = e.y.length >> 1;
    const x = e.p[i * 2], z = e.p[i * 2 + 1], deck = e.y[i], g = new CityGround(net, [], () => deck - 6);
    expect(g.height(x, z, deck)).toBeCloseTo(deck, 0);
    expect(g.height(x, z, deck - 6)).toBeCloseTo(deck - 6);
  });
  it('is closed where the city has not been loaded', () => expect(new CityGround(net, [], () => undefined).height(0, 0, 0)).toBeUndefined());
  it('offers three places to start', () => {
    expect(bases(net).map((b) => b.id).sort()).toEqual(['grefsen', 'holtet', 'jernbanetorget']);
    for (const b of bases(net)) expect(Number.isFinite(b.x + b.z)).toBe(true);
  });
});

describe('the tram to look after', () => {
  it('starts near the van, drives itself, and is replaced when left far behind', () => {
    const [here] = bases(net);
    for (let k = 0; k < 8; k++) {
      let n = k;
      const company = new Company(network, here, 'clear', () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647));
      expect(company.away(here)).toBeLessThan(900);
      const { service } = company, from = service.tram.s;
      for (let t = 0; t < 60; t += 0.1) if (company.step(0.1, { x: service.path.pose(service.tram.s).x, z: service.path.pose(service.tram.s).z })) break;
      expect(company.service).toBe(service);
      expect(service.tram.s).toBeGreaterThan(from + 50);
      const far = bases(net).find((b) => b.id === 'holtet')!;
      for (let i = 0; i < 3; i++) company.step(0.1, far);
      expect(company.away(far)).toBeLessThan(900);
    }
  });
});

describe('other traffic', () => {
  it('brakes for a van in its way, and a hard blow wrecks a car', () => {
    const { drivers } = new Traffic(net, { height: () => 0, streets: () => [] }), eye = { x: 5000, y: 0, z: 5000 }, tram = { body: [{ x: 9000, y: 0, z: 9000 }], ahead: [], dx: 1, dz: 0, v: 0 };
    const car = new Car(flat);
    const put = () => drivers.movers.push({ kind: 'car', color: 0.5, x: 5000, y: 0, z: 5000, yaw: 0, pitch: 0, roll: 0, street: { w: 7, p: [5000, 5000, 5000, 4800] }, seg: 0, t: 0, dir: 1, side: 0, ex: 0, ez: 0, rx: 5000, rz: 5000, hx: 0, hz: -1, v: 9, cruise: 9, careful: false, stuck: 0 } as never);
    const view = Object.assign(car, { beacon: false });
    car.place(5000, 0, 4970, 0);
    drivers.step(0.02, eye, tram, view);
    put();
    for (let t = 0; t < 4; t += 0.05) drivers.step(0.05, eye, tram, view);
    expect(drivers.wrecks.length).toBe(0);
    expect(drivers.movers[0].z).toBeGreaterThan(4970 + 3);
    expect(drivers.movers[0].v).toBeLessThan(1.5);
    const [m] = drivers.movers;
    car.place(m.x, 0, m.z + 4.3, 0);
    car.vz = -30;
    for (let i = 0; i < 10 && !drivers.wrecks.length; i++) { car.step(0.02, IDLE); drivers.step(0.02, eye, tram, view); }
    expect(drivers.wrecks.length).toBe(1);
  });

  it('sends the rider of a scooter off under a parachute', () => {
    const { drivers } = new Traffic(net, { height: () => 0, streets: () => [] }), eye = { x: 5000, y: 0, z: 5000 }, tram = { body: [{ x: 9000, y: 0, z: 9000 }], ahead: [], dx: 1, dz: 0, v: 0 };
    const view = Object.assign(new Car(flat), { beacon: false });
    view.place(5000, 0, 5003, 0);
    drivers.step(0.02, eye, tram, view);
    drivers.movers.push({ kind: 'scooter', color: 0.5, x: 5000, y: 0, z: 5000, yaw: 0, pitch: 0, roll: 0, street: { w: 7, p: [5000, 5000, 5000, 4900] }, seg: 0, t: 0, dir: 1, side: 0, ex: 0, ez: 0, rx: 5000, rz: 5000, hx: 0, hz: -1, v: 0, cruise: 0, careful: false, stuck: 0 } as never);
    view.vz = -10;
    for (let i = 0; i < 20 && !drivers.riders.length; i++) { view.step(0.02, GAS); drivers.step(0.02, eye, tram, view); }
    expect(drivers.riders.length).toBe(1);
    for (let t = 0; t < 40 && drivers.riders.some((r) => !r.landed); t += 0.05) { drivers.step(0.05, eye, tram, view); for (const r of drivers.riders) expect(Number.isFinite(r.age)).toBe(true); }
    expect(drivers.riders.every((r) => r.landed)).toBe(true);
  });
});

describe('bodywork', () => {
  const corners = (g: { getAttribute(n: string): { array: ArrayLike<number> } }) => {
    const a = g.getAttribute('position').array, out: number[][][] = [];
    for (let i = 0; i < a.length; i += 9) out.push([0, 3, 6].map((k) => [a[i + k], a[i + k + 1], a[i + k + 2]]));
    return out;
  };
  const half = [shell(), ...Object.values(HOLES).map(surround)], open = [...half, ...half.map(mirrored)].flatMap(corners);

  it('turns the front wheels inside their openings, at full lock either way', () => {
    for (const axle of AXLES) for (const s of [1, -1]) for (const steer of axle < 0 ? [-CAR.lock, 0, CAR.lock] : [0]) {
      const cx = s * hub(axle), c = Math.cos(-steer), n = Math.sin(-steer);
      let far = 0, inner = Infinity;
      for (let k = 0; k < 48; k++) for (const w of [-0.11, 0.11]) {
        const a = (k / 48) * Math.PI * 2, y = WHEEL + WHEEL * Math.sin(a), d = WHEEL * Math.cos(a), x = cx + w * c + d * n, z = axle - w * n + d * c;
        if (y > BOTTOM) far = Math.max(far, Math.hypot(z - axle, y - HUB)); // below the body it may stand where it likes
        inner = Math.min(inner, s * x);
      }
      expect(far).toBeLessThan(ARCH - 0.08); // room for the body to lean on its springs
      expect(inner).toBeGreaterThan(side(axle, 0.6) - WELL + 0.05);
    }
  });

  it('has no bodywork across an opening', () => {
    const into = (p: number[], q: number[], axle: number) => { // how close a side of a triangle comes to the hub, seen from the side
      const dz = q[2] - p[2], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((axle - p[2]) * dz + (HUB - p[1]) * dy) / (dz * dz + dy * dy || 1)));
      return Math.hypot(p[2] + dz * t - axle, p[1] + dy * t - HUB);
    };
    let near = 0;
    const across: string[] = [];
    for (const t of open) if (t.every((p) => Math.abs(p[0]) > 0.3)) for (const axle of AXLES) {
      const d = Math.min(into(t[0], t[1], axle), into(t[1], t[2], axle), into(t[2], t[0], axle));
      const cross = (a: number[], b: number[]) => (b[2] - a[2]) * (HUB - a[1]) - (b[1] - a[1]) * (axle - a[2]), k = [cross(t[0], t[1]), cross(t[1], t[2]), cross(t[2], t[0])];
      // The hub is under no triangle, and no side of one comes closer to it than the circle through the opening's corners.
      if (k.every((v) => v > 0) || k.every((v) => v < 0) || d < ARCH - 0.002) across.push(`${d.toFixed(4)} ${JSON.stringify(t.map((p) => p.map((v) => +v.toFixed(3))))}`);
      if (d < ARCH + 0.01) near++;
    }
    expect(across).toEqual([]);
    expect(near).toBeGreaterThan(4 * 30); // and the opening is round
  });

  it('is closed but for its openings and its underside', () => {
    const key = (p: number[]) => p.map((v) => Math.round(Math.fround(v) * 1e5)).join(), count = new Map<string, [number, number[][]]>();
    for (const t of open) for (let i = 0; i < 3; i++) { const e = [t[i], t[(i + 1) % 3]], k = e.map(key).sort().join('|'); count.set(k, [(count.get(k)?.[0] ?? 0) + 1, e]); }
    const edges = Object.values(HOLES).flatMap(({ outline }) => outline.map((q) => spot(...q).p.toArray())), rims = new Set([...edges, ...edges.map(([x, y, z]) => [-x, y, z])].map(key));
    // Round the windscreen its own glass closes the body; any other edge that only one triangle has is a gap.
    const glass = new Set([windscreen(), mirrored(windscreen())].flatMap(corners).flat().map(key));
    const loose = [...count.values()].filter(([n, e]) => n === 1 && !e.every((p) => rims.has(key(p))) && !e.every((p) => glass.has(key(p))) && !e.every((p) => Math.abs(p[1] - BOTTOM) < 1e-3)).map(([, e]) => e.map((p) => p.map((v) => +v.toFixed(3)).join()).join(' | '));
    expect(loose).toEqual([]);
    expect([...count.values()].filter(([n]) => n > 2)).toEqual([]);
    expect(rims.size).toBeGreaterThan(300); expect(SCREEN.high).toBeLessThan(1.8);
  });

  it('is as long, wide and high as it is said to be, with its wheels where the driving has them', () => {
    const all = open.flat(), most = (k: number) => Math.max(...all.map((p) => p[k])), least = (k: number) => Math.min(...all.map((p) => p[k]));
    expect(least(2)).toBeCloseTo(FRONT, 2); expect(most(2)).toBeCloseTo(REAR, 2);
    expect(REAR - FRONT).toBeCloseTo(CAR.length, 2); expect(AXLES[1] - AXLES[0]).toBeCloseTo(CAR.wheelbase, 3);
    expect(2 * most(0)).toBeCloseTo(CAR.width, 1); expect(most(1)).toBeLessThan(CAR.height);
    expect(HULL.at[2] + HULL.r).toBeCloseTo(CAR.length / 2, 1); expect(Math.abs(FRONT + REAR) / 2).toBeLessThan(0.05);
  });

  it('has normals that face the way its triangles do, on every part', () => {
    const parts = { body: shell(), paintwork: paintwork(), darkGlass: darkGlass(), clearGlass: clearGlass(), dull: dullParts(), tyre: tyre(), alloy: alloy(), beacons: beacons(1) };
    for (const [name, g] of Object.entries(parts)) {
      const p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.index, m = ix?.count ?? p.count, i = (k: number) => ix ? ix.getX(k) : k; let wrong = 0, dead = 0;
      for (let k = 0; k < m; k += 3) {
        const [a, b, c] = [i(k), i(k + 1), i(k + 2)], u = [p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a)], v = [p.getX(c) - p.getX(a), p.getY(c) - p.getY(a), p.getZ(c) - p.getZ(a)];
        const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], w = [n.getX(a) + n.getX(b) + n.getX(c), n.getY(a) + n.getY(b) + n.getY(c), n.getZ(a) + n.getZ(b) + n.getZ(c)];
        if (!Number.isFinite(w[0] + f[0])) dead++; else if (f[0] * w[0] + f[1] * w[1] + f[2] * w[2] < 0) wrong++;
      }
      expect([wrong, dead], name).toEqual([0, 0]);
    }
    // Seen from beside the van, the faces of all twenty spokes: they were once wound the wrong way, and only their edges were drawn.
    const g = alloy(), p = g.getAttribute('position'), n = g.getAttribute('normal'), faces = new Set<number>(); let hubs = 0;
    for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getY(i), p.getZ(i)); if (r > 0.12 && r < 0.2 && p.getX(i) > 0.08 && n.getX(i) > 0.9) faces.add(Math.round((Math.atan2(p.getZ(i), p.getY(i)) * 10) / Math.PI)); if (r > 0.03 && r < 0.063 && p.getX(i) > 0.08 && n.getX(i) > 0.6) hubs++; }
    expect(new Set([...faces].map((k) => (k + 20) % 20)).size).toBe(20); expect(hubs).toBeGreaterThan(60); // and the face of the hub
  });

  it('has a headlamp where the menu looks for one, behind clear glass', () => {
    const flat = new MeshBasicMaterial({ side: DoubleSide }), lamp = new Mesh(covers(), flat), rest = new Mesh(paintwork(), flat), ray = new Raycaster();
    for (const s of [-1, 1]) { ray.set(new Vector3(s * 0.74, 0.72, FRONT - 3), new Vector3(0, 0, 1)); expect(ray.intersectObjects([lamp, rest])[0].object).toBe(lamp); }
  });

  it('never mirrors a word or a mark', () => {
    let seen = 0;
    for (const g of decals()) {
      const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv'), right = new Vector3().fromBufferAttribute(n, 0).negate().cross(new Vector3(0, 1, 0)), last = uv.count - 1; // to the right of whoever looks at it
      const along = new Vector3().fromBufferAttribute(p, last).sub(new Vector3().fromBufferAttribute(p, 0));
      expect(Math.sign(along.dot(right))).toBe(Math.sign(uv.getX(last) - uv.getX(0))); expect(uv.getY(last)).toBeGreaterThan(uv.getY(0)); seen++;
    }
    expect(seen).toBe(12);
  });

  it('is not made of more triangles than it needs', () => {
    const n = (...g: { index: { count: number } | null; getAttribute(n: string): { count: number } }[]) => g.reduce((sum, q) => sum + (q.index?.count ?? q.getAttribute('position').count) / 3, 0);
    expect(n(paintwork(), darkGlass(), dullParts(), seats(), clearGlass(), covers(), dayLamps(), stopLamps(), backLamps(), beacons(-1), beacons(1), ...decals()) + 4 * n(tyre(), alloy())).toBeLessThan(30000);
  });
});
