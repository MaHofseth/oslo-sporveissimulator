import { say } from '../words';
import type { NetworkData } from '../map';
import { besideStreet, nearestStreet, railsNear, streetsNear, type Spot } from '../sim/travel';
import type { Weather } from '../sim/tram';
import { streetHeight } from '../world/decks';
import type { TramView, VanView } from '../world/traffic/drivers';
import { HALF_TRAM, type Around, type City } from './around';
import type { CityGround } from './ground';
import type { Walker } from './walker';
import { CarModel, type Looks } from './model';
import { besideTram } from './offstreet';
import { Car, CAR, inside, type Build, type Controls, type Hull } from './physics';

const WET = 0.25; // below this the fjord begins
const DENTS = 3.5; // m/s
const FAR = 40, GAIN = 10; // metres: from a kerb further off than this the van drives on over open ground, if that brings it so much nearer
const BY = HALF_TRAM + 0.2; // metres beside a car's own half from the middle of a track for a tram to get by

/** The fagleder's van in the city, or another car of that kind (garage.ts): what it bumps into, how it gets back on the road, and how it looks. */
export class Fagleder implements VanView {
  readonly car: Car;
  readonly model: Looks;
  readonly hull: Hull; readonly mass: number;
  readonly ground: CityGround;
  beacon = false;
  horn = false;
  onNotice: (text: string, tone: 'bad' | 'info') => void = () => {};
  onBump: (speed: number) => void = () => {};
  /** Its bodywork gives way where it was hit, if it is of the kind that does. */
  private dent(speed: number, at: number, nx: number, nz: number): void {
    const { dx, dz } = this.car, ahead = nx * dx + nz * dz, right = -nx * dz + nz * dx, { r } = this.hull;
    this.model.dent?.(-right * r, -(at - ahead * (this.car.build.length / 2 - Math.abs(at) || r)), right, -ahead, Math.min(0.24, speed * 0.014));
  }
  private quiet = 0;
  private told = 0;
  private swim = 0;

  constructor(private readonly net: NetworkData, private readonly city: City, private readonly around: Around, look: HTMLCanvasElement | Looks, build: Build = CAR) {
    this.ground = around.ground;
    this.car = new Car(this.ground, 'clear', build); this.hull = build.hull; this.mass = build.mass;
    this.car.onBump = (speed, at, nx, nz) => { if (speed > 1.2 && this.quiet <= 0) { this.quiet = 0.25; this.onBump(speed); if (at !== undefined && speed > DENTS) this.dent(speed, at, nx!, nz!); } };
    this.model = 'group' in look ? look : new CarModel(look);
    this.model.group.visible = false;
  }

  get x() { return this.car.x; } get y() { return this.car.y; } get z() { return this.car.z; }
  get dx() { return this.car.dx; } get dz() { return this.car.dz; }
  get vx() { return this.car.vx; } get vz() { return this.car.vz; }
  shove: Car['shove'] = (...hit) => this.car.shove(...hit);

  setWeather(w: Weather): void { this.car.weather = w; }

  /**
   * Puts the van down at rest by the side of a street near a place, as near as can be to any part of the tram that stands there (`by`), and out of the
   * way of trams. Where no street comes near, it stands on open ground by the platform instead, but for one in a tunnel (`to` has no height). The city must be loaded there.
   */
  park(to: Spot, by: readonly { x: number; z: number; y?: number }[] = [to]): void {
    this.around.gather(to, 'now');
    const mouths = (x: number, z: number) => this.city.mouths?.(x, z) ?? [];
    const rails = railsNear(this.net.edges, to), at = besideStreet(this.roads, to, ({ x, z, dx, dz }) => this.hull.at.some((f) => {
      const px = x + dx * f, pz = z + dz * f, y = this.level(px, pz, { dx, dz });
      return y === undefined || rails.some((r) => Math.hypot(r.x - px, r.z - pz) < BY + this.hull.r) || !!this.ground.touch(px, pz, this.hull.r + 0.15, y + 0.4, y + 2);
    }), (at) => this.level(at.x, at.z, at), by, mouths);
    if (!at) return this.recover(to);
    this.stand(at.x, at.z, at);
    const off = (p: { x: number; z: number }) => Math.min(...by.map((b) => Math.hypot(b.x - p.x, b.z - p.z)));
    if (to.y === undefined || off(at) < FAR) return; // without a height the platform is down in a tunnel, and there is no standing beside it
    const near = besideTram(this.ground, this.car, by, rails, [...streetsNear(this.roads, to), ...streetsNear(mouths, to)], WET);
    if (near && off(near) < off(at) - GAIN) this.car.place(near.x, near.y, near.z, Math.atan2(-near.dx, -near.dz));
  }
  /** Every street, those without traffic too: far from the trams, as at the metro's outer stations, there are no others. */
  private readonly roads = (x: number, z: number) => (this.city.roads ? this.city.roads(x, z) : this.city.streets(x, z));
  /** Back on the very nearest street, whatever runs there, or on the tracks if there is none. */
  recover(to: Spot = this): void {
    this.around.gather(to, 'now');
    const at = nearestStreet(this.roads, to, (at) => this.level(at.x, at.z, at)) ?? this.track(to);
    // Along the street until nothing is in the way.
    const clear = (x: number, z: number, y: number) => this.hull.at.every((f) => !this.ground.touch(x + at.dx * f, z + at.dz * f, this.hull.r + 0.15, y + 0.4, y + 2));
    let { x, z } = at;
    for (const d of [0, 4, -4, 8, -8, 13, -13, 19, -19]) {
      const px = at.x + at.dx * d, pz = at.z + at.dz * d, y = this.level(px, pz, at);
      if (y !== undefined && clear(px, pz, y)) { x = px; z = pz; break; }
    }
    this.stand(x, z, at);
  }
  private stand(x: number, z: number, { dx, dz }: Spot): void {
    this.car.place(x, this.level(x, z, { dx, dz }) ?? 0, z, Math.atan2(-dx, -dz));
    this.swim = 0;
  }
  /** Of the street that runs that way there, be it on a bridge. */
  private level(x: number, z: number, { dx, dz }: { dx: number; dz: number }): number | undefined { const h = this.city.height(x, z); return h === undefined ? h : streetHeight(x, z, dx, dz) ?? h; }

