import { say, reword, cabHint } from './words';
import * as THREE from 'three';
import { Sound } from './audio';
import { Afoot } from './body/afoot';
import { look as turnedTo } from './body/veil';
import { arm } from './body/seated';
import { bases, meeting } from './car/bases';
import { Company } from './car/company';
import { Aboard, type Door } from './car/aboard';
import { Around, CLOSE, street } from './car/around';
import { atRear, canWalkTo, getUp, SEAT, sitDown, towards, type Passage } from './car/passage';
import { Fagleder } from './car/fagleder';
import { Lift, type Out } from './car/lift';
import { Homing } from './car/homing';
import { FALL, type Blow as FallBlow, type Fall } from './car/fall';
import { RAILS } from './car/ground';
import { Loose } from './car/loose';
import { underfoot } from './car/underfoot';
import { isTrain, offRails, Train, type OffRails } from './car/train';
import { HULL, IDLE, type Controls } from './car/physics';
import { Footing, HARD, WALK, Walker } from './car/walker';
import { Garage, type Motor } from './car/garage';
import { makeOf, MAKES as LOT } from './car/makes';
import { Yard } from './car/yard';
import { Tops, type Holder } from './car/tops';
import { Whole } from './body/whole';
import { Holders } from './world/near';
import { frames, type Frame } from './vehicle/plan';
import type { Touch } from './hands/press';
import { Hands } from './hands';
import { controlsFor, DOORS, stepped } from './hands/desk';
import { fleshSoon } from './hands/flesh';
import { thing } from './hands/kit';
import { Hud } from './hud';
import { Look, steady, turn } from './look';
import type { NetworkData, StopSite } from './map';
import { BELOW, NEARBY, Scout } from './scout';
import { VIEW, type StartMenu } from './choice';
import { color } from './menumap';
import type { CarShift } from './pick';
import { onward, part, unseen, type Told } from './progress';
import { atOnce, breathe, calmly, quiet, until, type Pieces } from './breath';
import { failed } from './failed';
import { doing, lean } from './phone';
import { takePlace } from './resume';
import { askHeld, step } from './diary';
import { askWhat } from './blackbox';
import { CarryOn, placed } from './carryon';
import { lookedAfter, typeOf, type Choosable, type Livery } from './livery';
import { lineFile } from './shop/lines';
import { Visit, type Offer } from './shop/visit';
import { aheadOf } from './sim/ahead';
import { autopilot } from './sim/autopilot';
import { Caller } from './sim/caller';
import { Fleet, inOslo, narrowsSoon, type Runner, type Timetable } from './sim/fleet';
import metroTimes from 'virtual:metro-times';
import { metroIds, metroTimetableOf, withMetro } from './sim/metrolines';
import { Network, pointsKey } from './sim/network';
import { dark, falling, Sky } from './shade';
import { aloft, lens, support } from './world/land';
import { Tubes } from './camera/tunnel';
import { farther, LOWEST, Steady } from './camera/outside';
import { Round, type Beside } from './camera/round';
import type { Wish } from './camera/clear';
import { FLY, Wings } from './camera/wings';
import { LIT } from './ride/model';
import { Rails, type Wants } from './ride/physics';
import { Rider } from './ride/rider';
import { FOV as RIDE_FOV, NEARER, RideView } from './ride/view';
import { Service, startOf, STOP_MARGIN } from './sim/service';
import { Arrival } from './sim/arrival';
import { DOOR_MODES, DoorHandles, SL95_DOORS, type DoorMode } from './sim/doors';
import { SHUNTING, type Weather } from './sim/tram';
import { Halls, nearest, townAt } from './sound/ear';
import type { Floor } from './sound/offrails';
import { REACH, type Passer } from './sound/passing';
import { groundOf, Switches } from './sound/wheels';
import { carsBy, change, leave, platforms, stays, TAKEOVER } from './sim/change';
import { spotOf, toTrack } from './sim/travel';
import type { Mode } from './sim/types';
import { Fingers } from './touch/fingers';
import { Pad } from './touch/pad';
import { Travel, type Spot } from './travel';
import { Vehicle } from './vehicle';
import { meSoon } from './vehicle/driver';
import { touching } from './vehicle/dents';
import { inSwing, looksAt } from './vehicle/gate';
import { opens } from './vehicle/plan';
import { aimedAt, doorFor, pushesOf, type Aim, type Push } from './vehicle/pushes';
import { plainSky } from './vehicle/sl18';
import { drawnAs, KINDS, modelSoon, MX6_KIND, oldTimes, type TramKind } from './vehicle/kinds';
import { carsFor, metroDrive, sixCall, type Cars } from './sim/cars';
import { isMX } from './sim/drives';
import { alongTrain } from './sim/metroblocks';
import { voiceOf } from './vehicle/voice';
import { Areas } from './world/areas';
import { covers, ZONES } from './world/areas/akershus/ground';
import { ORIGIN as DIPPER, toPlace } from './world/areas/bigdipper/place';
import { floor as oslos } from './world/areas/oslos/plan';
import { Depots } from './world/depots';
import { Jernbanetorget } from './world/jernbanetorget';
import { Landmarks } from './world/landmarks';
import { LineSignals, lineSignalsSoon } from './world/linesignals';
import { realPoints } from './world/pointnumbers';
import { Blow } from './camera/blow';
import { Traffic } from './world/traffic';
import { idle } from './lean';
import { Limit, SETTINGS, sharpness, Stir, type Graphics } from './frames';
import { PauseMenu } from './pause';
import { Pixels } from './pixels';
import { Trams, viewOf, type Player } from './world/trams';
import type { TramView } from './world/traffic/drivers';
import { PointSignals, pointSignalsSoon } from './world/pointsignals';
import type { Stage } from './stage';
import { Shelter } from './world/shelter';
import { REACHES, Shots } from './world/shots';
import { CHILD } from './world/fallen';
import type { Hull } from './world/flung';
import { dress, LOOK } from './world/stops/people';
import { REACH as ARM, withinReach } from './hands/press';
import { Damage, HURT } from './world/damage';
import { Beneath } from './world/damage/beneath';
import { Caption } from './replay/caption';
import { atShop, Show } from './replay/show';
import { approach, CORNER } from './replay/storgata';
import { Knock, What } from './world/knock';
import { Finder } from './world/knock/find';
import { clearView, givingWay, noView, type Seen } from './shade/aside';
import { Thins } from './shade/thins';
import { fallen } from './shade/posts';
import { strike } from './world/struck';
import { compiled } from './dress';
import { samples } from './vehicle/glazing';
import { Stops } from './world/stops';
import { BANG, Rockets } from './world/rockets';
import { wardrobe } from './world/stops/people';
import { about as peopleNear, scare, watch as onlookers } from './world/stops/manners';
import { stairFloor } from './world/decks';
import { finished } from './world/turns';
import { World } from './world/world';
import { allBack, keep, packed } from './world/shapes';
import { distances, reachNow, setReach, type Reach } from './reach';
import { Ahead } from './ahead';
import { lamps as lights, moving, SL18_AT } from './shade/lamps';
import { nookMap } from './shade/nooks';

/** How far the page has come: for the diary (src/diary.ts), and for the next start should this one be ended from outside (src/phone.ts). */
const reached = (what: string): void => { doing(what); step(what); };

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
const CAMERAS = ['cab', 'orbit', 'lineside', 'free'] as const;
/** The middle of a metro train's first car, metres behind the nose. */
const CAR_MIDDLE = 9;
/** The camera while the tram comes in to its first stop: metres behind its end, to the right and up. Over the track, as no house and no tree stands there. */
const COMES = { back: 15, side: 1.5, up: 8 };
/** How high the free camera may fly over the ground below it, in metres. */
const FLY_CEILING = 800;
/** And how fast it goes, in metres a second. */
const FLY_SPEED = { slow: 18, fast: 90 };
/** Vertical field of view, degrees. Wider in the cab, so that the panels and the platform edge are in sight. */
const FOV = { cab: 72, orbit: 62, lineside: 62, free: 62 };
/** The middle of the view, and then a little to each side. */
const BESIDE = [[0, 0], [0, -0.08], [0, 0.08], [-0.07, 0], [0.07, 0], [0, -0.18], [-0.14, -0.1], [0.14, -0.1], [0, 0.18]];
/** In the van there is nothing to stand beside, so these follow each other. */
const CAR_CAMERAS = [1, 0, 3];
/** On a bicycle: with one's own eyes, from behind, and free. */
const RIDE_CAMERAS = [1, 2, 3];

