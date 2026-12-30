import type { Ahead } from './sim/ahead';
import { moving, SL18_AT } from './shade/lamps';
import * as THREE from 'three';
import { steady } from './shade/cabin';
import { behind } from './vehicle/old/behind';
import { under } from './shade/under';
import type { RailView } from './sim/types';
import { festive, type Livery } from './livery';
import type { Service } from './sim/service';
import type { Touch } from './hands/press';
import type { Tram } from './sim/tram';
import { CabControls, type CabControl, type Shown, type Trip } from './vehicle/cab';
import { takes } from './vehicle/gate';
import { KINDS, type Controls, type Inside, type TramKind } from './vehicle/kinds';
import { Christmas } from './vehicle/christmas';
import { CabDoor } from './vehicle/door';
import { Driver } from './vehicle/driver';
import { Lights } from './vehicle/lights';
import { Mirrors } from './vehicle/mirrors';
import { RoomMirror } from './vehicle/roommirror';
import { Pantograph } from './vehicle/pantograph';
import { Saloon } from './vehicle/saloon';
import { Signs } from './vehicle/signs';
import { coupledAfter, frames, lay, opens, type Frame } from './vehicle/plan';
import { Riders } from './vehicle/riders';
import { slid } from './vehicle/riders/plan';

/** One door leaf, or one panel of a folding one: where the leaf hangs, which way it reaches from its edge, and how. A panel hangs on the frame (0) or on the one before (1). */
interface Leaf { /** Of the plan's doors. */ door: number; section: number; x: number; z: number; dir: number; width: number; leaf: number; at: number; joint?: 0 | 1; skew?: { x: number; yaw: number; z: number } }

/** A tram of some type and its cab interior. Purely visual: position comes from the simulation. */
export class Vehicle {
  static built = 0;
  readonly group = Object.assign(new THREE.Group(), { userData: { vehicle: true } });
  /** Cab frame: local -z is forward, origin at rail level under the driver. */
  readonly cab = new THREE.Group();
  /** The autopilot drives it: the driver's hand is off the controller. */
  auto = false;
  /** Which side the platform is on: 1 right, -1 left. */
  doorSide = 1;
  /** Driven from the small desk at the back (`plan.shunt`): laid on the track the other way round, with its nose last. As the tram says. */
  rear = false;
  private readonly sections: THREE.Bone[];
  private readonly doors: Leaf[] = [];
  private readonly wide: number;
  private readonly leaves: THREE.InstancedMesh[][];
  private doorGap = 0;
  /** How far open each of the plan's doors is; `doorGap` is the most of them. */
  private readonly gaps: number[] = [];
  private readonly lies: Frame[];
  private readonly signs: Signs;
  private readonly skeleton: THREE.Skeleton;
  private readonly bellows: THREE.Object3D;
  /** None on a train that takes its power from a third rail. */
  private readonly pantograph?: Pantograph;
  /** Only the tram being driven needs working controls and mirrors. */
  private driver?: { controls: Controls; mirrors: Mirrors; lights: Lights; room?: RoomMirror };
  /** Counts the mirrors' pictures, which take turns. */
  private turn = 0;
  /** The desk at the back (`plan.shunt`). It stands at the end of the last section, and is there whenever the inside is shown. */
  private shunt?: Controls;
  private readonly trim: THREE.Mesh;
  /** The door to the front cab, once it has been opened, and how far open it is and is to be. */
  private cabDoor?: CabDoor;
  private ajar = 0;
  private wish = 0;
  private readonly fronts: THREE.Mesh[] = [];
  /** The saloon behind the driver, for a cab with glass in the wall at its back, and whether it can be seen just now. */
  private saloonBehind?: THREE.Mesh;
  /** And what is seen beside it of the steps at the first door. */
  private entry?: THREE.Mesh;
  private readonly rearWall = new THREE.Box3();
  private looksBack = false;
  private eyes?: THREE.Camera;
  private furnished = false;
  private seated = false;
  private warm = false;
  private christmas?: Christmas;
  private atDesk?: Driver;
  private people?: Riders;
  private saloon?: Inside;
  /** What the windows mirror to those inside, drawn only while somebody is there to see it. */
  private readonly panes: { body: THREE.Group; geometry: THREE.BufferGeometry; material: THREE.Material; mesh?: THREE.Mesh }[] = [];
  private destination = { line: '', text: 'Ikke i trafikk' };
  private points: Shown['points'];
  private trip?: Trip;
  private ahead?: Ahead;
  private stopRequest = false;
  private readonly fleet: number;

