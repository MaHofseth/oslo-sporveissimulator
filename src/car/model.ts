import * as THREE from 'three';
import { coated } from '../shade/coat';
import { under } from '../shade/under';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Driving } from '../body/driving';
import { AtWheel } from '../body/outside';
import type { Arm } from '../body/seated';
import { Driver } from '../vehicle/driver';
import { ME } from '../vehicle/driver/cast';
import { panes } from '../vehicle/panes';
import { Shapes } from '../world/traffic/models';
import { AXLES, bonnet, mirrored, side, WHEEL } from './body';
import { AMBER, BLACK, decals, glow, sheet } from './livery';
import { CarMirrors } from './mirrors';
import type { Car } from './physics';
import { alloy, backLamps, BARS, beacons, clearGlass, covers, darkGlass, dayLamps, dullParts, hub, LIT, mirrorCase, paintwork, PLASTIC, seats, stopLamps, tyre } from './trim';

const DASH = '#25282c', CLOTH = '#2d3136', LINER = '#8d8f8c';
/** Where the driver's eyes are. The wheel is on the left. */
const SEAT = -0.41, EYE = new THREE.Vector3(SEAT, 1.5, -0.4);

/** The steering wheel: its middle, how it leans, and how large it is. */
const WHEEL_AT = { middle: new THREE.Vector3(SEAT, 0.985, -0.95), lean: -0.42, r: 0.185 };
/** The one seen through the glass from outside (trim.ts, seats). */
const SHOWN_WHEEL = { ...WHEEL_AT, middle: new THREE.Vector3(SEAT, 1.05, -0.95) };

/** As much of the car as its looks depend on. */
export type Posed = Pick<Car, 'x' | 'y' | 'z' | 'yaw' | 'pitch' | 'roll' | 'ax' | 'ay' | 'rolled' | 'steer' | 'braking' | 'reversing'> & Partial<Pick<Car, 'heave'>>;
/** What the instruments show. */
export interface Panel { kmh: number; gear: 'D' | 'R' | 'P'; near: string; tram: string }

/** What the game asks of the looks of any car. */
export type Looks = Pick<CarModel, 'group' | 'renderMirrors' | 'arm' | 'rests' | 'seat' | 'update'> & { /** Another colour, 0 to 1 as in the traffic. */ paint?(color: number): void; /** Bent in at a place, in its own frame, by a blow the way (dx, dz). */ dent?(x: number, z: number, dx: number, dz: number, deep: number): void; /** Like new. */ mend?(): void };