interface CabControl { action: string; label: string; /** Acts for as long as it is held. */ hold?: boolean }
/** Puts the game together behind the start menu, piece by piece, as the player is choosing meanwhile. Done once a drive can begin. */
export async function play(menu: StartMenu, stage: Stage, net: NetworkData, timetable: Timetable, told: Told = unseen): Promise<void> {
  const { renderer, showroom } = stage;
  withMetro(net); // the metro's lines are laid onto its track here, as network.json has the trams' only
  const network = new Network(net);
  metroTimetableOf(network, JSON.parse(metroTimes)).forEach((day, k) => Object.assign(timetable.days[k] ??= {}, day)); // the metro's own, worked out when the game was built

  await breathe();
  const scene = idle(new THREE.Scene());
  const camera = new THREE.PerspectiveCamera(FOV.orbit, 1, 0.15, 2500);
  /** How much wider than usual the player wants every view, from the field of view chosen on the start menu. */
  let widen = 0;

  const sky = new Sky(scene), ahead = new Ahead(renderer, scene, camera);
  // What the desks mirror is drawn once, by shaders of its own that the page has to wait for. Later there would be the whole town's in line before them, some seconds of it.
  { const mirror = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ envMap: plainSky() })); renderer.compile(mirror, camera); mirror.geometry.dispose(); }

  for (const edge of net.edges.keys()) for (const dir of [1, -1] as const) {
    const at = { edge, dir }, exits = network.exits(at);
    if (exits.length < 2) continue;
    const node = network.exit(at), back = realPoints(node.x, node.z)?.returns;
    if (back) network.returns.set(pointsKey(exits), back === 'left' ? 0 : 1);
  }
  let service = new Service(network, { kind: 'free', depot: net.depots[0].id }); // stands in until the first drive
  const places = bases(net);
  /** Where the drive will begin, as far as one can tell before there are trams: whom the van meets comes later. menu.tell() will pick up any change of plan. */
  const outset = (): { x: number; z: number; weather: Weather; reach: Reach } => {
    const { mode, weather, reach } = menu.streets, met = mode.kind === 'car' ? net.stops.find((s) => s.id === mode.site) : undefined;
    const { x, z } = met ? spotOf(network, met) : mode.kind === 'car' ? places.find((b) => b.id === mode.from) ?? places[0] : where(mode);
    return { x, z, weather, reach };
  };
  const world = await World.soon(net, { anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), baseUrl: import.meta.env.BASE_URL }, part(told, 0.02, 0.3), outset());
  // When too many pages draw at once, the browser takes the graphics card from the one drawn longest ago and gives it back later.
  renderer.domElement.addEventListener('webglcontextrestored', () => world.restored());
  askHeld(() => { const { chunks, tiles, queued, asked } = world.stats; return `sq ${chunks}+${tiles} wait ${queued}+${asked}`; });
  reached('streets laid'); await breathe(); const stops = await Stops.soon(net); told(0.4);
  await breathe(); const depots = await Depots.soon(net); told(0.5); reached('stops and depots');
  await breathe(); const landmarks = new Landmarks(net); told(0.55);
  await breathe(); const square = new Jernbanetorget(net); told(0.6);
  await breathe(); const areas = await Areas.soon(net, part(told, 0.6, 0.9)); areas.join(stops.nearby); reached('special places');
  await breathe(); const pointSignals = new PointSignals(network, await calmly(pointSignalsSoon(network)));
  const lineSignals = new LineSignals(network, await calmly(lineSignalsSoon(network, pointSignals.signals)));
  await breathe(); const tracks = await calmly(Rails.soon(net)), traffic = new Traffic(net, world, tracks);
  await breathe();
  stops.ground = (x, z, y) => { const h = world.surface(x, z); return h === undefined ? undefined : support(x, y, z, h); };
  // Points nobody has moved lie the way their signals say.
  for (const approach of network.splits()) world.setPoints(net.edges[approach.edge][approach.dir === 1 ? 'b' : 'a'], network.exits(approach)[network.prefer(approach)].edge);
  await breathe();
  const fleet = new Fleet(network, timetable, undefined, undefined, await calmly(narrowsSoon(network))), trams = new Trams();
  trams.onBell = (away) => sound.bell(false, 0.8 / (1 + away / 12)); // a driver says hello
  const drawn = (kind: TramKind) => new Vehicle({ pose: (s) => service.path.ride(s) }, kind);
  await breathe();
  // A phone begins with the one that is chosen, as each type takes much memory.
  const wears = lean && menu.wears, first = wears ? drawnAs(wears.tram, wears.cars) : KINDS.sl18;
  await modelSoon(first); let vehicle = drawn(first); if (first !== KINDS.sl18) stops.use(first.plan);
  await breathe();
  const fallout = precipitation(), shelter = new Shelter();
  for (const o of [stops, depots, landmarks, trams]) idle(o.group);
  scene.add(world.group, stops.group, depots.group, landmarks.group, square.group, areas.group, pointSignals.group, lineSignals.group, traffic.group, trams.group, vehicle.group, fallout.points);
  // Their pictures are on the graphics card only while one is near enough. The menu does not show the town, but knows where the drive will begin.
  const thins = lean && new Thins(renderer, scene, camera, [world.group, depots.group, landmarks.group, square.group, areas.group]);
  ahead.places = [stops.group, depots.group, landmarks.group, square.group, areas.group]; ahead.eye = () => areas.at; ahead.blind = () => home;
  { const { x, z } = outset(); areas.at = new THREE.Vector3(x, 0, z); }
  const halls = new Halls(net), switches = new Switches(net), caller = new Caller(net, (m) => sound.call(m));
  await breathe();
  const sound = new Sound(), hud = new Hud(net);
  /** The lever and the buttons for the thumbs, where a finger is what one points with. */
  const pad = new Pad($('#hud'), {
    press: (key) => { handTo(key); act(key); }, points: (option) => hud.onPoints(option),
    lever: (to) => { if (to > -6 && !paused) service.tram.emergency = false; pull(to); }, // the red button comes up again with it
    bell: (on) => { if (on) { handTo('KeyB', true); down.add('KeyB'); act('KeyB'); } else if (down.delete('KeyB')) { letUp('KeyB'); sound.pling(false); } },
  });
  pad.points($('#points'));
  hud.map.others = () => fleet.runners.map(({ trip, service: s }) => {
    const { tram, path } = s, p: number[] = [];
    for (let k = 0; k < 4; k++) {
      const at = path.pose(tram.s - (k * Math.floor(tram.type.length - 1)) / 3);
      p.push(at.x, at.z);
    }
    return { color: color(trip.line), p };
  });
  await breathe();
  const fixed = [...depots.solids, ...landmarks.solids, ...square.solids, ...areas.solids];
  stage.mend = allBack;
  for (const o of fixed) keep((o as THREE.Mesh).geometry); // the walls that cameras and vehicles meet are always there
  /** The fagleder's van, made when first driven, and the tram it looks after. `driving` while the van is what moves. */
  let van: Fagleder | undefined, company: Company | undefined, driving = false;
  /** Whoever is at the controls, while out on foot. `driving` stays as it was: it tells which vehicle waits for them. */
  let walker: Walker | undefined, struckAt = -Infinity;
  /** Our tram's inside, for walking about in. */
  let saloon = new Aboard(vehicle.kind.plan);
  const inTram = () => !!walker && !driving && saloon.inside;
  /** On the way out of the seat, or into it. Whoever plays is on foot already, or still, and stands where it ends or began: so it can be left out at any time. */
  let passage: { course: Passage; t: number; rear: boolean; then?: () => void } | undefined;
  /** The door to the cab waits for whoever stands in its way to step back. */
  let gateWaits = false;
  /** When each tram moved last, by its own clock. */
  const moved = new WeakMap<Service, number>();
  /** Walls and ground for the van and for walking, made when first needed. */
  let around: Around | undefined, laid: Around | undefined, laying: Pieces<Around> | undefined;
  /** Another tram that stops for the player on foot, whom its driver lets on, and who may take it over. */
  const lift: Lift = new Lift({ fleet, trams, out: () => ({ service, vehicle, saloon, worn, driving, company }), put });
  fleet.streets = (x, z) => world.streets(x, z);
  areas.terminal.others = () => [...traffic.drivers.movers, ...traffic.drivers.parked.filter((p) => p.keep), ...(van ? [van] : []), ...lot.slots.flatMap((l) => (l.car ? [l.car] : [])), ...(walker ? [walker] : []), ...ours().body]; // whom the buses wait for
  const surroundings = (): Around => (around ??= laid ?? atOnce(laying ??= lay()));
  /** Made ready a little in every picture of the drive, in case somebody is thrown or gets out. */
  const layOn = (most: number): void => { for (const from = performance.now(); !laid && performance.now() - from < most;) { const { done, value } = (laying ??= lay()).next(); if (done) laid = value; } };
  function lay(): Pieces<Around> {
    const parked: THREE.Matrix4[] = [];
    for (const site of depots.group.children) { const m = site.children.find((o) => o.name === 'parked') as THREE.InstancedMesh | undefined; for (let i = 0; m && i < m.count; i++) { const at = new THREE.Matrix4(); m.getMatrixAt(i, at); parked.push(at); } }
    return Around.soon(net, world, stops.platforms, fixed, parked);
  }
  await breathe();
  const visit = new Visit(areas.dipper, {
    notice: (n) => hud.notice(n),
    say: (line, meaning) => { void sound.say(lineFile(line)); hud.notice({ text: `“${meaning}”`, tone: 'info', must: true }); },
    sound: (what) => sound[what](),
  });
  await calmly(fleshSoon()); await calmly(meSoon()); await breathe();
  const hands = new Hands({
    notice: (n) => hud.notice(n), sound: (what) => sound[what](), fire: () => fire(), launch: (muzzle, vent) => launch(muzzle, vent),
    changed: (id) => hud.holds(id && thing(id)),
    greet: (kind) => { const seen = trams.greet(kind, seat(new THREE.Vector3())); if (kind === 'wave' && walker && !inTram() && !ridden() && !wheeled()) lift.wave(seen, walker); }, named: (name) => hud.picked(name),
    town: () => {
      if (!walker) return outside();
      const { ground } = surroundings(), feet = walker;
      return { feet, height: (x, z, y) => footing?.height(x, z, y) ?? world.height(x, z), clear: (ax, az, bx, bz, y) => ground.walls.clear(ax, az, bx, bz, y), car: (from, dir, far) => traffic.drivers.meets(from, dir, far).far, trams: [ours(), ...othersNear(feet)], roof: inTram() ? saloon : undefined };
    },
    soak: (at) => traffic.drivers.soak(at),
  });
  /** What whoever is on foot stands on. */
  let footing: Footing | undefined;
  const footed = () => new Footing(surroundings().ground, stops.platforms, [areas.dipper.floor, oslos, stairFloor]);
  /** The player's own eyes, wherever the camera is. */
  function seat(to: THREE.Vector3): THREE.Vector3 {
    if (walker && passage) return to.copy(camera.position);
    if (walker) return to.set(walker.x, walker.y + (wheeled() ? 1.4 : WALK.eye), walker.z);
    if (driving) return to.set(van!.x, van!.y + 1.5, van!.z);
    vehicle.cab.updateMatrixWorld(true);
    return vehicle.cab.localToWorld(to.set(0, 2.2, 0));
  }
  /** What water meets that comes out of the driver's window: anything but one's own vehicle. */
  function outside(): ReturnType<ConstructorParameters<typeof Hands>[0]['town']> {
    const around = surroundings(), { ground } = around, at = driving ? van!.car : service.path.pose(service.tram.s), feet = { x: at.x, y: at.y, z: at.z };
    if (!driving && !service.loose) around.gather(at, 1 / 60); // nobody else needs the walls while the tram is on its rails
    const floor = footing ??= footed();
    return { feet, height: (x, z, y) => floor.height(x, z, y) ?? world.height(x, z), clear: (ax, az, bx, bz, y) => ground.walls.clear(ax, az, bx, bz, y), car: (from, dir, far) => traffic.drivers.meets(from, dir, far).far, trams: driving ? [ours(), ...othersNear(feet)] : othersNear(feet) };
  }
  /** Bicycles and scooters in the street, for whoever is on foot. Walls come from `surroundings`, so this is made with them. */
  let rides: Rider | undefined;
  const rideView = new RideView(), /** What is ridden right now. */ ridden = () => (walker ? rides?.ride : undefined);
  function saddle(): Rider {
    if (rides) return rides;
    const { ground } = surroundings(), rails = new Rails(net);
    traffic.drivers.walls = ground.walls;
    return rides = new Rider({ ground, walls: ground.walls, rails, drivers: traffic.drivers, people: peopleNear, room: (x, z) => areas.dipper.floor(x, z) !== undefined, rough: (x, z) => ({ cobble: 1, gravel: 0.5 } as Record<string, number>)[ZONES.find((o) => covers(o, x, z))?.kind ?? ''] ?? 0 }, {
      notice: (text, tone) => hud.notice({ text, tone }), bump: (v) => sound.impact({ what: 'bike', how: 'land', hard: v * 0.5, level: 0.8 }), kerb: (h) => sound.thump(h), rail: (how) => sound.rail(how),
      crash: (v) => { sound.impact({ what: 'bike', how: 'hit', hard: v, level: 1, rider: true }); blow.hit(Math.min(1, v / 9)); hud.ride(); },
      changed: (on, down) => {
        point(); cam = CAMERAS[cam] === 'free' || down ? cam : 1; hud.ride(on ? rides!.thing!.kind : undefined);
        if (!on || taught === rides!.thing!.kind) return;
        taught = rides!.thing!.kind;
        hud.notice({ text: matchMedia('(pointer: coarse)').matches ? say('The arrows steer. Get off wherever you like, and it stays where you leave it') : say('W to {}, A and D to steer, S to brake, Space in a turn to slide, Shift for speed, B for the bell, E to get off', say(taught === 'bike' ? 'pedal' : 'go')), tone: 'info' });
        if (visit.sale.hand.length || visit.sale.bought.length || visit.flowers.at === 'hand') hud.notice({ text: say('What you carry comes along in your bag'), tone: 'info' });
      },
    });
  }
  /** What the player got from the menu (src/car/garage.ts). While they drive a car of these they are still out on foot, as on a bicycle: whatever they left waits as it stood. */
  const yard = new Yard({
    net, city: world, around: surroundings, drivers: traffic.drivers, rails: (x, z) => tracks.away(x, z), people: peopleNear, shut: (x, z) => areas.dipper.floor(x, z) !== undefined, screen: hud.map.canvas, scene,
    trams: (at) => [ours(), ...othersNear(at)], cars: () => [...parkedVan(), ...lot.moving], notice: (text, tone) => hud.notice({ text, tone }), bump: (car, speed) => bumped(car, speed),
  });
  const lot = new Garage({ drivers: traffic.drivers, place: yard.place, car: yard.car, back: yard.back, riding: () => rides?.thing, sees: (x, y, z) => onlookers.sees(x, y, z) }), wheeled = () => (walker ? lot.on : undefined);
  traffic.owner = (o) => yard.owner(lot, o);
  /** One more of those: beside whoever is out, and outside for whoever sits in a tram. */
  function fetchOne(id: string): void {
    const make = makeOf(id), at = make && running ? lot.spawn(make, here()) : undefined; if (!make || !running) return; saddle();
    if (!at) hud.notice({ text: say('There is no room for it here'), tone: 'bad' });
    else if (!walker || inTram()) hud.notice({ text: say('It stands outside, {} m away', Math.max(5, Math.round(at.away / 5) * 5)), tone: 'info', must: true });
  }
  /** What is on that list is got ready while the player looks at it, a little at a time, so that nothing stops when it comes. */
  async function browse(): Promise<void> {
    while (!around && !laid && rests.open) { layOn(8); await breathe(); }
    while (rests.open && !surroundings().gather(here(), 1 / 60, CLOSE, 8)) await breathe();
    for (const make of LOT) { if (!rests.open) return; yard.ready(make); await breathe(); }
  }
  function enter({ slot }: NonNullable<ReturnType<Garage['near']>>): void {
    letGo(); point(); hands.settle(); sound.doors(); const car = lot.enter(slot);
    cam = CAMERAS[cam] === 'free' ? cam : 1; look = { yaw: 0, pitch: 0 }; trail.yaw = car.car.yaw; hud.wheels(true, slot.make.id === 'fagleder'); bring(car);
  }
  /** The player goes along with the car. */
  function bring(car: Motor): void { if (walker) { walker.x = car.x; walker.y = car.y; walker.z = car.z; walker.yaw = car.car.yaw; } }
  function getOut(): void {
    if (!walker) return; if (!lot.leave(walker)) return hud.notice({ text: say('No room to get out here'), tone: 'bad' });
    letGo(); point(); hands.settle(); sound.doors(); cam = 1; look = { yaw: 0, pitch: 0 }; hud.wheels(false); hud.walk(true, !driving);
  }
  /** A car of those that stands within reach. */
  function carNear(): (Offer & { away: number }) | undefined {
    const near = !walker || walker.climbing || visit.inside || inTram() ? undefined : lot.near(walker); if (!near) return undefined;
    return { key: 'car', label: say('Get in the {}', say(near.slot.make.short)), away: near.away, use: () => enter(near) };
  }
  let taught: string | undefined;
  function ring(): void { sound.ring(); rides?.bell(); }
  $('#hud').append(hands.wheel.el);
  const myself = new Afoot(), myArm = arm();
  /** And as the cameras outside see them. */
  const figure = new Whole(myself);
  scene.add(visit.hands, hands.group, rideView.group, myself.group, figure.group);
  const { dipper } = areas, shots = new Shots(scene, traffic, () => [visit.hands, hands.group, myself.group, figure.group, rideView.group, fallout.points, dipper.clerk.group, dipper.boss.group]);
  /** Holes in houses, from shots and from trams off their rails. */
  const damage = new Damage([world.group, areas.group, landmarks.group, square.group, depots.group], (x, z) => world.height(x, z), (x, z) => world.homes.has(x, z));
  scene.add(damage.group); shots.onMet = (met, dir) => {
    damage.shot(met);
    for (const h of met) if (h.stuff === 'glass' && !h.last) { if (Vehicle.of(h.on)?.crack(h, met)) shots.marks.drop(h); } else if (h.stuff === 'metal') { const bent = Vehicle.of(h.on)?.shotAt(h.on, h.at, dir); if (bent) shots.marks.press(bent.section, bent.dent); }
  };
  /** A pane of a tram falls out in small cubes, most of them outwards. Those that go in vanish on the floor, as others lie there. */
  Vehicle.onGlass = ({ at, out, wide, high, floor: inside, along }) => {
    const level = 1 / (1 + at.distanceTo(camera.position) / 25), many = 26 + 34 * Math.min(1, wide * high * 1.6), cubes = { at, many, big: 0, go: 1.5, wide: wide * 0.95, high: high * 0.95, tint: new THREE.Color(), cubes: true, drift: along };
    damage.bits.burst({ ...cubes, out }, camera.position); damage.bits.burst({ ...cubes, out: out.clone().negate(), many: many * 0.6, go: 1, gone: inside }, camera.position);
    sound.impact({ what: 'glass', how: 'hit', hard: 5 + 5 * Math.min(1, wide * high * 2), level }, shutIn());
  };
  /** The replay in Storgata, made the first time a tram goes into that shop, and shown once in a drive. `due` counts down to it, and `undo` puts everything back while it is on. */
  let show: Show | undefined, due = Infinity, filmedOnce = false, undo: (() => void) | undefined;
  const caption = new Caption(() => filmed());
  /** Our own tram has gone through a wall there. */
  function shopHit(at: { x: number; z: number }): void { if (!filmedOnce && atShop(at.x, at.z)) { filmedOnce = true; due = 1.6; } }
  /** Before every picture: the replay begins once the first pieces have fallen. It is made only then, at the cut. */
  function awaited(dt: number): void {
    if (due === Infinity || undo || (due -= dt) > 0) return; due = Infinity; const { x, z } = service.path.pose(service.tram.s), l = loose()?.pose(0), rails = approach(net); if (!rails || arrival || passage || Math.hypot((l?.x ?? x) - CORNER.x, (l?.z ?? z) - CORNER.z) > 150) return;
    if (!show) { show = new Show(rails, (track) => new Vehicle(track, KINDS.sl18), [world.group, areas.group, landmarks.group, square.group, depots.group], (x, z) => world.height(x, z)); show.damage.onBreak = damage.onBreak; scene.add(show.group); }
    // Nobody is about, and what the player has done to the town and to the tram is out of sight.
    const people = wardrobe().material, gone: THREE.Object3D[] = [], mine = [traffic.group, trams.group, vehicle.group, rockets.group, knock.group, shots.marks.mesh, visit.hands, hands.group, rideView.group, myself.group, figure.group, ...(van ? [van.model.group] : []), ...lot.slots.flatMap((s) => (s.car ? [s.car.model.group] : []))];
    for (const o of mine) if (o.visible) gone.push(o); for (const o of [stops.group, areas.group]) o.traverse((m) => { if ((m as THREE.Mesh).material === people && m.visible) gone.push(m); });
    for (const o of gone) o.visible = false; const whole = damage.aside();
    undo = () => { show!.end(); whole(); for (const o of gone) o.visible = true; };
    sound.hush(); jolt = 0; blow.stop(); show.begin(!watched()); caption.show(true);
  }
  /** One picture of it. */
  function film(dt: number): void {
    const s = show!; if (!s.step(dt)) { filmed(); return draw(dt); } s.film(camera); s.damage.light = damage.light; s.damage.update(camera.position, dt * s.pace);
    const at = s.pose(8), away = Math.hypot(at.x - camera.position.x, at.z - camera.position.z);
    sound.passes([], true); sound.rocket(Infinity); sound.update(s.tram, 0, weather === 'rain', false, !s.railed, 0, false, { ear: { place: 'out', away, side: 0 }, town: 1, snow: weather === 'snow' });
    world.update(camera.position, dt); areas.update(camera.position); fallout.update(camera.position, dt); sky.update(camera.position, at, dt, 0, 0); renderer.render(scene, camera);
  }
  /** It is over, or has been skipped: the game goes on where it was. */
  function filmed(): void { if (!undo) return; undo(); undo = undefined; caption.show(false); jolt = 0; }
  const floor = (damage.under = new Beneath((x, z, y) => (around ? around.ground.height(x, z, y) : street(world, x, z)))), walking = { walker: { r: 0.4 }, front: { r: 1.1 }, back: { r: 1.1 } };
  /** Trees, poles, fences and what stands at stops, which a fast tram knocks over. */
  const knock = new Knock({ finder: new Finder([areas.group, square.group, landmarks.group, depots.group], (x, z, y) => floor.ground(x, z, y)), squares: function* (x, z, r) { yield* world.squares(x, z, r); yield* stops.squares(x, z, r); }, square: (key) => world.square(key) ?? stops.square(key), dim: (t, off) => lights.dim(t.x, t.z, 1.2 + Math.hypot(t.ex, t.ez), off), signal: (x, z, off) => world.douse(x, z, off), posts: { near: function* (x, z, r) { for (const p of lights.posts(x, z, r)) yield { ...p, shape: fallen(p.high), turn: Math.atan2(-p.dz, p.dx) }; }, out: (x, z, off) => lights.out(x, z, off), material: world.stuff } }, (x, z, y) => floor.ground(x, z, y), damage.bits);
  scene.add(knock.group); knock.walls = () => around?.ground.walls;
  knock.shapes = (m) => damage.shapes(m);
  knock.onKnock = (t, at, hard, lands) => {
    const level = 1 / (1 + at.distanceTo(camera.position) / 30), k = Math.min(1, t.weight.kg / 600); sound.impact({ what: t.weight.sound ?? (t.weight.metal ? 'pole' : 'wood'), how: lands ? 'land' : 'hit', hard, level: level * (0.45 + 0.55 * k), big: t.weight.kg > 300, glass: t.what === What.shelter && !lands }, shutIn());
    if (!lands && t.weight.solid) jolt = Math.max(jolt, 0.12 + 0.3 * k);
  };
  /** Whatever may knock the pieces of a wall aside, or have them on its roof. */
  const strewn = (dt: number): void => {
    if (!damage.bits.count) return; const eye = camera.position, by: Parameters<Beneath['look']>[2][number][] = [];
    if (walker && !inTram()) by.push({ key: walking.walker, x: walker.x, y: walker.y, z: walker.z, r: 0.4 });
    const car = lot.on ?? van; if (car) for (const [key, k] of [[walking.front, 1], [walking.back, -1]] as const) { const f = car.hull.at.at(-1)! * k; by.push({ key, x: car.x + car.dx * f, y: car.y, z: car.z + car.dz * f, r: key.r }); }
    floor.look(eye, driving ? othersNear(eye) : [ours(), ...othersNear(eye)], by, dt);
  };
  // Damage also reports walls broken by cars and rockets.
  let tramBreaking = false;
  damage.onBreak = (at, _out, hard, glass) => {
    const level = 1 / (1 + at.distanceTo(camera.position) / 30);
    sound.impact({ what: 'wall', how: 'hit', hard: 14 * hard, level, glass }, shutIn()); if (hard > 0.4) { if (!tramBreaking) sound.crash(0.6 * level); jolt = Math.max(jolt, 0.5 * hard); }
  };
  /** Rockets from the bazooka. In the shop and in the passages below the streets nothing breaks. */
  const indoors = () => visit.inside || !!passage, rockets: Rockets = new Rockets({
    scene, height: (x, z) => (indoors() ? undefined : world.height(x, z)), rails: (x, z) => tracks.away(x, z),
    look: (from, dir, far, leaves) => shots.look(from, dir, far, [traffic.group, trams.group, vehicle.group, rockets.group, ...(van ? [van.model.group] : []), ...lot.slots.flatMap((s) => (s.car ? [s.car.model.group] : []))], leaves),
    hulls: (at, far) => { const { body } = ours(), near = (p: { x: number; z: number }) => Math.hypot(p.x - at.x, p.z - at.z) < far; return [...(body.some(near) ? [{ group: vehicle.group, body }] : []), ...trams.near(at.x, at.z, far), ...[driving ? van : undefined, lot.on].flatMap((car) => (car && near(car) ? [{ group: car.model.group, body: [car] }] : []))]; },
    ground: (x, y, z) => { const h = indoors() ? undefined : world.height(x, z); return h === undefined ? undefined : support(x, y, z, h); },
    shatter: (hull, at, r, most) => Vehicle.of(hull)?.shatter(at, r, most) ?? 0,
    strike: (hull, at, way) => {
      const met = hull.userData.who as Runner | undefined; if (met && fleet.struck(met)) { const hit = { x: at.x, y: at.y - 1.5, z: at.z, vx: way.x * 6, vz: way.z * 6 }; fleet.remove(met); traffic.disaster(trams.blowUp(met, hit), hit); return true; }
      Vehicle.of(hull)?.blasted(at, way); return false;
    },
    bang: (at, hard) => {
      const far = at.distanceTo(camera.position); sound.bang(far, hard, shutIn()); jolt = Math.max(jolt, (1.1 * hard) / (1 + (far / 14) ** 2)); if (far < 12) blow.hit(0.7 * hard * (1 - far / 12));
      if (!driving && !loose() && !walker) surroundings().gather(at, 1 / 60, CLOSE, 3);
      if (!indoors() && folk.blast(at.x, at.y, at.z, BANG.throws, 13)) sound.shout(1 / (1 + far / 12)); scare(at.x, at.y, at.z, BANG.fright);
    },
    fell: (at, r) => { knock.blast(at, r, 10); },
  }, traffic, damage, shots.marks);
  scene.add(rockets.group);
  /** People whom something drives into, or who come off their bicycles, fly: world/flung.ts. */
  const folk = shots.fallen, DOWN = new THREE.Vector3(0, -1, 0), top = new THREE.Vector3(), looks = new Float32Array(LOOK);
  folk.town = () => ({
    ground: (x, z, y) => surroundings().ground.height(x, z, y), walls: surroundings().ground.walls,
    below: (x, y, z, most) => { const hit = shots.look(top.set(x, y, z), DOWN, most).at(-1); return hit?.last ? hit.at.y : undefined; },
    car: (x, y, z) => { const { far, found } = traffic.drivers.meets(top.set(x, y, z), DOWN, 6); return found && y - far; },
  });
  folk.onHit = (at, speed, child) => {
    const far = Math.hypot(at.x - camera.position.x, at.y - camera.position.y, at.z - camera.position.z); if (!driving && !loose() && !walker) surroundings().gather(at, 1 / 60, CLOSE, 3); // nobody else needs the walls while the tram is on its rails
    sound.shout(1 / (1 + far / 12)); if (!child && far < 14) { blow.hit(Math.min(0.3, speed * 0.018)); jolt = Math.max(jolt, Math.min(0.25, speed * 0.015)); }
  };
  folk.flung.onThud = (at, hard, first) => { const level = 1 / (1 + at.distanceTo(camera.position) / 12); if (level > 0.08) sound.impact({ what: 'person', how: first ? 'hit' : 'land', hard, level }, shutIn()); };
  traffic.drivers.onThrown = (r) => {
    const tall = dress(false, 1 + Math.floor(Math.random() * 1e6), weather, looks, 0), flat = Math.hypot(r.vx, r.vz) || 1, k = Math.min(1, 24 / flat) * 0.7; if (tall < CHILD) return false;
    folk.fling({ looks: looks.slice(), tall, x: r.x, y: r.y - 0.4, z: r.z, yaw: r.yaw, stride: 0 }, top.set(r.vx * k, Math.min(7, 2 + flat * 0.16), r.vz * k), { x: r.x - r.vx, z: r.z - r.vz });
    sound.shout(1 / (1 + Math.hypot(r.x - camera.position.x, r.z - camera.position.z) / 12)); return true;
  };
  /** Seconds until the next of those who jump off may shout. */
  let cries = 0;
  /** Every picture: all that drives close by, and what becomes of those it meets. */
  const run = (dt: number): void => {
    const ride = ridden(), trams = (t: TramView): Hull => ({ body: t.body, dx: t.dx, dz: t.dz, v: t.v, half: 1.33, high: 3.4 }), short = (o: { x: number; y: number; z: number; dx: number; dz: number }, v: number, long: number, half: number, high: number): Hull => ({ body: [long, -long].map((k) => ({ x: o.x + o.dx * k, y: o.y, z: o.z + o.dz * k })), dx: o.dx, dz: o.dz, v, half, high });
    const own = { ...trams(ours()), half: Math.max(1.33, vehicle.kind.plan.half) }; folk.hulls = [own, ...othersNear(camera.position).map(trams)]; if (van) folk.hulls = [...folk.hulls, short(van, driving ? van.vx * van.dx + van.vz * van.dz : 0, HULL.at[2], HULL.r, 1.9)]; for (const { car } of lot.slots) if (car) folk.hulls = [...folk.hulls, short(car, car.car.along, car.hull.at.at(-1)!, car.hull.r, car.car.build.height - 0.1)]; if (ride) folk.hulls = [...folk.hulls, short(ride, ride.v, 0.6, 0.25, 1.7)];
    // Doors opened on the move: out they run (vehicle/riders.ts, world/flung.ts).
    const { riders } = vehicle; riders.child = CHILD; riders.room = folk.flung.room; cries -= dt;
    riders.onBolt = (who) => { folk.jump(who, own); if (cries < 0) { cries = 0.35 + Math.random() * 0.7; sound.shout(1 / (1 + Math.hypot(who.x - camera.position.x, who.z - camera.position.z) / 14)); } };
    const last = folk.flung.list.at(-1), flies = (folk.flung.moving || last?.dazed) && last, armed = hands.held === 'bazooka' || rockets.count > 0;
    if (!driving && !loose() && !walker && (flies || (armed && (around ?? laid)))) surroundings().gather(flies ? flies.p : rockets.ahead ?? ours().body[0], dt, flies || rockets.count ? CLOSE : CLOSE * 2, 3); // with the bazooka in hand it is ready before the bang
    folk.update(dt, onlookers.sees); if (dt && !around && (armed || !world.laying)) layOn(armed ? 6 : 2);
  };
  stops.onLost = (site, counted) => service.lose(site, counted);
  const frustum = new THREE.Frustum(), onto = new THREE.Matrix4(), body = new THREE.Sphere(undefined, 1.8);
  onlookers.sees = (x, y, z) => { if (camera.position.distanceToSquared(body.center.set(x, y + 0.8, z)) > 120 * 120) return false; return frustum.setFromProjectionMatrix(onto.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(body); };
  const MARKS = [{ x: DIPPER.x, z: DIPPER.z, r: 10, color: '#3fd0a4' }]; hud.map.marks = MARKS;

  let weather: Weather = 'clear', running = false, paused = false, auto = false, autoUsed = false, cam = 0;
  let look = { yaw: 0, pitch: 0 }, orbit = { yaw: 0.3, pitch: 0.3, dist: 38 };
  /** Camera behind the van: how far, which way it trails, and when it was last turned by hand. */
  const trail = { dist: 8.5, yaw: 0, turned: -Infinity, /** How high the van is taken to be, and how fast, 0 to 1: both a little late. */ y: 0, haste: 0 };
  /** The trams that have been out, each with its inside. Another type is made the first time somebody chooses it. */
  const garage = new Map<TramKind, { vehicle: Vehicle; saloon: Aboard }>([[first, { vehicle, saloon }]]);
  /** The paint of the one that is out. */
  let worn: Livery = wears ? wears.tram : 'standard';
  function garaged(kind: TramKind): { vehicle: Vehicle; saloon: Aboard } {
    let out = garage.get(kind);
    if (!out) { const made = drawn(kind); garage.set(kind, out = { vehicle: made, saloon: new Aboard(kind.plan) }); made.group.visible = false; scene.add(made.group); }
    return out;
  }
  /** Takes out the tram that was chosen. */
  function takeOut(tram: Livery, cars: Cars = 3): void {
    const kind = drawnAs(tram, cars); worn = tram;
    if (kind !== vehicle.kind) {
      const out = garaged(kind);
      vehicle.group.visible = false; vehicle.mend();
      ({ vehicle, saloon } = out);
      vehicle.group.visible = true;
      stops.use(vehicle.kind.plan);
    }
    vehicle.setLivery(tram); horned();
    // With an older tram it is as it was while the SL18 was coming: every other tram is one of the old ones, each type on its own lines.
    // The metro train is a guest here, and the trams round it are today's.
    // On a phone they are all like it, as each type takes much memory.
    const old = kind.kind === 'sl79' || kind.kind === 'sl95', trams = !old ? () => KINDS.sl18.drive : lean ? () => KINDS[kind.kind].drive : oldTimes;
    fleet.drive = (trip) => (metroIds.has(trip.line) ? metroDrive(net, trip.line) : trams(trip)); // the metro's own trains are always MX3000s, of six cars or three as Ruter runs the line
  }
  /** A train with a horn has no bell: its button says so. */
  function horned(): void { for (const b of document.querySelectorAll<HTMLElement>('#buttons [data-key="KeyB"]')) b.firstChild!.textContent = (voiceOf(vehicle.kind.drive).horn ? say('Horn') : say('Bell')) + ' '; }
  document.addEventListener('languagechange', horned);
  /** Another tram is out, exactly as it stands: the one the player has got on, or their own again (car/lift.ts). */
  function put(to: Out): void {
    const was = vehicle, spare = garage.get(to.vehicle.kind)?.vehicle;
    service.hush();
    if (spare && spare !== was && spare !== to.vehicle) spare.group.removeFromParent();
    if (garage.get(was.kind)?.vehicle === was) garage.delete(was.kind);
    ({ service, vehicle, saloon, worn, driving, company } = to); garage.set(vehicle.kind, { vehicle, saloon });
    vehicle.track = { pose: (s) => service.path.ride(s) }; vehicle.group.visible = true; scene.add(vehicle.group);
    stops.use(vehicle.kind.plan); horned(); auto = false; side = vehicle.doorSide < 0 ? -1 : 1; postAt = -Infinity; comesRound = 0;
    if (walker) walker.tram = driving ? undefined : saloon;
    if (driving) return tend();
    attend(0); caller.begin(service);
    stops.overshoot = service.tram.doorsOpen && service.current && Math.abs(service.toStop) <= STOP_MARGIN ? service.shiftAt(service.current.site) - service.toStop : 0;
  }
  /** The player sits down where another driver sat: the tram is theirs. */
  function takeCharge(): void {
    const to = lift.take(); trip = service.mode; autoUsed = false; stops.overshoot = service.tram.doorsOpen ? stops.overshoot : 0;
    if (service.mode.kind === 'line' && to) vehicle.setDestination(service.mode.line, to);
    hud.begin(service);
  }
  /** The types that may come by, made while the streets come: else a picture in the drive would wait for the first of each. */
  const others = () => Promise.all(lean ? [modelSoon(vehicle.kind)] : [KINDS.sl18, KINDS.mx3000, MX6_KIND, ...(vehicle.kind.kind === 'sl79' || vehicle.kind.kind === 'sl95' ? [KINDS.sl95, KINDS.sl79] : [])].map((kind) => modelSoon(kind)));
  const post = new THREE.Vector3(); let postAt = -Infinity, /** 1 when the outside camera is to go round to the other end of the tram, and 0 once it is there. */ comesRound = 0;
  /** Free camera: where it looks, and the keys held down. */
  const fly = new THREE.Euler(0, 0, 0, 'YXZ'), held = new Set<string>(), wings = new Wings();

  function lamps(): void { LIT.value = weather === 'clear' && !dark.value ? 0.25 : 1.3; }
  function setWeather(w: Weather): void {
    weather = fleet.weather = w;
    if (rides?.ride) rides.ride.weather = w; yard.setWeather(w, lot);
    sky.setWeather(w); lamps();
    for (const part of [world, stops, depots, landmarks, square, areas, fallout]) part.setWeather(w);
    farOut();
  }
  /** The sky and the camera's far plane, as far out as the draw distance and the weather's fog let the town be loaded. */
  function farOut(): void { const d = distances(reachNow(), weather); sky.setReach(d.scale, d.dome); camera.far = d.far; camera.updateProjectionMatrix(); }

  /** The doors of a tram that is driven or only looked after. */
  function doors(open: boolean): void {
    if (!open) return;
    vehicle.doorSide = platform() ?? (service.tram.backing ? -side : side);
    stops.overshoot = service.atStop ? service.shiftAt(service.current!.site) - service.toStop : 0; // passengers walk to where the doors really are
  }
  /** The side of the platform the tram stands at, if any. After the doors have closed there, the next stop is somewhere else. */
  function platform(): 1 | -1 | undefined {
    if (service.loose) return undefined;
    if (service.atStop) return service.current!.site.side;
    const off = (a: { s: number }) => Math.abs(a.s - service.tram.s);
    return service.path.stops.filter((a) => off(a) <= STOP_MARGIN).sort((a, b) => off(a) - off(b))[0]?.site.side;
  }
  /** The same as whoever drives sees it: from the other cab, while it still rolls away behind them, the other way round. */
  function platformSide(): 1 | -1 | undefined { const s = platform(); return s && service.tram.backing ? (s > 0 ? -1 : 1) : s; }
  /** And as seen from the end the player is at in the saloon, whoever drives from where. */
  function sideHere(): 1 | -1 | undefined { const s = platformSide(); return s && vehicle.about ? (s > 0 ? -1 : 1) : s; }
  /** Where the doors open away from a platform: 1 right, -1 left. */
  let side: 1 | -1 = 1;
  /** It rolled with its doors open in the last frame. */
  let rolled = false;

  /** True from when the menu opens until a drive has loaded. The menu hides everything, so nothing is drawn or driven. */
  let home = true, loading = false;
  /** What the menu stands at, and the line or the roam being driven, to do it again. */
  let choice: Mode | CarShift | undefined, trip: Mode | undefined;
  /** While the tram comes in to the stop where a line begins, and the time of the fleet to go back to when it stands there. */
  let arrival: Arrival | undefined, leftAt = 0;
  function goHome(): void {
    running = driving = paused = false; arrival = undefined;
    rests.hide(); letGo(); board(); lot.clear(); hands.drop(); point();
    home = true; reached('back in the menu');
    canvas.style.visibility = 'hidden'; // or the last picture could show through
    hud.show(false);
    menu.show();
    if (lean) { hidden = false; resize(); }
  }
  /** The platform by which a van shift begins, where its tram or train stands. */
  const meetAt = ({ from, site }: Pick<CarShift, 'from' | 'site'>) => meeting(net, (line) => fleet.runs(line), places.find((b) => b.id === from) ?? places[0], net.stops.find((s) => s.id === site));
  /** Where a drive starts: at a platform, or in a depot or at a base. */
  function where(mode: Mode | CarShift): Spot {
    const dir = mode.kind === 'line' ? net.lines.find((l) => l.id === mode.line)!.dirs[mode.dir] : undefined;
    const site = mode.kind === 'line' ? net.stops[dir!.stops[startOf(mode, dir!.stops.length)]] : mode.kind === 'car' ? meetAt(mode) : net.stops.find((s) => s.id === mode.site);
    if (site) return spotOf(network, site);
    if (mode.kind === 'car') { const { x, z } = places.find((b) => b.id === mode.from) ?? places[0]; return { x, z, dx: 0, dz: -1 }; }
    return spotOf(network, (net.depots.find((d) => mode.kind === 'free' && d.id === mode.depot) ?? net.depots[0]).start);
  }
  /** While the menu is open, the streets and the special places where one will start are put up, so that there is less to wait for after the click. */
  function prepare(): void {
    if (!home || loading || !choice) return;
    void scout.go(where(choice));
  }
  /** Compile the shaders already in the scene, and put up the special places, while the workers build the streets. reveal() also waits for what arrives later. */
  async function loadStart({ x, y = 0, z }: Spot, told: Told): Promise<void> {
    const at = new THREE.Vector3(x, y, z); let there = false;
    if (lean) { // one after the other: what each leaves behind is cleared away before the next begins, and the most that is held at a time is less
      await others(); await world.ready(x, z, part(told, 0, 0.5), world.enough); await built(unseen, 2000, at); await ahead.ready(part(told, 0.5, 0.6)); await packed(); return reached('streets there');
    }
    const near = async (): Promise<void> => { while (!there) { await built(unseen, 1000, at); if (!there) await new Promise((done) => setTimeout(done, 30)); } };
    await Promise.all([world.ready(x, z, part(told, 0, 0.6), world.enough).finally(() => { there = true; }), ahead.ready(), near(), others()]); reached('streets there');
  }
  /** Out from behind the menu, once the first picture is there and nothing is missing from it. `comes`: with the tram on its way in to the stop. */
  async function reveal(told: Told, comes = false): Promise<void> {
    draw(1 / 60); await complete(part(told, 0, comes ? 0.6 : 0.8));
    home = false; running = true;
    onwards(1 / 60); draw(1 / 60);
    await ahead.ready(part(told, comes ? 0.6 : 0.8, comes ? 0.8 : 1)); draw(1 / 60); // the cab is only fitted out once somebody drives
    if (comes) { running = false; comeIn(); draw(1 / 60); await complete(part(told, 0.8, 1)); running = true; draw(1 / 60); } // the town as seen from out there; the tram waits for it
    for (const o of [...samples(), damage.sample()]) void compiled(renderer, o, camera, scene).then(() => o.geometry.dispose()); // or the first shot would be felt
    shots.look(camera.position, camera.getWorldDirection(new THREE.Vector3())); // and what it looks through is sorted by then
    canvas.style.visibility = '';
    menu.hide(); showroom.rest(); reached('driving');
  }

  /** The tram goes back up the line, to be seen from outside as it comes in to its stop. */
  function comeIn(): void {
    leftAt = fleet.clock;
    arrival = new Arrival(service, vehicle.kind.plan.oneWay); cam = CAMERAS.indexOf('orbit'); hud.arriving(true);
    fleet.makeRoom(service);
    for (let i = 0; i < 10; i++) fleet.step(0.1, service, watch(service.path.pose(service.tram.s))); // whoever had to go is back, behind it, before anybody looks
  }
  /** One frame of that. When it stands, the player is in the cab, and the trip begins. */
  function rollIn(dt: number): void {
    arrival!.step(dt);
    fleet.step(dt, service, watch(service.path.pose(service.tram.s)));
    if (arrival!.done) begun();
  }
  function begun(): void {
    arrival = undefined; fleet.clock = leftAt;
    hud.arriving(false); letGo(); view(0);
  }
  /** Any key, click or tap while it comes in, and the player is in the cab at once. */
  function skipIn(): boolean {
    if (!arrival || !running || paused) return false;
    arrival.skip(); begun(); return true;
  }

  /** The tram that is out has become another: what it does is heard and seen, and its signs say where it goes. */
  function attend(dt = 3): void {
    const { mode } = service;
    vehicle.update(service.tram, service.limit, false, dt); // whatever its doors did last
    service.onNotice = (n) => { if (!lift.on) hud.notice(n); }; // it is not the player's fault
    void sound.ready(vehicle.kind.drive);
    service.onDoors = (open) => { sound.doors(open); doors(open); caller.doors(service, open); };
    service.onPoints = () => sound.points();
    service.onStopRequest = () => sound.request();
    service.onLeftLine = () => vehicle.setDestination('', 'Ikke i trafikk');
    // It has come to a stand after its ends were changed on the move. The cameras outside stay where they are: that beside the line for as long as it would have, and that behind the tram goes round it by and by.
    service.onTurned = (at) => { if (service.tram.doorsOpen || service.tram.doors > 0) vehicle.doorSide = -vehicle.doorSide; /* the same side of the tram */ vehicle.turned = vehicle.rear !== vehicle.about; /* at once, for whoever walks about in it */ postAt = 2 * at - service.tram.type.length - postAt; comesRound = CAMERAS[cam] === 'orbit' ? 1 : 0; caller.begin(service); };
    vehicle.setDestination(mode.kind === 'line' ? mode.line : '', mode.kind === 'line' ? net.lines.find((l) => l.id === mode.line)!.dirs[mode.dir].to : 'Ikke i trafikk');
  }

  /** `comes`: the player first sees the tram come in to the stop, if it is on a line. */
  async function begin(mode: Mode, told: Told = unseen, comes = false): Promise<void> {
    running = driving = false; arrival = undefined;
    boost(false); board(); hands.drop();
    sound.start(); // must happen inside the click that got us here
    if (lean) await calmly(vehicle.cabSoon()); else vehicle.fitOut(); // its shaders are made while the streets come
    await loadStart(where(mode), told);
    trip = mode;
    service = new Service(network, mode, weather, undefined, vehicle.kind.drive);
    lot.clear(); trams.clear(); shots.clear(); damage.clear(); knock.clear(); rockets.clear(); vehicle.mend(); due = Infinity; filmedOnce = false;
    stops.overshoot = jolt = 0; blow.stop();
    attend();
    const line = mode.kind === 'line' ? net.lines.find((l) => l.id === mode.line)!.dirs[mode.dir] : undefined;
    side = 1; auto = autoUsed = paused = false; postAt = -Infinity; cam = 0; look = { yaw: 0, pitch: 0 };
    caller.begin(service); // nobody has to be told where they are
    if (mode.kind === 'line' && vehicle.kind.plan.doors.every((d) => d.side === -service.current!.site.side)) service.embark(); // else the doors are the player's to open
    hud.begin(service);
    const leaves = fleet.begin(inOslo(new Date()), mode.kind === 'line' ? { ...mode, from: startOf(mode, line!.stops.length) } : undefined, service.timetable);
    if (fleet.planned) service.timetable = fleet.planned;
    await reveal(part(told, 0.6, 1), comes && mode.kind === 'line');
    if (leaves !== undefined) hud.notice({ text: say(`You drive the {} departure`, new Date(leaves * 1000).toISOString().slice(11, 16)), tone: 'info' }); // it fades by itself, so not behind the menu
  }

  /** A shift for the fagleder: the van is driven, and a tram drives itself, or a train of the metro's from one of its stations. They begin side by side. */
  async function patrol(from: string, site?: number, told: Told = unseen): Promise<void> {
    running = false; arrival = undefined;
    boost(false); board(); hands.drop();
    const stop = meetAt({ from, site }), to = where({ kind: 'car', from, site });
    vanSoon();
    sound.start();
    await loadStart(to, told);
    lot.clear(); trams.clear(); shots.clear(); damage.clear(); knock.clear(); rockets.clear(); vehicle.mend(); due = Infinity; filmedOnce = false;
    // Over a tunnel it is the street that counts, however deep the train stands.
    intoVan(stop && net.edges[stop.edge].tunnel ? { ...to, y: undefined } : to, stop);
    autoUsed = paused = false;
    fleet.begin(inOslo(new Date()));
    await reveal(part(told, 0.6, 1));
  }
  /** A car has run into something, a wall perhaps. */
  function bumped({ x, y, z, dx, dz, car }: Motor, speed: number): void {
    sound.impact({ what: 'car', how: 'hit', hard: speed, level: 0.9, big: car.build.mass > 2000 }, shutIn());
    const far = car.build.length / 2 - 0.07, way = car.along < 0 ? -far : far, hit = speed > 4 ? surroundings().ground.walls.touch(x + dx * way, z + dz * way, 1.3, y + 0.5, y + 1.5) : undefined;
    if (hit) damage.knock({ x: x + dx * way - hit.nx * (1.3 - hit.depth), y: y + 0.9, z: z + dz * way - hit.nz * (1.3 - hit.depth), nx: hit.nx, nz: hit.nz }, speed);
  }
  function vanSoon(): void {
    if (van) return;
    van = new Fagleder(net, world, surroundings(), hud.map.canvas);
    van.onNotice = (text, tone) => hud.notice({ text, tone });
    van.onBump = (speed) => bumped(van!, speed);
    scene.add(van.model.group);
    ahead.look();
  }
  /** The van stands near a place, to be driven, with a tram to look after: one that waits at `stop`, the one that was `left`, or any that comes by. The city must be loaded there. */
  function intoVan(to: Spot, stop?: StopSite, left?: Service): void {
    stops.overshoot = jolt = 0; blow.stop();
    company = new Company(network, to, weather, Math.random, (line) => fleet.runs(line), vehicle.kind.drive, stop, left);
    tend();
    auto = false; cam = 1; look = { yaw: 0, pitch: 0 };
    van!.setWeather(weather);
    van!.park(to, company.away(to) < vehicle.kind.drive.length ? company.body : undefined);
    van!.beacon = van!.horn = false;
    trail.yaw = van!.car.yaw;
    hud.beginCar();
    driving = true;
  }
  function tend(): void {
    service = company!.service;
    service.onDoors = doors;
    const { line, to } = company!.trip;
    vehicle.setDestination(line, to);
  }
  async function start(mode: Mode | CarShift): Promise<void> {
    if (loading) return;
    reached(`Go: ${mode.kind === 'line' ? `line ${mode.line}` : mode.kind}, ${typeOf(worn)}`);
    loading = true; document.getElementById('failed')?.remove(); scout.stop();
    const from = menu.loaded, told = onward((share) => menu.busy(say('Loading the streets…'), from + (1 - from) * share)); // on from where the wait for the town got
    menu.busy(say('Loading the streets…'), from); // or a second click would start all over again
    try { await (mode.kind === 'car' ? patrol(mode.from, mode.site, told) : begin(mode, told, watched())); } catch (e) { failed(e); } finally { loading = false; menu.busy(); }
  }

  /** The tram while it is off its rails. */
  const loose = (): OffRails | undefined => (service.loose instanceof Loose || service.loose instanceof Train ? service.loose : undefined);
  /** And while it drives back onto them by itself. */
  const homing = (): Homing | undefined => (service.loose instanceof Homing ? service.loose : undefined);
  /** Our tram as everybody else sees it. Off the rails it can back, too. */
  function ours(): TramView { const view = viewOf(service), l = loose() ?? homing(); return l ? { ...view, v: speedOf(l) } : view; }
  /** What it does to whatever is in its way: on the way down it is not only forwards that it goes. */
  const speedOf = (l: OffRails | Homing): number => ('fall' in l && l.fall ? l.fall.fast : l.v);
  /** Off the rails, at whatever speed it has, to be driven like a car. */
  function eject(why = say('You have control')): void {
    const { tram, path } = service, at = path.pose(tram.s), home = homing();
    if (home?.hops) return; // nobody can drive in the air
    if (net.edges[path.locate(tram.s).edge].tunnel) return hud.notice({ text: say('Not in a tunnel: there is nowhere to go'), tone: 'bad' });
    const about = surroundings();
    about.gather(at, 'now');
    // Whatever is held down goes on working.
    const keep = [...down], kick = kicked;
    letGo(); auto = false;
    // From the desk at the back it was going backwards. Off the rails it is driven from the cab, and backs if need be.
    const l = offRails(knock.solid(about.heavy), (back) => path.pose(tram.s - vehicle.behind(back)), home ? home.v : vehicle.turned ? -tram.v : tram.v, weather, vehicle.kind.plan);
    if (home) l.landed();
    tram.rear = false;
    l.onBump = (speed) => { sound.offHit('wall', speed, shutIn()); crunch(l, speed); };
    l.breaks = (wall, speed) => {
      const rail = about.ground.walls.touch(wall.x, wall.z, 0.7, wall.y, wall.y + 1.5, (o: unknown) => o !== RAILS); if (rail) { if (speed < FALL.rail && !tram.boost) return undefined; railing(l, { ...wall, nx: rail.nx, nz: rail.nz }, speed); return Math.max(Math.abs(l.v) * 0.9, 1); }
      const way = l.v < 0 ? -1 : 1, p = l.pose(way > 0 ? 0 : tram.type.length), hard = tram.boost && way > 0 ? Math.abs(l.v) : undefined;
      tramBreaking = true;
      const left = damage.ram(wall, speed, p.dx * way, p.dz * way, about.ground.walls, hard);
      tramBreaking = false;
      if (!left) return undefined;
      sound.offHit('wall', speed, shutIn()); shopHit(wall); crunch(l, speed * 1.4, way > 0 ? 0 : tram.type.length); return Math.max(Math.abs(l.v) * left, hard === undefined ? 0 : HURT.boosted.least); };
    l.onRail = (at, speed) => railing(l, at, speed);
    l.onLand = (b) => touchesDown(b); breaking.length = 0; l.onFall = (f) => { dived = false; f.onBlow = (b) => lands(l, b); };
    service.derail(l);
    for (const k of keep) { down.add(k); if (DRIVE.test(k)) held.add(k); }
    if (kick) boost(true);
    if (CAMERAS[cam] === 'lineside') view(1);
    stops.overshoot = 0;
    if (home) return hud.notice({ text: why, tone: 'info' });
    sound.derail({ fast: l.v, drops: l.drops, floor: floorOf(l, true) }, shutIn());
    hud.notice({ text: l instanceof Train ? say('Off the tracks! You drive the first car and the rest follow. W and S to drive, A and D to steer, Space for the handbrake, J to get back on') : say('Off the tracks! W and S to drive, A and D to steer, Space for the handbrake, J to get back on'), tone: 'info' });
  }
  /** What our tram slides over off its rails, as it sounds. */
  const floorOf = (l: OffRails | Homing, rails = false): Floor => { const { x, z } = l.pose(service.tram.type.length / 2); return underfoot(x, z, world.roads(x, z), townAt(x, z), rails); };
  let sliding: Floor = 'stone', slidAt = 0;
  /** The same, asked anew a few times a second. Nothing while it is in the air or in the water. */
  function slides(): Floor | undefined {
    const l = loose(), h = homing(), now = performance.now(); if (h ? h.hops : !l || l.hopping || l.flying || (l.fall && (!l.fall.touching || l.fall.under > 0.3))) return undefined;
    if (now > slidAt) { slidAt = now + 300; sliding = floorOf(h ?? l!); } return sliding;
  }
  /** The railing of a bridge gives way to it. */
  function railing(l: OffRails, at: { x: number; y: number; z: number; nx: number; nz: number }, speed: number): void {
    const p = l.pose(l.v < 0 ? service.tram.type.length : 0), into = Math.max(0.35, Math.abs(p.dx * at.nx + p.dz * at.nz)); surroundings();
    tramBreaking = true;
    damage.rail(at, speed, Math.min(6, 1.7 / into + 1), around!.ground.walls, (o) => o === RAILS);
    tramBreaking = false;
    sound.offHit('railing', speed, shutIn()); if (breaking.length < 5) breaking.push(() => crunch(l, Math.max(4, speed), l.v < 0 ? service.tram.type.length : 0)); jolt = Math.max(jolt, 0.4);
  }
  /** What has gone over an edge meets the ground or the water (car/fall.ts): dents, glass, dust or spray, noise, and a shock for whoever is on board. */
  let hurtAt = 0;
  /** What a blow breaks, one thing for each picture, so that none of them is slow. */
  const breaking: (() => void)[] = [];
  const FOAM = ['#f2f7f8', '#cfdee2', '#a9c0c8'].map((c) => new THREE.Color(c));
  function lands(l: OffRails, { x, y, z, hard, back, what }: FallBlow): void {
    const at = new THREE.Vector3(x, y, z), up = new THREE.Vector3(0, 1, 0), level = 1 / (1 + at.distanceTo(camera.position) / 45), k = Math.min(1, hard / 16), now = performance.now();
    if (what === 'water') {
      const drops = { at: at.setY(y + 0.2), out: up, wide: 2.6, high: 0.5, tint: FOAM[0], mix: FOAM }; damage.bits.burst({ ...drops, many: 60 + 90 * k, big: 0.13, go: 4 + 8 * k }, camera.position); damage.bits.burst({ ...drops, many: 30 + 40 * k, big: 0.3, go: 2 + 5 * k }, camera.position);
      { const p = l.pose(back); damage.splash(at, p.dx, p.dz, 4, 0.25 + 0.75 * k); } sound.plunge((0.4 + 0.6 * k) * level); jolt = Math.max(jolt, 0.5 * k); if (shutIn()) blow.hit(0.5 * k); return;
    }
    sound.land({ hard, level, floor: floorOf(l) }, shutIn()); sound.impact({ what: 'car', how: 'land', hard, level, big: true, glass: k > 0.4 }, shutIn()); jolt = Math.max(jolt, 0.9 * k * level); if (shutIn()) { blow.hit(k); if (k > 0.3) sound.shout(0.8); }
    if (now - hurtAt < 110 && k < 0.7) return; hurtAt = now;
    const { length, half } = vehicle.kind.plan, wet = around?.ground.water(x, z); if (wet === undefined || y > wet) damage.dust.puff(at, up, 0.25 + 0.6 * k);
    if (hard < 2.5) return; const p = l.pose(back), nose = back < 1.6 ? 1 : back > length - 1.6 ? -1 : 0, side = Math.sign((x - p.x) * -p.dz + (z - p.z) * p.dx) || 1;
    for (let i = 0; i < 1 + 2 * k; i++) if (nose) vehicle.bend(nose > 0 ? 0 : length, (Math.random() * 1.6 - 0.8) * half, 0.5 + Math.random() * 1.4, 0, nose, 0.5 + 0.6 * k, 0.08 + 0.26 * k); else vehicle.bend(Math.max(0.5, Math.min(length - 0.5, back + Math.random() * 3 - 1.5)), side * half, 0.5 + Math.random() * (p.roll && Math.abs(p.roll) > 0.6 ? 2.4 : 0.8), -side, 0, 0.5 + 0.5 * k, 0.05 + 0.17 * k);
    if (breaking.length > 5) return; const at0 = () => (loose() ?? l).pose(back);
    if (nose && k > 0.3) for (let i = 0; i < (k > 0.7 ? 2 : 1); i++) breaking.push(() => cracks(at0(), nose, 1));
    if (k > 0.45) for (let i = 0; i < 2; i++) breaking.push(() => { const q = at0(); vehicle.shatter(new THREE.Vector3(q.x - q.dz * side * half, q.y + 1.6, q.z + q.dx * side * half), 1.6, 1); });
  }
  /** It comes down on its wheels after a jump, one part after the other: a thud and dust by how hard, and a nod. */
  let thud = { at: 0, hard: 0 };
  function touchesDown({ x, y, z, hard }: { x: number; y: number; z: number; hard: number }): void {
    if (hard < 1.5) return; const now = performance.now(), at = new THREE.Vector3(x, y, z), k = Math.min(1, hard / 12), level = 1 / (1 + at.distanceTo(camera.position) / 45); damage.dust.puff(at, new THREE.Vector3(0, 1, 0), 0.12 + 0.45 * k);
    if (now - thud.at < 160 && hard < thud.hard + 1.5) return; thud = { at: now, hard };
    sound.land({ hard, level, floor: floorOf(loose()!) }, shutIn()); jolt = Math.max(jolt, 0.6 * k * level); if (shutIn()) blow.hit(0.8 * k);
  }
  /** Our own tram gets a dent where it touches a wall, or at the end that goes `through` one, and the harder the blow the more of it. The glass at that end cracks. */
  function crunch(l: Loose | Train, speed: number, through?: number): void {
    if (speed < 2.5) return; const { plan } = vehicle.kind, { length, half } = plan, k = Math.min(1, speed / 22), at = through !== undefined ? { back: through, x: 0, right: 0, aft: through ? -1 : 1 } : touching((b) => l.pose(b), length, half, (...a) => surroundings().heavy.touch(...a), l.v >= 0); if (!at) return;
    const end = !at.back || at.back === length;
    for (let i = end ? 1 + Math.round(2 * k) : 1; i > 0; i--) vehicle.bend(at.back, end ? (Math.random() * 1.6 - 0.8) * half : at.x, (end ? 0.7 : 0.6) + Math.random() * 1.1, at.right, at.aft, 0.45 + 0.65 * k * Math.random() + 0.2 * k, (end ? 0.08 + 0.26 * k : 0.05 + 0.14 * k) * (0.7 + 0.5 * Math.random()));
    if (end && k > 0.35) cracks(l.pose(at.back), at.aft, k > 0.8 ? 2 : 1);
  }
  /** A dent from a car or another tram at that place, where our own is nearest to it. */
  function dented(at: { x: number; z: number }, k: number): void {
    const l = loose() ?? homing(), { length, half } = vehicle.kind.plan, pose = (b: number) => (l ? l.pose(b) : service.path.pose(service.tram.s - b)); let back = 0, best = Infinity;
    for (let b = 0; b <= length; b += 0.5) { const p = pose(b), d = Math.hypot(p.x - at.x, p.z - at.z); if (d < best) { best = d; back = b; } }
    const p = pose(back), x = (p.x - at.x) * p.dz - (p.z - at.z) * p.dx, end = back < 1.5 || back > length - 1.5, side = Math.sign(x) || 1;
    if (end) vehicle.bend(back < 1.5 ? 0 : length, Math.max(-0.7, Math.min(0.7, x)) * half, 0.8 + 0.4 * Math.random(), 0, back < 1.5 ? 1 : -1, 0.5 + 0.4 * k, 0.05 + 0.17 * k); else vehicle.bend(back, side * half, 0.8 + 0.3 * Math.random(), -side, 0, 0.45 + 0.3 * k, 0.04 + 0.1 * k);
  }
  /** The windscreen cracks, and falls out the next time: on that of the cab for whoever sits there, and otherwise on the one seen from outside. */
  function cracks(p: { x: number; y: number; z: number; dx: number; dz: number }, aft: number, many: number): void {
    vehicle.group.updateWorldMatrix(true, true); const seated = ownEyes() && !walker, dir = new THREE.Vector3(), from = new THREE.Vector3();
    for (let i = 0; i < many; i++) {
      const x = Math.random() * 1.6 - 0.8, y = p.y + 1.9 + Math.random() * 0.8;
      if (seated && aft > 0) { from.copy(camera.position); dir.set(p.x - p.dz * x, y, p.z + p.dx * x).sub(from).normalize(); } else { from.set(p.x + p.dx * aft * 2.5 - p.dz * x, y, p.z + p.dz * aft * 2.5 + p.dx * x); dir.set(-p.dx * aft, 0, -p.dz * aft); }
      const pane = strike(vehicle.group, from, dir, 4).find((h) => h.stuff === 'glass'); if (pane) vehicle.crack(pane);
    }
  }
  /** Near the rails it drives there by itself (car/homing.ts), at the speed it has. From too far away, or out of the fjord with `lift`, it is put down on them. */
  function rerail(text = say('Back on the tracks'), lift = !!loose()?.fall): void {
    if (dived) { dived = false; if (CAMERAS[cam] === 'orbit') view(CAMERAS.indexOf('cab')); }
    const { tram, path, mode } = service, l = loose(), doors = tram.doors;
    letGo();
    const last = l && !lift ? { v: l.v, pose: l.pose.bind(l) } : undefined;
    const open = tram.wild && tram.doorsOpen; if (open) tram.doorsOpen = false; // the driver has not shut them
    toTrack(service, (back) => path.pose(tram.s - back));
    postAt = -Infinity;
    if (last && !net.edges[path.locate(tram.s).edge].tunnel) {
      const about = surroundings();
      about.gather(last.pose(0), 'now');
      const limit = Math.min(path.deadEnd ? path.end - 1 : Infinity, service.mode.kind === 'line' ? service.route.at(-1)!.s : Infinity);
      const home = Homing.plan(about.heavy, last.pose, last.v, vehicle.kind.plan, { pose: (s) => path.float(s), at: tram.s, limit });
      if (home) {
        service.derail(home); tram.doors = doors; tram.v = Math.abs(home.v); tram.doorsOpen = tram.wild = open && tram.v > 0;
        showPoints();
        if (mode.kind === service.mode.kind) hud.notice({ text: home.hops ? say('No way through: over it goes') : say('Driving back onto the tracks. J to take over'), tone: 'info' });
        return;
      }
    }
    strayed = 0;
    sound.points();
    if (mode.kind === service.mode.kind) hud.notice({ text, tone: 'info' }); // else it has been said that the line is left
    void settle(service.path.pose(service.tram.s));
  }
  /** One frame of the way back onto the rails. Whoever is on foot in the tram rides along, and then it stops there. */
  function comeHome(h: Homing, dt: number): void {
    const { tram } = service, was = h.v;
    surroundings().gather(h.pose(0), dt);
    h.waits = tram.doors > 0 && !tram.wild;
    if (walker) h.still = true;
    h.watch(othersNear(h.pose(0)).map((o) => o.body));
    for (let left = dt; left > 1e-6 && !h.done; left -= 0.05) { knock.plough(ours(), Math.min(0.05, left), tram.mass); h.step(Math.min(0.05, left)); tram.s = h.s; ram(); }
    const work = Math.max(-1.5, Math.min(1.2, (Math.abs(h.v) - Math.abs(was)) / Math.max(dt, 1e-3) / 4));
    service.drift(dt, Math.abs(h.v), work);
    tram.setNotch(Math.round(work * 4));
    if (h.stuck) return eject(say('A tram is in the way. You have control'));
    if (!h.done) return;
    service.regain(h.v);
    side = 1; caller.begin(service); showPoints();
    sound.points();
    hud.notice({ text: say('Back on the tracks'), tone: 'info' });
  }
  /** The points in the picture lie as they do for our tram. */
  function showPoints(): void { for (const approach of network.splits()) world.setPoints(net.edges[approach.edge][approach.dir === 1 ? 'b' : 'a'], network.exits(approach)[service.path.lie(approach)].edge); }
  /** The tram has been put down somewhere else on the tracks. */
  async function settle(to: { x: number; z: number }, told: Told = unseen, within?: number): Promise<void> {
    side = 1; sound.hush(); caller.begin(service); // it stands there already, so the next stop is the next to be announced
    stops.overshoot = 0;
    fleet.makeRoom(service);
    showPoints();
    await world.ready(to.x, to.z, part(told, 0, 0.8), within).catch(failed);
    await ahead.ready(part(told, 0.8, 1));
  }
  /** Everything round the camera is as it will be, before anybody sees it. */
  async function complete(told: Told, most?: number): Promise<void> {
    await built(part(told, 0, 0.4), most); await ahead.ready(part(told, 0.4, 1));
    for (let i = 0; i < 2; i++) nookMap.update(camera.position.x, camera.position.z, Infinity); // twice, as it may have been in the middle of another place's
  }
  /** The special places round the camera are finished, while nobody can see the picture anyway. Not for ever: some have parts of their own to fetch. */
  function built(told: Told, most = 4000, at = camera.position): Promise<void> { return finished(areas, at, most, told); }

  /** Out of the van, or up from the driver's seat, to go on foot, also at speed. What they leave brakes by itself, and the tram takes them along. */
  function alight(): void {
    if (!driving && loose()?.fall) return; // nobody walks about in one that lies on its side or in the water
    const moving = driving ? van!.car.speed > 1 : service.tram.v > 0.05, about = surroundings(), w = new Walker(footing = footed());
    if (driving) { if (!van!.alight(w)) return hud.notice({ text: say('No room to get out here'), tone: 'bad' }); }
    else {
      const { tram, path } = service;
      about.gather(path.pose(tram.s), 'now');
      auto = tram.boost = false;
      tram.setNotch(-5);
      w.tram = saloon;
      saloon.stand((back) => path.ride(tram.s - vehicle.behind(back)), vehicle.side, tram.doorsOpen ? Math.max(0.01, tram.doors) : tram.doors);
      saloon.rise(w, vehicle.rear);
      if (CAMERAS[cam] === 'cab' && watched()) passage = { t: 0, rear: vehicle.rear, course: vehicle.rear ? atRear(saloon.plan, { x: saloon.x, d: saloon.back, turn: Math.PI + look.yaw, pitch: look.pitch - SEAT.rear }, true) : getUp(saloon.plan, { turn: look.yaw, pitch: look.pitch - SEAT.down }, vehicle.gate) };
      else if (!vehicle.rear && !saloon.inCab) vehicle.openGate(1, true);
    }
    letGo(); point();
    hands.settle(); // and what is in the hand comes along
    walker = w; cam = 1; saddle(); w.onLand = landed; w.onGrip = (up) => { if (up) sound.footstep(weather === 'snow'); else sound.thump(0.04); }; w.tops = new Tops((at) => shots.around(at, whose), (at) => shots.gather(at, whose));
    if (driving) sound.doors();
    hud.walk(true, !driving);
    hud.notice({ text: driving ? say('{}: WASD to walk, {} to look, Shift to run, Space to jump, E to use things and to get back in', moving ? say('You jumped out, and the van brakes by itself') : say('On foot'), say(gaze.how)) : say('You are {}{}: WASD to walk, {} to look. E at a door opens and closes it{}, and V at the seat sits you down again', saloon.inCab ? say('out of the seat') : say('in the saloon'), moving ? say(', and the tram brakes by itself') : '', say(gaze.how), saloon.plan.gate ? say(', the cab’s too') : ''), tone: 'info' });
  }
  /** Down again after a jump or a fall. */
  function landed(hard: number): void {
    if (hard < 1.2) return; const soft = visit.inside || (weather === 'snow' && !inTram());
    sound.footstep(soft); sound.thump(0.02 * hard); if (hard > 5) sound.impact({ what: 'person', how: 'land', hard, level: Math.min(1, hard / 10) }, inTram()); if (hard > HARD) blow.hit(Math.min(0.8, hard / 16));
  }
  /** What something drawn belongs to, if that may move and take along whoever climbs on it: a tram's section, a car, or the van. */
  const holders = new Holders(), lain = new WeakMap<Vehicle, Frame[]>();
  function whose(o: THREE.Object3D, copy: number, at: { x: number; z: number }): Holder | undefined {
    const v = Vehicle.of(o), car = v ? undefined : traffic.carOf(o, copy); if (car) return holders.of(car.car, 0, car.lies);
    if (v) {
      const part = v.sectionOf(o, at); let to = lain.get(v); if (!to) lain.set(v, to = frames(v.kind.plan)); const all = to;
      return holders.of(v, part, () => { const met = v.group.userData.who as Runner | undefined, tram = v === vehicle ? service.tram : met && fleet.runners.includes(met) ? met.service.tram : undefined; return tram && v.now(tram, all)[part]; });
    }
    if (van) for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === van.model.group) { const it = van; return holders.of(it, 0, () => it.car); }
    for (const { car: it } of lot.slots) if (it) for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === it.model.group) return holders.of(it, 0, () => (lot.standing.includes(it) || lot.moving.includes(it) ? it.car : undefined)); // one that is thrown about carries nobody
    return undefined;
  }
  /** Not for those who want less movement, and not when nobody is there to see it. */
  const watched = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** The desk whose seat is within reach of whoever walks about in the tram, if any: only from there can they sit down. */
  function bySeat(): 'front' | 'rear' | undefined { const rear = oneEnd() ? vehicle.rear : saloon.toRear(vehicle.rear); return inTram() && !passage && saloon.bySeat(rear) ? (rear ? 'rear' : 'front') : undefined; }
  /** Into the driver's seat, by V beside it: one goes there, through the door if that is the only way, or is there at once if nobody sees it. Where one can stand in the cab, that is from in there, and the door stays as it is. */
  function sit(): void {
    if (!walker || passage || !bySeat()) return;
    if (saloon.past && !oneEnd()) turnAbout();
    const { plan } = saloon, { gate } = vehicle, rear = oneEnd() ? vehicle.rear : saloon.toRear(vehicle.rear), from = { x: saloon.x, d: saloon.back }, take = () => { if (vehicle.about || rear !== vehicle.rear) otherEnd(true); board(); }, free = (x: number, d: number) => saloon.free(x, d);
    if (saloon.inside && !ridden() && CAMERAS[cam] !== 'free' && watched() && (rear || !plan.booth ? canWalkTo(free, from, rear ? plan.shunt! : towards(plan, from.d, gate)) : saloon.inCab)) {
      letGo(); point(); gateWaits = false;
      const here = { ...from, turn: saloon.turn(walker), pitch: walker.pitch, eye: camera.position.y - walker.y };
      passage = { t: 0, rear, course: rear ? atRear(plan, here, false) : sitDown(plan, here, gate), then: take };
      return;
    }
    if (!rear && saloon.inside && !plan.booth) vehicle.openGate(1, true);
    take();
  }
  /** It is driven from where it is, whoever walks where: off its rails, or while somebody else drives. */
  const oneEnd = (): boolean => !!service.loose || lift.on;
  /** Whoever walks past the middle of a tram with two cabs has the other one before them: it is all drawn and reckoned from there, and nothing is seen to change (`Vehicle.turnAbout`). */
  function turnAbout(): void { vehicle.turnAbout(); saloon.turnAbout(); gateWaits = false; walker?.afresh(); }
  /** The tram is driven from its other end from now on, by R or by whoever has `walked` there. False when it cannot be. */
  function otherEnd(walked = false): boolean {
    const { tram } = service, shunts = !!vehicle.kind.plan.shunt, stood = !tram.v; if (!service.changeCab()) return false; // off its rails
    look = { yaw: 0, pitch: 0 };
    if (!tram.v) { if (service.path.train) service.ownTrack(); /* the metro's points lead a train that has turned out along its own track */ postAt = -Infinity; caller.begin(service); }
    if (walked) { vehicle.settle(); if (stood && !shunts) vehicle.doorSide = -vehicle.doorSide; /* its doors shut on the side they were open */ } else if (tram.wild && !shunts) vehicle.flipDoors();
    // A tram with a desk at the other end stays where it is, and the driver walks through to it. It only shunts from there.
    if (shunts) { tram.rear = !tram.rear; side = tram.rear ? -1 : 1; } // where its doors are, seen from where one drives
    return true;
  }
  /** Does the door go by it? Not where one opens it oneself. */
  const led = () => !!passage && !passage.rear && !saloon.plan.booth;
  /** One step of it: the door and the sounds. The camera follows by itself (`follow`). */
  function pass(dt: number): void {
    if (!passage) return;
    const { course } = passage, was = passage.t, t = (passage.t += dt);
    for (const n of course.noises) if (n.t > was && n.t <= t) { if (n.what === 'step') sound.footstep(false); else if (n.what === 'seat') sound.seat(); else sound.gate(true); }
    if (led()) vehicle.openGate(course.at(t).door, true);
    if (t >= course.seconds) arrive();
  }
  /** At the end of it, or at once for whoever does not want to wait. */
  function arrive(): void {
    if (!passage) return;
    const { course, then } = passage;
    if (led()) vehicle.openGate(course.at(course.seconds).door, true);
    passage = undefined;
    then?.();
  }
  /** Opens or shuts the door to the cab. It turns out into the saloon, so it waits until nobody stands in its way, or where it would shut them in. */
  function swingGate(): void {
    if (gateWaits) return void (gateWaits = false);
    if (barred()) gateWaits = true; else moveGate();
  }
  const barred = () => !(saloon.inCab && !vehicle.gateOpen) && (inSwing(saloon.plan.gate, saloon.x, saloon.back) || (!vehicle.gateOpen && saloon.cornered()));
  function moveGate(): void { gateWaits = false; const open = !vehicle.gateOpen; vehicle.openGate(open ? 1 : 0); sound.gate(open); }
  /** A step back from it, as one does without thinking. If there is no room to, it moves all the same. */
  function makeRoom(w: Walker, dt: number): void {
    if (!gateWaits) return;
    const { x, back } = saloon;
    if (!inTram() || !barred()) return inTram() ? moveGate() : void (gateWaits = false);
    const { yaw } = saloon.at(x, back), [cx, cd] = saloon.refuge, l = Math.hypot(cx - x, cd - back) || 1, go = Math.min(l, 1.7 * dt), dx = ((cx - x) / l) * go, dd = ((cd - back) / l) * go, c = Math.cos(yaw), s = Math.sin(yaw);
    if (l < 0.03 || saloon.walk(w, dx * c + dd * s, dd * c - dx * s, () => false) < go * 0.2) moveGate();
  }
  /** Back in the vehicle, or out of the game altogether. */
  function board(): void {
    if (passage && led()) vehicle.openGate(passage.course.at(passage.course.seconds).door, true);
    passage = undefined; gateWaits = false; if (vehicle.about) turnAbout(); // not from there, then
    if (!walker) return;
    letGo(); point();
    hands.settle();
    rides?.end(); hud.ride(); rideView.hide(); if (lot.on) { lot.end(); hud.wheels(false); }
    visit.leave();
    walker = undefined; look = { yaw: 0, pitch: 0 };
    if (van) { van.out = false; trail.yaw = van.car.yaw; }
    if (!driving) cam = 0; else if (!CAR_CAMERAS.includes(cam)) cam = 1;
    hud.walk(false, !driving);
    if (lift.on) takeCharge();
  }
  /** What E does right now: what is in the middle of the view, the counter close by, a door of the tram, or the van. */
  function offer(again = true): Offer | undefined {
    if (!walker || passage || CAMERAS[cam] === 'free' || rides?.busy || wheeled()) return undefined;
    const to = (again ? (seen = aimed()) : seen) ?? visit.nearby(walker);
    if (to) return to;
    const ride = rideNear(), own = vehicleNear(), got = carNear(), car = got && (!own || got.away < 1.2) ? got : own;
    return ride && (!car || ride.away < 1.3) ? ride : car;
  }
  /** What was in the middle of the view when last looked into, as that is work. */
  let seen: Offer | undefined;
  /** What is in the middle of the view, of what one has to point at. */
  function aimed(): Offer | undefined {
    // Sleeves are small and have gaps between them: if the very middle meets nothing, whatever is just beside it will do.
    for (const [x, y] of BESIDE) {
      pointer.setFromCamera(spot.set(x, y), camera);
      const there = visit.aim(pointer);
      if (there) return there;
    }
    return undefined;
  }
  /** What a click uses in first person: the same as E, but only what one looks at, as the click may be meant for what is in the hand. */
  function faced(again = true): Offer | undefined {
    if (!walker || passage || paused || CAMERAS[cam] === 'free' || fromBehind() || rides?.busy || wheeled()) return undefined;
    const what = again ? aimed() : seen, ride = what || visit.inside ? undefined : rideNear();
    if (what) return what;
    const { position: from } = camera, way = camera.getWorldDirection(eye);
    /** Does the middle of the view pass within `r` metres of a place that is ahead? */
    const past = (x: number, y: number, z: number, r: number) => { const dx = x - from.x, dy = y - from.y, dz = z - from.z, t = dx * way.x + dy * way.y + dz * way.z; return t > 0.6 * Math.hypot(dx, dy, dz) && Math.hypot(dx - way.x * t, dy - way.y * t, dz - way.z * t) < r; };
    if (ride && past(ride.x, ride.y + 0.6, ride.z, 0.8)) return ride;
    const got = lot.near(walker)?.slot.car, armed = hands.held === 'gun' || hands.held === 'bazooka'; if (got && !armed && !inTram() && got.hull.at.some((d) => past(got.x + got.dx * d, got.y + 1, got.z + got.dz * d, 1.2))) return carNear();
    const o = visit.inside ? undefined : vehicleNear();
    if (!o || ((hands.held === 'gun' || hands.held === 'bazooka') && ['vehicle', 'doors'].includes(o.key))) return undefined; // a click is a shot at it, and E gets one on
    if (o.key === 'gate' || o.key === 'button') return o;
    if (driving) { const { x, y, z, dx, dz } = van!; return [-1.4, 0, 1.4].some((d) => past(x + dx * d, y + 1, z + dz * d, 1.2)) ? o : undefined; }
    if (saloon.inside) { const { index, side: on } = saloon.door(walker), at = saloon.at(on * saloon.plan.half, saloon.plan.doors[index].d); return past(at.x, at.y + 1.1, at.z, 1.1) ? o : undefined; }
    for (let d = 0.2; d < 5; d += 0.2) if (saloon.covers(from.x + way.x * d, from.y + way.y * d, from.z + way.z * d)) return o;
    return undefined;
  }

  /** Uses what is in the hand. Water runs until it is let go of; for the rest it is the press that counts. */
  function useHand(on: boolean): void {
    if (on && !handy()) return;
    if (on && hands.held && thing(hands.held).aims && !ownEyes()) return hud.notice({ text: say('Aim from the driver’s seat: C changes the camera'), tone: 'info' });
    using = on;
    if (on) hands.use();
  }
  /** Waves at once, whatever is in the hand. */
  function waveHand(on: boolean): void { if (on && !handy()) return; waving = on; if (on) hands.wave(); }
  const handy = () => running && !paused && !travel.open && CAMERAS[cam] !== 'free' && !walker?.climbing;
  /** The picture is what the player sees from where they sit or stand. */
  /** Heard through glass: from the cab, the saloon or the van. */
  const shutIn = () => (walker && !wheeled() ? inTram() : CAMERAS[cam] === 'cab');
  /** On foot in the street, seen from behind. Indoors and in a tram there is no room for that. */
  const fromBehind = () => cam === 2 && !!walker && !ridden() && !wheeled() && !passage && !inTram() && !visit.inside;
  const ownEyes = () => (walker && !wheeled() ? CAMERAS[cam] !== 'free' && !(cam === 2 && ridden()) && !fromBehind() : CAMERAS[cam] === 'cab');
  let using = false, waving = false;
  /** The mouse wheel goes through the waves. A touchpad sends many small steps for each of a wheel. */
  let spun = 0, spunAt = 0;
  function spin(by: number): void {
    const now = performance.now();
    if (now - spunAt > 500) spun = 0;
    spun += by;
    if (Math.abs(spun) < 40 || now - spunAt < 160) return;
    hands.turn(Math.sign(spun)); spun = 0; spunAt = now;
  }
  /** The gun goes off. */
  function fire(): void {
    const { button, ray: { origin: from, direction: dir } } = aimAt(goal.x, goal.y);
    let { far, car, who } = shots.fire(from, dir);
    if (far === undefined) { // nothing that is drawn, so it is the ground further off, if anything
      far = REACHES;
      for (let d = 1; d < far; d++) { const x = from.x + dir.x * d, y = from.y + dir.y * d, z = from.z + dir.z * d, h = world.height(x, z); if (h !== undefined && y < support(x, y, z, h)) far = d; }
    }
    sound.shot();
    traffic.shoot(from, dir, far, { car });
    if (!who) button?.shot(); // else somebody is in the way
  }
  /** A rocket leaves the bazooka, for where the crosshairs are. Out of a cab or a saloon it goes through the window. */
  function launch(muzzle: THREE.Vector3, vent: THREE.Vector3): void {
    camera.updateMatrixWorld(); pointer.setFromCamera(spot.set(goal.x, goal.y), camera); const { origin, direction } = pointer.ray;
    if (rockets.fire(origin, direction, muzzle, vent, wheeled()?.model.group ?? (driving ? van!.model.group : !walker || inTram() ? vehicle.group : undefined))) { sound.launch(); blow.hit(0.35); }
  }
  /** Where a shot goes, on the picture: the middle, unless it is for a button under the pointer. */
  const goal = new THREE.Vector2();
  /** The button, switch or lever at a place on the picture: whether a hand can get at it, and what a shot does, which is what a click does. */
  function aimAt(x: number, y: number): { ray: THREE.Ray; button?: { near: boolean; push(): void; shot(): void } } {
    const on = walker ? undefined : reach(x, y); camera.updateMatrixWorld(); pointer.setFromCamera(spot.set(x, y), camera);
    const ray = pointer.ray.clone(), aim = pushAt(ray, 40); if (!on && !aim) return { ray };
    const hit = shots.look(ray.origin, ray.direction, aim ? aim.far + 0.1 : 40).at(-1), near = !!hit && withinReach(ray.origin, hit.at);
    if (on) return { ray, button: { near, push: () => take(on, 0), shot: () => { if (grip || on.action === 'notch') return; grip = { action: on.action, y: 0, notch: lever() }; vehicle.press(on.action, true); use(on.action); setTimeout(loosen, 120); } } };
    if (!aim || (hit?.last && hit.far < aim.far - 0.12)) return { ray }; // something is in the way
    return { ray, button: { near: withinReach(ray.origin, aim.at), push: () => byHand(aim), shot: () => answer(aim.push) } };
  }
  /** The button for passengers on one's own vehicle that a look or a shot goes to, as vehicle/pushes.ts lists them. */
  function pushAt({ origin, direction }: THREE.Ray, most: number): Aim | undefined {
    if (!walker || driving || visit.inside || ridden() || wheeled()) return undefined;
    return aimedAt(pushesOf(vehicle.kind), saloon, origin, direction, most, (p) => !p.leaf || vehicle.open(p.door!, p.side!) < 0.05);
  }
  const opposite = (s: 1 | -1): 1 | -1 => (s > 0 ? -1 : 1);
  /** The door for it: its own outside, and inside the nearest where the platform is, if there are doors on that side. */
  function doorOf(p: Push): { index: number; side: 1 | -1 } | undefined {
    const s = platform(), there = s && vehicle.turned ? opposite(s) : s; // as the tram is drawn
    return p.outside ? doorFor(saloon.plan, p, p.side) : doorFor(saloon.plan, p, there) ?? doorFor(saloon.plan, p);
  }
  /** One of those is pressed: that door opens, also on the move, or stays open longer. Whoever walks about drives this tram, too, so nobody has to release the doors first. By the player's hand or a shot. */
  function answer(p: Push): void { const door = doorOf(p); if (door) openAt(door, p.outside); }
  function openAt(door: { index: number; side: 1 | -1 }, outside?: boolean): void {
    const { tram } = service, there = platformSide();
    if ((tram.doorsOpen || tram.doors > 0) && vehicle.side !== door.side && saloon.plan.doors.some((d) => opens(d, vehicle.side))) return hud.notice({ text: say('The doors on the other side are open: shut them first'), tone: 'info' });
    const way = vehicle.turned ? opposite(door.side) : door.side, { index } = vehicle.counted(door); side = tram.backing ? opposite(way) : way; // as the track goes, and as the driver sees it
    if (service.openDoor(side, index, !there || there === side, outside)) { vehicle.doorSide = way; lift.pushed(index); }
  }
  function byHand(aim: Aim): void {
    answer(aim.push); const at = aim.at.clone().addScaledVector(aim.out, aim.push.out[0] || aim.push.out[1] ? 0 : 0.03);
    poke({ sort: 'button', at: (m) => m.lookAt(aim.out, new THREE.Vector3(), camera.up).setPosition(at) }, 'door:button');
  }
  function vehicleNear(): Offer | undefined {
    const { x, y, z } = walker!, close = (p: { x: number; y: number; z: number }, d: number) => Math.hypot(p.x - x, p.z - z) < d && Math.abs(p.y - y) < 3;
    if (!driving) return tramNear();
    return close(van!, 3.4) ? { key: 'vehicle', label: say('Get in the van'), use: () => { sound.doors(); board(); } } : undefined;
  }

  /** A bicycle or a scooter that nobody sits on. */
  function rideNear(): (Offer & { x: number; y: number; z: number; away: number }) | undefined {
    const w = walker!, there = visit.inside || inTram() ? undefined : rides?.near(w);
    return there && { key: 'ride', label: rides!.label(there), x: there.x, y: there.y, z: there.z, away: Math.hypot(there.x - w.x, there.z - w.z), use: () => { hands.settle(); rides!.mount(w, there, weather); } };
  }
  /** What one calls the vehicle that is out. */
  function sort(): 'metro' | 'tram' { return vehicle.kind.kind === 'mx3000' ? 'metro' : 'tram'; }
  /** In the tram and outside: its doors. In by them one walks, and the driver's seat has V (`bySeat`). */
  function tramNear(): Offer | undefined {
    const w = walker!, { tram } = service;
    const aim = pushAt(new THREE.Ray(camera.position, camera.getWorldDirection(eye)), ARM);
    if (aim) return { key: 'button', label: ((d) => !d || vehicle.open(d.index, d.side) > 0.5)(doorOf(aim.push)) ? say('Press the button') : say('Open the door'), use: () => byHand(aim) };
    // From in the cab one also shuts it by looking at the doorway: its leaf is then round the corner.
    const atGate = (open: number) => looksAt(saloon.plan.gate, open, { x: saloon.x, y: saloon.plan.floor(saloon.x, saloon.back) + WALK.eye, d: saloon.back }, saloon.turn(w), w.pitch);
    if (saloon.inside && !gateWaits && saloon.back < saloon.plan.cab + 2 && (atGate(vehicle.gate) || (saloon.inCab && atGate(0)))) return { key: 'gate', label: vehicle.gateOpen ? say('Close the door to the cab') : say('Open the door to the cab'), use: swingGate };
    if (!saloon.close(w, 3) || saloon.atCab(w, oneEnd() ? vehicle.rear : saloon.toRear(vehicle.rear))) return undefined; // whoever turns to the seat means that, and not the first door
    const door = saloon.door(w), there = sideHere() ?? door.side, way = there === door.side ? '' : there > 0 ? say(' on the right') : say(' on the left');
    if (saloon.inside) {
      if (door.away > 1.2) return undefined;
      return tram.doorsOpen ? { key: 'doors', label: say('Close the doors'), use: () => push(door) } : { key: 'doors', label: say('Open the doors{}', way), use: () => push(door) };
    }
    if (door.away > 2.5 || vehicle.open(door.index, door.side) > 0.5) return undefined;
    return !tram.doorsOpen && !way ? { key: 'doors', label: say('Open the doors'), use: () => push(door) } : { key: 'doors', label: say('Open the door'), use: () => openAt(door, true) }; // also away from the platform, so that there is always a way in
  }
  /** The button at a door. */
  /** The doors by key: with the lever, at a desk that has one for them. */
  function useDoors(at: 1 | -1): void { if (vehicle.touch('doors:mode:all') ?? vehicle.touch('doors:right:all')) service.pullDoors(at); else service.workDoors(at); }
  function push(door: Door): void { const { side: s, index } = vehicle.counted(door); side = s; service.workDoors(platformSide() ?? s, index); lift.pushed(index); }

  /** What is held counts for as long as the key is. A button for it only taps. */
  const whileDown = (code: string, set: (on: boolean) => void) => () => { set(true); if (!down.has(code)) set(false); };
  /** The right hand, the same on foot and at the controls. */
  const handKeys: Record<string, () => void> = { KeyQ: () => { const on = !!ridden(); if (walker && !on) letGo(); hands.toggle(quick, !walker || on); }, KeyU: whileDown('KeyU', useHand), KeyY: whileDown('KeyY', waveHand) };
  const keys: Record<string, () => void> = {
    ...handKeys,
    KeyV: () => alight(), KeyJ: () => eject(),
    ArrowLeft: () => service.nudgePoints(-1), ArrowRight: () => service.nudgePoints(1),
    KeyR: () => {
      takeOver();
      if (!otherEnd()) return hud.notice({ text: say('Stop before changing ends'), tone: 'bad' });
      hud.notice({ text: vehicle.kind.plan.shunt ? (service.tram.rear ? say('Shunting from the small desk at the back: no faster than {} km/h', Math.round(SHUNTING * 3.6)) : say('Back in the cab')) : vehicle.kind.plan.oneWay ? say('This tram has only one cab: it has been turned round') : say('Driving from the other cab'), tone: 'info' });
    },
    Escape: () => { if (paused) resume(); else rest(); },
    KeyW: () => notch(1), ArrowUp: () => notch(1), KeyS: () => { if (!kicked) notch(-1); }, ArrowDown: () => { if (!kicked) notch(-1); }, // with Shift it is the super brake
    KeyX: () => { release(); service.tram.setNotch(0); },
    KeyD: () => { takeOver(); useDoors(platformSide() ?? side); },
    KeyI: () => doorStep(-1), KeyK: () => doorStep(1), // the door switch of the SL79 up and down, or the SL95's handle on the side of the platform
    Space: () => { auto = false; const { tram } = service; if (tram.emergency) { tram.emergency = false; hud.notice({ text: tram.v > 0 ? say('Emergency brake released: full brake until you move the controller') : say('Emergency brake released'), tone: 'info' }); } else { tram.emergency = true; tram.setNotch(-5); } }, // pressed, or pulled back up again, also before a standstill
    KeyB: () => sound.bell(false, 1, down.has('KeyB') || grip?.action === 'KeyB'), // the old trams' bells ping for as long as it is held
    KeyZ: () => { if (!service.tram.sand()) hud.notice({ text: say('No more sand for now: it needs 20 s at a standstill'), tone: 'info' }); },
    KeyG: () => travel.show(),
    KeyP: () => { letGo(); rests.show('lot'); },
    KeyN: () => gaze.toggle(),
    Digit0: () => { menu.setPixels(pixels.on ? 'off' : 'on'); hud.notice({ text: pixels.on ? say('Filter on') : say('Filter off'), tone: 'info' }); },
    KeyM: () => hud.notice({ text: sound.toggleMute() ? say('Sound off') : say('Sound on'), tone: 'info' }),
    KeyT: () => { auto = !auto; autoUsed ||= auto; if (auto) { service.tram.emergency = service.tram.farebrems = false; service.tram.armUp = true; service.tram.cut = false; } else takeOver(true); hud.notice({ text: auto ? say('Autopilot driving') : say('You have control'), tone: 'info' }); },
    KeyC: () => view(cam + 1),
    KeyF: () => view(CAMERAS[cam] === 'free' ? 0 : CAMERAS.indexOf('free')),
  };
  /** Pauses, with a menu of what to do now. Under the map for fast travel it waits until that is shut. */
  function rest(): void {
    letGo(); paused = true;
    if (!travel.open) rests.show();
  }
  function resume(): void { rests.hide(); paused = false; }
  /** What stands on the menu while the game is paused. */
  const rests = new PauseMenu({
    resume, quit: goHome, settings: () => menu.adjust(), teleport: () => { rests.hide(); travel.show(); },
    travels: () => !arrival, out: () => (driving ? 'car' : worn), swap, fetch: fetchOne, browsing: () => void browse().catch(failed), within: () => !walker || inTram() || !!wheeled(), choosing: (on) => { if (on) lookOut(); else scout.stop(here()); },
    // Those the HUD has for what one is doing now. With a mouse they are out of sight there (hud.css).
    keys: () => [...document.querySelectorAll<HTMLButtonElement>('#hud > nav > button')].flatMap((b) => {
      const key = b.querySelector('kbd')?.textContent, { key: code } = b.dataset; if (!key || !b.offsetParent || code === 'KeyG' || code === 'KeyP') return []; // the menu itself has that one
      return [{ name: [...b.childNodes].filter((n) => n.nodeName !== 'KBD').map((n) => n.textContent).join('').trim(), key, ...(code && { push: () => b.click() }) }];
    }),
    key: (code) => { if (code !== 'KeyC' && code !== 'KeyF') return false; act(code); return true; },
  });
  /** Where the player is, whatever they are doing. In a tunnel it is the street above that counts. */
  function here(): Spot {
    const { x, y, z, dx, dz } = walker ?? (driving ? van! : service.path.pose(service.tram.s - service.tram.type.length / 2)), top = world.height(x, z);
    return { x, y: top !== undefined && y < top - 4 ? undefined : y, z, dx, dz };
  }
  const scout = new Scout(world, areas);
  /** The only place in the list that is not here is the other network's: the metro's nearest station, or from the metro the tram stop. The train is put together meanwhile, too. */
  function lookOut(): void {
    const train = driving || !isMX(service.tram.type), { site } = platforms(network, here(), train)[0];
    if (train) void modelSoon(drawnAs('mx3000', sixCall(net, site) ? menu.cars : 3)).catch(failed);
    void scout.go(spotOf(network, site), net.edges[site.edge].tunnel ? NEARBY.tunnel : NEARBY.open);
  }
  /** Another vehicle for the one that is out (sim/change.ts): a tram goes on where it stands and on the same trip, if there is track for it. The fagleder takes over the tram beside them, and leaves the one they drove to itself. */
  async function swap(to: Choosable): Promise<void> {
    letGo(); scout.stop(); if (arrival) { arrival.skip(); begun(); }
    const at = here(), was = vehicle.kind, { mode } = service, edge = service.path.locate(service.tram.s).edge, third = !!net.edges[edge].third;
    board();
    if (to === 'car') {
      const left = leave(service);
      if (!left) { if (typeOf(worn) === 'mx3000' && !service.loose) takeOut(worn, carsBy(net, edge)); else takeOut(lookedAfter(worn)); }
      vanSoon();
      await world.ready(at.x, at.z, unseen, NEARBY.open).catch(failed);
      intoVan(at, undefined, left);
    } else {
      const train = typeOf(to) === 'mx3000', near = !driving || company!.body.some((b) => Math.hypot(b.x - at.x, b.z - at.z) < TAKEOVER), same = near && stays(service, train);
      takeOut(to, !train ? 3 : !same ? (sixCall(net, platforms(network, at, true)[0].site) ? menu.cars : 3) : mode.kind === 'line' ? carsFor(net, mode, menu.cars).cars : third ? menu.cars : 3);
      if (!driving && vehicle.kind === was && !loose()?.fall) return scout.stop(at); // it was only painted. One that has fallen is put on its wheels again
      service = change(service, vehicle.kind.drive, at, fleet.runners.map((r) => r.service), near);
      if (driving) autoUsed = same; // it has driven itself
      driving = false; trip = service.mode;
      stops.overshoot = jolt = 0; blow.stop(); auto = false; look = { yaw: 0, pitch: 0 }; postAt = -Infinity;
      if (CAMERAS[cam] === 'free' || !same || company) view(0);
      company = undefined;
      attend();
      hud.begin(service);
    }
    const below = !driving && !!net.edges[service.path.locate(service.tram.s).edge].tunnel;
    await settle(driving ? at : service.path.pose(service.tram.s), unseen, below ? NEARBY.tunnel : NEARBY.open); if (below) areas.halls.finish(service.path.pose(service.tram.s)); draw(1 / 60); await complete(unseen, below ? BELOW : undefined);
  }
  /** The same in the van. Steering, the pedals and the horn are held, and read in `drive`. */
  const carKeys: typeof keys = {
    ...handKeys,
    KeyE: () => alight(), KeyV: () => alight(),
    KeyL: () => { van!.beacon = !van!.beacon; },
    KeyR: () => { van!.recover(); trail.yaw = van!.car.yaw; hud.notice({ text: say('Back on the street'), tone: 'info' }); },
    KeyC: () => view(CAR_CAMERAS[(CAR_CAMERAS.indexOf(cam) + 1) % CAR_CAMERAS.length]),
    KeyF: () => view(CAMERAS[cam] === 'free' ? 1 : CAMERAS.indexOf('free')),
    KeyM: keys.KeyM, KeyN: keys.KeyN, KeyG: keys.KeyG, KeyP: keys.KeyP, Digit0: keys.Digit0, Escape: keys.Escape,
  };
  /** And in the tram off its rails. */
  const looseKeys: typeof keys = {
    ...handKeys,
    KeyJ: () => { if (homing()) eject(); else rerail(); }, KeyR: () => { if (!homing()) rerail(); }, KeyV: () => alight(),
    KeyO: () => { useDoors(side); },
    KeyC: carKeys.KeyC, KeyF: keys.KeyF, KeyB: keys.KeyB, KeyM: keys.KeyM, KeyN: keys.KeyN, KeyG: keys.KeyG, KeyP: keys.KeyP, Digit0: keys.Digit0, Escape: keys.Escape,
  };
  /** And on foot. */
  const footKeys: typeof keys = {
    ...handKeys, Space: () => walker!.jump(), KeyC: () => view(cam === 1 ? 2 : 1),
    KeyE: () => { const o = offer(); if (o) o.use(); else hud.notice({ text: visit.inside ? say('Nothing in reach: look at a record, or go to the till') : inTram() ? say('Nothing to use here. The doors and the cab are what there is') : driving ? say('Nothing to use here. Your van is where you left it') : say('Nothing to use here. Your tram is where you left it'), tone: 'info' }); },
    KeyV: () => { const o = offer(), seat = bySeat(); if (o?.key === 'car' && !seat) o.use(); else if (driving) { const o = vehicleNear(); if (o) o.use(); else hud.notice({ text: say('Your van is too far away'), tone: 'info' }); } else sit(); },
    KeyJ: () => { if (inTram()) { board(); handlers().KeyJ?.(); } else if (!driving && loose()?.fall) rerail(); }, // there is no way into one that has fallen over
    KeyR: () => visit.putBack(), KeyF: carKeys.KeyF, KeyL: () => { if (driving) carKeys.KeyL(); },
    KeyM: keys.KeyM, KeyN: keys.KeyN, KeyG: keys.KeyG, KeyP: keys.KeyP, Digit0: keys.Digit0, Escape: keys.Escape,
  };
  /** And on a bicycle or a scooter. Steering, pedalling and the brake are held, and read in `stroll`. */
  const rideKeys: typeof keys = {
    ...handKeys,
    KeyE: () => rides!.getOff(walker!), KeyV: () => { if (driving && vehicleNear()) { sound.doors(); board(); } else rides!.getOff(walker!); },
    KeyB: () => ring(), KeyC: () => view(RIDE_CAMERAS[(RIDE_CAMERAS.indexOf(cam) + 1) % RIDE_CAMERAS.length]),
    KeyF: carKeys.KeyF, KeyM: keys.KeyM, KeyN: keys.KeyN, KeyG: keys.KeyG, KeyP: keys.KeyP, Digit0: keys.Digit0, Escape: keys.Escape,
  };
  /** And in a car from the menu: as in the van, but for the beacon. */
  const motorKeys: typeof keys = { ...carKeys, KeyE: () => getOut(), KeyV: () => getOut(), KeyR: () => { const car = wheeled()!; car.recover(); trail.yaw = car.car.yaw; }, KeyL: () => { const car = wheeled()!; if (lot.at!.make.id === 'fagleder') car.beacon = !car.beacon; beaconButton.setAttribute('aria-pressed', String(car.beacon)); } };
  /** And between the seat and the saloon: the same key again, and one is there. */
  const passKeys: typeof keys = { KeyV: () => arrive(), KeyM: keys.KeyM, KeyN: keys.KeyN, KeyG: keys.KeyG, KeyP: keys.KeyP, Digit0: keys.Digit0, Escape: keys.Escape };
  /** And while the tram comes in to where the line begins: nothing drives it yet. */
  const arriveKeys: typeof keys = { KeyM: keys.KeyM, KeyN: keys.KeyN, Digit0: keys.Digit0, Escape: keys.Escape };
  const handlers = () => (arrival ? arriveKeys : passage ? passKeys : walker ? (ridden() ? rideKeys : wheeled() ? motorKeys : footKeys) : driving ? carKeys : service.loose ? looseKeys : keys);
  const ALWAYS = ['KeyC', 'KeyF', 'KeyM', 'KeyN', 'KeyG', 'Digit0', 'Escape'], LEVER = /^(Key[WS]|Arrow(Up|Down))$/;
  /** Does what a key is for, whether it was pressed, or stands on a button in the HUD or in the cab. */
  function act(code: string): void {
    if (!running || (paused && !ALWAYS.includes(code))) return;
    handlers()[code]?.();
  }
  function view(i: number): void {
    const to = i % CAMERAS.length;
    if (CAMERAS[to] === 'free' || CAMERAS[cam] === 'free') letGo(); else loosen(); // the free camera is flown with the same keys
    hands.leave();
    point();
    cam = to; look = { yaw: 0, pitch: 0 }; postAt = -Infinity;
    if (CAMERAS[cam] !== 'free') return;
    // Take off from wherever the last camera was.
    fly.setFromQuaternion(camera.quaternion, 'YXZ');
    fly.z = 0;
    hud.notice({ text: say('Free camera: WASD to fly, Space up, Shift down, W twice to go fast, {} to look. F goes back', say(gaze.how)), tone: 'info' });
  }
  /** Flies the free camera by the keys held down. Works while paused too. */
  function flyCamera(dt: number): void {
    camera.quaternion.setFromEuler(fly);
    wings.step(camera.position, fly.y, held, dt, FLY_SPEED);
    // Up to FLY_CEILING over the ground below, not over the sea: Frognerseteren alone stands some 470 m up.
    const { x, z } = camera.position, ground = world.height(x, z) ?? 0;
    camera.position.y = Math.min(ground + FLY_CEILING, held.size ? clearOf(0.5) : camera.position.y);
  }
  /** While the red button is down the controller does nothing: pull it back up (Space, or click it) first. */
  /** The player drives, not the autopilot, whose first notch pulls where the player's holds the speed. */
  function takeOver(from = auto): void { if (from) service.tram.setNotch(service.tram.notch); auto = false; }
  function release(): boolean {
    auto = false;
    if (service.tram.emergency && service.tram.v > 0) return false;
    service.tram.emergency = false; // at a standstill moving the controller lets it go, as before
    return true;
  }
  function notch(by: number): void { if (release()) service.tram.setNotch(service.tram.notch + by); }

  /** Anything that is only on while held: the horn, and the boost. */
  function horn(on: boolean): void { const car = wheeled(); if (car) car.horn = on; else if (ridden()) { if (on && !paused) ring(); } else if (driving) van!.horn = on && !walker; else sound.horn(on && running && !paused); }

  /** Held down, like a kick from behind. Takes over from the autopilot and lets go of the brakes. */
  function boost(on: boolean): void {
    const { tram } = service;
    if (on && !running) return;
    if (on && paused) { hud.notice({ text: say('Paused. Press Esc to carry on'), tone: 'info', must: true }); return; }
    kicks.forEach((b) => b.classList.toggle('on', on));
    kicked = on;
    if (driving || walker || arrival || service.loose) return;
    if (on && !tram.wild && (tram.doorsOpen || tram.doors > 0)) hud.notice({ text: tram.doorsOpen ? say('Close the doors before you boost') : say('The boost starts when the doors are shut'), tone: 'info' });
    if (on) { auto = false; tram.emergency = false; tram.setNotch(Math.max(0, tram.notch)); }
    tram.boost = on;
  }
  let kicked = false, clamped = false;
  /** Keys that are down, whatever they do at the moment. */
  const down = new Set<string>(), clamps = document.querySelectorAll<HTMLElement>('.superbrake');
  /** The super brake, by its button or with Shift and the brake at once. */
  const clamping = () => clamped || (kicked && ['KeyS', 'ArrowDown'].some((k) => down.has(k) || held.has(k)));
  function clamp(on: boolean): void { clamped = on && running && !paused; clamps.forEach((b) => b.classList.toggle('on', clamped)); }
  const kicks = document.querySelectorAll<HTMLElement>('.boost');
  /** A button that counts for as long as it is held, with a finger, the mouse, or the keyboard. */
  function holdable(b: HTMLElement, set: (on: boolean) => void): void {
    let on = false;
    const turn = (to: boolean) => { if (to !== on) set(on = to); };
    // Act first: capturing fails if the pointer is already gone, and must not stop anything else.
    b.addEventListener('pointerdown', (e) => { turn(true); try { b.setPointerCapture(e.pointerId); } catch { /* a very quick tap */ } });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'] as const) b.addEventListener(end, () => { turn(false); if (end !== 'blur') b.blur(); });
    b.addEventListener('keydown', (e) => { if (/^(Enter|Space)$/.test(e.code)) { e.stopPropagation(); e.preventDefault(); turn(true); } });
    b.addEventListener('keyup', () => turn(false));
  }
  kicks.forEach((b) => holdable(b, (on) => { if (on) handTo('Shift', true); else letUp('Shift'); boost(on); }));
  clamps.forEach((b) => holdable(b, clamp));
  for (const b of document.querySelectorAll<HTMLElement>('[data-hold]')) holdable(b, (on) => { const code = b.dataset.hold!; if (code === 'KeyH') horn(on); else if (on) held.add(code); else held.delete(code); if (on && b.id === 'jump') act(code); }); // at once, as a second finger makes no click while the first one walks

  const STROLL = /^(Key[WASD]|Arrow\w+)$/, DRIVE = /^(Key[WASD]|Arrow\w+|Space)$/;
  function letGo(): void { pad.drop(); fingers.clear(); held.clear(); down.clear(); using = waving = false; clamp(false); boost(false); horn(false); sound.pling(false); loosen(); }
  addEventListener('keyup', (e) => {
    held.delete(e.code); down.delete(e.code); letUp(e.key === 'Shift' ? e.key : e.code);
    if (e.code === 'KeyU') useHand(false);
    if (e.code === 'KeyY') waveHand(false);
    if (e.key === 'Shift') boost(false);
    if (e.key === 'Meta') letGo(); // a Mac does not tell of keys that were let go while it was down
    if (e.code === 'KeyH') horn(false);
    if (e.code === 'KeyB') sound.pling(false);
    if (!grip) vehicle.press(undefined, false);
  });
  addEventListener('blur', letGo);
  addEventListener('keydown', (e) => {
    if (e.code === 'Space' && e.target instanceof Element && e.target.matches('button:focus-visible')) return; // it presses the button that Tab has led to
    if (rests.open) return; // it reads the keys itself
    const plain = !e.metaKey && !e.ctrlKey && !e.altKey;
    if (plain && !e.repeat && !arriveKeys[e.code] && skipIn()) return e.preventDefault();
    if (plain) down.add(e.code);
    if (running && plain && (CAMERAS[cam] === 'free' ? FLY : walker ? (ridden() || wheeled() ? DRIVE : STROLL) : driving || service.loose ? DRIVE : /^$/).test(e.code)) { if (!e.repeat) wings.press(e.code, e.timeStamp); held.add(e.code); e.preventDefault(); return; }
    if (plain && e.key === 'Shift' && !e.repeat) { handTo('Shift', true); boost(true); return; } // not on the way to a screenshot
    if (!running || !plain) return;
    if (e.code === 'KeyH') { if (!e.repeat) { handTo(e.code, true); horn(true); vehicle.press('horn', true); } return; }
    if (!handlers()[e.code]) return;
    e.preventDefault();
    if (e.repeat && !LEVER.test(e.code)) return;
    if (!e.repeat) handTo(e.code, true);
    if (!driving && !walker && !paused && !service.loose) vehicle.press(onDesk(e.code) ?? e.code, true);
    quick = e.code === 'KeyQ'; act(e.code); quick = false;
  });
  /** It is a key that is pressed, which can be held, and not a button in the HUD. */
  let quick = false;
  for (const b of document.querySelectorAll<HTMLElement>('.use')) holdable(b, useHand);
  for (const b of document.querySelectorAll<HTMLElement>('.wave')) holdable(b, waveHand);
  $('#pause-game').addEventListener('click', () => act('Escape'));
  for (const nav of ['#buttons', '#car-buttons', '#loose-buttons', '#foot-buttons', '#ride-buttons']) $(nav).addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    const key = b?.dataset.key;
    if (!b || !key) return;
    handTo(key); // what is on the desk, too, is pushed there
    act(key);
    if (paused && !ALWAYS.includes(key)) hud.notice({ text: say('Paused. Press Esc to carry on'), tone: 'info', must: true });
    b.blur(); // or Space would press it again
  });

  // ---------- the buttons in the cab ----------

  /** What the pointer holds in the cab. For the controller: where it was taken, and the notch it stood at. */
  /** The fingers on the picture. */
  const fingers = new Fingers();
  let grip: { action: string; y: number; notch: number } | undefined, hovering: PointerEvent | undefined;
  const pointer = new THREE.Raycaster(), spot = new THREE.Vector2(), PER_NOTCH = 14 / 541; // of the window's height
  /** What is at a place in the picture, from -1 to 1 across and up. The very middle is 0, 0. */
  function reach(x: number, y: number): CabControl | undefined {
    if (passage) return undefined;
    if (wheeled()) return undefined;
    if (walker && running && !paused && CAMERAS[cam] !== 'free' && !ridden()) {
      pointer.setFromCamera(spot.set(x, y), camera);
      under = visit.aim(pointer);
      return under && { action: under.key, label: under.label };
    }
    if (!running || driving || CAMERAS[cam] !== 'cab') return undefined;
    camera.updateMatrixWorld();
    pointer.setFromCamera(spot.set(x, y), camera);
    return vehicle.pick(pointer);
  }
  const placeOf = (e: PointerEvent): [number, number] => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2], beneath = (e: PointerEvent) => reach(...placeOf(e));
  /** What the mouse is over in the shop. */
  let under: Offer | undefined;
  /** One step beyond full brake is farebrems. */
  const lever = () => (service.tram.farebrems ? -6 : service.tram.notch);
  function pull(to: number): void {
    to = Math.max(-6, Math.min(5, to));
    if (paused || service.loose || to === lever() || !release()) return;
    service.tram.setNotch(to);
    service.tram.farebrems = to < -5;
  }
  function drag(from: { y: number; notch: number }, up: number): void {
    // The controller sits low in the window: shorter steps down, if need be, or farebrems would lie below the edge.
    const step = innerHeight * PER_NOTCH;
    pull(from.notch + Math.round(up / (up > 0 ? step : Math.max(4, Math.min(step, (innerHeight - from.y - 8) / (from.notch + 6))))));
  }
  /** What the pad for the thumbs shows. */
  function thumbs(): void {
    const { tram, path } = service;
    pad.update({ v: tram.v, s: tram.s, step: tram.emergency ? -6 : lever(), doorsOpen: tram.doorsOpen, doors: tram.doors, atStop: service.atStop, boarding: service.boarding, end: path.deadEnd ? path.end - tram.s : undefined, pushed: tram.boost || tram.superbrake });
  }
  /** The door switch of the SL79 or the handles of the SL95 (sim/doors.ts), by the keys a step up or down, or by the stick on the desk. */
  function doorStep(by: number): void {
    const now = service.doorMode;
    if (!now) return hud.notice({ text: say('This one has no door switch: D opens and closes the doors'), tone: 'info' });
    setDoors(stepped(now, by));
  }
  function setDoors(mode: DoorMode): void {
    if (!service.doorMode || service.doorMode === mode || service.loose) return;
    takeOver();
    const what = handles() ? say('Door handle') : say('Door switch'), still = service.tram.v === 0;
    if (still || mode === 'off' || !handles()) hud.notice({ text: { off: say('{} up: the doors are {}', what, handles() ? say('shut') : say('switched off')), asked: say('{} in the middle: passengers open the doors they want', what), all: say('{} down: all doors open', what) }[mode], tone: 'info' });
    service.setDoorMode(mode);
  }
  /** What a stick for the doors is taken by: the SL79's only one, or the SL95's for one side; and where it was taken. */
  const STICK = /^doors:(mode|left|right):(off|asked|all)$/;
  let flicked: DoorMode | undefined;
  function moveStick(which: string, mode: DoorMode): void {
    if (mode === flicked) return;
    flicked = mode;
    if (which === 'mode') setDoors(mode); else handle(which as 'left' | 'right', mode);
  }
  /** Dragged up or down, a door stick moves a step for every 4 % of the window from where it was taken hold of. */
  function flick(up: number): void {
    const [, which, from] = STICK.exec(grip!.action)!;
    moveStick(which, DOOR_MODES[Math.max(0, Math.min(DOOR_MODES.length - 1, DOOR_MODES.indexOf(from as DoorMode) - Math.round(up / (innerHeight * 0.04))))]);
  }
  const handles = (): DoorHandles | undefined => { const { doorSwitch: sw } = service.tram; return sw instanceof DoorHandles ? sw : undefined; };
  /** The SL95's doors on one side are taken into use, if they may be: the left ones only with the safety switch on, and none on the side away from a platform, or while those on the other side are open. */
  function takeSide(which: 'left' | 'right'): boolean {
    const sw = handles(), want = which === 'left' ? -1 : 1, there = platformSide(), tell = (text: string) => { hud.notice({ text, tone: 'info' }); return false; };
    if (!sw || paused || service.loose) return false;
    if (service.tram.doorsOpen && sw.side !== want) return tell(say('The doors on the {} are open: shut them first', say(want > 0 ? 'left' : 'right')));
    if (there && there !== want) return tell(say('The platform is on the {}', say(there > 0 ? 'right' : 'left')));
    if (want < 0 && !sw.unlocked) return tell(say('The doors on the left are locked: turn on the safety switch, second from the left at the top of the right panel'));
    side = sw.side = want;
    return true;
  }
  /** The SL95's grey door handle for one side. Up, it can always go. */
  function handle(which: 'left' | 'right', mode: DoorMode): void {
    const sw = handles(); if (!sw) return;
    if (mode === 'off' ? sw.side === (which === 'left' ? -1 : 1) : takeSide(which)) setDoors(mode);
  }
  /** The SL95's other switches for its doors, by the drivers' manual: `lock`; `left` and `right` with `open` and `close`; and 1 to 4 for single doors on the right, with `work` and `auto`. */
  function ownDoors(sw: DoorHandles, which: string, what?: string): void {
    const tell = (text: string) => hud.notice({ text, tone: 'info' }), n = Number(which);
    if (which === 'lock') { sw.unlocked = !sw.unlocked; return tell(sw.unlocked ? say('Safety switch on: the doors on the left can be used') : say('Safety switch off: the doors on the left are locked')); }
    if (what === 'close') { if (service.tram.doorsOpen && sw.side === (which === 'left' ? -1 : 1)) { takeOver(); service.forceDoors(false); } return; }
    if (what === 'open') { if (!takeSide(which as 'left' | 'right')) return; takeOver(); service.forceDoors(true); if (sw.forced) tell(say('All doors forced open: they stay open until you force them shut, or move the handle')); return; }
    if (what === 'auto') { sw.giveBack(SL95_DOORS.right[n - 1]); return tell(say('Door {}: the passengers open it themselves again', n)); }
    if (takeSide('right')) { takeOver(); service.workDoor(n); if (n > 1) tell(say('Door {}: only you open and shut it now. Press the far half to give it back', n)); }
  }
  /** The button for the high voltage: the arm on the roof goes down and the power with it, or up again. */
  function power(): void {
    const { tram } = service, { arm } = vehicle.kind;
    if (paused || service.loose) return;
    tram.armUp = !tram.armUp;
    if (!tram.armUp) { takeOver(); if (tram.notch > 0) tram.setNotch(0); } // or it would leap ahead when the power is back
    hud.notice({ text: tram.armUp ? (arm ? say('Pantograph going up: power in 3 seconds') : say('Main breaker closing: power in 3 seconds')) : arm ? say('Pantograph down: no power. The brakes still work') : say('Main breaker open: no power. The brakes still work'), tone: 'info' });
  }
  /** The switches for the main breakers, over the driver. The line of notes says while they are open. */
  function breakers(open: boolean): void {
    const { tram } = service;
    if (paused || service.loose) return;
    tram.breakers(open);
    if (open) { takeOver(); if (tram.notch > 0) tram.setNotch(0); }
  }
  function doorButton(which: string): void {
    const open = service.tram.doorsOpen;
    const work = () => { takeOver(); service.workDoors(platformSide() ?? side); }; // the button, not the lever
    if (which === 'close') { if (open) work(); return; }
    if (open) { if (which === 'open') service.releaseRest(true); return; }
    const own = vehicle.rear ? -1 : 1; // from the back, the doors on its right are on the left
    if (which !== 'open' && vehicle.kind.plan.doors.every((d) => d.side === (which === 'left' ? own : -own))) return hud.notice({ text: say('This {} has doors on the {} only', say(sort()), say(which === 'left' ? 'right' : 'left')), tone: 'info' });
    const want = which === 'left' ? -1 : 1, there = service.atStop ? service.current!.site.side : undefined;
    if (which !== 'open' && there && there !== want) return hud.notice({ text: say('The platform is on the {}', say(there > 0 ? 'right' : 'left')), tone: 'info' });
    side = which === 'left' ? -1 : 1;
    work();
  }
  function use(action: string): void {
    if (action === 'boost') return boost(true);
    if (action === 'horn') return horn(true);
    if (action === 'cab:power' || action === 'cab:arm') return power();
    if (action === 'breaker:in' || action === 'breaker:out') return breakers(action === 'breaker:out');
    if (action === 'cab:automat') return breakers(!service.tram.cut);
    if (action === 'cab:startTest' && !paused && !service.loose && !service.tram.v) return void service.tram.sand();
    if (action === 'notch' || action.startsWith('cab:')) return;
    if (keys[action]) return act(action);
    if (paused) return;
    const stick = STICK.exec(action), sw = handles();
    if (stick) return moveStick(stick[1], stick[2] as DoorMode);
    if (action === 'doors:1' && !sw) { if (service.loose) return; takeOver(); side = 1; return service.workFront(); }
    if (action === 'creep') { if (service.tram.doorsOpen || service.tram.doors > 0) takeOver(); service.tram.creeps = true; return; }
    if (action.startsWith('doors:')) { const [, which, what] = action.split(':'); return sw && (what || which === 'lock' || which === '1') ? ownDoors(sw, which, what) : doorButton(which); }
    if (action === 'release') { if (service.tram.v > 0) return; service.tram.released = true; return hud.notice({ text: say('Holding brake off while you hold this: {} rolls if the track slopes', sort() === 'metro' ? say('the metro') : say('the tram')), tone: 'info' }); }
    if (action === 'points') { const now = service.points; if (now) return service.nudgePoints(now.chosen > 0 ? -1 : 1); return hud.notice({ text: say('No points to set here'), tone: 'info' }); }
    if (action === 'announce:out') { if (!caller.outside(service)) hud.notice({ text: say('Not in service on a line: nothing to announce'), tone: 'info' }); return; }
    if (action === 'sand') return act('KeyZ');
    if (action === 'bell:fast') return sound.bell(true);
    if (action === 'announce') caller.next(service);
  }
  function loosen(): void {
    hands.lift();
    if (!grip) return;
    if (grip.action === 'boost') boost(false);
    if (grip.action === 'horn') horn(false);
    if (grip.action === 'KeyB') sound.pling(false);
    if (grip.action === 'release') service.tram.released = false;
    if (grip.action === 'creep') service.tram.creeps = false;
    grip = flicked = undefined;
    vehicle.press(undefined, false);
  }
  function point(to?: CabControl): void {
    vehicle.hover(to?.action);
    canvas.style.cursor = to ? 'pointer' : '';
    hud.label(to && !walker ? cabHint(to.label) : to?.label, hovering?.clientX ?? innerWidth / 2, hovering?.clientY ?? innerHeight / 2);
  }

  const canvas = renderer.domElement;
  /** Who has the mouse: the picture, or the player with a cursor. */
  const gaze = new Look(canvas, document, {
    wants: () => running && !paused && !travel.open && !undo && !rests.open,
    lost: rest,
    changed: () => { loosen(); useHand(false); hovering = pressed = undefined; point(); hud.ready(false); hud.look(gaze.first, gaze.locked); },
    tell: (text) => hud.notice({ text, tone: 'info' }),
  }, matchMedia('(hover: hover) and (pointer: fine)').matches);
  hud.look(gaze.first, false);
  /**
   * The right hand goes there and pushes it, with whatever it holds, and it ticks. The button has done its work by then: this is only what is seen and
   * heard. `there` is told when the hand is on it and when it leaves. It is a tap, unless it is `held` until `loosen` or `letUp`. Says whether the hand goes.
   */
  function poke(touch: Touch, id: string, there?: (on: boolean) => void, held = false): boolean {
    if (!running || paused || !ownEyes()) return false;
    const tick = (up = false) => sound.tick({ control: touch.sort, tool: hands.tool, id, up });
    let on = false;
    spotted.setFromMatrixPosition(touch.at(touched)).applyMatrix4(camera.matrixWorldInverse);
    if (spotted.z > -0.15 || spotted.y > -spotted.z * Math.tan((camera.fov * Math.PI) / 360)) { tick(); return false; } // it is not in sight, or over the picture, where the arm would go past the eyes
    hands.press(touch, () => { on = true; there?.(true); tick(); }, () => { there?.(false); if (on) tick(true); });
    if (!held) hands.lift();
    keyed = undefined;
    return true;
  }
  const touched = new THREE.Matrix4(), spotted = new THREE.Vector3();
  /** The same for a control at the desk, which goes in only when the hand is there. */
  function reachFor(touch: Touch | undefined, action: string, held = false): boolean {
    if (!touch || !poke(touch, action, (on) => (on ? vehicle.finger(action, true) : vehicle.finger()), held)) return false;
    vehicle.finger(action, false);
    return true;
  }
  /** The key whose control the hand stays on until it is let go of. A newer one takes the hand from it. */
  let keyed: string | undefined;
  /** What does the same on this desk as a key (hands/desk.ts): rather one that is in the picture, and one for the hand before a pedal. */
  function onDesk(key: string): string | undefined {
    const { tram, doorMode: mode } = service, sw = handles();
    const to = sw && (tram.doorsOpen || (/^Key[IK]$/.test(key) && !service.atStop) ? sw.side : platformSide() ?? side); // the side that will be used
    const all = controlsFor(key, { open: tram.doorsOpen, stick: mode && { name: to ? (to < 0 ? 'left' : 'right') : 'mode', mode } });
    const there = all.flatMap((action) => { const touch = vehicle.touch(action); return touch ? [{ action, touch }] : []; });
    const lever = DOORS.test(key) && there.find(({ action }) => STICK.test(action)); if (lever) return lever.action; // also when it is out of the picture, as it is what moves
    return (there.find(({ touch }) => { const { x, y, z } = spotted.setFromMatrixPosition(touch.at(touched)).project(camera); return z < 1 && Math.abs(x) < 1 && Math.abs(y) < 1; }) ?? there[0])?.action ?? all[0];
  }
  /** For a key, or a button in the HUD: the hand pushes the same thing on the desk. The key itself does not wait for it. */
  function handTo(key: string, held = false): void {
    if (walker || driving || arrival || passage || (service.loose && key === 'KeyR')) return; // off its rails that key puts it back on them
    const action = onDesk(key);
    if (action && reachFor(vehicle.touch(action), action, held) && held) keyed = key;
  }
  function letUp(key: string): void { if (keyed === key) { keyed = undefined; hands.lift(); } }
  function take(on: CabControl, y: number): void {
    const touch = vehicle.touch(on.action); // before it moves
    grip = { action: on.action, y, notch: lever() }; pulled = 0; flicked = undefined;
    vehicle.press(on.action, true);
    reachFor(touch, on.action, true);
    use(on.action);
  }
  /** With the gun in hand: a button that is too far off to be pushed is shot. */
  const shoots = (x: number, y: number) => (hands.held === 'gun' ? !aimAt(x, y).button?.near : !!walker);
  function shootAt(e: PointerEvent): void { goal.set(...placeOf(e)); useHand(true); useHand(false); goal.set(0, 0); }
  canvas.addEventListener('pointerdown', (e) => {
    if (skipIn()) return void (pressed = undefined);
    pad.open(false);
    if (e.pointerType === 'touch' && fingers.down(e.pointerId, e.clientX, e.clientY) > 1) { // the second one: they pinch, and neither taps
      pressed = undefined;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* a very quick tap */ }
      return;
    }
    if (gaze.locked) {
      if (e.button !== 0) return;
      if (hands.wheel.open) return hands.wheel.choose();
      const to = walker ? faced() : undefined, on = walker ? undefined : reach(0, 0);
      if (to) to.use(); else if (on && !shoots(0, 0)) take(on, 0); else if (!on && walker && !shoots(0, 0)) aimAt(0, 0).button?.push(); else useHand(true);
      return;
    }
    if (e.button === 0 && e.pointerType === 'mouse' && gaze.click()) return; // it only takes the mouse
    const on = e.button === 0 ? beneath(e) : undefined;
    pressed = { x: e.clientX, y: e.clientY, what: walker && on && under, taken: !walker && !!on };
    if (!on) { if (e.button === 0 && e.pointerType === 'mouse' && hands.held === 'water') useHand(true); }
    else if (!walker) { if (shoots(...placeOf(e))) shootAt(e); else take(on, e.clientY); }
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a very quick tap */ }
  });
  // A drag looks around, wherever it starts on foot, so things are only taken, and what is in the hand only used, with a click. `taken`: it was for a button in the cab.
  let pressed: { x: number; y: number; what?: Offer; taken: boolean } | undefined;
  /** A tap on one of the passengers' buttons: by hand, or by a shot if it is too far off. */
  function tapped(e: PointerEvent): boolean {
    const { button } = aimAt(...placeOf(e)); if (!button || (!button.near && hands.held !== 'gun')) return false;
    if (button.near) button.push(); else shootAt(e); return true;
  }
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(end, (e) => fingers.up(e.pointerId));
  canvas.addEventListener('pointerup', (e) => {
    const still = pressed && e.button === 0 && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 6;
    if (still && paused && running) resume();
    else if (still && pressed && !pressed.taken && running && !paused) {
      if (pressed.what) pressed.what.use(); else if (walker && tapped(e)) { /* it was for a button */ } else if (!using) { useHand(true); if (hands.held === 'water') setTimeout(() => useHand(false), 350); else useHand(false); return void (pressed = undefined); } // a finger looks around, too, so it squirts by tapping
    }
    useHand(false); pressed = undefined;
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(end, () => { if (pressed) useHand(false); pressed = undefined; loosen(); });
  canvas.addEventListener('pointerleave', () => { hovering = undefined; point(); });
  canvas.addEventListener('pointermove', (e) => {
    if (gaze.locked) return;
    if (!canvas.hasPointerCapture(e.pointerId)) { hovering = e; return; } // looked into once a frame
    if (grip) { if (fingers.count > 1) return; if (grip.action === 'notch') drag(grip, grip.y - e.clientY); else if (STICK.test(grip.action)) flick(grip.y - e.clientY); return; }
    const { dx, dy, further } = e.pointerType === 'touch' ? fingers.move(e.pointerId, e.clientX, e.clientY) : { dx: e.movementX, dy: e.movementY, further: 1 };
    if (further !== 1) distance(further);
    if (dx || dy) swing(dx, dy, walker && CAMERAS[cam] !== 'free' ? 0.0035 : 0.003, 0.005);
  });
  // While the mouse is locked the cursor stands still, and only how far it would have gone is told.
  document.addEventListener('mousemove', (e) => {
    if (!gaze.locked) return;
    const dx = steady(e.movementX), dy = steady(e.movementY);
    if (hands.wheel.open) hands.wheel.steer(dx, dy);
    else if (!grip) swing(dx, dy, -0.0022, 0.0025);
    else if (STICK.test(grip.action)) flick(pulled -= dy);
    else if (grip.action === 'notch') {
      const step = innerHeight * PER_NOTCH; // no further than the controller goes, so that it turns back at once
      pulled = THREE.MathUtils.clamp(pulled - dy, (-6 - grip.notch) * step, (5 - grip.notch) * step);
      drag({ y: 0, notch: grip.notch }, pulled);
    }
  });
  /** Finding the button in the middle is some work, so it is done every third frame. A click looks again. */
  let frame = 0;
  /** How far up the controller has been pulled without a cursor. */
  let pulled = 0;
  /**
   * Turns the view by pixels of the mouse. `eyes` is radians for each where one looks from a place: more than 0 pulls the picture along,
   * less turns the way the mouse goes. `round` is the same for cameras that go round something.
   */
  function swing(dx: number, dy: number, eyes: number, round: number): void {
    const mode = CAMERAS[cam];
    if (mode === 'free') {
      if (!running) return;
      const to = { yaw: fly.y, pitch: fly.x };
      turn(to, dx * eyes, dy * eyes, -1.5, 1.5);
      fly.y = to.yaw; fly.x = to.pitch;
    } else if (passage || arrival) return; // the eyes go where they have to
    else if (walker && !wheeled()) {
      rideView.turned = performance.now(); if (!running) return;
      // Seen from outside, their pitch is that of the camera behind the ride: no lower than it goes, so that the way up begins at once.
      const outside = ridden() && !ownEyes(), most = outside ? rideView.steepest : 1.35;
      if (outside && dy * eyes < 0) walker.pitch = Math.min(walker.pitch, most);
      turn(walker, dx * eyes, dy * eyes, outside ? rideView.flattest : -1.35, Math.max(most, Math.min(1.35, walker.pitch)));
    }
    else {
      trail.turned = performance.now();
      // With only the middle to point with, one has to look further down for the pedal and the lowest buttons.
      if (mode === 'cab') turn(look, dx * eyes, dy * eyes, eyes < 0 && !driving && !walker ? -1.2 : Math.min(-0.7, look.pitch), 0.6, 2);
      else if (driving || wheeled()) turn(look, -dx * round, dy * round * 0.8, -0.2, 1.1);
      else turn(orbit, -dx * round, dy * round * 0.8, LOWEST, 1.4);
    }
  }
  /** The outside cameras go this much further off, by the mouse wheel or two fingers. */
  function distance(by: number): void {
    if (ridden() || fromBehind()) rideView.dist = THREE.MathUtils.clamp(rideView.dist * by, 2.6, 12); else if (driving || wheeled()) trail.dist = THREE.MathUtils.clamp(trail.dist * by, 4.5, 60); else orbit.dist = THREE.MathUtils.clamp(orbit.dist * by, 12, 160);
  }
  canvas.addEventListener('wheel', (e) => { if (hands.waving && ownEyes() && handy()) spin(e.deltaY); else distance(1 + e.deltaY * 0.001); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && running && !paused) { filmed(); rest(); } });

  const pixels = new Pixels(renderer, stage.smooth);
  /** How many pictures a second, and how sharp: see frames.ts. */
  let graphics: Graphics = 'balanced';
  const limit = new Limit(SETTINGS[graphics].fps);
  /** The canvas makes way for the town: its picture lies over it (`onStill`). */
  let hidden = false;
  function resize(): void {
    renderer.setPixelRatio(lean && home && !hidden ? Math.min(devicePixelRatio, lean.menu) : sharpness(devicePixelRatio, graphics)); // again, as the window may have gone to another screen
    renderer.setSize(innerWidth, innerHeight, false); showroom.again();
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  const report = $<HTMLDialogElement>('#report');
  report.addEventListener('cancel', (e) => e.preventDefault());
  report.addEventListener('close', () => { if (!home && !running) goHome(); }); // browsers let a second Esc close it all the same
  menu.onWeather = (w) => { if (w !== weather) setWeather(w); service.tram.weather = w; van?.setWeather(w); prepare(); }; // also in the middle of a drive
  menu.onTime = (to) => { sky.setTime(to); lamps(); };
  menu.onGraphics = (g) => { graphics = g; limit.fps = SETTINGS[g].fps; resize(); };
  menu.onPixels = (p) => { pixels.on = p === 'on'; };
  menu.onView = (fov) => { widen = fov - VIEW.normal; };
  // How far the world is drawn: the town, the fog, the sky and the camera's far plane together, at once.
  menu.onReach = (r) => {
    world.setReach(r);
    if (r === reachNow()) return;
    setReach(r); farOut();
    prepare();
  };
  menu.onChoice = (mode) => { choice = mode; prepare(); };
  traffic.onSound = (what, level) => sound[what](level);
  traffic.onImpact = (what) => sound.impact(what, shutIn());
  traffic.onBlow = (hard, at, speed) => { if (!driving && loose() && speed) sound.offHit('vehicle', speed, shutIn(), 0.65); if (!driving && (!walker || inTram())) blow.hit(hard); if (!driving && hard > 0.3) dented(at, hard * 0.6); };
  menu.onVehicle = (id, cars) => { showroom.show(id, cars); void fitOut(id, cars).catch(failed); };
  // The picture behind the menu is only of use while the vehicle is on show; once it has left, the city takes shape out of sight.
  menu.onPage = (page, dark) => { hidden = page === 'drive'; if (lean && home) resize(); if (page === 'drive') { canvas.style.visibility = 'hidden'; sky.setTime(dark); lamps(); } };
  /** The vehicle chosen, made with its cab while nobody touches the page: what is not ready in time is made after the click. */
  let fitting = 0;
  async function fitOut(id: Choosable, wish: Cars): Promise<void> {
    const turn = ++fitting, on = () => turn === fitting && home && !loading, calm = () => until(() => !on() || (quiet() && showroom.there));
    await calm(); if (!on() || !choice) return;
    if (id === 'car') return vanSoon();
    const kind = drawnAs(id, id === 'mx3000' && choice.kind !== 'car' ? carsFor(net, choice, wish).cars : 3);
    await modelSoon(kind, () => quiet() || !on()); await calm(); if (!on()) return;
    const out = garaged(kind); await calm(); if (on()) out.vehicle.fitOut();
  }
  const startDrive: StartMenu['onStart'] = (mode, w, tram, wish) => {
    if (w !== weather) setWeather(w);
    // The MX3000 as one unit or two: six cars only where they fit, and a word when it has to be three (sim/cars.ts).
    const { cars, note } = tram === 'mx3000' && mode.kind !== 'car' ? carsFor(net, mode, wish) : { cars: 3 as const, note: undefined };
    const met = mode.kind === 'car' ? meetAt(mode) : undefined;
    if (met && net.edges[met.edge].third) takeOut('mx3000', sixCall(net, met) ? 6 : 3); // from a metro station the van looks after a train
    else takeOut(mode.kind === 'car' ? lookedAfter(tram) : tram, cars);
    void start(mode).then(() => { if (note && wish === 6 && metroOn(mode)) hud.notice({ text: reword(note), tone: 'info', must: true }); goOn(); });
  };
  /** The page had to be loaded anew in the middle of this drive (src/resume.ts): it goes on from where it was. */
  const goOn = (): void => {
    const to = takePlace(); if (!to || home || walker) return;
    if (arrival) { arrival.skip(); begun(); }
    if (driving) van!.recover(to); else { service.tram.v = 0; toTrack(service, () => to); void settle(to).catch(failed); }
  };
  /** Whether a drive is on the metro's own track, where six cars were asked for: on tram tracks the menu says so itself. */
  const metroOn = (mode: Mode | CarShift): boolean => mode.kind === 'line' ? metroIds.has(mode.line) : mode.kind === 'free' && mode.site !== undefined && !!net.edges[net.stops.find((q) => q.id === mode.site)?.edge ?? -1]?.third;
  hud.onPoints = (option) => service.setPoints(option);
  $('#again').addEventListener('click', () => { report.close(); goHome(); void start(trip!); });
  $('#home').addEventListener('click', () => { report.close(); goHome(); });

  /** Around whom the other trams are real, and what can be seen: they come and go where nobody looks. */
  function watch(at: { x: number; z: number }) {
    const e = camera.matrixWorld.elements, { x, z } = CAMERAS[cam] === 'free' ? camera.position : at;
    return { x, z, sees: (px: number, pz: number) => { const dx = px - camera.position.x, dz = pz - camera.position.z; return -(dx * e[8] + dz * e[10]) > Math.hypot(dx, dz) * 0.3; } };
  }
  const othersNear = ({ x, z }: { x: number; z: number }) => fleet.runners.filter((r: Runner) => { const p = r.service.path.pose(r.service.tram.s); return Math.hypot(p.x - x, p.z - z) < 300; }).map((r) => viewOf(r.service)).concat(areas.terminal.views(x, z, 120)); // and the buses at the terminal

  /** The pedals and the wheel, for the van and for a tram off its rails. */
  function pedals(): Controls {
    const on = (...codes: string[]) => (codes.some((c) => held.has(c)) ? 1 : 0), hard = clamping();
    if (CAMERAS[cam] === 'free') return IDLE; // up there the keys fly
    return { gas: hard ? -1 : on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), turn: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), handbrake: !!on('Space'), boost: kicked || hard };
  }
  /** What stands in the street goes down before a car, and slows it by its weight. */
  function plough({ car, hull, mass }: Motor, t: number): void {
    const v = car.along, end = car.build.length / 2 - 0.57, left = knock.plough({ body: [end, 0, -end].map((k) => ({ x: car.x + car.dx * k, y: car.y, z: car.z + car.dz * k })), ahead: [], dx: car.dx, dz: car.dz, v }, t, mass, hull.r) / (v || 1); if (v && left !== 1) { car.vx *= left; car.vz *= left; }
  }
  /** One step of the cars from the menu that move, one of which the player may sit in. */
  function roll(t: number, about: TramView[]): void {
    if (!lot.moving.length) return; const car = wheeled(), c = car ? pedals() : IDLE;
    if (car) { plough(car, t); work += (c.gas + (c.boost && c.gas >= 0 ? 1 : 0) - work) * Math.min(1, t * 6); }
    lot.step(t, c, about, parkedVan()); if (car) bring(car);
  }
  /** The van while it waits, as something to run into. */
  const parkedVan = () => (van && driving && walker ? [van] : []);
  /** One frame of driving the van. */
  function drive(dt: number): void {
    const c = walker ? STANDING : pedals();
    for (let left = dt; left > 1e-6 && driving; left -= 0.05) { // small steps, or van and tram could pass through each other
      const t = Math.min(0.05, left);
      if (company!.step(t, walker ?? van!, fleet.ahead(service))) { tend(); fleet.makeRoom(service); }
      fleet.step(t, service, watch(walker ?? van!));
      const about = [viewOf(service), ...othersNear(walker ?? van!)];
      plough(van!, t);
      van!.step(t, c, ...about);
      roll(t, about); stroll(t, about);
    }
    if (!wheeled()) work += (c.gas + (c.boost && c.gas >= 0 ? 1 : 0) - work) * Math.min(1, dt * 6);
  }
  /** The bar, the pedals and the brakes. */
  function wants(): Wants {
    const on = (...codes: string[]) => (CAMERAS[cam] !== 'free' && codes.some((c) => held.has(c)) ? 1 : 0), go = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown');
    return { go, turn: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), brake: !!on('Space') || clamping(), boost: kicked && go >= 0 && CAMERAS[cam] !== 'free' };
  }
  /** Milliseconds in each picture for finding out what stands round whoever is on foot, before they jump. */
  const LEARNS = 1; let looked = false;
  /** With this far left to fall the parachute opens, metres. */
  const CHUTE_FROM = 4;
  /** One step on foot, by the keys held down. */
  function stroll(t: number, about: TramView[]): void {
    if (!walker) return;
    if (passage) { pass(t); return hands.step(t, false, false); }
    makeRoom(walker, t);
    if (wheeled()) return hands.step(t, using && ownEyes(), waving);
    if (rides?.busy) {
      surroundings().gather(walker, t);
      rides.step(t, wants(), walker, driving ? [...about, vanAsTram()] : about);
      visit.step(t, walker);
      return hands.step(t, using && CAMERAS[cam] !== 'free', waving);
    }
    const on = (...codes: string[]) => (CAMERAS[cam] !== 'free' && codes.some((c) => held.has(c)) ? 1 : 0), was = walker.walked;
    // With the arrow keys one can turn as well, for those without a mouse.
    walker.yaw += (on('ArrowLeft') - on('ArrowRight')) * t * 2.2;
    const struck = surroundings().stroll(walker, t, { ahead: on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), side: on('KeyD') - on('KeyA'), run: kicked, hold: CAMERAS[cam] !== 'free' && (down.has('Space') || held.has('Space')) }, about, [...parkedVan(), ...lot.standing]);
    lift.enter(walker, t);
    if (walker.air > 0.55 && walker.height > CHUTE_FROM && rides) rides.drop(walker);
    if (struck && performance.now() - struckAt > 4000) { struckAt = performance.now(); sound.crash(0.4); const w = walker, bus = about.some((t) => t.bus && t.body.some((p) => Math.hypot(p.x - w.x, p.z - w.z) < 6)); hud.notice({ text: say(bus ? 'Hit by a bus' : 'Hit by a tram. Look both ways: trams always win'), tone: 'bad' }); }
    visit.step(t, walker);
    hands.step(t, using && CAMERAS[cam] !== 'free', waving);
    if (Math.floor(was / 0.78) !== Math.floor(walker.walked / 0.78)) sound.footstep(visit.inside || (weather === 'snow' && !inTram()));
  }
  /** The van while it waits, as something to ride into. */
  function vanAsTram(): TramView { const { x, y, z, dx, dz } = van!; return { body: [1.4, -1.4].map((k) => ({ x: x + dx * k, y, z: z + dz * k })), ahead: [], dx, dz, v: 0 }; }
  let work = 0;
  const STANDING = { ...IDLE, handbrake: true };

  /** One frame of the tram off its rails. It only sets off with the doors shut, so they close when it is asked to. */
  function wander(l: OffRails, dt: number): void {
    breaking.shift()?.();
    const { tram } = service, wants = walker ? STANDING : pedals();
    if (tram.boards && wants.gas) service.toggleDoors();
    const c = !tram.wild && (tram.doorsOpen || tram.doors > 0) ? STANDING : wants, brakes = c.gas * l.v < 0 || (c.handbrake && !l.helm.drifting);
    surroundings().gather(l.pose(l.v < 0 ? service.tram.type.length : 0), dt);
    for (let left = dt; left > 1e-6; left -= 0.05) { const v = knock.plough(ours(), Math.min(0.05, left), tram.mass); if (!l.fall) l.v = v; l.step(Math.min(0.05, left), c); ram(); }
    if (l.fall) { falling(l.fall, dt, brakes); return; }
    const end = l.pose(l.v < 0 ? tram.type.length : 0); if (Math.abs(l.v) > 3 && damage.inside(end.x, end.z)) l.v *= Math.exp(-dt * (tram.boost ? HURT.boosted.drag : HURT.drag)); // through rubble
    if (tram.boost && l.v > 0) l.v *= damage.ahead(end, l.v, end.dx, end.dz, surroundings().ground.walls) || 1;
    service.drift(dt, Math.abs(l.v), brakes ? -1.5 : Math.abs(c.gas) * 1.2);
    tram.setNotch(brakes ? -5 : Math.abs(c.gas) * 5);
    tram.boost = c.boost && c.gas >= 0; tram.superbrake = c.boost && c.gas < 0;
  }
  /** Seen from the cab until that is under water, and then from outside. J goes back to both. */
  let dived = false;
  /** One frame of it on its way down, or lying there. The motors have nothing to say any more. */
  function falling(f: Fall, dt: number, brakes: boolean): void {
    const { tram } = service; service.drift(dt, f.fast, 0); tram.setNotch(brakes ? -5 : 0); tram.boost = tram.superbrake = false;
    if (CAMERAS[cam] === 'cab' && !walker && !driving && f.under > 0.62) { dived = true; view(CAMERAS.indexOf('orbit')); }
  }
  /** Whoever our tram runs into goes up in the air, and it does not even slow down. */
  function ram(): void {
    const l = loose() ?? homing(), v = l ? speedOf(l) : service.tram.v, met = v ? fleet.hit(service) : undefined;
    if (!met) return;
    // Where the two are closest.
    const { body: mine, dx, dz } = ours(), theirs = viewOf(met.service).body;
    let best = Infinity, at = mine[0], on = mine[0];
    for (const p of mine) for (const q of theirs) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < best) { best = d; at = q; on = p; } }
    const hit = { x: (at.x + on.x) / 2, y: at.y, z: (at.z + on.z) / 2, vx: dx * v, vz: dz * v };
    if (loose()) sound.offHit('vehicle', Math.abs(v), shutIn());
    fleet.remove(met); dented(hit, 1);
    traffic.disaster(trams.blowUp(met, hit), hit);
    hud.notice({ text: say('Line {} is gone! Everybody got out by parachute', met.trip.line), tone: 'good' });
    jolt = 1;
  }
  /** How much the picture still shakes after an explosion. */
  let jolt = 0;
  /** The nod when the tram hits a car. */
  const blow = new Blow();

  function advance(dt: number): void {
    if (!walker) hands.step(dt, using && ownEyes(), waving);
    service.bold = !lift.on; if (service.tram.doorSwitch) service.tram.doorSwitch.away = !!walker && !lift.on;
    if (driving) return drive(dt);
    if (arrival) return rollIn(dt);
    const home = homing(), off = !!service.loose;
    if (home) comeHome(home, dt); else if (off) wander(loose()!, dt); else {
      const { tram } = service, hard = clamping() && !walker;
      tram.superbrake = hard;
      if (hard) { auto = tram.boost = false; tram.setNotch(0); } else if (kicked && !walker && !tram.boost) boost(true);
    }
    const steps = Math.max(1, Math.ceil(dt * 60)), guide = lift.on ? lift.drive(dt) : auto ? fleet.ahead(service) : undefined;
    for (let i = 0; i < steps && !service.finished && !off; i++) {
      if (guide) autopilot(service, guide);
      service.step(dt / steps);
      ram();
    }
    fleet.step(dt, service, watch(walker ?? service.path.pose(service.tram.s)));
    if (walker) {
      const { tram, path } = service;
      if (!passage && !oneEnd() && (saloon.inside ? saloon.past : vehicle.about)) turnAbout();
      saloon.leaf = vehicle.gate;
      saloon.ride(walker, (back) => path.ride(tram.s - vehicle.behind(back)), vehicle.side, tram.doorsOpen, dt);
      const about = [{ ...ours(), body: saloon.spine }, ...othersNear(walker)];
      for (let left = dt; left > 1e-6; left -= 0.05) { const t = Math.min(0.05, left); roll(t, wheeled() ? [ours(), ...about.slice(1)] : about); stroll(t, about); }
      if (!inTram()) { const w = walker, [one, two] = [() => shots.learn(w, LEARNS), () => w.tops!.ahead(w, LEARNS)], first = (looked = !looked); if (!(first ? one : two)()) (first ? two : one)(); }
      if (lift.on && !inTram()) lift.leave();
    } else if (lot.moving.length) { const about = [ours(), ...othersNear(lot.moving[0])]; for (let left = dt; left > 1e-6; left -= 0.05) roll(Math.min(0.05, left), about); }
    caller.step(service);
    if (walker && !inTram() && !visit.inside) caller.stand(walker.x, walker.z, performance.now() / 1000);
    if (service.finished && running && !walker) { // whoever is out for a walk gets the report on coming back
      running = false; const done = service; setTimeout(() => { if (service === done) hud.report(done, autoUsed); }, 1800); }
  }

  const target = new THREE.Vector3(), eye = new THREE.Vector3();
  let rush = 0, course = 0, /** How far the outside camera has gone over to how it follows a tram off its rails, 0 to 1. */ strayed = 0, /** And from the middle to the front bogie of one that is led by it. */ lead = 1;
  /** The metro's tubes and the trams', for the outside cameras underground: see camera/tunnel.ts. */
  const tubes = new Tubes(net);
  /** How far over the land the one round a tram stays, metres. */
  const LAND = 0.6;
  const calm = new Steady();
  /** Where the outside cameras are: as far off and at the angle the player has set. See camera/clear.ts. */
  const round = new Round({ height: (x, z) => world.height(x, z) }, tubes);
  /** The height for the camera where it is now, out of the ground, and of a tunnel's roof if it is in one: see world/land.ts. In a tube with what it looks `at`, under that tube's roof. */
  const clearOf = (up: number, from?: number, at?: { x: number; y: number; z: number }): number => {
    const { x, y, z } = camera.position, t = at && tubes.after(x, y, z, at, (a, b) => world.height(a, b));
    const h = world.height(x, z) ?? -1e3; return t ? Math.max(t.low, Math.min(t.high, y)) : round.deep ? lens(x, y, z, h, up, from) : Math.max(y, aloft(x, y, z, h, up));
  };
  /** What hides that vehicle from the camera gives way, and the vehicle does not: `line` runs along its middle, and it reaches `wide` from that. */
  let sees = 1;
  function giveWay(line: Seen['line'], wide: number, ground: number, much: number): void {
    camera.updateMatrixWorld(); if (much > 0) clearView(camera, { line, round: wide, ground, below: world.height(camera.position.x, camera.position.z) ?? ground, dist: camera.position.distanceTo(target), much });
  }
  /** Places the camera behind whoever goes freely, taken to go on as now. */
  function trailing(dt: number, { x, y, z }: { x: number; y: number; z: number }, yaw: number, wish: Wish, { vx, vz, y: on }: { vx: number; vz: number; y: number }, beside: Beside): void {
    const still = paused || travel.open ? 0 : 1, h = world.height(x, z) ?? 0;
    round.place(camera.position, dt, (t) => { const a = x + vx * t, b = z + vz * t, up = t ? (world.height(a, b) ?? h) - h : 0; return { x: a, y: y + up, z: b, yaw, under: round.under(a, on + up, b) }; }, { ...wish, v: wish.v * still }, beside);
    sees = Math.max(0, Math.min(1, sees + (round.deep ? -dt : dt) * 2)); // a tunnel's own walls stay
  }
  /** Where the camera behind somebody on foot looks, a little late. */
  const from1 = { y: 0 };
  function follow(dt: number): void {
    const ride = ridden();
    if (walker && ride) {
      const eyes = ownEyes();
      rideView.camera(paused || travel.open ? 0 : dt, camera, walker, ride, eyes, (from, yaw, wish) => trailing(dt, from, yaw, { ...wish, far: 1.2, v: ride.v }, { vx: ride.dx * ride.v, vz: ride.dz * ride.v, y: ride.y }, { land: 0.4 }));
      if (!eyes) { target.set(ride.x, rideView.height + 1.25, ride.z); camera.position.y = clearOf(0.4, target.y, target); camera.lookAt(target); const on = (k: number) => ({ x: ride.x + ride.dx * k, y: ride.y + 0.9, z: ride.z + ride.dz * k }); giveWay([on(0.8), on(0), on(-0.8)], 0.9, ride.y, sees); }
      camera.updateMatrixWorld();
      return;
    }
    if (walker && passage) {
      const { course, t, rear } = passage, p = course.at(t), at = saloon.at(p.x, p.d, undefined, p.base);
      camera.position.set(at.x, at.y + p.up, at.z);
      camera.rotation.set(p.pitch + (rear ? -1 : 1) * p.hold * saloon.climbs(p.d), at.yaw + p.turn, 0, 'YXZ');
      camera.updateMatrixWorld();
      return;
    }
    if (walker && fromBehind()) {
      const { pace } = walker, high = walker.y + 1.25, under = rides?.flight ? 3 * THREE.MathUtils.smoothstep(rides.flight.age, 0.6, 1.8) : 0; /* all of the parachute is seen */ from1.y = Math.abs(high - from1.y) > 2 || !watched() ? high : from1.y + (high - from1.y) * (1 - Math.exp(-dt * 11)); target.set(walker.x, from1.y, walker.z);
      trailing(dt, target, walker.yaw, { pitch: 0.24 - walker.pitch, dist: (rideView.dist + under) * NEARER, up: 0.15, far: 1.2, v: walker.speed }, { vx: pace.x, vz: pace.z, y: walker.y }, { land: 0.4 });
      target.set(walker.x, from1.y, walker.z); camera.position.y = clearOf(0.4, target.y, target); camera.lookAt(target); const at = { x: walker.x, y: walker.y + 0.9, z: walker.z }; giveWay([at, at, at], 0.9, walker.y, sees);
      return;
    }
    if (walker && !wheeled()) {
      // Eyes rise and fall a little with every step.
      camera.position.set(walker.x, walker.y + WALK.eye + Math.sin(walker.walked * 8) * 0.012 - (watched() ? walker.dip : 0), walker.z);
      camera.rotation.set(Math.max(-1.45, Math.min(1.45, walker.pitch + (walker.climbing && watched() ? walker.climbing.pose().nod : 0))), walker.yaw, 0, 'YXZ');
      camera.updateMatrixWorld();
      return;
    }
    const { car, model } = wheeled() ?? van!, inside = CAMERAS[cam] === 'cab';
    // From the seat, looking round by hand lasts a moment; then the road ahead comes back. From outside the view stays as the player has it.
    if (inside && car.speed > 3 && performance.now() - trail.turned > 2500) { look.yaw -= Math.atan2(Math.sin(look.yaw), Math.cos(look.yaw)) * Math.min(1, dt * 3); look.yaw = Math.atan2(Math.sin(look.yaw), Math.cos(look.yaw)); look.pitch *= 1 - Math.min(1, dt * 3); }
    if (inside) return model.seat(camera, look.yaw, look.pitch);
    // In a slide it looks half the way the van goes, so that one sees where it will end up.
    const askew = Math.atan2(-car.vx, -car.vz) - car.yaw, off = Math.atan2(Math.sin(askew), Math.cos(askew)), behind = car.yaw + (car.along > 4 ? off * 0.45 * Math.min(1, (car.along - 4) / 4) : 0) - trail.yaw;
    trail.yaw += Math.atan2(Math.sin(behind), Math.cos(behind)) * Math.min(1, dt * (1.5 + car.speed * 0.25));
    const a = trail.yaw + look.yaw, up = 0.2 + look.pitch;
    trail.y = Math.abs(car.y - trail.y) > 3 ? car.y : trail.y + (car.y - trail.y) * Math.min(1, dt * 11); // kerbs and landings shake the van, not the view
    target.set(car.x, trail.y + 1.5, car.z);
    const along = (s: number, y: number) => ({ x: car.x + Math.sin(car.yaw) * s, y: car.y + y, z: car.z + Math.cos(car.yaw) * s });
    trailing(dt, target, a, { pitch: up, dist: trail.dist * NEARER, up: 0.4, far: 1.6, v: car.speed }, { vx: car.vx, vz: car.vz, y: car.y }, { own: { body: [-1.5, 0, 1.5].map((s) => along(s, 0)), half: 1.15, high: 2.4 }, land: 0.7 });
    camera.position.y = clearOf(0.7, target.y, target);
    camera.lookAt(target); giveWay([along(-1.7, 1.1), along(0, 1.1), along(1.7, 1.1)], 1.75, car.y, sees);
  }
  const gazes = new THREE.Quaternion(), glance = new THREE.Euler();
  function aim(dt: number): void {
    const { tram, path: track } = service, mode = CAMERAS[cam];
    // The view stretches in a boost, and eases back.
    const wheels = wheeled() ?? (driving && !walker ? van : undefined), riding = mode !== 'free' && ridden(), push = riding ? (kicked && riding.v > 4 ? 0.5 : 0) : mode === 'free' || (walker && !wheels) ? 0 : wheels ? (clamping() ? (wheels.car.speed > 1 ? -0.5 : 0) : Number(kicked)) : tram.superbrake ? (tram.v > 1 ? -0.5 : 0) : Number(tram.boost);
    rush += (push - rush) * Math.min(1, dt * 5);
    trail.haste += ((wheels && mode !== 'free' ? Math.min(1, wheels.car.speed / 65) : riding ? Math.max(0, Math.min(1, (riding.speed - 5) / 7)) : 0) - trail.haste) * Math.min(1, dt * 3);
    const seated = passage && mode !== 'free' ? passage.course.at(passage.t).hold : 0; // the view from the seat is wider
    const fov = (riding && ownEyes() ? RIDE_FOV : FOV[mode] + (FOV.cab - FOV.orbit) * seated) + widen + (Math.abs(rush) > 0.01 ? rush * 16 : 0) + (trail.haste > 0.01 ? trail.haste * 9 : 0);
    const near = riding ? 0.07 : walker?.climbing && mode !== 'free' ? 0.08 : inTram() && mode !== 'free' ? 0.09 : 0.15; // the walls in the saloon are close
    if (camera.fov !== fov || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
    round.begin(); noView();
    if ((driving || walker) && mode !== 'free') return follow(dt);
    // It goes over to that by and by, and back again once the tram has driven onto the rails.
    strayed = service.loose ? Math.min(1, strayed + dt * 1.6) : Math.max(0, strayed - dt * 0.8);
    const away = strayed * strayed * (3 - 2 * strayed), drawn = isTrain(vehicle.kind.plan), half = tram.type.length / 2;
    // Off the rails one drives a train's first car, so that is what the outside camera follows. An SL79 is led by its front bogie, but seen by its middle when it backs.
    lead += (Number(((loose() ?? homing())?.v ?? 0) > -0.3) - lead) * Math.min(1, dt * 3);
    const { rollsAtHinge, axles } = vehicle.kind.plan, front = half + (drawn ? CAR_MIDDLE - half : rollsAtHinge ? (axles[0][1] - half) * lead : 0) * away;
    const mid = track.pose(tram.s - front);
    target.set(mid.x, calm.view(dt, away, mid.y) + 1.8, mid.z);
    if (mode === 'free') flyCamera(dt);
    else if (mode === 'cab') {
      vehicle.cab.updateMatrixWorld(true);
      camera.position.copy(vehicle.cab.localToWorld(eye.set(0, 2.2, 0)));
      if (loose()?.fall) camera.quaternion.copy(vehicle.cab.quaternion).multiply(gazes.setFromEuler(glance.set(look.pitch - 0.1, look.yaw, 0, 'YXZ'))); // it goes over with the cab
      else camera.rotation.set(vehicle.cab.rotation.x - (vehicle.rear ? 0.3 : 0.1) + look.pitch, vehicle.cab.rotation.y + look.yaw, 0, 'YXZ'); // the desk at the back is low
    } else if (mode === 'orbit') {
      // Off the rails it takes its time to come round.
      // A tram that bends is seen most of all from behind its nose, or one could not see where it is going round.
      const off = !!service.loose, nose = off && !drawn && (loose() ?? homing())!.v > -0.3 ? track.pose(tram.s - 2) : mid, to = Math.atan2(-mid.dx, -mid.dz), bent = Math.atan2(-nose.dx, -nose.dz) - to;
      const next = Math.max(0, comesRound - dt / 4), soft = (k: number) => k * k * (3 - 2 * k); // four seconds, from rest to rest
      const turn = to + Math.atan2(Math.sin(bent), Math.cos(bent)) * 0.7 - course;
      if (!loose()?.fall) course += Math.atan2(Math.sin(turn), Math.cos(turn)) * (off || strayed ? Math.min(1, dt * (4.5 + 25 * (1 - away))) : comesRound ? 1 - soft(next) / soft(comesRound) : 1);
      comesRound = next;
      const a = course + orbit.yaw, dist = orbit.dist * (farther(tram.type.length) * (1 - away) + away);
      // How far off it is and from what angle it looks is the player's, whatever stands there: that gives way (giveWay).
      const s = tram.s - front, v = paused || travel.open ? 0 : tram.v;
      round.place(camera.position, dt, (t) => {
        if (off) return { x: target.x + mid.dx * v * t, y: target.y, z: target.z + mid.dz * v * t, yaw: a };
        const q = Math.max(0, Math.min(track.end, s + v * t)), p = t ? track.pose(q) : mid;
        return { x: p.x, y: p.y + 1.8, z: p.z, yaw: a + Math.atan2(-p.dx, -p.dz) - to };
      }, { pitch: orbit.pitch, dist, far: 1.6, v }, { own: ours(), land: LAND, tube: true });
      if (arrival) { const p = track.ride(tram.s - tram.type.length - COMES.back); camera.position.set(p.x - p.dz * COMES.side, p.y + COMES.up, p.z + p.dx * COMES.side); }
      camera.position.y = clearOf(LAND);
      if (loose()?.fall) { const w = around?.ground.water(camera.position.x, camera.position.z), t = around?.ground.water(target.x, target.z); if (w !== undefined) camera.position.y = Math.max(camera.position.y, w + 1.4); if (t !== undefined) target.y = Math.max(target.y, t + 0.3); } // not under water
      // Underground, and on the way to a portal, it follows the train along the tube instead.
      const under = service.loose ? undefined : tubes.view(track, tram.s - tram.type.length, tram.type.length, Math.min(20, Math.max(5, orbit.dist * 0.25 + 2)), { eye: camera.position, look: target }, dt, (x, z) => world.height(x, z));
      if (under) { camera.position.set(under.eye.x, under.eye.y, under.eye.z); target.set(under.look.x, under.look.y, under.look.z); }
      camera.lookAt(target);
      const up = (p: { x: number; y: number; z: number }) => ({ x: p.x, y: p.y + 1.8, z: p.z }), [a3, b3, c3] = [0, 0.5, 1].map((k) => up(track.pose(tram.s - k * tram.type.length))), bend = [0.25, 0.75].map((k) => { const p = up(track.pose(tram.s - k * tram.type.length)), q = k < 0.5 ? a3 : c3; return Math.hypot(p.x - (q.x + b3.x) / 2, p.z - (q.z + b3.z) / 2); }); // on a tight curve it lies beside its line
      giveWay([a3, b3, c3], 2.1 + Math.max(...bend), mid.y, under ? tubes.open : 1);
    } else {
      if (tram.s > postAt + 45 || tram.s < postAt - 120) { // the tram has gone by: move up the line
        postAt = Math.min(track.end, tram.s + 60);
        const ground = (x: number, z: number) => world.height(x, z), { s, eye } = tubes.lineside(track, tram.s, postAt, ground) ?? Tubes.trackside(track, tram.s, postAt, ground); // in a tube, under its roof
        postAt = s; post.set(eye.x, eye.y, eye.z);
      }
      camera.position.copy(post);
      const f = track.pose(tram.s - 6);
      camera.lookAt(f.x, f.y + 1.8, f.z);
    }
  }

  /** The van itself, its instruments, and the panels about it. */
  function drawCar(dt: number, still: boolean): void {
    const v = van!, { car } = v, near = v.near(), { line } = company!.trip, away = awayFrom(walker ?? car);
    v.model.update(car, { inside: CAMERAS[cam] === 'cab' && !walker, manned: !walker, beacon: v.beacon, wet: weather !== 'clear', panel: { kmh: Math.round(car.kmh), gear: car.reversing ? 'R' : car.speed < 0.2 ? 'P' : 'D', near: near.name, tram: `Line ${line}, ${Math.round(away / 10) * 10} m` } }, still ? 0 : dt);
    drawAbout(car, car.kmh);
    beaconButton.setAttribute('aria-pressed', String(v.beacon));
  }
  /** The cars from the menu, and what the one that is driven has on its panels. */
  function drawLot(dt: number, still: boolean): void {
    if (hud.map.marks !== MARKS || lot.slots.length) { const marks = lot.slots.flatMap(({ car, thing }) => { const at = car ?? thing; return !at || at === lot.on || at === rides?.thing ? [] : [{ x: at.x, z: at.z, r: 7, color: '#f0a63c' }]; }); hud.map.marks = marks.length ? [...MARKS, ...marks] : MARKS; }
    if (!lot.slots.length) return;
    yard.shine(lot); yard.draw(lot, still ? 0 : dt, camera.position, { inside: CAMERAS[cam] === 'cab', panel: ({ car }) => { const { line } = driving && company ? company.trip : { line: service.mode.kind === 'line' ? service.mode.line : '' }; return { kmh: Math.round(car.kmh), gear: car.reversing ? 'R' : car.speed < 0.2 ? 'P' : 'D', near: surroundings().near(car).name, tram: `${line ? `Line ${line}` : 'Your tram'}, ${Math.round(awayFrom(car) / 10) * 10} m` }; } });
  }
  /** How far the middle of the tram is from a place. */
  function awayFrom(p: { x: number; z: number }): number { const m = service.path.pose(service.tram.s - service.tram.type.length / 2); return Math.hypot(m.x - p.x, m.z - p.z); }
  /** The panels for whoever is off the rails: where they are, where the tram is, and what is in reach. */
  function drawAbout(vehicle: { x: number; z: number; dx: number; dz: number }, kmh: number): void {
    const who = walker ?? vehicle, { tram, path, mode } = service, trip = mode.kind === 'line' ? { line: mode.line, to: net.lines.find((l) => l.id === mode.line)!.dirs[mode.dir].to } : { line: '', to: '' };
    const note = service.finished ? say('at the terminus') : tram.doorsOpen ? (service.current && Math.abs(service.toStop) < 8 ? say('at a stop') : say('doors open')) : tram.v < 0.3 ? say('standing') : say('on its way');
    hud.updateCar({ kmh: ridden()?.kmh ?? wheeled()?.car.kmh ?? kmh, near: surroundings().near(who), tram: { ...trip, away: inTram() ? 0 : awayFrom(who), note, sort: sort() } }, paused);
    const body: number[] = [];
    for (let d = 0; d <= tram.type.length; d += 5) { const p = path.pose(tram.s - d); body.push(p.x, p.z); }
    if (walker) {
      const o = offer();
      const seat = bySeat(), v = seat && CAMERAS[cam] !== 'free' ? (seat === 'rear' ? say('Take the desk at the back') : say('Take the driver’s seat')) : undefined;
      hud.updateWalk(visit.inside && !paused ? say('Record shop, Møllergata 1') : '', paused || travel.open ? {} : { E: o?.label, V: v }, visit.sale, driving || !!seat);
      if (!hovering) visit.point(o);
    }
    const up = flown();
    hud.map.drawCar(up ?? who, streetsBy(up ?? who), { p: body, color: '#5aa9e6' }, up && who);
  }
  /** The free camera as a place on the map: up there the player is where it is, and not with the vehicle. */
  function flown(): { x: number; z: number; dx: number; dz: number } | undefined {
    return CAMERAS[cam] === 'free' ? { x: camera.position.x, z: camera.position.z, dx: -Math.sin(fly.y), dz: -Math.cos(fly.y) } : undefined;
  }
  /** The streets for the map, around a place. */
  const streetsBy = ({ x, z }: { x: number; z: number }) => [-400, 0, 400].flatMap((dx) => [-400, 0, 400].map((dz) => world.roads(x + dx, z + dz))).filter((l, i, all) => l.length && all.indexOf(l) === i).concat(areas.terminal.lanes(x, z));
  const beaconButton = $('#car-buttons [data-key=KeyL]');

  /** The sections of our tram when it is off its rails, for people to get out of its way. */
  function sweeps(): { x: number; z: number; dx: number; dz: number; back: number; ahead: number; room: number }[] {
    const l = loose() ?? homing();
    const { length } = service.tram.type, n = Math.round(length / 7), parts = Array.from({ length: n }, (_, i) => 4 + (i * (length - 8)) / (n - 1));
    return l ? parts.map((d, i) => { const p = l.pose(d), way = l.v < 0 ? -1 : 1, first = i === (way > 0 ? 0 : n - 1); return { x: p.x, z: p.z, dx: p.dx * way, dz: p.dz * way, back: 5, ahead: first ? 6 + Math.abs(l.v) : 5, room: 3 }; }) : [];
  }
  /** The player as the drivers of other trams see them. Nobody makes out who walks about in our own tram. */
  function met(): Player | undefined {
    const car = wheeled(); if (car) return { x: car.x, y: car.y + 1.5, z: car.z, dx: car.dx, dz: car.dz, kind: 'van' };
    if (walker) return inTram() ? undefined : { x: walker.x, y: walker.y + WALK.eye, z: walker.z, dx: -Math.sin(walker.yaw), dz: -Math.cos(walker.yaw), kind: 'foot' };
    if (driving) { const { x, y, z, dx, dz } = van!.car; return { x, y: y + 1.5, z, dx, dz, kind: 'van' }; }
    const { position: p, rotation: r } = vehicle.cab;
    return { x: p.x, y: p.y + 2.2, z: p.z, dx: -Math.sin(r.y), dz: -Math.cos(r.y), kind: 'tram' };
  }
  /** How the points lie in this picture, by node. */
  const lie = new Map<number, number>();
  function draw(dt: number): void {
    showroom.again(); // its picture goes
    const { tram } = service, still = paused || travel.open;
    vehicle.furnish(!!walker && !driving);
    // The trip first, so that the cab's screens have it from the first frame of a run (WEST: they said "Ikke på linje" till the next).
    const { next } = service;
    if (!driving) vehicle.setTrip(service.mode.kind === 'line' ? { time: service.time, late: service.delay, stops: service.route.slice(next, next + 6).map((r, i) => ({ name: r.site.name, at: service.timetable[next + i] })) } : undefined);
    if (!driving && CAMERAS[cam] === 'cab') vehicle.setAhead(service.loose ? undefined : aheadOf(service, auto, paused));
    vehicle.auto = auto;
    vehicle.update(tram, service.limit, !driving && CAMERAS[cam] === 'cab' && (running || service.finished), dt);
    lift.look();
    if (lift.on && !passage) lift.draw(still ? 0 : dt); else if (driving || walker || passage || CAMERAS[cam] === 'cab') vehicle.vacate(); else vehicle.man(tram, still ? 0 : dt); // the player in their seat, seen from outside
    if (van) van.model.group.visible = driving || lift.fromVan;
    drawLot(dt, still); const wheels = wheeled();
    if (driving) drawCar(dt, still);
    else if (walker) drawAbout(walker, 0); // and the speed of whatever is driven
    aim(dt); thins?.step(givingWay()); placed('camera', ...camera.position, ...camera.quaternion);
    if (jolt > 0.01) { // after a big bang
      if (!still) jolt *= Math.exp(-dt * 2.2);
      const k = CAMERAS[cam] === 'cab' ? 0.05 : 0.02;
      camera.rotateX((Math.random() - 0.5) * k * jolt); camera.rotateZ((Math.random() - 0.5) * k * jolt);
    }
    if (!still) blow.step(dt);
    if (blow.at && CAMERAS[cam] !== 'free') { const eyes = ownEyes(); camera.rotateX(blow.at * (eyes ? -0.022 : -0.006)); if (eyes) camera.translateZ(blow.at * -0.05); }
    areas.dipper.tick(still ? 0 : dt, walker);
    if (hands.wheel.open && !handy()) hands.wheel.close();
    visit.hands.visible = hands.group.visible = myself.group.visible = figure.group.visible = false;
    const ride = ridden(), thing = rides?.thing, off = walker && rides?.flight;
    if (ride && thing) moving.bike(ride.x, ride.y, ride.z, ride.dx, ride.dz);
    if (ride && thing) rideView.update(still ? 0 : dt, ride, { eyes: ownEyes(), busy: !!hands.held || hands.waving, waves: hands.waving, color: traffic.tint(thing), city: !!thing.city, since: rides!.since }); else rideView.hide();
    traffic.flyer = off && walker ? { x: walker.x, y: walker.y, z: walker.z, yaw: walker.yaw, age: off.age, seen: !ownEyes() } : undefined;
    if (walker && !ride && !wheels && CAMERAS[cam] !== 'free') visit.carry(still ? 0 : dt, camera, walker, hands.busy);
    // The player's own body, whose right arm the hand is on. On a bicycle and a scooter it is another one (src/ride/grip.ts).
    turnedTo(ride && walker ? walker.yaw - ride.yaw : walker && !wheels ? 0 : look.yaw, (wheels ? look : walker ?? look).pitch, walker?.climbing ? Math.max(...walker.climbing.pose().hands.map((h) => h.holds)) : 0); // on foot the body turns too
    const mine = !ownEyes() || ride || passage ? undefined : wheels ? wheels.model : walker ? myself : driving ? van!.model : vehicle, rests = !mine ? undefined : mine === myself ? myself.update(still ? 0 : dt, walker!, camera.position.y) : (mine as Vehicle).arm(myArm);
    if (CAMERAS[cam] !== 'free') hands.update(still ? 0 : dt, camera, { walked: walker?.walked ?? 0, seat: !walker || !!ride || !!wheels, eyes: ownEyes(), arm: rests });
    if (walker?.climbing) hands.group.visible = false; // both hands are needed
    mine?.rests(!hands.out || !!walker?.climbing);
    if (walker && !ownEyes() && !ride && !wheels && !passage && !off) { myself.update(still ? 0 : dt, walker, walker.y + WALK.eye - walker.dip, true); myself.group.visible = false; figure.update(still ? 0 : dt); }
    hud.eyes(ownEyes());
    traffic.walker = inTram() || wheels ? undefined : walker; // nobody brakes for those on board
    world.setSignals((i) => service.calledAspect(i) ?? fleet.aspect(i) ?? service.signalAspect(i));
    // The way ahead of the player, but where another tram is about to pass first, its way.
    lie.clear();
    for (const p of service.path.laid(tram.s, 600)) lie.set(p.node, p.edge);
    for (const r of fleet.runners) if (r.service.tram.v > 0) for (const p of r.service.path.laid(r.service.tram.s, 45)) lie.set(p.node, p.edge);
    for (const p of service.path.laid(tram.s, 45)) lie.set(p.node, p.edge);
    for (const [node, edge] of lie) world.setPoints(node, edge);
    const rest = (o: Service): boolean => { // standing with open doors, or for long
      if (o.tram.v > 0.05 || !moved.has(o)) moved.set(o, o.time);
      return o.tram.v <= 0.05 && (o.tram.doorsOpen || o.time - moved.get(o)! > 20);
    };
    const along = (o: Service, rests = rest(o)) => (o.loose ? [] : alongTrain(o.tram.type.length)).map((part) => { const { edge, dir, s } = o.path.locate(o.tram.s - part * o.tram.type.length); return { link: { edge, dir }, s, rests }; });
    lineSignals.update(camera.position, along(service), () => fleet.runners.flatMap((r) => along(r.service)));
    if (walker ?? (driving ? van : undefined)) areas.crossings.bar(surroundings().ground.walls, walker ?? van!.car);
    pointSignals.update(camera.position, service.pointsShown(fleet.runners.map((r) => r.service)));
    world.update(camera.position, dt);
    trams.fly(still ? 0 : dt, (x, z, y) => { const h = world.height(x, z); return h === undefined ? h : support(x, y, z, h); }, (p) => traffic.burst(p));
    trams.update(camera.position, (scene.fog as THREE.Fog).far, fleet.runners, still ? 0 : dt, met());
    vehicle.ride(service, still ? 0 : dt, camera, !driving && !walker && CAMERAS[cam] === 'cab' && (running || service.finished));
    traffic.update(camera.position, ours(), running && still ? 0 : dt, driving ? van : undefined, othersNear(camera.position), lot.moving);
    const heard = listen();
    sound.passes(heard.others, !running || still, inTram() || (!walker && CAMERAS[cam] === 'cab'));
    sound.crossing(areas.crossings.ringing, !running || still, !walker || inTram());
    // While it rolls with its doors open those on the platform keep back, and then go to where the doors are now.
    const { barred } = service.tram, at = service.tram.doorsOpen && !barred ? service.current : undefined; service.tram.clear = !vehicle.riders.between;
    if (rolled && !barred && at && service.tram.doorsOpen) stops.overshoot = service.shiftAt(at.site) - service.toStop; rolled = barred;
    stops.update(camera.position, (id) => service.waiting(id), at && { site: at.site.id, left: service.toBoard }, still ? 0 : dt, vehicle.riders);
    depots.update(camera.position);
    landmarks.update(camera.position);
    square.update(camera.position);
    areas.update(camera.position, still ? 0 : dt, [...(driving ? [van!] : sweeps()), ...lot.moving, ...hands.wetting, ...(ride ? rides!.passing : [])]);
    rockets.step(still ? 0 : dt, 1 - 0.88 * moving.dark); sound.rocket(still ? Infinity : rockets.nearest(camera.position)); shots.marks.update(camera.position); run(still ? 0 : dt); strewn(still ? 0 : dt); damage.light = 1 - 0.88 * moving.dark; damage.update(camera.position, still ? 0 : dt);
    knock.dark = moving.dark > 0.05; knock.update(camera.position, still ? 0 : dt, () => (driving ? othersNear(camera.position) : [ours(), ...othersNear(camera.position)]));
    fallout.update(camera.position, dt, inTram() ? saloon : undefined, shelter.around(camera.position.x, camera.position.z));
    const c = wheels ? { x: wheels.x + wheels.dx * 25, y: wheels.y, z: wheels.z + wheels.dz * 25 } : walker ? walker : driving ? { x: van!.x + van!.dx * 25, y: van!.y, z: van!.z + van!.dz * 25 } : service.path.pose(tram.s + 25);
    const lamps = wheels ?? (driving ? van : undefined); if (lamps) sky.beam({ x: lamps.x + lamps.dx * 2, y: lamps.y, z: lamps.z + lamps.dz * 2, dx: lamps.dx, dz: lamps.dz }, 1);
    else sky.beam(vehicle.front, [0, 1, 1.8][vehicle.beam], vehicle.kind.glow?.front ?? SL18_AT);
    sky.update(camera.position, c, still ? 0 : dt, roofed(), running ? dt * Math.min(1, (limit.fps || 60) / 60) : 0); // a picture held back on purpose is not a slow one
    if (walker && !wheels) {
      const { u, v } = toPlace(camera.position.x, camera.position.z);
      if (inTram()) { const { visible } = myself.group; myself.group.visible = false; carry.spare(() => vehicle.renderMirrors(renderer, scene)); myself.group.visible = visible; }
      sound.walk(visit.inside ? -1 : Math.hypot(u - 6.5, v), weather, still, driving ? undefined : { tram, inside: inTram(), near: inTram() || awayFrom(walker) < 30 }, heard);
      sound.ride(ride && { make: ride.make, v: ride.v, work: ride.work, pedalling: ride.pedalling, braking: ride.braking, airborne: ride.airborne, slide: ride.slide, rough: ride.rough }, weather, still);
      // Again every frame, as it is the player who moves and not only the mouse.
      if (gaze.locked) hud.ready(!!faced(false), CAMERAS[cam] !== 'free'); else if (hovering) { const to = pressed ? undefined : beneath(hovering); point(to); visit.point(to ? under : offer(false)); }
    } else if (wheels ?? driving) {
      const { car, horn, model } = wheels ?? van!;
      sound.drive({ v: car.along, vy: car.vy, work, slide: car.slide, braking: car.braking, airborne: car.airborne, inside: CAMERAS[cam] === 'cab', horn, electric: !!wheels && !!lot.at?.make.electric, quiet: !!wheels && !!lot.at?.make.form }, weather, still);
      if (CAMERAS[cam] === 'cab') { hands.group.visible = false; carry.spare(() => model.renderMirrors(renderer, scene)); hands.group.visible = true; }
      hud.ready(false, CAMERAS[cam] === 'cab');
    } else {
      sound.update(tram, service.path.curvature(tram.s), weather === 'rain', !running || still, !!service.loose, service.loose ? 0 : [0, 0.5, 1].filter((k) => net.edges[service.path.locate(tram.s - k * tram.type.length).edge].tunnel).length / 3, !service.loose && !!net.edges[service.path.locate(tram.s).edge].third, heard);
      if (running || service.finished) { const up = flown(); hud.update(service, auto, paused); thumbs(); hud.map.drawTram(service, up, up && streetsBy(up)); $('#hud').classList.toggle('cab', CAMERAS[cam] === 'cab'); $('#hud').classList.toggle('told', vehicle.tells && !service.loose); }
      const ahead = service.points?.s! - tram.s < 200 ? service.points : undefined;
      vehicle.setPoints(ahead && { right: ahead.chosen > 0, locked: ahead.locked });
      vehicle.setStopRequest(service.stopRequested);
      if (gaze.locked) { if (!grip && !(frame = (frame + 1) % 3)) { const on = reach(0, 0); point(on); hud.ready(!!on, CAMERAS[cam] === 'cab'); } } else if (hovering && !grip) { point(hovering.buttons ? undefined : beneath(hovering)); hovering = undefined; }
      if (CAMERAS[cam] === 'cab' && running) { hands.group.visible = false; carry.spare(() => vehicle.renderMirrors(renderer, scene)); hands.group.visible = true; }
    }
    ahead.look();
    renderer.render(scene, camera);
  }

  /** How far round the eyes everything is indoors: a whole tram, the shop, or a cab. */
  /** Where the ear is, for src/audio.ts: next to the tram being driven, and to the others near by. */
  function listen() {
    const eye = camera.position, m = camera.matrixWorld.elements, right = { x: m[0], z: m[2] }, { tram, path, loose } = service, out = !!walker || CAMERAS[cam] !== 'cab';
    const body = (o: Service) => [0, 0.25, 0.5, 0.75, 1].map((k) => (o.loose ?? o.path).pose(o.loose ? k * o.tram.type.length : o.tram.s - k * o.tram.type.length));
    const under = (world.height(eye.x, eye.z) ?? -Infinity) > eye.y + 2.5, edge = net.edges[path.locate(tram.s).edge], others: Passer[] = [];
    for (const r of fleet.runners) {
      const { service: o } = r, t = o.tram, p = o.path.pose(t.s - t.type.length / 2), tube = !!net.edges[o.path.locate(t.s).edge].tunnel;
      if (Math.hypot(p.x - eye.x, p.z - eye.z) > REACH + t.type.length / 2 || tube !== under) continue; // the hill is in between
      others.push({ id: o, type: t.type, v: t.v, work: t.effort / t.type.maxAccel, ...nearest(body(o), eye, right) });
      if (running && out && !inTram()) caller.other(r, () => nearest(body(o), camera.position, right).away);
    }
    return {
      others, ear: inTram() ? { place: 'saloon' as const } : out ? { place: 'out' as const, ...nearest(body(service), eye, right) } : { place: 'cab' as const, airy: !vehicle.kind.plan.gate || vehicle.gateOpen, windy: vehicle.drafty },
      ground: groundOf(edge), gaps: loose ? [] : switches.passed(path, tram.s, tram.type.length), snow: weather === 'snow', under, hall: under ? halls.at(eye) : 0, town: townAt(eye.x, eye.z), floor: loose ? slides() : undefined,
    };
  }
  function roofed(): number {
    if (CAMERAS[cam] === 'free') return 0;
    if (walker && !wheeled()) return visit.inside ? 20 : inTram() ? 36 : 0;
    return CAMERAS[cam] === 'cab' ? (driving || walker ? 1.8 : 2.6) : 0;
  }

  await breathe();
  const travel = new Travel(net, {
    service: () => service,
    car: () => (driving ? van : undefined),
    opened: letGo,
    closed: () => { if (running && paused) rest(); },
    drawn: complete,
    moved: async (to, told) => {
      sound.hush();
      look = { yaw: 0, pitch: 0 }; postAt = -Infinity;
      if (CAMERAS[cam] === 'free') view(driving ? 1 : 0);
      paused = false;
      board(); lot.clear(); hands.settle();
      if (driving) {
        await world.ready(to.x, to.z, told).catch(failed);
        van!.park(to);
        trail.yaw = van!.car.yaw;
        return;
      }
      await settle(to, told);
    },
  });

  await breathe();
  setWeather('clear');
  await breathe();
  // Shaders for what is still hidden would otherwise be made on sight, with the picture standing still.
  ahead.look();
  stage.leave(); resize();
  let last = performance.now(), full = 0; // pictures with no time to spare
  const stir = new Stir(window);
  /** Where the player's vehicle was in the last picture for which all went well. */
  let well: Spot = service.path.pose(0);
  stage.place = () => (home ? undefined : well);
  /** Whatever may be to blame for errors in picture after picture is cleared away, and the vehicle is back on the rails or the street where it was. Each step by itself, as any of them may be what goes wrong. */
  function rescue(): void {
    if (home || loading) return;
    const back = well, step = (does: () => void) => void carry.part(does);
    if (undo) { const over = undo; undo = undefined; step(over); caption.show(false); }
    if (lift.on) step(() => lift.leave());
    step(board); walker = passage = undefined;
    if (arrival) { arrival.skip(); begun(); }
    for (const o of [lot, fleet, trams, shots, damage, knock, rockets]) step(() => o.clear()); // the other trams come again by the timetable
    step(() => vehicle.mend());
    breaking.length = 0; stops.overshoot = jolt = 0; blow.stop(); dived = auto = false;
    if (driving) step(() => van!.recover(back));
    else step(() => { service.tram.v = 0; toTrack(service, () => back); void settle(back).catch(failed); });
    rush = course = strayed = trail.haste = 0; lead = 1; if (van) trail.yaw = van.car.yaw; round.rest();
    step(() => view(driving ? 1 : 0));
    hud.notice({ text: driving ? say('Back on the street') : say('Back on the tracks'), tone: 'info' });
  }
  const carry = new CarryOn([rescue, () => { if (home || loading) return; rescue(); goHome(); }]);
  askWhat(() => { const { x, z } = well; return `${home ? 'menu' : walker ? 'on foot' : driving ? 'van' : typeOf(worn)}${service.loose && !home ? ', off the rails' : ''}, ${CAMERAS[cam]}, ${weather}, at ${Math.round(x)} ${Math.round(z)}`; });
  /** One step on. What is nowhere afterwards would never get anywhere again. */
  function onwards(dt: number): void {
    advance(dt); awaited(dt); well = whereabouts();
  }
  function whereabouts(): Spot {
    const { tram, path } = service, p = driving ? van! : path.pose(tram.s), { x, y, z, dx, dz } = p;
    placed(driving ? 'van' : 'tram', x, y ?? 0, z, dx, dz, tram.s, tram.v); if (walker) placed('player', walker.x, walker.y, walker.z);
    return { x, y, z, dx, dz };
  }
  /** Nothing is drawn or heard from nowhere, or the sounds and the cameras, which go on from where they were, would never get away from there again. */
  function nowhere(): boolean { try { whereabouts(); return false; } catch { return true; } }
  /** The picture. If something for it goes wrong, the town is still drawn as it stands. */
  function shown(dt: number): void {
    const to = renderer.getRenderTarget(); if (carry.part(() => (undo ? film(dt) : draw(dt)))) return;
    renderer.setRenderTarget(to); placed('camera', ...camera.position, ...camera.quaternion); renderer.render(scene, camera);
  }
  renderer.setAnimationLoop((now) => {
    if (stage.lost) return sound.sleep(true);
    const began = performance.now(); carry.part(() => gaze.update());
    if (!limit.due(now)) return;
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); // the first can be from before now, in a tab that was hidden
    last = now; carry.part(() => picture(dt, began)); carry.done(dt);
  });
  function picture(dt: number, began: number): void {
    if (home) { stage.turn(dt); if (quiet() && !loading) ahead.look(); sound.passes([], true); return sound.update(service.tram, 0, false, true); } // until it has died away
    if (running && !paused && !travel.open && !undo && !carry.part(() => onwards(dt)) && nowhere()) return;
    // Under the map nothing shows, and in a pause nothing moves unless the player moves it: the last picture stays up meanwhile.
    if (travel.covers) { sound.passes([], true); return sound.update(service.tram, 0, false, true); }
    if (paused && stir.still(1000)) return sound.rest();
    pixels.show(camera, () => shown(dt)); // not in draw(), so that __sim.draw() shows the models as they are
    if (passage && !myself.ready) myself.prepare(); // it is needed as soon as they are up
    else if (running && !loading && !undo && !travel.open && !service.loose && (performance.now() - began < 9 || ++full % 4 === 0) && !areas.busy && !world.stats.queued) { if (!myself.ready) return myself.prepare(); const { x, z } = walker ?? (driving ? van! : service.path.pose(service.tram.s)); knock.ahead(x, z); }
  }
  hud.show(false);
  menu.tell(); // what has been chosen so far
  reached('town ready'); menu.onStart = startDrive; // until the handover is complete, start.ts queues an early click

  if (import.meta.env.DEV) {
    // For checking things from the console: __sim.advance(60) skips a minute, __sim.camera(1) changes camera.
    Object.assign(window, { __sim: { ahead,
      get service() { return service; }, get van() { return van; }, get company() { return company; }, get driving() { return driving; }, get walker() { return walker; }, get body() { return myself; }, get passage() { return passage; }, get arrival() { return arrival; }, get saloon() { return saloon; }, get vehicle() { return vehicle; }, takeOut, swap, rests, lift, showroom, menu, stops, areas, visit, hands, rideView, get rides() { return rides; }, lot, yard, fetchOne, enter, getOut, useHand, waveHand, act, gaze, faced, fleet, trams, held, travel, camera3d: camera, net, network, world, traffic, renderer, pixels, scene, sky, begin, patrol, setWeather: (w: Weather) => { setWeather(w); van?.setWeather(w); },
      fire, shots, damage, knock, rockets, get show() { return show; }, get filming() { return !!undo; }, film, awaited, shopHit, aimAt, reach, get pushes() { return pushesOf(vehicle.kind); }, look: (yaw: number, pitch: number) => { look = { yaw, pitch }; },
      advance: (t: number, dt = 0.1) => { for (let i = 0; i < t / dt - 1e-6; i++) advance(dt); }, draw: (dt = 0.016) => stage.smooth.show(() => draw(dt)),
      auto: (on = true) => { auto = on; autoUsed ||= on; }, camera: (i: number) => { cam = i; postAt = -Infinity; }, aim: (from: number[], to: number[]) => { cam = CAMERAS.indexOf('free'); camera.position.set(from[0], from[1], from[2]); camera.lookAt(to[0], to[1], to[2]); fly.setFromQuaternion(camera.quaternion, 'YXZ'); }, orbit: (o: Partial<typeof orbit>) => { orbit = { ...orbit, ...o }; }, round,
    } });
  }
}

