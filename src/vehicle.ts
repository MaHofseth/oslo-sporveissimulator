import type { Ahead } from './sim/ahead';
import { moving, SL18_AT } from './shade/lamps';
import * as THREE from 'three';
import type { Pieces } from './breath';
import { solidity } from './world/struck';
import { steady } from './shade/cabin';
import { behind } from './vehicle/old/behind';
import { under } from './shade/under';
import type { RailView } from './sim/types';
import { festive, type Livery } from './livery';
import { numberOf } from './oldlines';
import type { Service } from './sim/service';
import { REAR } from './body/outside';
import { type Arm, placed } from './body/seated';
import type { Touch } from './hands/press';
import type { Tram } from './sim/tram';
import type { CabControl, Shown, Trip } from './vehicle/cab';
import { takes } from './vehicle/gate';
import type { DoorLamps } from './vehicle/sl79/doorlamps';
import { KINDS, type Controls, type Inside, type TramKind } from './vehicle/kinds';
import { Christmas } from './vehicle/christmas';
import { crackle, crumbs, looks, partAt, parts, roomOf, same, without, type Shattered } from './vehicle/glazing';
import { BENT, boxAbout, Dents, type More } from './vehicle/dents';
import type { Dent } from './world/damage/cut';
import { CabDoor } from './vehicle/door';
import { deskFor, deskSoon } from './vehicle/desks';
import { FarCab } from './vehicle/farcab';
import { Driver } from './vehicle/driver';
import { ME } from './vehicle/driver/cast';
import { Lights } from './vehicle/lights';
import { Mirrors } from './vehicle/mirrors';
import { RoomMirror } from './vehicle/roommirror';
import { Pantograph } from './vehicle/pantograph';
import { Saloon, saloonSoon } from './vehicle/saloon';
import { Signs, signMaterial } from './vehicle/signs';
import type { Pose } from './sim/types';
import { coupledAfter, frames, lay, opens, strewn, type Frame } from './vehicle/plan';
import { Riders } from './vehicle/riders';
import { slid } from './vehicle/riders/plan';

/** One door leaf, or one panel of a folding one: where the leaf hangs, which way it reaches from its edge, and how. A panel hangs on the frame (0) or on the one before (1). */
/** How finely a rocket's dent is folded. */
const FOLDS = 5;
/** A pane that has been hit. Its room is that in its section, or on its leaf of a door. */
interface Pane { section: number; box: THREE.Box3; leaf?: Leaf; shots: number; /** The last one. */ by?: object; gone?: boolean; crack?: THREE.Mesh; heap?: THREE.Mesh }
interface Leaf { /** Of the plan's doors. */ door: number; section: number; x: number; z: number; dir: number; width: number; leaf: number; at: number; joint?: 0 | 1; skew?: { x: number; yaw: number; z: number } }

/** A tram of some type and its cab interior. Purely visual: position comes from the simulation. */
export class Vehicle {
  static built = 0;
  /** Whose part something is, if it is one of a tram's. */
  static of(o: THREE.Object3D | null): Vehicle | undefined { for (; o; o = o.parent) { const v = ALL.get(o); if (v) return v; } return undefined; }
  readonly group = Object.assign(new THREE.Group(), { userData: { vehicle: true } });
  /** Cab frame: local -z is forward, origin at rail level under the driver. */
  readonly cab = new THREE.Group();
  /** The autopilot drives it: the driver's hand is off the controller. */
  auto = false;
  /** Which side the platform is on: 1 right, -1 left. */
  doorSide = 1;
  /** Driven from the small desk at the back (`plan.shunt`): laid on the track the other way round, with its nose last. As the tram says. */
  rear = false;
  /** Its tail leads on the track: driven from the back, or its ends were changed while it still rolls the way it did. */
  turned = false;
  /** Drawn with its nose at the tail, as the player is on foot nearer to the cab there (`turnAbout`). What leads and what the doors are called stays as it was. */
  about = false;
  private readonly sections: THREE.Bone[];
  private readonly doors: Leaf[] = [];
  private readonly wide: number;
  private readonly leaves: THREE.InstancedMesh[][];
  private doorGap = 0;
  /** How far open each of the plan's doors is; `doorGap` is the most of them. */
  private readonly gaps: number[] = [];
  /** How far open one of the plan's doors is, 0 to 1, on a side. */
  open(door: number, side: number): number { return side === this.side ? this.gaps[door] ?? 0 : 0; }
  private readonly lies: Frame[];
  private readonly signs: Signs;
  private readonly skeleton: THREE.Skeleton;
  private readonly bellows: THREE.Object3D;
  /** None on a train that takes its power from a third rail. */
  private readonly pantograph?: Pantograph;
  /** Only the tram being driven needs working controls and mirrors. */
  private driver?: { controls: Controls; mirrors: Mirrors; lights: Lights; room?: RoomMirror; /** The cab at the other end, where there is one like it. */ far?: FarCab; /** The rain and the wiper. */ glass?: THREE.Object3D };
  /** Counts the mirrors' pictures, which take turns. */
  private turn = 0;
  /** The lamps of its other end, lit while it rolls that way though one sits in this. */
  private others?: Lights;
  /** The desk at the back (`plan.shunt`). It stands at the end of the last section, and is there whenever the inside is shown. */
  private shunt?: Controls;
  private readonly trim: THREE.Mesh;
  /** The door to the front cab, once it has been opened, and how far open it is and is to be. */
  private cabDoor?: CabDoor;
  private ajar = 0;
  private wish = 0;
  private readonly fronts: THREE.Mesh[] = [];
  /** The same at the other end. */
  private readonly tail: { door?: CabDoor; ajar: number; wish: number; lies: THREE.Object3D; walls: THREE.Mesh[] } = { ajar: 0, wish: 0, lies: new THREE.Object3D(), walls: [] };
  /** The pantograph is at the other end. */
  private armAft = false;
  /** Whether the desks' screens have been painted yet, and whether that at the back is close enough to be seen. */
  private painted = false; private nearBack = false;
  /** The saloon behind the driver, for a cab with glass in the wall at its back, and whether it can be seen just now. */
  private saloonBehind?: THREE.Mesh;
  /** And what is seen beside it of the steps at the first door. */
  private entry?: THREE.Mesh;
  private readonly rearWall = new THREE.Box3();
  private looksBack = false;
  private eyes?: THREE.Camera;
  private furnished = false;
  private lent?: FarCab;
  private seated = false;
  private warm = false;
  private christmas?: Christmas;
  private atDesk?: Driver;
  private people?: Riders;
  private saloon?: Inside;
  /** What the lamps' glass is part of in front and at the back, where that is white at one end and red at the other; and whether they have changed places. */
  private readonly lamps: THREE.Mesh[] = []; private changed = false;
  /** What stays where it is when the drawing is turned about, though it is not the same seen from both ends: the shells that are the same way round as those at the other end, and all that `Inside` adds. */
  private readonly shells: THREE.Object3D[] = []; private fittings: THREE.Object3D[] = [];
  /** What the windows mirror to those inside, drawn only while somebody is there to see it. */
  private readonly panes: { body: THREE.Group; geometry: THREE.BufferGeometry; material: THREE.Material; mesh?: THREE.Mesh; /** In the leaves of that door. */ door?: { index: number; side: number } }[] = [];
  private destination = { line: '', text: 'Ikke i trafikk' };
  private points: Shown['points'];
  private trip?: Trip;
  private ahead?: Ahead;
  private stopRequest = false;
  private readonly fleet: number;
  private readonly dents: Dents;

