import * as THREE from 'three';
import { atOnce, calmly, type Pieces } from '../breath';
import { unseen, type Told } from '../progress';
import { idle } from '../lean';
import type { NetworkData } from '../map';
import type { Weather } from '../sim/tram';
import { Akershus } from './areas/akershus';
import { Akerselva } from './areas/akerselva';
import { BigDipper } from './areas/bigdipper';
import { Bislett } from './areas/bislett';
import { Bjorvika } from './areas/bjorvika';
import { Bogstad } from './areas/bogstad';
import { Briskeby } from './areas/briskeby';
import { Busterminal } from './areas/busterminal';
import { Ekeberg } from './areas/ekeberg';
import { Churches } from './areas/churches';
import { LandmarksWest } from './areas/lmwest';
import { StationsEast } from './areas/steast';
import { Liabakken } from './areas/liabakken';
import { LmEast } from './areas/lmeast';
import { StationsWest } from './areas/stwest';
import { Enerhaugen } from './areas/enerhaugen';
import { Eufemia } from './areas/eufemia';
import { filipstad } from './areas/filipstad';
import { Forskningsparken } from './areas/forskningsparken';
import { Frogner } from './areas/frogner';
import { Gaustad } from './areas/gaustad';
import { Frognerparken } from './areas/frognerparken';
import { Gravlund } from './areas/gravlund';
import { Gronland } from './areas/gronland';
import { Homansbyen } from './areas/homansbyen';
import { InTown } from './areas/intown';
import { KarlJohan } from './areas/karljohan';
import { KarlJohansGate } from './areas/karljohansgate';
import type { Passing } from './areas/karljohansgate/crowd';
import { Lokka } from './areas/lokka';
import { Majorstuen } from './areas/majorstuen';
import { North } from './areas/north';
import { OsloS } from './areas/oslos';
import { Sentrum } from './areas/sentrum';
import { Sinsen } from './areas/sinsen';
import { Storgata } from './areas/storgata';
import { skoyen } from './areas/skoyen';
import { Storo } from './areas/storo';
import { Stortorvet } from './areas/stortorvet';
import { Tjuvholmen } from './areas/tjuvholmen';
import { DISTRICTS } from './areas/districts';
import { Toyen } from './areas/toyen';
import { Trondheimsveien } from './areas/trondheimsveien';
import { Vestbanen } from './areas/vestbanen';
import { Crossings, gatesSoon } from './crossings';
import { Undergrounds } from './areas/undergrounds';
import { Roa } from './areas/roa';
import { Saeter } from './areas/saeter';
import { Vista } from './ekebergline/vista';
import { Youngstorget } from './areas/youngstorget';
import { StHanshaugen } from './areas/sthanshaugen';
import { East } from './structures/east';
import { abutmentsSoon, MetroStructures } from './metro/structures';
import { town } from './structures/town';
import { structures as west } from './structures/west';
import { oldWays } from './oldways';
import { PICTURE, Turns } from './turns';

/** A part of town with models of its own. The buildings it draws are listed in LANDMARKS in tools/build-map.mjs. */
export interface Area {
  readonly group: THREE.Object3D;
  /** Coarse shapes for the camera to collide with. They are never drawn. */
  readonly solids: THREE.Object3D[];
  setWeather(w: Weather): void;
  /** `dt` is the time since the last frame, 0 while the game stands still, and `passing` what people in the street make way for. */
  update(camera: THREE.Vector3, dt?: number, passing?: readonly Passing[]): void;
}

/** How many pieces they are built in, about: only for the loading bar. */
const PIECES = 261;

export class Areas implements Area {
  readonly group = idle(new THREE.Group());
  readonly solids: THREE.Object3D[] = [];
  /** The record shop that can be walked into. */
  dipper!: BigDipper;
  /** The metro's stations under ground. */
  halls!: Undergrounds;
  /** Oslo bussterminal, and the buses that drive there. */
  terminal!: Busterminal;
  /** The barriers at level crossings. */
  crossings!: Crossings;
  private readonly all: Area[] = [];
  private readonly building: Pick<Area, 'update'>[] = [];
  private readonly turns = new Turns(this.building);

  /** The same as `new Areas(net)`, with pauses for the page. */
  static async soon(net: NetworkData, told: Told = unseen): Promise<Areas> { const areas = new Areas(net, false); await calmly(areas.build(net), (n) => told(Math.min(1, n / PIECES))); return areas; }
  constructor(net: NetworkData, now = true) { if (now) atOnce(this.build(net)); }

  private *build(net: NetworkData): Pieces<void> {
    oldWays(net);
    this.dipper = yield* BigDipper.making(net);
    yield; const square = new KarlJohan(net, false); yield* square.build();
    this.all.push(this.dipper, square);
    const areas = this, rest: (() => Area | Pieces<Area>)[] = [() => new Bogstad(), () => new KarlJohansGate(net, square), () => new Lokka(net, square), () => new Frogner(net, square), function* () { const a = new Vestbanen(net, false); yield* a.build(net); return a; }, () => new Bjorvika(net), () => new Eufemia(net), () => new Stortorvet(net), () => new Briskeby(net, square), () => new Bislett(net, square), () => new Gaustad(net), () => new Forskningsparken(net), () => new Ekeberg(net, square), () => new Akershus(net, square), () => new Sinsen(), () => new Storo(net), () => new OsloS(net), () => (areas.terminal = new Busterminal(net)), () => new Storgata(net, square), () => new Sentrum(net, square), () => new Homansbyen(net, square), () => new Majorstuen(net, square), () => new North(net, square), () => new Trondheimsveien(net), () => new InTown(net), function* () { return (areas.crossings = new Crossings(net, yield* gatesSoon(net))); }, () => new Vista(), () => new Saeter(), () => skoyen(), () => filipstad(), () => new Gronland(net), () => new Enerhaugen(net), () => new Churches(), () => new LandmarksWest(), () => new StationsWest(), () => new StationsEast(), () => new Liabakken(net), () => new LmEast(), () => new Toyen(net), () => (areas.halls = new Undergrounds(net)), () => new Youngstorget(net), () => new StHanshaugen(net), () => new Gravlund(net), () => new Frognerparken(net), () => new Akerselva(), () => new East(net), () => town(net), function* () { return new MetroStructures(net, yield* abutmentsSoon(net)); }, () => west(), () => new Roa(net), () => new Tjuvholmen(net), ...DISTRICTS.map((d) => () => d(net))];
    for (const make of rest) { yield; const made = make(); this.all.push('next' in made ? yield* made : made); }
    this.solids.push(...this.all.flatMap((a) => a.solids));
    this.group.add(...this.all.map((a) => a.group)); this.building.push(...this.all);
  }
  /** Where whoever looks was last, or will be. */
  at?: THREE.Vector3;
  /** Somebody else who puts things up as one comes near, and takes turns with the places. */
  join(one: Pick<Area, 'update'>): void { this.building.push(one); }

  setWeather(w: Weather): void { for (const a of this.all) a.setWeather(w); }
  update(camera: THREE.Vector3, dt = 0, passing?: readonly Passing[], build = PICTURE): void { (this.at ??= new THREE.Vector3()).copy(camera); this.turns.take(build, (a) => a.update(camera, dt, passing)); }
  /** Whether something near by is still being put up. */
  get busy(): boolean { return this.turns.busy; }
}