  private track({ x, z, dx, dz }: Spot): Spot {
    let best = Infinity, out: Spot = { x, z, dx, dz };
    for (const e of this.net.edges) if (!e.tunnel && !e.bridge) for (let i = 0; i + 3 < e.p.length; i += 4) {
      const d = Math.hypot(e.p[i] - x, e.p[i + 1] - z);
      if (d >= best) continue;
      best = d;
      const ux = e.p[i + 2] - e.p[i], uz = e.p[i + 3] - e.p[i + 1], l = Math.hypot(ux, uz) || 1, k = ux * dx + uz * dz < 0 ? -1 : 1;
      out = { x: e.p[i], z: e.p[i + 1], dx: (ux / l) * k, dz: (uz / l) * k };
    }
    return out;
  }

  step(dt: number, c: Readonly<Controls>, ...trams: TramView[]): void {
    this.quiet -= dt; this.told -= dt;
    if (!this.out) this.around.gather(this.car, dt);
    this.car.step(dt, c);
    for (const tram of trams) this.dodge(tram);
    this.swim = this.car.y < WET ? this.swim + dt : 0;
    if (this.swim > 0.8) { this.recover(); this.onNotice(say('The fjord is no place for a van. Back on the street'), 'info'); }
  }

  /** The driver is out on foot, and the city's walls are kept ready around them instead. */
  out = false;
  /** Beside the van, on the driver's side if there is room: somewhere to stand, looking the way the van does. While it moves nobody gets out in front of it or behind it, and they are thrown along. */
  alight(w: Walker): boolean {
    const { x, y, z, dx, dz, yaw, vx, vz, airborne, build: { width, length } } = this.car, moving = this.car.speed > 1, out = width / 2 + 0.54, end = length / 2 + 0.83;
    const ways = [[-out, -0.4], [out, -0.4], [-out, -2], [out, -2], [-out, 1.5], [out, 1.5], [0, -end], [0, end]].filter(([side]) => side || !moving).map(([side, along]) => ({ from: { x, y, z }, to: { x: x - dz * side + dx * along, y, z: z + dx * side + dz * along } }));
    if (!this.around.alight(w, ways, yaw)) return this.out = false;
    if (moving) w.thrown(vx, vz);
    if (airborne) w.y = Math.max(w.y, y); // and falls from there
    return this.out = true;
  }

  /** A tram moves for nobody, so all of the blow is the van's. */
  private dodge(tram: TramView): void {
    const { car } = this;
    let hard = 0;
    for (const at of this.hull.at) {
      const hit = inside(car.x + car.dx * at, car.y, car.z + car.dz * at, tram.body, HALF_TRAM + this.hull.r);
      if (hit) hard = Math.max(hard, car.shove(hit, at, tram.dx * tram.v, tram.dz * tram.v));
    }
    if (hard < 2) return;
    if (hard > 7) { car.vy = Math.min(6, hard * 0.35); car.airborne = true; }
    if (this.told <= 0) { this.told = 6; this.onNotice(tram.bus ? say('Hit by a bus') : say('Hit by a tram. Trams always win'), 'bad'); }
  }

  near(to: { x: number; z: number } = this.car): { name: string; away: number } { return this.around.near(to); }
}