  private readonly doorLamps?: DoorLamps;
  /** `track` is another one when the player and a driver of the fleet change trams. */
  constructor(public track: Pick<RailView, 'pose'>, readonly kind: TramKind = KINDS.sl18) {
    const m = kind.model(), { material } = m, { plan } = kind, { sections, eye } = plan, last = sections.length - 1;
    this.sections = sections.map(() => new THREE.Bone()); this.lies = frames(plan); this.wide = m.wide;
    ALL.set(this.group, this);
    this.fleet = kind.numbers[0] + (Vehicle.built++ % kind.numbers[1]);
    this.doorLamps = kind.doorLamps && new kind.doorLamps(this.sections, kind.first);
    this.signs = new Signs(this.fleet, kind.ink);
    const sign = signMaterial(this.signs.texture);
    const mesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, shadow = false) => {
      const o = new THREE.Mesh(geo, mat);
      o.castShadow = shadow;
      parent.add(o);
      return o;
    };
    m.parts.forEach((part, i) => {
      const s = this.sections[i], body = new THREE.Group();
      if (part.turned) body.rotation.y = Math.PI; // the back half is the front half turned round
      if (!part.turned === !m.parts[last - i].turned) this.shells.push(body);
      mesh(body, part.paint, material.paint, true);
      const lit = mesh(body, part.room ? steady(part.lit, part.room) : part.lit, part.room ?? material.lit);
      if (part.panes) {
        const { geometry, material: glass, doors } = part.panes, way = part.turned ? -1 : 1, all = plan.doors.map((d, index) => ({ index, d })).filter(({ d }) => d.section === i); this.panes.push({ body, geometry, material: glass });
        for (const o of doors) { const away = (d: number) => Math.abs(d - sections[i].centre - way * o.z), { index } = all.reduce((a, b) => (away(b.d.d) < away(a.d.d) ? b : a)); this.panes.push({ body, geometry: o.geometry, material: glass, door: { index, side: way * o.side } }); }
      }
      const glass = mesh(body, part.glass, material.glass); glass.renderOrder = 1;
      if (!plan.oneWay && (!i || i === last) && m.parts[0].lit !== m.parts[last].lit) this.lamps.push(lit);
      if (!i) this.fronts.push(lit, glass); if (i && i === last) this.tail.walls.push(lit, glass);
      if (part.signs) mesh(body, part.signs, sign).renderOrder = 2;
      // The cab at the back, and those in the middle where two units are coupled: each the front one's, turned round or not.
      if ((i === last && !plan.oneWay) || coupledAfter(plan, i) || (i > 0 && coupledAfter(plan, i - 1))) { const o = mesh(body, m.trim, material.trim); o.position.set(eye[0], 0, eye[1] - sections[0].centre); if (i === last) this.tail.walls.push(o); }
      part.paint.computeBoundingBox(); const { min, max } = part.paint.boundingBox!, shade = under(max.x - min.x - 0.1, max.z - min.z, 0.6);
      shade.position.z = (min.z + max.z) / 2; body.add(shade);
      s.add(body);
      s.rotation.order = 'YXZ';
      this.group.add(s);
    });

    // The bellows bend with the sections either side: each end follows its own section.
    const bellows = new THREE.SkinnedMesh(m.bellows, material.bellows);
    bellows.castShadow = true;
    bellows.frustumCulled = false; // its bounds would be those of wherever it was first drawn
    this.skeleton = new THREE.Skeleton(this.sections, sections.map((s) => new THREE.Matrix4().makeTranslation(0, 0, -s.centre)));
    bellows.bind(this.skeleton, new THREE.Matrix4());
    this.group.add(this.bellows = bellows);
    if (kind.arm) this.group.add((this.pantograph = new Pantograph(this.sections[kind.arm.section], material.arm, kind.arm)).mesh);

    const count = m.leaves.map(() => 0);
    for (const door of plan.doors) for (const x of [1, -1]) if (opens(door, x)) for (const dir of [-1, 1]) {
      const { section, d, leaf: width, single, skew } = door, z = d - sections[section].centre;
      if (kind.folds) { // each hinged to its edge of the opening, and reaching for the middle, or a single one for the other edge
        if (single && dir === single) continue;
        const leaf = x * dir < 0 ? 1 : 0;
        for (const joint of [0, 1] as const) this.doors.push({ door: plan.doors.indexOf(door), section, x, z: z + dir * width, dir: -dir, width: single ? width * 2 : width, leaf: leaf + joint * 2, at: count[leaf + joint * 2]++, joint, skew: skew && { ...skew, z } });
        continue;
      }
      if (single && dir !== single) continue;
      const leaf = single && m.leaves.length > 2 ? 2 : x * dir > 0 ? 1 : 0; // turned round for the left side, so the leaves swap; a single door may have a shape of its own
      this.doors.push({ door: plan.doors.indexOf(door), section, x, z: single ? z - dir * width : z, dir, width: single ? width * 2 : width, leaf, at: count[leaf]++, skew: skew && { ...skew, z } });
    }
    this.leaves = m.leaves.map((l, i) => [l.paint, l.glass].map((geo, k) => {
      const o = new THREE.InstancedMesh(geo, k ? material.glass : material.leaf, count[i]);
      o.frustumCulled = false; o.castShadow = !k; o.renderOrder = k;
      this.group.add(o);
      return o;
    }));