/** Rain or snow in a box that wraps around the camera. */
function precipitation() {
  const N = 5000, R = 28, pos = new Float32Array(N * 6), geo = new THREE.BufferGeometry();
  const seed = Float32Array.from({ length: N * 3 }, () => Math.random() * 2 * R);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = falling(new THREE.LineBasicMaterial({ color: '#c6d3da', transparent: true, opacity: 0.35, fog: false }));
  const snow = falling(new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, fog: false }));
  const points = new THREE.LineSegments(geo, rain);
  points.frustumCulled = false;
  let kind: Weather = 'clear', t = 0;
  const wrap = (v: number) => ((v % (2 * R)) + 2 * R) % (2 * R) - R;
  return {
    points,
    setWeather(w: Weather) { kind = w; points.visible = w !== 'clear'; points.material = w === 'snow' ? snow : rain; },
    update(c: THREE.Vector3, dt: number, roof?: { covers(x: number, y: number, z: number): boolean }, bridges?: Shelter) {
      if (kind === 'clear') return;
      t += dt;
      const fall = kind === 'snow' ? 1.6 : 11, len = kind === 'snow' ? 0.07 : 0.4;
      for (let i = 0; i < N; i++) {
        const drift = kind === 'snow' ? Math.sin(t + i) * 0.5 : 0;
        const x = wrap(seed[i * 3] + drift - c.x), y = wrap(seed[i * 3 + 1] - t * fall - c.y), z = wrap(seed[i * 3 + 2] - c.z);
        // Keep the weather outside the cab, and the saloon.
        const near = x * x + z * z < 5 || roof?.covers(c.x + x, c.y + y, c.z + z) || bridges?.covers(c.x + x, c.y + y, c.z + z) ? 1e4 : 0;
        const o = i * 6; // one by one, as 5000 little lists in every picture are half a millisecond
        pos[o] = c.x + x + near; pos[o + 1] = c.y + y; pos[o + 2] = pos[o + 5] = c.z + z; pos[o + 3] = pos[o] + (kind === 'snow' ? len : 0); pos[o + 4] = pos[o + 1] + len;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