/** The fagleder's van: outside, and the driver's place inside. Purely visual. */
export class CarModel {
  readonly group = Object.assign(new THREE.Group(), { userData: { vehicle: true } });
  /** Leans on its springs, so everything but the wheels is in here. */
  private readonly body = new THREE.Group();
  private readonly outside = new THREE.Group();
  private readonly inside = new THREE.Group();
  /** Tyres and alloys, in the same four places. */
  private readonly wheels: readonly THREE.InstancedMesh[] = [];
  private readonly stop = new THREE.MeshStandardMaterial({ color: '#560807', emissive: '#ff0a04', emissiveIntensity: 0, roughness: 0.15 });
  private readonly back = new THREE.MeshStandardMaterial({ color: '#b9bdbf', emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.15 });
  private readonly lenses = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: '#d98412', emissive: '#ff9a10', emissiveIntensity: 0, roughness: 0.3 }));
  private readonly flares: THREE.Sprite[] = [];
  private readonly pool?: THREE.Mesh;
  private readonly rim = new THREE.Group();
  /** The player, seated, with the hands on it. Made when they first look out from there. */
  private driver?: Driving;
  private readonly wipers: THREE.Object3D[] = [];
  private readonly mirrors: CarMirrors;
  private readonly cluster = document.createElement('canvas');
  private readonly dials: THREE.CanvasTexture;
  private readonly map: THREE.CanvasTexture;
  private shown = '';
  private clock = 0;
  private lean = { pitch: 0, roll: 0, pitching: 0, rolling: 0 };
  private wipe = 0;

  /** `screen` is drawn on the screen in the middle of the dashboard. `lent`: only the driver's place and whoever sits in it, to be put in another car (coachmodel.ts). */
  constructor(screen: HTMLCanvasElement, lent = false) {
    this.group.rotation.order = 'YXZ';
    // Both sides cast shadows: the body is an open shell, and with only its back faces the sun saw nothing but the walls, so its
    // shadow was a few thin streaks. Both are drawn too: its inside is seen through the glass in front.
    const paint = coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.1, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), 'paint'), dull = coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), 'dull');
    const metal = coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.25 }), 'paint'), bright = new THREE.MeshBasicMaterial({ vertexColors: true });
    const glass = coated(new THREE.MeshStandardMaterial({ color: '#10171b', roughness: 0.06, metalness: 0.1 }), 'glass'), clear = coated(new THREE.MeshStandardMaterial({ color: '#0c1114', roughness: 0.05, transparent: true, opacity: 0.5, depthWrite: false }), 'glass');
    const cover = new THREE.MeshStandardMaterial({ color: '#aab4bc', roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false }), film = coated(new THREE.MeshStandardMaterial({ map: sheet(), transparent: true, alphaTest: 0.02, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 }), 'paint');

    this.mirrors = new CarMirrors(this.body);
    for (const x of [-1, 1] as const) mesh(lent ? this.inside : this.body, this.mirrors.pane(x), this.mirrors.material);
    this.cluster.width = 384; this.cluster.height = 160;
    this.dials = new THREE.CanvasTexture(this.cluster); this.map = new THREE.CanvasTexture(screen);
    for (const t of [this.dials, this.map]) t.colorSpace = THREE.SRGBColorSpace;
    this.map.repeat.y = 0.71; this.map.offset.y = 0.06; // a square picture on a wide screen
    if (!lent) mesh(this.inside, new Shapes().add(bonnet(), BLACK, [0, 0, 0], true).add(mirrored(bonnet()), BLACK, [0, 0, 0], true).build(), paint);
    this.cabin(dull);
    this.body.add(this.outside, this.inside);
    this.group.add(this.body);
    if (lent) return;
    mesh(this.outside, paintwork(), paint, true).receiveShadow = true;
    mesh(this.outside, panes(darkGlass().toNonIndexed()), glass).receiveShadow = true;
    mesh(this.outside, dullParts(), dull, true);
    mesh(this.outside, seats(), dull);
    mesh(this.outside, panes(clearGlass().toNonIndexed()), clear); mesh(this.outside, covers(), cover);
    mesh(this.outside, mergeGeometries(decals()), film).receiveShadow = true;
    mesh(this.outside, dayLamps(), bright); mesh(this.outside, stopLamps(), this.stop); mesh(this.outside, backLamps(), this.back);

    // Amber lights at both ends of the bars on the roof: the left ones, then the right ones.
    this.lenses.forEach((mat, i) => mesh(this.body, beacons(i ? 1 : -1), mat));
    const light = glow();
    this.flares = [-0.5, 0.5].flatMap((x) => BARS.map((z) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: light, color: '#ffa528', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      s.position.set(x, LIT + 0.02, z); s.scale.setScalar(1.4); s.visible = false;
      this.body.add(s);
      return s;
    }));
    this.pool = mesh(this.group, new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: light, color: '#ff9a1c', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
    // Just above the road, pulled forward in depth rather than raised: at 9 cm it lit the bottom of the tyres amber too.
    this.pool.position.y = 0.015; this.pool.visible = false;

    this.wheels = [new THREE.InstancedMesh(tyre(), dull, 4), new THREE.InstancedMesh(alloy(), metal, 4)];
    for (const w of this.wheels) { w.castShadow = true; w.frustumCulled = false; }
    this.group.add(...this.wheels, under(1.9, 5.1));
  }

  /** What the driver sees: dashboard, wheel, pillars, doors, and the bonnet through the windscreen. */
  private cabin(dull: THREE.Material): void {
    const g = this.inside, s = new Shapes(), bar = (a: [number, number, number], b: [number, number, number], w: number, d: number, color: string) => {
      const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), m = new THREE.Matrix4().lookAt(p, q, new THREE.Vector3(0, 1, 0)), l = p.distanceTo(q);
      s.add(new THREE.BoxGeometry(w, d, l).applyMatrix4(m.setPosition(p.add(q).multiplyScalar(0.5))), color);
    };
    // Dashboard: a top that slopes up to the windscreen, a face, and a lower half that leaves room for knees.
    s.add(new THREE.BoxGeometry(1.74, 0.05, 0.64).rotateX(0.06), DASH, [0, 1.035, -1.4]).add(new THREE.BoxGeometry(1.74, 0.2, 0.05).rotateX(-0.25), DASH, [0, 0.93, -1.09]);
    s.box(1.74, 0.14, 0.3, PLASTIC, [0, 0.8, -1.22]).box(1.74, 0.5, 0.06, '#101113', [0, 0.5, -1.36]).box(1.76, 0.03, 2, '#141517', [0, 0.3, -0.4]);
    s.box(1.7, 0.012, 0.012, '#6d7378', [0, 0.975, -1.075]);
    s.add(new THREE.BoxGeometry(0.46, 0.025, 0.17).rotateX(0.16), PLASTIC, [SEAT, 1.3, -1.25]).box(0.46, 0.24, 0.05, PLASTIC, [SEAT, 1.15, -1.3]).box(0.02, 0.22, 0.2, PLASTIC, [SEAT - 0.23, 1.16, -1.24]).box(0.02, 0.22, 0.2, PLASTIC, [SEAT + 0.23, 1.16, -1.24]);
    s.add(new THREE.BoxGeometry(0.37, 0.27, 0.03).rotateX(-0.2).rotateY(-0.2), '#0a0b0c', [0.06, 1.15, -1.17]); // frame of the screen
    for (const x of [-0.74, 0.3, 0.74]) { s.box(0.15, 0.09, 0.02, '#0c0d0e', [x, 0.965, -1.085]); for (const k of [-0.02, 0.005, 0.03]) s.box(0.14, 0.006, 0.025, '#3c4045', [x, 0.965 + k, -1.08]); } // vents
    s.box(0.22, 0.3, 0.5, PLASTIC, [0.04, 0.62, -0.92]).add(new THREE.CylinderGeometry(0.022, 0.028, 0.09, 10), '#33373c', [0.04, 0.83, -0.95], true); // gear selector
    s.box(0.14, 0.1, 0.04, '#111214', [0.06, 0.86, -1.05]).box(0.045, 0.14, 0.04, '#1c1e21', [0.27, 0.9, -1.04]).box(0.03, 0.03, 0.05, AMBER, [0.0, 0.93, -1.065]); // radio, handset, beacon switch
    for (const x of [1, -1]) {
      const at = (z: number, y: number) => x * (side(z, y) - 0.05);
      bar([at(-1.42, 1.17), 1.08, -1.6], [at(-0.42, 1.78), 1.79, -0.52], 0.055, 0.085, LINER); // windscreen pillar
      bar([at(0, 1.0), 0.4, 0.02], [at(0, 1.75), 1.82, -0.02], 0.1, 0.2, LINER);
      bar([at(-0.4, 1.75), 1.79, -0.62], [at(0, 1.75), 1.82, 0.05], 0.1, 0.08, LINER);
      s.box(0.05, 0.1, 1.5, DASH, [x * 0.885, 1.06, -0.78]).box(0.045, 0.7, 1.5, '#1d2023', [x * 0.9, 0.7, -0.78]).box(0.09, 0.05, 0.5, '#33373c', [x * 0.85, 0.92, -0.62]); // door and armrest
      s.add(x > 0 ? mirrorCase() : mirrored(mirrorCase()), PLASTIC, [0, 0, 0], true).add(new RoundedBoxGeometry(0.2, 0.045, 0.1, 2, 0.02).rotateZ(x * 0.2), PLASTIC, [x * 0.985, 1.115, -1.32]);
    }
    for (const x of [SEAT, 0.41]) s.box(0.5, 0.14, 0.5, CLOTH, [x, 0.62, -0.28]).add(new THREE.BoxGeometry(0.48, 0.68, 0.13).rotateX(0.16), CLOTH, [x, 1.0, 0.05]);
    s.box(0.26, 0.2, 0.1, CLOTH, [0.41, 1.44, 0.11]).add(new THREE.BoxGeometry(0.46, 0.1, 0.015).rotateX(0.16), AMBER, [0.41, 1.12, -0.025]);
    bar([-0.8, 1.8, -0.64], [0.8, 1.8, -0.64], 0.09, 0.09, LINER);
    s.box(1.66, 0.03, 0.85, LINER, [0, 1.85, -0.24]).box(1.8, 1.5, 0.04, '#3a3d40', [0, 1.1, 0.24]); // roof, and the wall to the load
    for (const x of [SEAT, 0.41]) s.add(new THREE.BoxGeometry(0.42, 0.015, 0.15).rotateX(0.25), '#9c9e9b', [x, 1.79, -0.55]); // sun visors
    mesh(g, s.build(), dull);

    const face = (w: number, h: number, t: THREE.Texture, x: number, y: number, z: number, rx: number, ry: number) => {
      const m = mesh(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ');
    };
    face(0.43, 0.18, this.dials, SEAT, 1.178, -1.262, -0.14, 0);
    face(0.33, 0.235, this.map, 0.057, 1.153, -1.15, -0.2, -0.2);

    const column = new THREE.Group();
    column.position.copy(WHEEL_AT.middle); column.rotation.x = WHEEL_AT.lean;
    mesh(this.rim, new Shapes().add(new THREE.TorusGeometry(WHEEL_AT.r, 0.016, 8, 36), '#16181a', [0, 0, 0], true).add(new THREE.CylinderGeometry(0.07, 0.075, 0.05, 20).rotateX(Math.PI / 2), '#1c1f22', [0, 0, -0.02])
      .box(0.28, 0.032, 0.02, '#24282c', [0, 0.005, -0.012]).box(0.034, 0.16, 0.02, '#24282c', [0, -0.09, -0.012]).box(0.03, 0.03, 0.008, '#8a9096', [0, 0, 0.008]).build(), dull);
    column.add(this.rim);
    g.add(column);

    const slope = Math.atan2(0.595, 1.01); // the windscreen's
    for (const x of [-0.66, 0.12]) {
      const pivot = new THREE.Group(), arm = new THREE.Group();
      pivot.position.set(x, 1.17, -1.66); pivot.rotation.x = -(Math.PI / 2 - slope);
      mesh(arm, new Shapes().box(0.6, 0.014, 0.012, '#08090a', [0.36, 0, 0.012]).box(0.1, 0.02, 0.016, '#08090a', [0.05, 0, 0.006]).build(), dull);
      pivot.add(arm); g.add(pivot); this.wipers.push(arm);
    }
  }

  /** Draws the next of the two mirrors. Call once a frame while looking out from the driver's seat, before the scene. */
  renderMirrors(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
    this.outside.visible = true; this.inside.visible = false;
    this.group.updateWorldMatrix(true, true);
    this.mirrors.render(renderer, scene);
    this.outside.visible = false; this.inside.visible = true;
  }

  /** The driver's right arm on the wheel, in the world, once somebody has looked out from there; and whether it is seen. */
  arm(to: Arm): Arm | undefined { return this.driver?.place(to); }
  rests(on: boolean): void { if (this.driver) this.driver.right.visible = on; }

  /** Puts a camera in the driver's seat, looking `yaw` and `pitch` away from straight ahead. */
  seat(camera: THREE.Camera, yaw: number, pitch: number): void {
    this.group.updateWorldMatrix(true, true);
    camera.position.copy(this.body.localToWorld(look.copy(EYE)));
    this.body.getWorldQuaternion(camera.quaternion);
    camera.quaternion.multiply(turned.setFromEuler(bend.set(pitch - 0.09, yaw, 0, 'YXZ')));
  }

  update(car: Posed, o: { inside: boolean; /** The player is in the seat. */ manned?: boolean; beacon: boolean; wet: boolean; panel: Panel }, dt: number): void {
    this.group.position.set(car.x, car.y, car.z);
    this.group.rotation.set(car.pitch, car.yaw, -car.roll);
    // It leans on springs, a little too far at first.
    const { lean } = this, nose = THREE.MathUtils.clamp(car.ax, -11, 8) * 0.0042, over = THREE.MathUtils.clamp(car.ay, -10, 10) * 0.006;
    for (let left = Math.min(dt, 0.25); left > 1e-6; left -= 1 / 60) {
      const t = Math.min(left, 1 / 60);
      lean.pitching += ((nose - lean.pitch) * 110 - lean.pitching * 11) * t; lean.pitch += lean.pitching * t;
      lean.rolling += ((over - lean.roll) * 90 - lean.rolling * 10) * t; lean.roll += lean.rolling * t;
    }
    this.body.rotation.set(lean.pitch, 0, lean.roll);
    this.body.position.y = car.heave ?? 0;
    this.outside.visible = !o.inside; this.inside.visible = o.inside;

    let i = 0;
    // The outside of a wheel is made for the right, so those on the left are turned round, and then roll the other way.
    for (const z of AXLES) for (const x of [-1, 1]) { at.makeRotationFromEuler(bend.set((x * -car.rolled) / WHEEL, (z < 0 ? -car.steer : 0) + (x < 0 ? Math.PI : 0), 0, 'YXZ')).setPosition(x * OUT[z < 0 ? 0 : 1], WHEEL, z); for (const w of this.wheels) w.setMatrixAt(i, at); i++; }
    for (const w of this.wheels) w.instanceMatrix.needsUpdate = true;
    this.stop.emissiveIntensity = car.braking ? 1.5 : 0.14;
    this.back.emissiveIntensity = car.reversing ? 1.6 : 0;

    // Two quick flashes on one side, then on the other.
    this.clock += dt;
    const t = (this.clock * 2.1) % 2, f = t % 1, lit = o.beacon && (f < 0.14 || (f > 0.24 && f < 0.38)), half = t < 1 ? 0 : 1;
    this.lenses.forEach((m, n) => { m.emissiveIntensity = lit && n === half ? 3.2 : o.beacon ? 0.25 : 0; });
    this.flares.forEach((s, n) => { s.visible = lit && n >> 1 === half; });
    if (this.pool) { this.pool.visible = lit; this.pool.position.x = half ? 1.6 : -1.6; }

    this.rim.rotation.z = -car.steer * 9;
    if (!o.inside) return this.show(!!o.manned, o.panel.kmh, dt);
    this.sitter?.hide();
    if (!this.driver) this.inside.add((this.driver = new Driving(WHEEL_AT, SEAT)).group);
    this.driver.steer(this.rim.rotation.z);
    // Once across and back in 1.3 s, with a rest in between.
    this.wipe = o.wet || this.wipe > 0 ? (this.wipe + dt) % 2.2 : 0;
    if (!o.wet && this.wipe > 1.3) this.wipe = 0;
    for (const w of this.wipers) w.rotation.z = 0.04 + 1.6 * Math.sin(Math.min(1, this.wipe / 1.3) * Math.PI) ** 2;
    const text = JSON.stringify(o.panel) + o.beacon;
    if (text !== this.shown) { this.shown = text; this.dial(o.panel, o.beacon); }
    if (this.clock - this.mapped > 0.03) { this.mapped = this.clock; this.map.needsUpdate = true; } // the map is not drawn more often either (minimap.ts)
  }
  private mapped = -1;
  /** The player at the wheel as seen from outside, through the glass. */
  private show(there: boolean, speed: number, dt: number): void {
    if (!there) return this.sitter?.hide();
    if (!this.sitter) { this.outside.add((this.sitter = new Driver()).group); this.sitter.relieve(ME); this.sitter.place(this.wheel.post, SEAT); }
    this.wheel.steer(this.rim.rotation.z);
    this.sitter.greeter.step(dt, undefined, 0, speed); this.sitter.update(dt, 0, false);
  }
  private sitter?: Driver;
  private readonly wheel = new AtWheel(SHOWN_WHEEL);

  private dial({ kmh, gear, near, tram }: Panel, beacon: boolean): void {
    const c = this.cluster.getContext('2d')!, font = (w: number, s: number) => { c.font = `${w} ${s}px "Helvetica Neue", Arial, sans-serif`; };
    c.fillStyle = '#07090b'; c.fillRect(0, 0, 384, 160);
    const arc = (to: number, color: string) => { c.strokeStyle = color; c.lineWidth = 9; c.beginPath(); c.arc(82, 88, 62, 2.4, 2.4 + to * 4.62); c.stroke(); };
    arc(1, '#232b30'); arc(Math.min(1, kmh / 350), '#f0692b');
    c.strokeStyle = '#66737b'; c.lineWidth = 2;
    for (let v = 0; v <= 200; v += 20) { const a = 2.4 + (v / 200) * 4.62; c.beginPath(); c.moveTo(82 + Math.cos(a) * 51, 88 + Math.sin(a) * 51); c.lineTo(82 + Math.cos(a) * 45, 88 + Math.sin(a) * 45); c.stroke(); }
    c.textAlign = 'center'; c.fillStyle = '#f3f6f7'; font(600, 46); c.fillText(String(kmh), 82, 100);
    c.fillStyle = '#94a2aa'; font(400, 15); c.fillText('km/h', 82, 122);
    c.textAlign = 'left'; font(600, 26); ['P', 'R', 'D'].forEach((g, i) => { c.fillStyle = g === gear ? '#f3f6f7' : '#46525a'; c.fillText(g, 178 + i * 32, 38); });
    c.fillStyle = beacon ? '#ffb52e' : '#2a343a'; c.beginPath(); c.arc(352, 30, 9, 0, 7); c.fill();
    c.fillStyle = '#e4eaed'; font(500, 20); c.fillText(near, 178, 84, 196);
    c.fillStyle = '#94a2aa'; font(400, 17); c.fillText(tram, 178, 112, 196);
    this.dials.needsUpdate = true;
  }
}

function mesh(to: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, shadow = false): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow;
  to.add(m);
  return m;
}
const OUT = AXLES.map(hub);
const look = new THREE.Vector3(), turned = new THREE.Quaternion(), bend = new THREE.Euler(), at = new THREE.Matrix4();