    this.trim = mesh(this.cab, m.trim, material.trim);
    this.dents = new Dents(this.sections, { mesh: this.trim, place: new THREE.Matrix4().makeTranslation(eye[0], 0, eye[1] - sections[0].centre) }, () => this.cabGlass());
    this.cab.rotation.order = 'YXZ';
    this.group.add(this.cab);
  }

  /** What the displays on the outside and the radio in the cab show. */
  setDestination(line: string, text: string): void {
    line = numberOf(line); // an old line has its year in its id
    this.destination = { line, text };
    this.signs.set(line, text);
  }

  /** The next points ahead, if any: which way they lie, and whether they can still be set from the cab. */
  setPoints(state?: { right: boolean; locked: boolean }): void { this.points = state; }

  /** The next stops and how late the tram is, for the timetable screen. Nothing when not on a line. */
  setTrip(trip?: Trip): void { this.trip = trip; }
  /** The next stop, for the screen in the cabs that say it. */
  setAhead(ahead?: Ahead): void { this.ahead = ahead; }
  /** Whether the cab one drives from says it. */
  get tells(): boolean { return !!this.desk?.tells; }
  /** Somebody walks about in or near it, and gets to see what its inside is really like. */
  furnish(on: boolean): void {
    this.furnished = on;
    on ||= this.rear && this.seated; // the desk at the back stands in the saloon
    if (on) this.fitOut();
    if (on && !this.saloon) {
      const had = new Set(this.sections.flatMap((s) => s.children));
      this.saloon = this.kind.inside?.(this.sections) ?? new Saloon(this.sections); this.fittings = this.sections.flatMap((s) => s.children.filter((o) => !had.has(o))); this.hang();
    }
    if (on) this.saloon!.show(this.destination.line, this.destination.text, this.trip);
    if (this.saloon) this.saloon.visible = on;
    for (const p of this.panes) {
      if (on && !p.mesh) { p.body.add((p.mesh = new THREE.Mesh(p.geometry, p.material))); p.mesh.renderOrder = 1; p.mesh.userData.pane = true; if (this.dents.any) this.dents.gather(this.sections.findIndex((s) => s.children.includes(p.body))); }
    }
    this.mirrors = on; this.mirrorIn();
  }
  private mirrors = false;
  /** What the panes mirror of the saloon is seen from inside, and in a doorway only while its door is shut. */
  private mirrorIn(): void { for (const { mesh, door } of this.panes) if (mesh) mesh.visible = this.mirrors && !(door && this.open(door.index, door.side) > 0.02); }
  /** How far open the door between the front cab and the saloon is, 0 to 1. Without one it is always open. */
  get gate(): number { return this.kind.plan.gate ? this.ajar : 1; }
  /** Whether it is open, or about to be. */
  get gateOpen(): boolean { return !this.kind.plan.gate || this.wish > 0; }
  /** Opens or shuts it, or as far as one says; with `now` it is there at once. It stays so whoever comes and goes. */
  openGate(to: number, now = false): void { this.wish = to; if (now) this.ajar = to; this.hang(); }
  /** Whatever the leaf is part of: made when it first moves, and once more when there is more to see in here. */
  private hang(): void {
    const { plan } = this.kind; if (!plan.gate || (!this.cabDoor && !this.wish)) return;
    if (!this.cabDoor) this.group.add((this.cabDoor = new CabDoor(plan.gate, plan.sections[0].centre)).group);
    this.dents.lift(); // the door is cut out of the whole shapes
    const door = this.cabDoor, x = plan.eye[0], z = plan.eye[1] - plan.sections[0].centre;
    door.take(this.trim, x, z); // first, as it hangs in the section while one drives from the back
    for (const m of this.fronts) door.take(m);
    for (const o of this.sections[0].children) if (o instanceof THREE.Mesh && !o.rotation.y) door.take(o);
    for (const o of [this.saloonBehind, ...(this.saloonBehind?.children ?? [])]) if (o) door.take(o as THREE.Mesh, 0, 0, true);
    for (const p of this.hit) if (p.gone && !p.leaf && !p.section) door.lose(roomOf(p.box));
    this.hangTail();
  }
  /** And at the other end, whose shapes are the first section's turned round: only when it stands open there. */
  private hangTail(): void {
    const { plan } = this.kind, { tail } = this, last = this.sections.length - 1; if (!plan.gate || plan.oneWay || (!tail.door && !tail.wish)) return;
    if (!tail.door) this.group.add((tail.door = new CabDoor(plan.gate, plan.sections[0].centre)).group);
    for (const m of tail.walls) tail.door.take(m, m.position.x, m.position.z);
    for (const o of this.sections[last].children) if (o instanceof THREE.Mesh && o.rotation.y) tail.door.take(o);
    for (const p of this.hit) if (p.gone && !p.leaf && p.section === last) tail.door.lose(roomOf(boxAbout(p.box)));
  }

  /**
   * The player on foot is nearer to the other end from now on, so that is where the nose is drawn, with all that goes with it: the seat, the
   * door and the way in are the same at both ends, and nobody else has to know that there are two. Nothing moves. Whoever then sits down
   * there drives from there (`settle`), and the tram has not turned until they do.
   */
  turnAbout(): void {
    const { tail } = this, last = this.sections.length - 1, { length } = this.kind.plan.doors;
    this.driver?.far?.take(); // as it was left
    this.about = !this.about; this.turned = !this.turned; this.gaps.reverse(); this.stand(!this.armAft);
    [this.ajar, tail.ajar] = [tail.ajar, this.ajar]; [this.wish, tail.wish] = [tail.wish, this.wish];
    const round = (o: THREE.Object3D): void => { o.rotation.y = o.rotation.y ? 0 : Math.PI; };
    this.shells.forEach(round); for (const o of this.fittings) { for (const d of [this.cabDoor, tail.door]) d?.give(o as THREE.Mesh); round(o); this.sections[last - this.sections.indexOf(o.parent as THREE.Bone)].add(o); }
    for (const p of this.panes) if (p.door && this.shells.includes(p.body)) p.door = { index: length - 1 - p.door.index, side: -p.door.side }; // they stay by theirs, which is counted from the other end
    // Panes and what is left of them.
    const other = (d: Leaf): Leaf => this.doors.find((o) => o.door === length - 1 - d.door && o.x === -d.x && o.dir === -d.dir && o.joint === d.joint)!, halves = [...this.halves]; this.halves.clear();
    for (const [d, m] of halves) this.halves.set(other(d), m);
    for (const p of this.hit) {
      p.section = last - p.section; if (p.leaf) p.leaf = other(p.leaf); else p.box = boxAbout(p.box);
      for (const o of [p.leaf ? undefined : p.crack, p.heap]) if (o) { o.geometry.rotateY(Math.PI); this.lying(p.section).add(o); }
    }
    if (this.dents.any) this.dents.turnAbout();
    this.cabDoor?.lose(); tail.door?.lose(); this.hang(); this.hangTail();
  }
  /** The glass of the lamps is white at the end that leads, and red at the other. */
  private lead(): void {
    const { lamps: [a, b], turned } = this; if (!b || this.changed === turned) return; this.changed = turned;
    this.dents.lift(); for (const d of [this.cabDoor, this.tail.door]) for (const m of [a, b]) d?.give(m);
    [a.geometry, b.geometry] = [b.geometry, a.geometry]; this.hang(); this.hangTail();
  }
  /** Driven from there, so that this is the front: call when its ends have changed. */
  settle(): void { this.about = false; }
  /** A door as it is counted from the end that is driven from, which is not the one it is drawn from. The other way round it is the same. */
  counted<T extends { side: 1 | -1; index: number }>(d: T): T { return this.about ? { ...d, side: -d.side as 1 | -1, index: this.kind.plan.doors.length - 1 - d.index } : d; }
  private stand(aft: boolean): void { const { arm } = this.kind; if (aft === this.armAft) return; this.armAft = aft; if (arm) this.pantograph?.stand(this.sections[aft ? this.sections.length - 1 - arm.section : arm.section], aft); }
  /** Somebody on board wants to get off. */
  setStopRequest(on: boolean): void { this.stopRequest = on; }

  /** The desk being driven from. */
  private get desk(): Controls | undefined { return this.rear ? this.shunt : this.driver?.controls; }
  /** The desk at the back, made when it is first seen. Its frame is that of `cab` when one drives from there. */
  private atBack(): Controls | undefined {
    const { plan, shunt } = this.kind; if (this.shunt || !plan.shunt || !shunt) return this.shunt;
    const { group } = (this.shunt = deskFor({ desk: shunt, parts: this.kind.shuntParts }, new THREE.MeshBasicMaterial())), last = plan.sections.length - 1; // it has no mirrors to show
    group.position.set(plan.shunt[0], 0, plan.shunt[1] - plan.sections[last].centre); group.rotation.y = Math.PI;
    this.sections[last].add(group);
    return this.shunt;
  }
  /** What is seen of the first section from the seat (old/behind.ts). In the section's frame, though that itself is hidden. */
  private backView(): void {
    const { plan } = this.kind, m = this.kind.model(), { behind: wall } = m, { centre } = plan.sections[0], [x, d] = plan.eye; if (!wall) return;
    const { entry, saloon } = behind(m.parts[0], wall, centre), mat = m.parts[0].room ?? m.material.lit, to = this.driver!.controls.group;
    const add = (g: THREE.BufferGeometry, by: THREE.Material) => { const o = new THREE.Mesh(g, by); o.position.set(-x, 0, centre - d); return o; };
    to.add((this.entry = add(entry, mat)), (this.saloonBehind = add(saloon, mat)));
    if (m.tint) { const o = add(m.tint, m.material.glass); o.renderOrder = 1; this.saloonBehind.add(o); o.position.set(0, 0, 0); }
    this.saloonBehind.visible = false; this.hang();
    this.rearWall.set(new THREE.Vector3(-plan.half - x, 0.3, wall.back - d), new THREE.Vector3(plan.half - x, 3, wall.back - d + 0.05));
  }
  /** Whether the wall behind the driver is in the picture, so that driving forwards costs nothing. */
  private lookBack(camera: THREE.Camera, cab: boolean): void {
    this.eyes = camera;
    if (cab && this.saloonBehind) {
      this.cab.updateWorldMatrix(true, false); camera.updateMatrixWorld();
      this.looksBack = sight.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.cab.matrixWorld)).intersectsBox(this.rearWall);
    } else this.looksBack = false;
    if (this.saloonBehind) this.saloonBehind.visible = this.looksBack && (this.ajar > 0 || !this.kind.model().behind?.solid);
    if (this.entry) this.entry.visible = cab;
    // Both cabs are seen from the saloon and from outside, as they were left. Only what is so far off that nobody makes it out is left out.
    if (!this.driver) return;
    const { controls, far, glass } = this.driver, s = this.sections, near = (o: THREE.Object3D) => o.position.distanceTo(camera.position) < SEEN;
    if (!cab) controls.group.visible = near(s[0]);
    if (glass) glass.visible = cab || this.furnished;
    this.nearBack = near(s[s.length - 1]); far?.show((!cab || this.looksBack) && this.nearBack);
  }
  /** The control in the cab that a ray hits, if any. */
  pick(ray: THREE.Raycaster): CabControl | undefined { return this.desk?.pick(ray.ray); }
  /** Pushes a control in or lets it go; without an action, lets go of everything. Does what `cab:` actions do. */
  press(action: string | undefined, down: boolean): void { this.desk?.press(action, down); }
  hover(action: string | undefined): void { this.desk?.hover(action); }
  /** Where the right hand has to go for a control, in the world, if it is one for a hand. */
  touch(action: string): Touch | undefined {
    const desk = this.desk, to = desk?.touch(action);
    return desk && to && { sort: to.sort, at: (m) => { desk.group.updateWorldMatrix(true, false); return to.at(m).premultiply(desk.group.matrixWorld); } };
  }
  /** The right arm of whoever sits at the desk, at rest, in the world; nothing when nobody does. */
  arm(to: Arm): Arm | undefined { const { body } = this.desk?.hand ?? {}; return body && placed(body.arm, body.right.matrixWorld, to); }
  /** That arm is seen, or else the one that holds or presses something (src/hands). */
  rests(on: boolean): void { const { body } = this.desk?.hand ?? {}; if (body) body.right.visible = on; }
  /** The hand sees to a control, and is there or still on its way; without an action, it sees to none. */
  finger(action?: string, there?: boolean): void { this.desk?.finger(action, there); }
  /** Headlights: 0 off, 1 low, 2 high. There are none at the back. */
  get beam(): number { return this.turned && this.kind.plan.oneWay ? 0 : this.driver?.controls.beam ?? 0; }
  /** How far behind the front of the tram on the track a place is that lies `back` behind its nose. */
  behind(back: number): number { return this.turned ? this.kind.plan.length - back : back; }
  /** The side of the platform as seen from the nose: from the back, right and left are the other way round. */
  /** It goes on being drawn from its other end, with its doors open as they are. */
  flipDoors(): void { this.gaps.reverse(); }
  get side(): 1 | -1 { return (this.turned ? -this.doorSide : this.doorSide) < 0 ? -1 : 1; }

  setLivery(l: Livery): void {
    if (festive(l) && !this.christmas && this.kind.christmas) this.group.add((this.christmas = new Christmas(this.sections, this.skeleton, this.kind.christmas)).group);
    if (this.christmas) this.christmas.group.visible = festive(l);
  }
  /** The Christmas lights go on glittering while nothing else moves. */
  twinkle(dt: number): void { if (this.christmas?.group.visible) this.christmas.update(dt); }

  /** The passengers: who sits where, comes in and gets off. */
  get riders(): Riders { if (!this.people) this.group.add((this.people = new Riders(this.sections, Math.random, this.kind.plan, this.kind.light)).mesh); return this.people; }
  /** They go on as long as dt does. Call after `update` and once the camera is in place. */
  ride(service: Service, dt: number, camera: THREE.Camera, cab: boolean): void {
    const { rear } = this, there = cab && rear; this.lookBack(camera, cab &&= !rear); // at the back the driver is among them, and nobody sits on the bench there or stands in the way
    this.riders.about = this.about; this.riders.ride(service, dt, this.doorGap, this.side, camera, cab && !this.looksBack, this.turned, this.gaps, rear ? this.kind.plan.shunt![1] - 0.5 : Infinity, there);
    if (this.saloon?.visible) this.saloon.tip?.(this.riders.cabin.sits);
  }
  /** Another tram's, seated: only when somebody is near enough to see them. */
  seat(service: Service, near: boolean): void { if (near) this.riders.sit(service); else this.people?.hide(); }

  /** Whether the real desk is seen in the cab in front, of its own or lent. */
  private get realDesk(): boolean { const { driver, lent } = this; return driver ? driver.controls.group.visible : !!lent?.group.visible && lent.group.parent === this.sections[0]; }
  /** Whoever drives it, as seen from outside: in another tram somebody of the cast (world/trams.ts), in the player's own the player (`man`). */
  get pilot(): Driver { if (!this.atDesk) this.cab.add((this.atDesk = new Driver(this.kind.flash && this.kind, () => this.realDesk)).group); return this.atDesk; }
  /** The player drives it, and is looked at from outside: in the seat, or at the desk at the back. */
  man(tram: Tram, dt: number): void {
    const { pilot } = this; pilot.relieve(ME);
    pilot.place(this.rear ? REAR : undefined);
    pilot.greeter.step(dt, undefined, tram.doorsOpen ? this.side : 0, tram.v); pilot.update(dt, tram.notch, tram.v === 0);
  }
  /** Somebody of the fleet still drives it, with the player on board. */
  driven(tram: Tram, dt: number): void { const { pilot } = this; pilot.greeter.step(dt, undefined, tram.doorsOpen ? this.side : 0, tram.v); pilot.update(dt, tram.notch, tram.v === 0); }
  /** Nobody is to be seen there: too far off, or it is the player who looks out from the seat or has left it. */
  vacate(): void { this.atDesk?.hide(); }

  /**
   * Draws the next of the mirrors' pictures. Call once a frame in the cab or the saloon, before drawing the scene. The two outside take
   * turns, and the one inside has every third while it is seen, so that it costs nothing more. Whoever is on their feet only sees that one.
   */
  renderMirrors(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
    if (!this.driver || this.rear) return; // there are none at the back
    const turn = (this.turn = (this.turn + 1) % 6);
    if (this.seated ? turn % 3 === 0 && this.renderRoom(renderer, scene) : (turn % 2 === 0 && this.renderRoom(renderer, scene), true)) return;
    if (this.saloonBehind && this.eyes && !this.warm) { this.warm = true; void renderer.compileAsync(this.saloonBehind, this.eyes, scene).catch(() => {}); } // before anybody looks round
    const front = this.sections[0], shown = front.visible, cab = this.cab.visible;
    front.visible = true; this.cab.visible = false; this.people?.whole(true);
    this.group.updateWorldMatrix(true, true);
    this.driver.mirrors.render(renderer, scene);
    front.visible = shown; this.cab.visible = cab; this.people?.whole(false);
  }

  /** What the mirror inside shows: the same as when one looks round from the seat. False if nobody sees it. */
  private renderRoom(renderer: THREE.WebGLRenderer, scene: THREE.Scene): boolean {
    const { eyes, saloonBehind: back } = this, { controls, room } = this.driver!; if (!room || !eyes || !controls.group.visible || (!this.seated && this.cab.position.distanceTo(eyes.position) > 7)) return false;
    this.group.updateWorldMatrix(true, true);
    if (!room.look(eyes)) return false;
    const shown = back?.visible; if (back && this.seated) back.visible = true;
    this.people?.whole(true);
    controls.hand?.show(false); // an arm with nobody to it
    room.render(renderer, scene);
    controls.hand?.show(true);
    if (back) back.visible = shown!;
    this.people?.whole(false);
    return true;
  }

  /** A blow `back` metres behind the nose and `x` to the right of the middle, `y` up, that presses it in towards (right, aft): so wide and so deep, metres. */
  bend(back: number, x: number, y: number, right: number, aft: number, r: number, deep: number): void {
    const { sections } = this.kind.plan, i = Math.max(0, sections.findIndex((s) => back <= s.to));
    this.dents.add(i, V.set(x, y, back - sections[i].centre), W.set(right, -0.06, aft), r, deep);
  }
  /** A shot at something of it, in the world, on its way along `dir`. Gives the section and the dent, if it leaves one. */
  shotAt(on: THREE.Object3D, at: THREE.Vector3, dir: THREE.Vector3): { section: THREE.Object3D; dent: Dent } | undefined {
    let o: THREE.Object3D | null = on; while (o && !this.sections.includes(o as THREE.Bone)) o = o.parent; if (!o || (on as THREE.InstancedMesh).isInstancedMesh) return undefined;
    o.updateWorldMatrix(true, false); const back = M.copy(o.matrixWorld).invert(), dent = this.dents.add(this.sections.indexOf(o as THREE.Bone), V.copy(at).applyMatrix4(back), W.copy(dir).transformDirection(back), 0.2 + Math.random() * 0.12, 0.035, BENT.shot);
    return dent && { section: o, dent };
  }
  /** Something has gone off at a place on it, in the world, that presses it in along `way`: one large dent in large folds, and it rocks on its springs. */
  blasted(at: THREE.Vector3, way: THREE.Vector3): void {
    this.group.updateWorldMatrix(true, true); const { sections } = this.kind.plan; let best = 0, off = Infinity;
    this.sections.forEach((s, i) => { const { from, to, centre } = sections[i], z = s.worldToLocal(V.copy(at)).z + centre, d = Math.max(from - z, z - to); if (d < off) { off = d; best = i; } });
    const back = M.copy(this.sections[best].matrixWorld).invert(), p = at.clone().applyMatrix4(back), w = way.clone().transformDirection(back);
    this.dents.add(best, p, w, 1.2, 0.22, BENT.blow, FOLDS);
    this.rock.v -= w.x * 0.3;
  }
  /** How far it leans over to its left after a blow, in radians, and how fast that changes. */
  private readonly rock = { at: 0, v: 0 };
  private swing(dt: number): number {
    const r = this.rock; if (!r.at && !r.v) return 0;
    for (let left = Math.min(dt, 0.25); left > 0; left -= 0.01) { const h = Math.min(left, 0.01); r.v -= (r.at * 34 + r.v * 2.2) * h; r.at += r.v * h; }
    if (Math.abs(r.at) < 2e-4 && Math.abs(r.v) < 2e-3) r.at = r.v = 0; return r.at;
  }
  /** How many dents it has. */ get bent(): number { return this.dents.count; }
  /** As good as new: before another drive, and when it is to be another tram. */
  mend(): void {
    this.about = false; this.stand(false);
    if (this.drafty) this.wipers(true); this.dents.clear(); this.cabDoor?.lose(); this.tail.door?.lose(); this.rock.at = this.rock.v = 0;
    for (const p of this.hit.splice(0)) for (const o of [p.crack, p.heap]) if (o) { o.removeFromParent(); o.geometry.dispose(); }
    for (const o of this.halves.values()) if (o) { o.removeFromParent(); o.geometry.dispose(); } this.halves.clear();
  }

  // ---------- Its windows (vehicle/glazing.ts) ----------
  /** A pane of any tram has fallen out. */
  static onGlass: (s: Shattered) => void = () => {};
  private readonly hit: Pane[] = [];
  /** What is left of the glass in a leaf that has lost a pane, if anything. */
  private readonly halves = new Map<Leaf, THREE.Mesh | undefined>();
  /** Lies as a section does, but is drawn also where that is hidden, as from the seat: cracks, and what has fallen on the floor. */
  private readonly litter: (THREE.Group | undefined)[] = [];
  private going = 0;
  /** So many panes are cracked, and so many gone. */
  get cracked(): number { return this.hit.filter((p) => !p.gone).length; }
  get opened(): number { return this.hit.filter((p) => p.gone).length; }
  /** Whether the window in front of the driver is gone. */
  get drafty(): boolean { return this.hit.some((p) => p.gone && !p.leaf && !p.section && this.facesAhead(p.box)); }
  private facesAhead({ min, max }: THREE.Box3): boolean { const { eye, sections } = this.kind.plan; return min.x < eye[0] && max.x > eye[0] && min.z < eye[1] - sections[0].centre - 0.4; }
  private wipers(on: boolean): void { this.driver?.controls.group.traverse((o) => { if (rains(o)) for (const w of o.parent!.children) if (w !== o) w.visible = on; }); }
  /** In which section something of it is, or whatever else is nearest to a place there. */
  sectionOf(on: THREE.Object3D, { x, z }: { x: number; z: number }): number {
    for (let o: THREE.Object3D | null = on; o; o = o.parent) { const i = this.sections.indexOf(o as THREE.Bone); if (i >= 0) return i; if (o === this.cab) return this.rear ? this.sections.length - 1 : 0; }
    let best = 0, near = Infinity; this.lies.forEach((f, i) => { const { from, to, centre } = this.kind.plan.sections[i], b = (x - f.x) * Math.sin(f.yaw) + (z - f.z) * Math.cos(f.yaw) + centre, off = Math.max(0, from - b, b - to) + Math.abs((x - f.x) * Math.cos(f.yaw) - (z - f.z) * Math.sin(f.yaw)) * 0.1; if (off < near) { near = off; best = i; } }); return best;
  }
  /** Where its sections are at this very moment, which may be after they were last drawn: for whoever stands on it. */
  now(tram: Pick<Tram, 's'>, to: Frame[]): Frame[] { const { plan } = this.kind, at = (back: number): Pose => this.track.pose(tram.s - this.behind(back)); if (at(0).roll !== undefined) strewn(at, to, plan); else lay(at, to, plan); return to; }
  /** The panes that are drawn with the cab: the rain on them, and the tinted ones behind the seat. */
  private cabGlass(): More[] {
    const out: More[] = []; this.driver?.controls.group.traverse((o) => { if (rains(o) || (o as THREE.Mesh).isMesh && o.parent === this.saloonBehind) out.push({ section: 0, mesh: o as THREE.Mesh, place: this.placed(o, true)!.place }); }); return out;
  }
  /** In which section something hangs, and where in it. What is drawn with the front cab has its place there also while one drives from the back, if `front` says so. */
  private placed(on: THREE.Object3D, front = !this.rear): { section: number; place: THREE.Matrix4 } | undefined {
    on.updateMatrix(); const place = on.matrix.clone(), { eye, sections } = this.kind.plan;
    for (let o = on.parent; o; o = o.parent) {
      const i = this.sections.indexOf(o as THREE.Bone); if (i >= 0) return { section: i, place };
      if (o === this.cab) return !front ? undefined : { section: 0, place: place.premultiply(M.makeTranslation(eye[0], 0, eye[1] - sections[0].centre)) };
      if (o === this.cabDoor?.group) return { section: 0, place: on.matrix.clone() }; // as it lies while the door is shut
      o.updateMatrix(); place.premultiply(o.matrix);
    }
    return undefined;
  }
  private leafOf(on: THREE.Object3D, copy: number): Leaf | undefined { for (const [d, m] of this.halves) if (m === on) return d; return this.doors.find((d) => d.at === copy && this.leaves[d.leaf][1] === on); }
  private known(section: number, box: THREE.Box3, leaf?: Leaf): Pane { let p = this.hit.find((o) => o.section === section && o.leaf === leaf && same(o.box, box)); if (!p) this.hit.push((p = { section, box, leaf, shots: 0 })); return p; }

  /** A shot, or as hard a blow, has gone through glass of it: cracks all over that pane, and the second time all of it falls out. False if that was no window. The same `by` counts once in a pane, however many layers it is drawn in. */
  crack({ on, copy, at }: { on: THREE.Object3D; copy: number; at: THREE.Vector3 }, by: object = {}): boolean {
    const leaf = this.leafOf(on, copy), m = on as THREE.InstancedMesh, there = leaf ? { section: leaf.section, place: new THREE.Matrix4() } : this.placed(on); if (!there) return false;
    on.updateWorldMatrix(true, false); M.copy(on.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(copy, turnBy); M.multiply(turnBy); }
    const shape = leaf ? m.geometry : this.dents.whole(m), spot = at.clone().applyMatrix4(M.invert()), part = partAt(shape, spot); if (!part) return false;
    const pane = this.known(there.section, part.box.clone().applyMatrix4(there.place), leaf); if (pane.gone || pane.by === by) return true; pane.by = by; if (++pane.shots > 1) { this.smash(pane); return true; }
    const tris = part.at.slice(); for (let i = 0; i < tris.length; i += 3) V.fromArray(tris, i).applyMatrix4(there.place).toArray(tris, i);
    pane.crack = new THREE.Mesh(crackle(tris, spot.applyMatrix4(there.place)), looks().crack); pane.crack.renderOrder = 4; pane.crack.userData.flesh = true; // no shot stops at them
    if (leaf) { pane.crack.matrixAutoUpdate = false; this.group.add(pane.crack); this.placeDoors(); } else this.lying(there.section).add(pane.crack);
    return true;
  }
  /** Every pane within `r` metres of a place in the world falls out, or so many of them at a time. Gives how many. */
  shatter(at: THREE.Vector3, r: number, most = Infinity): number {
    const all: Pane[] = []; this.group.updateWorldMatrix(true, true);
    this.sections.forEach((s, i) => { const p = V.copy(at).applyMatrix4(M.copy(s.matrixWorld).invert()).clone(); for (const body of s.children) if (!(body as THREE.Mesh).isMesh && !body.userData.flesh) for (const o of body.children) {
      const m = o as THREE.Mesh; if (!m.isMesh || m.userData.pane || Array.isArray(m.material) || solidity(m.material as never) !== 'glass') continue; const { place } = this.placed(m)!;
      for (const { box } of parts(this.dents.whole(m))) { const b = box.clone().applyMatrix4(place); if (b.distanceToPoint(p) <= r) all.push(this.known(i, b)); }
    } });
    for (const d of this.doors) { const m = this.leaves[d.leaf][1]; m.getMatrixAt(d.at, M); if (this.halves.has(d)) M.copy(this.halves.get(d)?.matrix ?? M); if (!M.determinant()) continue; const p = V.copy(at).applyMatrix4(M.premultiply(m.matrixWorld).invert()).clone(); for (const { box } of parts(m.geometry)) if (box.distanceToPoint(p) <= r) all.push(this.known(d.section, box.clone(), d)); }
    let n = 0; for (const p of all) if (!p.gone && n < most) { this.smash(p); n++; } return n;
  }
  private smash(p: Pane): void {
    p.gone = true; p.crack?.removeFromParent(); p.crack?.geometry.dispose(); p.crack = undefined; const { plan } = this.kind, { leaf } = p, box = p.box.clone();
    let world = this.sections[p.section].matrixWorld;
    if (leaf) {
      const glass = this.leaves[leaf.leaf][1]; glass.getMatrixAt(leaf.at, turnBy); world = new THREE.Matrix4().multiplyMatrices(glass.matrixWorld, this.halves.get(leaf)?.matrix ?? turnBy); box.applyMatrix4(this.shut(leaf));
      this.halves.get(leaf)?.removeFromParent(); this.halves.get(leaf)?.geometry.dispose(); let g: THREE.BufferGeometry | undefined;
      if (parts(glass.geometry).length > this.hit.filter((o) => o.gone && o.leaf === leaf).length) { for (const o of this.hit) if (o.gone && o.leaf === leaf) { const next = without(g ?? glass.geometry, turnBy.identity(), roomOf(o.box)); if (next) { g?.dispose(); g = next; } } }
      const left = g && new THREE.Mesh(g, glass.material); if (left) { left.matrixAutoUpdate = false; left.renderOrder = 1; left.frustumCulled = false; this.group.add(left); } this.halves.set(leaf, left);
    }
    this.dents.open(p.section, box); if (!p.section && !leaf) { this.cabDoor?.lose(roomOf(box)); if (this.facesAhead(box)) this.wipers(false); }
    // Which way is out: a pane in a side to that side, and one across the tram to its end.
    const out = (b: THREE.Box3): THREE.Vector3 => { const size = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); return size.x < size.z ? new THREE.Vector3(Math.sign(c.x) || 1, 0, 0) : new THREE.Vector3(0, 0, Math.sign(c.z) || 1); };
    const { centre } = plan.sections[p.section], c = box.getCenter(new THREE.Vector3()), inwards = out(box).negate(), floor = plan.floor(c.x + inwards.x * 0.3, Math.max(0, Math.min(plan.length, centre + c.z)));
    if (this.hit.filter((o) => o.heap).length < HEAPS) { p.heap = new THREE.Mesh(crumbs(box, inwards, floor), looks().crumb); p.heap.receiveShadow = true; p.heap.userData.flesh = true; this.lying(p.section).add(p.heap); }
    const size = p.box.getSize(new THREE.Vector3()), at = p.box.getCenter(new THREE.Vector3()).applyMatrix4(world), way = out(box).transformDirection(this.sections[p.section].matrixWorld); way.setY(0).normalize(); if (leaf) this.placeDoors();
    const { yaw } = this.lies[p.section], y = this.sections[p.section].position.y; Vehicle.onGlass({ at, out: way, wide: Math.max(size.x, size.z) / 2, high: size.y / 2, floor: y + floor, along: new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(this.going) });
  }
  private lying(i: number): THREE.Group { let g = this.litter[i]; if (!g) { this.litter[i] = g = new THREE.Group(); g.rotation.order = 'YXZ'; g.userData.flesh = true; this.group.add(g); this.follow(); } return g; }
  private follow(): void { this.litter.forEach((g, i) => { const s = this.sections[i]; g?.position.copy(s.position); g?.rotation.copy(s.rotation); }); }

  /** Its sections as they lie, for blowing it up. */
  get lie(): { x: number; y: number; z: number; yaw: number }[] { return this.sections.map(({ position: p, rotation: r }) => ({ x: p.x, y: p.y, z: p.z, yaw: r.y })); }
  /** Draws the sections wherever they fly, or as a whole tram again. */
  strew(pieces?: readonly { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; gone: boolean }[]): void {
    this.bellows.visible = !pieces; // it would stretch from one to the next
    this.people?.hide(); // they are out already, by parachute
    this.cab.visible = !pieces;
    this.sections.forEach((s, i) => {
      const p = pieces?.[i];
      s.visible = !p?.gone;
      s.scale.setScalar(p?.gone ? 0 : 1); // takes its doors with it
      if (!p) { s.rotation.z = 0; return; }
      s.rotation.set(p.pitch, p.yaw, p.roll);
      s.position.set(0, -1.5, 0).applyEuler(s.rotation); // tumbles about its middle
      s.position.x += p.x; s.position.y += p.y + 1.5; s.position.z += p.z;
    });
    this.placeDoors();
  }

  update(tram: Tram, limit: number, insideCab: boolean, dt: number): void {
    this.going = tram.v; const s = this.sections, { plan, arm } = this.kind, rear = this.rear = tram.rear && !!plan.shunt && !!this.kind.shunt; this.turned = (rear !== tram.backing) !== this.about; this.lead();
    const lies = (back: number): Pose => this.track.pose(tram.s - this.behind(back)), fell = lies(0).roll !== undefined; if (fell) strewn(lies, this.lies, plan); else lay(lies, this.lies, plan);
    const lean = this.swing(dt); this.lies.forEach((f, i) => { s[i].position.set(f.x, f.y, f.z); s[i].rotation.set(f.pitch, f.yaw, fell ? lean + (f.roll ?? 0) : lean, 'YXZ'); });
    if (arm) this.pantograph?.follow(this.track, tram.s - this.behind(this.armAft ? plan.length - arm.head : arm.head), tram.arm);

    // The view swings with the body of the section the driver is in, not with the bare track. At the back it looks the other way.
    const [x, d] = rear ? plan.shunt! : plan.eye, at = rear ? s[s.length - 1] : s[0];
    this.seated = insideCab;
    s[0].visible = !insideCab || rear;
    { // the cab's shell stays in front
      const to = rear ? s[0] : this.cab;
      if (this.trim.parent !== to) { to.add(this.trim); this.trim.position.set(rear ? plan.eye[0] : 0, 0, rear ? plan.eye[1] - plan.sections[0].centre : 0); }
    }
    this.cab.position.copy(at.position);
    this.cab.rotation.copy(at.rotation);
    this.cab.translateX(x).translateZ(d - plan.sections[rear ? s.length - 1 : 0].centre);
    if (rear) this.cab.rotation.set(-at.rotation.x, at.rotation.y + Math.PI, -lean);

    const swung = dt / takes(this.kind.plan.gate); this.ajar += Math.max(-swung, Math.min(swung, this.wish - this.ajar));
    this.cabDoor?.set(this.ajar, s[0]);
    const { tail } = this; tail.ajar += Math.max(-swung, Math.min(swung, tail.wish - tail.ajar));
    if (tail.door) { const o = s[s.length - 1]; tail.lies.position.copy(o.position); tail.lies.rotation.set(-o.rotation.x, o.rotation.y + Math.PI, -o.rotation.z, 'YXZ'); tail.door.set(tail.ajar, tail.lies); }
    this.dents.keep(insideCab);

    // Three seconds, as on the real tram. With a door switch each door opens only when it is wanted (sim/doors.ts).
    const sw = tram.doorSwitch;
    plan.doors.forEach((_, i) => { const g = this.gaps[i] ?? 0, goal = (sw ? sw.open(this.about ? plan.doors.length - 1 - i : i, tram.doorsOpen) : tram.doorsOpen) ? 1 : 0; this.gaps[i] = g + Math.max(-dt / 3, Math.min(dt / 3, goal - g)); });
    this.doorGap = Math.max(0, ...this.gaps); this.doorLamps?.update(tram, dt, this.saloon?.visible);
    this.placeDoors(); if (this.mirrors) this.mirrorIn();

    if (insideCab) this.fitOut();
    // At the back what the desk shows stays as it was when one leaves it; while the tram is driven from the front it is dead.
    const shunt = this.furnished || (this.driver && rear) ? this.atBack() : this.shunt;
    if (shunt) { shunt.group.visible = this.furnished || (insideCab ? rear : this.nearBack); if (shunt.group.visible && !rear) shunt.rest?.(dt); }
    if (this.driver) {
      const { mirrors, lights } = this.driver, controls = this.desk!;
      const doorSide = tram.backing ? -this.doorSide : this.doorSide; // as the driver sees it
      mirrors.setDoors(this.doorGap > 0 ? doorSide : 0);
      if (controls.aim && controls.folded) mirrors.aim(controls.aim.out, controls.aim.down, controls.folded);
      const front = this.driver.controls.group; if (insideCab) front.visible = !rear;
      if ((front.parent !== this.cab) !== rear) { // while one drives from the back, the front desk stays where it is
        (rear ? s[0] : this.cab).add(front); front.position.set(rear ? plan.eye[0] : 0, 0, rear ? plan.eye[1] - plan.sections[0].centre : 0); front.userData.flesh = rear;
      }
      const shown = { limit, doorSide, points: this.points, trip: this.trip, ahead: controls.tells ? this.ahead : undefined, auto: this.auto, fleet: String(this.fleet), ...this.destination };
      const first = !this.painted && !rear; if (first && !insideCab) controls.update(tram, shown, this.stopRequest, 0); // seen from outside before anybody has sat in it
      if (!insideCab) { controls.tick(dt); controls.hand?.away(); }
      else controls.update(tram, shown, this.stopRequest, dt);
      if (first) { this.painted = true; this.driver.far?.take(); }
      // Seen from the nose, left and right are the other way round when it goes backwards, and the brake lights are then in front.
      const turning = rear !== this.about && controls.turning !== 2 ? -controls.turning : controls.turning;
      const { beam, turned } = this, brakes = tram.notch < 0 || tram.emergency || tram.farebrems || tram.v === 0 || (tram.backing && tram.notch > 1), other = turned && !plan.oneWay;
      if (other && !this.others) this.group.add((this.others = new Lights(this.skeleton, this.kind.lamps, plan.length)).group);
      lights.set(other ? 0 : beam, !turned && brakes, turning, insideCab); this.others?.set(other ? beam : 0, other && brakes, 0, insideCab);
    }
    this.twinkle(dt);
    if (moving.dark) this.shine();
  }

  /** Whether its cab has been made. */
  get fitted(): boolean { return !!this.driver; }
  /** Lets a desk show what it would show in here, though nobody sits at it (vehicle/nextcab.ts). */
  paint(desk: Controls, tram: Tram, limit: number): void {
    const { hand } = desk; if (hand) hand.empty = true;
    desk.update(tram, { limit, doorSide: this.doorSide, points: undefined, trip: undefined, ahead: undefined, auto: false, fleet: String(this.fleet), ...this.destination }, false, 0);
    if (hand) { hand.empty = false; hand.away(); }
  }
  /** Desks to look at, for the cab in front and the one at the back. */
  lend([front, back]: readonly FarCab[]): void { this.lent = front; this.sections[0].add(front.group); if (back) this.sections[this.sections.length - 1].add(back.group); }

  /** Its cab alone in pieces, for a page that is to answer meanwhile. */
  *cabSoon(): Pieces<void> { if (this.driver) return; while (!deskSoon(this.kind, 0)) yield; yield; this.fitOut(); }
  /** Its cab and its finer inside in pieces, for whoever will soon get on: `furnish` then has them at once. */
  *readySoon(): Pieces<void> {
    const { kind } = this, { shunt: desk, shuntParts: parts } = kind;
    if (!this.driver) while (!deskSoon(kind, 0)) yield;
    if (desk && !this.shunt) while (!deskSoon({ desk, parts }, 0)) yield;
    yield; this.fitOut(); yield;
    for (const o of [this.driver!.controls, this.shunt]) if (o?.hand) { yield* o.hand.soon(); yield; }
    yield* (kind.insideSoon ?? saloonSoon)(); yield;
    this.furnish(true);
  }

  /** Its cab, made when one first sits in it, or ahead of that. */
  fitOut(): void {
    if (this.driver) return;
    const s = this.sections, mirrors = new Mirrors(s[0], s[s.length - 1], this.kind.view), controls = deskFor(this.kind, mirrors.material), lights = new Lights(this.skeleton, this.kind.lamps), room = this.kind.room && new RoomMirror(this.kind.room);
    this.cab.add(controls.group); if (room) controls.group.add(room.glass);
    this.group.add(lights.group);
    const far = this.kind.plan.oneWay ? undefined : new FarCab(controls, this.kind.plan); let glass: THREE.Object3D | undefined;
    if (far) s[s.length - 1].add(far.group); controls.group.traverse((o) => { if (rains(o)) glass = o.parent!; });
    this.driver = { controls, mirrors, lights, room, far, glass };
    this.atBack();
    this.backView();
    if (this.dents.any) this.dents.gather(0); if (this.drafty) this.wipers(false);
  }

  private shown?: Lights;
  /** Headlights for one that is only looked at. */
  headlights(on: boolean): void {
    if (!this.shown) this.group.add((this.shown = new Lights(this.skeleton, this.kind.lamps)).group);
    this.shown.set(on ? 1 : 0, false, 0, false);
  }
  /** The middle of the end that leads at street level, and which way that faces. In a bend it is not over the track. */
  get front(): { x: number; y: number; z: number; dx: number; dz: number } {
    if (this.turned) {
      const { x, y, z, yaw } = this.lies[this.lies.length - 1], { centre, to } = this.kind.plan.sections[this.lies.length - 1], dx = Math.sin(yaw), dz = Math.cos(yaw);
      return { x: x + dx * (to - centre), y, z: z + dz * (to - centre), dx, dz };
    }
    const { x, y, z, yaw } = this.lies[0], { centre, from } = this.kind.plan.sections[0], dx = -Math.sin(yaw), dz = -Math.cos(yaw);
    return { x: x + dx * (centre - from), y, z: z + dz * (centre - from), dx, dz };
  }
  /** In the dark light falls out of its windows, and its lamps are seen. What the player's own headlights throw is in Sky.beam. */
  private shine(): void {
    const { sections, oneWay } = this.kind.plan, { front = SL18_AT, rear = SL18_AT } = this.kind.glow ?? {};
    sections.forEach((of, i) => {
      const { x, y, z, yaw, pitch } = this.lies[i], dx = -Math.sin(yaw), dz = -Math.cos(yaw), fore = of.centre - of.from, aft = of.to - of.centre, mid = (fore - aft) / 2, rise = Math.sin(pitch), flat = Math.cos(pitch);
      moving.windows(x + dx * mid, y, z + dz * mid, dx, dz, fore + aft);
      // On a slope its ends are higher or lower than its middle, and lean with it, the more the higher up the lamps are.
      const red = this.turned && !oneWay; // it rolls the other way than its nose points, with its white lamps at the end that leads
      if (i === 0) { const at = red ? rear : front, to = fore * flat - at[1] * rise; if (red) moving.rear(x + dx * to, y + rise * fore, z + dz * to, dx, dz, at); else moving.front(x + dx * to, y + rise * fore, z + dz * to, dx, dz, !this.driver, at); }
      if (i === sections.length - 1) { const at = red ? front : rear, to = aft * flat + at[1] * rise; if (red) moving.front(x - dx * to, y - rise * aft, z - dz * to, -dx, -dz, !this.driver, at); else moving.rear(x - dx * to, y - rise * aft, z - dz * to, -dx, -dz, at); }
    });
    const lamp = this.doorLamps?.lit; if (lamp?.visible) { lamp.updateWorldMatrix(true, false); V.setFromMatrixPosition(lamp.matrixWorld); W.setFromMatrixColumn(lamp.matrixWorld, 2); moving.lamp(V.x, V.y, V.z, W.x, W.z); }
  }

  /** Doors first push out clear of the body, then slide apart along it. */
  private placeDoors(): void {
    for (const s of this.sections) s.updateMatrix(); if (this.litter.length) this.follow();
    for (const d of this.doors) {
      this.leaf(d, d.x === this.side ? this.gaps[d.door] ?? 0 : 0);
      if (this.dents.count && this.dents.shift(d.section, d.x * this.kind.plan.half, 1.1, d.z + d.dir * d.width / 2, turnBy)) leafAt.premultiply(turnBy);
      leafAt.premultiply(this.sections[d.section].matrix); const [paint, glass] = this.leaves[d.leaf], cut = this.halves.size && this.halves.has(d);
      paint.setMatrixAt(d.at, leafAt); glass.setMatrixAt(d.at, cut ? NONE : leafAt); if (cut) this.halves.get(d)?.matrix.copy(leafAt);
      if (this.hit.length) for (const p of this.hit) if (p.leaf === d) p.crack?.matrix.copy(leafAt);
    }
    for (const o of this.leaves.flat()) o.instanceMatrix.needsUpdate = true;
  }
  /** Where a leaf is in its section, so far open, in `leafAt`. */
  private leaf(d: Leaf, t: number): void {
    if (d.joint !== undefined) return this.foldDoor(d, d.joint, t);
    const out = Math.min(1, t * 4), along = slid(t);
    if (d.x < 0) leafAt.makeRotationY(Math.PI); else leafAt.identity();
    leafAt.scale(stretch.set(1, 1, d.width / this.wide)).setPosition(d.x * out * 0.07, 0, d.z + d.dir * along * (d.width - 0.04));
    if (d.skew) { // shut it lies in a side that comes in towards the nose, and as it opens it turns to go along the rest of the body
      const { half } = this.kind.plan, k = 1 - Math.min(1, along), z = d.z + d.dir * (d.width / 2 + along * (d.width - 0.04));
      leafAt.premultiply(turnBy.makeTranslation(-d.x * half, 0, -z)).premultiply(turnBy.makeRotationY(d.skew.yaw * k)).premultiply(turnBy.makeTranslation(d.x * (half + (d.skew.x - half) * k), 0, z));
    }
  }
  private shut(d: Leaf): THREE.Matrix4 { this.leaf(d, 0); return leafAt.clone(); }
  /** A leaf folds up against its edge of the opening. */
  private foldDoor(d: Leaf, joint: 0 | 1, t: number): void {
    const { half } = this.kind.plan;
    // In the frame of the opening: x outwards from the side, z along it.
    this.kind.folds!(joint, d.dir, d.width, t, leafAt).premultiply(turnBy.makeTranslation(-half, 0, d.skew ? d.z - d.skew.z : d.z));
    if (d.skew) leafAt.premultiply(turnBy.makeRotationY(d.skew.yaw)).premultiply(turnBy.makeTranslation(d.skew.x, 0, d.skew.z)); else leafAt.premultiply(turnBy.makeTranslation(half, 0, 0));
  }
}

/** Metres from which the desks in the cabs are made out through the glass. */
const SEEN = 40;
const NONE = new THREE.Matrix4().makeScale(0, 0, 0), HEAPS = 24; // so many heaps of glass lie about in one tram
/** The cab's windows, of which only the rain is drawn. */
const rains = (o: THREE.Object3D): boolean => !!((o as THREE.Mesh).material as THREE.Material | undefined)?.userData?.pane;
const ALL = new WeakMap<THREE.Object3D, Vehicle>(), V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4();
const sight = new THREE.Frustum(), seen = new THREE.Matrix4();
const leafAt = new THREE.Matrix4(), turnBy = new THREE.Matrix4(), stretch = new THREE.Vector3();