  constructor(private readonly track: Pick<RailView, 'pose'>, readonly kind: TramKind = KINDS.sl18) {
    const m = kind.model(), { material } = m, { plan } = kind, { sections, eye } = plan, last = sections.length - 1;
    this.sections = sections.map(() => new THREE.Bone()); this.lies = frames(plan); this.wide = m.wide;
    this.fleet = kind.numbers[0] + (Vehicle.built++ % kind.numbers[1]);
    this.signs = new Signs(this.fleet, kind.ink);
    const sign = new THREE.MeshBasicMaterial({ map: this.signs.texture, transparent: true, depthWrite: false, toneMapped: false });
    const mesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, shadow = false) => {
      const o = new THREE.Mesh(geo, mat);
      o.castShadow = shadow;
      parent.add(o);
      return o;
    };
    m.parts.forEach((part, i) => {
      const s = this.sections[i], body = new THREE.Group();
      if (part.turned) body.rotation.y = Math.PI; // the back half is the front half turned round
      mesh(body, part.paint, material.paint, true);
      const lit = mesh(body, part.room ? steady(part.lit, part.room) : part.lit, part.room ?? material.lit);
      if (part.panes) this.panes.push({ body, ...part.panes });
      const glass = mesh(body, part.glass, material.glass); glass.renderOrder = 1;
      if (!i) this.fronts.push(lit, glass);
      if (part.signs) mesh(body, part.signs, sign).renderOrder = 2;
      // The cab at the back, and those in the middle where two units are coupled: each the front one's, turned round or not.
      if ((i === last && !plan.oneWay) || coupledAfter(plan, i) || (i > 0 && coupledAfter(plan, i - 1))) mesh(body, m.trim, material.trim).position.set(eye[0], 0, eye[1] - sections[0].centre);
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
      const leaf = x * dir > 0 ? 1 : 0; // turned round for the left side, so the leaves swap
      this.doors.push({ door: plan.doors.indexOf(door), section, x, z: single ? z - dir * width : z, dir, width: single ? width * 2 : width, leaf, at: count[leaf]++ });
    }
    this.leaves = m.leaves.map((l, i) => [l.paint, l.glass].map((geo, k) => {
      const o = new THREE.InstancedMesh(geo, k ? material.glass : material.leaf, count[i]);
      o.frustumCulled = false; o.castShadow = !k; o.renderOrder = k;
      this.group.add(o);
      return o;
    }));

    this.trim = mesh(this.cab, m.trim, material.trim);
    this.cab.rotation.order = 'YXZ';
    this.group.add(this.cab);
  }

