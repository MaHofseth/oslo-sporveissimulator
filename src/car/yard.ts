/** What the garage (garage.ts) needs of the town and of the graphics: where a vehicle can stand, cars with their looks, which are used again, and how those are drawn. */
import * as THREE from 'three';
import type { NetworkData } from '../map';
import { moving } from '../shade/lamps';
import type { Weather } from '../sim/tram';
import { streetHeight } from '../world/decks';
import type { Drivers, Thing, TramView, Wreck } from '../world/traffic/drivers';
import { SHAPES } from '../world/traffic/tumble';
import { CLOSE, HALF_TRAM, type Around, type City } from './around';
import { Fagleder } from './fagleder';
import type { Garage, Lot, Motor } from './garage';
import { CoachModel } from './coachmodel';
import type { Make } from './makes';
import { CarModel, type Looks, type Panel } from './model';
import { inside, type Hull } from './physics';
import { placeFor, type From, type Site, type Stand } from './spawn';

export interface Town {
  net: NetworkData; city: City; around(): Around; drivers: Drivers;
  /** Metres to the middle of the nearest track. */ rails(x: number, z: number): number;
  people(x: number, z: number, far: number, out: number[]): number[];
  /** No place for a vehicle, as indoors. */ shut(x: number, z: number): boolean;
  /** Trams, and cars that are not among the traffic's, near a place. */
  trams(at: { x: number; z: number }): readonly TramView[]; cars(): readonly { x: number; y: number; z: number; dx: number; dz: number; hull: Hull }[];
  /** The map on the screen in the dashboard. */ screen: HTMLCanvasElement;
  scene: THREE.Scene;
  notice(text: string, tone: 'bad' | 'info'): void; bump(car: Motor, speed: number): void;
}
/** Of a bicycle or a scooter, a little longer than it is. */
const RIDE: Hull = { r: 0.32, at: [-0.6, 0, 0.6] };
const SIGHT = 350; // metres: no car is drawn further off
/** Something that has moved is drawn so many seconds more, until its springs are at rest. */
const SETTLES = 2;

export class Yard implements Pick<Lot, 'place' | 'car' | 'back' | 'drivers'> {
  private readonly spare = new Map<string, Motor[]>();
  private readonly crowd: number[] = [];
  readonly drivers: Drivers;
  constructor(private readonly town: Town) { this.drivers = town.drivers; }

  readonly place = (to: From, make: Make): Stand | undefined => {
    const { town } = this, around = town.around(), { ground } = around, { city } = town, trams = town.trams(to), cars = town.cars();
    around.gather(to, 'now', CLOSE);
    const at = { x: 0, y: 0, z: 0, dx: 1, dz: 0 }, site: Site = {
      streets: (x, z) => city.roads?.(x, z) ?? city.streets(x, z), mouths: (x, z) => city.mouths?.(x, z) ?? [], ground,
      level: ({ x, z, dx, dz }) => { const h = city.height(x, z); return h === undefined ? h : streetHeight(x, z, dx, dz) ?? h; },
      clear: (ax, az, bx, bz, y) => ground.walls.clear(ax, az, bx, bz, y), rails: town.rails,
      taken: (x, y, z, r) => {
        const near = (px: number, pz: number, d: number) => Math.hypot(px - x, pz - z) < d; if (town.shut(x, z) || near(to.x, to.z, r + 0.4)) return true;
        const who = town.people(x, z, r + 0.5, this.crowd); for (let i = 0; i < who.length; i += 3) if (Math.abs(who[i + 1] - y) < 2 && near(who[i], who[i + 2], r + 0.5)) return true;
        at.x = x; at.y = y; at.z = z; if (town.drivers.meet(at, ZERO, r + 0.4)) return true;
        return cars.some((c) => Math.abs(c.y - y) < 2 && c.hull.at.some((f) => near(c.x + c.dx * f, c.z + c.dz * f, r + c.hull.r + 0.3))) || trams.some((t) => !!inside(x, y, z, t.body, HALF_TRAM + r + 0.3));
      },
    };
    return placeFor(site, to, make.build?.hull ?? RIDE, !make.build);
  };

  /** One is made, if there is none to spare: before it is needed, or it would hold up a picture. */
  ready(make: Make): void { if (make.build && !this.spare.get(make.id)?.length) this.back(this.fresh(make), make); }
  private fresh(make: Make): Motor {
    const { town } = this, car = new Fagleder(town.net, town.city, town.around(), looksOf(make, town.screen), make.build);
    car.onNotice = town.notice; car.onBump = (speed) => town.bump(car, speed); town.scene.add(car.model.group);
    return car;
  }
  readonly car = (make: Make, color: number): Motor => { const car = this.spare.get(make.id)?.pop() ?? this.fresh(make); car.setWeather(this.weather); car.model.paint?.(color); return car; };
  readonly back = (car: Motor, make: Make): void => { car.model.group.visible = false; car.model.group.scale.setScalar(1); car.model.mend?.(); const list = this.spare.get(make.id); if (list) list.push(car); else this.spare.set(make.id, [car]); };
  private weather: Weather = 'clear';
  setWeather(w: Weather, garage: Garage): void { this.weather = w; for (const s of garage.slots) { s.car?.setWeather(w); s.fresh = SETTLES; } }

  /** `inside`: the player looks out from the driver's seat of the one they drive. */
  draw(garage: Garage, dt: number, eye: { x: number; z: number }, o: { inside: boolean; panel(car: Motor): Panel }): void {
    garage.look();
    for (const s of garage.slots) {
      const { car, thing } = s; if (!car) continue;
      const { group } = car.model; group.visible = Math.hypot(car.x - eye.x, car.z - eye.z) < SIGHT; if (!group.visible) continue;
      if (thing && this.drivers.wrecks.includes(thing as Wreck)) { tumbled(group, thing as Wreck); continue; }
      const driven = s === garage.at; if (!driven && s.fresh <= 0) continue;
      s.fresh -= dt;
      car.model.update(car.car, { inside: driven && o.inside, manned: driven, beacon: car.beacon, wet: this.weather !== 'clear', panel: driven ? o.panel(car) : PARKED }, dt);
    }
  }
  /** After dark: how the lamps of those that drive light up the road. */
  shine(garage: Garage): void { if (moving.dark) for (const { x, y, z, dx, dz, car } of garage.moving) moving.car(x, y, z, dx, dz, car.build.length, car.build.width / 2 - 0.22); }
  /** The car that something drawn belongs to. */
  owner(garage: Garage, o: THREE.Object3D): Thing | undefined { for (const s of garage.slots) if (s.car && s.thing) for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === s.car.model.group) return s.thing; return undefined; }
}
const ZERO = [0], PARKED: Panel = { kmh: 0, gear: 'P', near: '', tram: '' };

const looksOf = (make: Make, screen: HTMLCanvasElement): Looks => (make.form ? new CoachModel(make, screen) : new CarModel(screen));

/** One that has been hit turns about its middle, and is bent out of shape, as those of the traffic are (traffic.ts). */
function tumbled(group: THREE.Object3D, w: Wreck): void {
  const { lift } = SHAPES[w.kind], { blow } = w;
  if (blow) { const f = Math.min(1, w.age / 0.07); group.scale.set(1 + (blow.wide - 1) * f, 1, 1 + (blow.long - 1) * f); }
  group.rotation.set(w.pitch, w.yaw, w.roll); group.position.set(0, -lift, 0).applyEuler(group.rotation); group.position.x += w.x; group.position.y += w.y + lift; group.position.z += w.z;
}