  /** What the displays on the outside and the radio in the cab show. */
  setDestination(line: string, text: string): void {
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
    if (on && !this.saloon) { this.saloon = this.kind.inside?.(this.sections) ?? new Saloon(this.sections); this.hang(); }
    if (on) this.saloon!.show(this.destination.line, this.destination.text, this.trip);
    if (this.saloon) this.saloon.visible = on;
    for (const p of this.panes) {
      if (on && !p.mesh) { p.body.add((p.mesh = new THREE.Mesh(p.geometry, p.material))); p.mesh.renderOrder = 1; }
      if (p.mesh) p.mesh.visible = on;
    }
  }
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
    const door = this.cabDoor, x = plan.eye[0], z = plan.eye[1] - plan.sections[0].centre;
    door.take(this.trim, x, z); // first, as it hangs in the section while one drives from the back
    for (const m of this.fronts) door.take(m);
    for (const o of this.sections[0].children) if (o instanceof THREE.Mesh && !o.rotation.y) door.take(o);
    for (const o of [this.saloonBehind, ...(this.saloonBehind?.children ?? [])]) if (o) door.take(o as THREE.Mesh, 0, 0, true);
  }
  /** Somebody on board wants to get off. */
  setStopRequest(on: boolean): void { this.stopRequest = on; }

  /** The desk being driven from. */
  private get desk(): Controls | undefined { return this.rear ? this.shunt : this.driver?.controls; }
  /** The desk at the back, made when it is first seen. Its frame is that of `cab` when one drives from there. */
  private atBack(): Controls | undefined {
    const { plan, shunt } = this.kind; if (this.shunt || !plan.shunt || !shunt) return this.shunt;
    const { group } = (this.shunt = shunt(new THREE.MeshBasicMaterial())), last = plan.sections.length - 1; // it has no mirrors to show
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
    // From the saloon one looks in at the desk through the glass, so close by it is drawn too, as it was left.
    if (!cab && this.driver && this.furnished && !this.rear) this.driver.controls.group.visible = this.cab.position.distanceTo(camera.position) < 7;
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
  /** The hand sees to a control, and is there or still on its way; without an action, it sees to none. */
  finger(action?: string, there?: boolean): void { this.desk?.finger(action, there); }
  /** Headlights: 0 off, 1 low, 2 high. There are none at the back. */
  get beam(): number { return this.rear ? 0 : this.driver?.controls.beam ?? 0; }
  /** How far behind the front of the tram on the track a place is that lies `back` behind its nose. */
  behind(back: number): number { return this.rear ? this.kind.plan.length - back : back; }
  /** The side of the platform as seen from the nose: from the back, right and left are the other way round. */
  get side(): 1 | -1 { return (this.rear ? -this.doorSide : this.doorSide) < 0 ? -1 : 1; }

  setLivery(l: Livery): void {
    if (festive(l) && !this.christmas && this.kind.christmas) this.group.add((this.christmas = new Christmas(this.sections, this.skeleton, this.kind.christmas)).group);
    if (this.christmas) this.christmas.group.visible = festive(l);
  }
  /** The Christmas lights go on glittering while nothing else moves. */
  twinkle(dt: number): void { if (this.christmas?.group.visible) this.christmas.update(dt); }

  /** The passengers: who sits where, comes in and gets off. */
  get riders(): Riders { if (!this.people) this.group.add((this.people = new Riders(this.sections, Math.random, this.kind.plan, this.kind.light)).mesh); return this.people; }
  /** They go on as long as dt does. Call after `update` and once the camera is in place. */
  ride(service: Service, dt: number, camera: THREE.Camera, cab: boolean): void { this.lookBack(camera, cab &&= !this.rear); /* at the back the driver is among them */ this.riders.ride(service, dt, this.doorGap, this.side, camera, cab && !this.looksBack, this.rear, this.gaps); if (this.saloon?.visible) this.saloon.tip?.(this.riders.cabin.sits); }
  /** Another tram's, seated: only when somebody is near enough to see them. */
  seat(service: Service, near: boolean): void { if (near) this.riders.sit(service); else this.people?.hide(); }

  /** Whoever drives another tram, in its front cab. The player's own has none but the player. */
  get pilot(): Driver { if (!this.atDesk) this.cab.add((this.atDesk = new Driver(this.kind.flash && this.kind)).group); return this.atDesk; }
  /** Too far off for the driver to be seen. */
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
    const { eyes, saloonBehind: back } = this, { controls, room } = this.driver!; if (!room || !eyes || !controls.group.visible) return false;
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
    const s = this.sections, { plan, arm } = this.kind, rear = this.rear = tram.rear && !!plan.shunt && !!this.kind.shunt;
    lay((back) => this.track.pose(tram.s - this.behind(back)), this.lies, plan);
    this.lies.forEach((f, i) => { s[i].position.set(f.x, f.y, f.z); s[i].rotation.set(f.pitch, f.yaw, 0, 'YXZ'); });
    if (arm) this.pantograph?.follow(this.track, tram.s - this.behind(arm.head), tram.arm);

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
    if (rear) this.cab.rotation.set(-at.rotation.x, at.rotation.y + Math.PI, 0);

    const swung = dt / takes(this.kind.plan.gate); this.ajar += Math.max(-swung, Math.min(swung, this.wish - this.ajar));
    this.cabDoor?.set(this.ajar, s[0]);

    // Three seconds, as on the real tram. With a door switch each door opens only when it is wanted (sim/doors.ts).
    const sw = tram.doorSwitch;
    plan.doors.forEach((_, i) => { const g = this.gaps[i] ?? 0, goal = (sw ? sw.open(i, tram.doorsOpen) : tram.doorsOpen) ? 1 : 0; this.gaps[i] = g + Math.max(-dt / 3, Math.min(dt / 3, goal - g)); });
    this.doorGap = Math.max(0, ...this.gaps);
    this.placeDoors();

    if (insideCab && !this.driver) {
      const mirrors = new Mirrors(s[0], s[s.length - 1], this.kind.view), controls = this.kind.desk?.(mirrors.material) ?? new CabControls(mirrors.material), lights = new Lights(this.skeleton, this.kind.lamps), room = this.kind.room && new RoomMirror(this.kind.room);
      this.cab.add(controls.group); if (room) controls.group.add(room.glass);
      this.group.add(lights.group);
      this.driver = { controls, mirrors, lights, room };
      this.backView();
    }
    // At the back what the desk shows stays as it was when one leaves it; while the tram is driven from the front it is dead.
    const shunt = this.furnished || (this.driver && rear) ? this.atBack() : this.shunt;
    if (shunt) { shunt.group.visible = this.furnished || (insideCab && rear); if (shunt.group.visible && !rear) shunt.rest?.(dt); }
    if (this.driver) {
      const { mirrors, lights } = this.driver, controls = this.desk!;
      mirrors.setDoors(this.doorGap > 0 ? this.doorSide : 0);
      if (controls.aim && controls.folded) mirrors.aim(controls.aim.out, controls.aim.down, controls.folded);
      this.driver.controls.group.visible = insideCab && !rear;
      if (!insideCab) { controls.tick(dt); controls.hand?.away(); }
      else controls.update(tram, { limit, doorSide: this.doorSide, points: this.points, trip: this.trip, ahead: controls.tells ? this.ahead : undefined, auto: this.auto, fleet: String(this.fleet), ...this.destination }, this.stopRequest, dt);
      // Seen from the nose, left and right are the other way round when it goes backwards, and the brake lights are then in front.
      const turning = rear && controls.turning !== 2 ? -controls.turning : controls.turning;
      lights.set(this.beam, !rear && (tram.notch < 0 || tram.emergency || tram.farebrems || tram.v === 0), turning, insideCab);
    }
    this.twinkle(dt);
    if (moving.dark) this.shine();
  }

  private shown?: Lights;
  /** Headlights for one that is only looked at. */
  headlights(on: boolean): void {
    if (!this.shown) this.group.add((this.shown = new Lights(this.skeleton, this.kind.lamps)).group);
    this.shown.set(on ? 1 : 0, false, 0, false);
  }
  /** The middle of its front at street level, and which way that faces. In a bend it is not over the track. */
  get front(): { x: number; y: number; z: number; dx: number; dz: number } {
    const { x, y, z, yaw } = this.lies[0], { centre, from } = this.kind.plan.sections[0], dx = -Math.sin(yaw), dz = -Math.cos(yaw);
    return { x: x + dx * (centre - from), y, z: z + dz * (centre - from), dx, dz };
  }
  /** In the dark light falls out of its windows, and its lamps are seen. What the player's own headlights throw is in Sky.beam. */
  private shine(): void {
    const { sections } = this.kind.plan, { front = SL18_AT, rear = SL18_AT } = this.kind.glow ?? {};
    sections.forEach((of, i) => {
      const { x, y, z, yaw, pitch } = this.lies[i], dx = -Math.sin(yaw), dz = -Math.cos(yaw), fore = of.centre - of.from, aft = of.to - of.centre, mid = (fore - aft) / 2, rise = Math.sin(pitch), flat = Math.cos(pitch);
      moving.windows(x + dx * mid, y, z + dz * mid, dx, dz, fore + aft);
      // On a slope its ends are higher or lower than its middle, and lean with it, the more the higher up the lamps are.
      if (i === 0) { const to = fore * flat - front[1] * rise; moving.front(x + dx * to, y + rise * fore, z + dz * to, dx, dz, !this.driver, front); }
      if (i === sections.length - 1) { const to = aft * flat + rear[1] * rise; moving.rear(x - dx * to, y - rise * aft, z - dz * to, -dx, -dz, rear); }
    });
  }

  /** Doors first push out clear of the body, then slide apart along it. */
  private placeDoors(): void {
    for (const s of this.sections) s.updateMatrix();
    for (const d of this.doors) {
      if (d.joint !== undefined) { this.foldDoor(d, d.joint); continue; }
      const t = d.x === this.side ? this.gaps[d.door] ?? 0 : 0, out = Math.min(1, t * 4), along = slid(t);
      if (d.x < 0) leafAt.makeRotationY(Math.PI); else leafAt.identity();
      leafAt.scale(stretch.set(1, 1, d.width / this.wide)).setPosition(d.x * out * 0.07, 0, d.z + d.dir * along * (d.width - 0.04));
      leafAt.premultiply(this.sections[d.section].matrix);
      for (const o of this.leaves[d.leaf]) o.setMatrixAt(d.at, leafAt);
    }
    for (const o of this.leaves.flat()) o.instanceMatrix.needsUpdate = true;
  }
  /** A leaf folds up against its edge of the opening. */
  private foldDoor(d: Leaf, joint: 0 | 1): void {
    const t = d.x === this.side ? this.gaps[d.door] ?? 0 : 0, { half } = this.kind.plan;
    // In the frame of the opening: x outwards from the side, z along it.
    this.kind.folds!(joint, d.dir, d.width, t, leafAt).premultiply(turnBy.makeTranslation(-half, 0, d.skew ? d.z - d.skew.z : d.z));
    if (d.skew) leafAt.premultiply(turnBy.makeRotationY(d.skew.yaw)).premultiply(turnBy.makeTranslation(d.skew.x, 0, d.skew.z)); else leafAt.premultiply(turnBy.makeTranslation(half, 0, 0));
    leafAt.premultiply(this.sections[d.section].matrix);
    for (const o of this.leaves[d.leaf]) o.setMatrixAt(d.at, leafAt);
  }
}

const sight = new THREE.Frustum(), seen = new THREE.Matrix4();
const leafAt = new THREE.Matrix4(), turnBy = new THREE.Matrix4(), stretch = new THREE.Vector3();
