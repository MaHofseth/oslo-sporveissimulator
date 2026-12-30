/** The ordinary cars from the menu as they are seen: bodywork that can be painted and dented, wheels, lamps, and the driver's place, which all of them borrow from the van. */
import * as THREE from 'three';
import { coated } from '../shade/coat';
import { moving } from '../shade/lamps';
import { under } from '../shade/under';
import type { Arm } from '../body/seated';
import { paintOf } from '../world/traffic';
import { WHEEL } from './body';
import { coachwork, placed, type Coachwork } from './coach';
import type { Make } from './makes';
import { CarModel, type Looks, type Panel, type Posed } from './model';
import { alloy, tyre } from './trim';

const WIDE = 0.22; // of a tyre
/** One of each shape for all the cars of a kind, and what is the same on every car. */
const works = new Map<string, Coachwork>();
let rubber: { tyre: THREE.BufferGeometry; alloy: THREE.BufferGeometry } | undefined, stuff: ReturnType<typeof stuffs> | undefined;
const stuffs = () => ({
  dull: coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), 'dull'), metal: coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.25 }), 'paint'),
  dark: coated(new THREE.MeshStandardMaterial({ color: '#10171b', roughness: 0.06, metalness: 0.1 }), 'glass'), clear: coated(new THREE.MeshStandardMaterial({ color: '#0c1114', roughness: 0.05, transparent: true, opacity: 0.45, depthWrite: false }), 'glass'),
  lamps: new THREE.MeshBasicMaterial({ vertexColors: true }),
});
/** The driver's place, and the driver as seen from outside: one, as only one of the cars has the player in it. It goes from car to car. */
let place: CarModel | undefined;
export const seatFor = (screen: HTMLCanvasElement): CarModel => (place ??= new CarModel(screen, true));

export class CoachModel implements Looks {
  readonly group = Object.assign(new THREE.Group(), { userData: { vehicle: true } });
  /** Leans on its springs. What is over the shoulder is out of the way for whoever sits inside. */
  private readonly body = new THREE.Group(); private readonly outside = new THREE.Group(); private readonly below: THREE.Mesh;
  private readonly coat = coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.1, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), 'paint');
  private readonly stop = new THREE.MeshStandardMaterial({ color: '#560807', emissive: '#ff0a04', emissiveIntensity: 0, roughness: 0.15 });
  private readonly back = new THREE.MeshStandardMaterial({ color: '#b9bdbf', emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.15 });
  private readonly wheels: THREE.InstancedMesh[]; private readonly sign?: THREE.MeshBasicMaterial;
  /** Those whose shape gives way, each with the shape it has when it is new. */
  private readonly soft: { mesh: THREE.Mesh; whole: THREE.BufferGeometry }[] = [];
  private lean = { pitch: 0, roll: 0, pitching: 0, rolling: 0 };
  private readonly at: { y: number; z: number };

  constructor(private readonly make: Make, private readonly screen: HTMLCanvasElement) {
    const form = make.form!; let work = works.get(make.id); if (!work) works.set(make.id, work = coachwork(form));
    const { dull, metal, dark, clear, lamps } = (stuff ??= stuffs()); this.at = placed(form); this.group.rotation.order = 'YXZ';
    const put = (geo: THREE.BufferGeometry, mat: THREE.Material, shadow = false, to: THREE.Object3D = this.outside): THREE.Mesh => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = shadow; if (geo.getAttribute('position')) { to.add(m); this.soft.push({ mesh: m, whole: geo }); } return m; };
    put(work.paint, this.coat, true); put(work.dull, dull, true); put(work.dark, dark); put(work.lamps, lamps); put(work.stop, this.stop); put(work.back, this.back); put(work.seats, dull); put(work.clear, clear);
    this.below = put(work.below, this.coat, false, this.body); this.below.visible = false;
    if (make.taxi) this.sign = this.lit(form.high, (form.roof[0] + form.roof[1]) / 2 - 0.45);
    rubber ??= { tyre: tyre(), alloy: alloy() };
    this.wheels = [new THREE.InstancedMesh(rubber.tyre, dull, 4), new THREE.InstancedMesh(rubber.alloy, metal, 4)]; for (const w of this.wheels) { w.castShadow = true; w.frustumCulled = false; }
    this.body.add(this.outside); this.group.add(this.body, ...this.wheels, under(form.wide - 0.05, form.long - 0.1));
    this.paint(0);
  }
  /** A sign on the roof that says what it is. */
  private lit(high: number, z: number): THREE.MeshBasicMaterial {
    const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d')!; x.fillStyle = '#f7f3e4'; x.fillRect(0, 0, 256, 80); x.fillStyle = '#15181a'; x.font = '800 58px "Helvetica Neue", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('TAXI', 128, 61, 230);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const face = new THREE.MeshBasicMaterial({ map }), plain = new THREE.MeshBasicMaterial({ color: '#f7f3e4' });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.145, 0.13), [plain, plain, plain, plain, face, face]); sign.position.set(0, high + 0.075, z); sign.castShadow = true; this.outside.add(sign); this.group.userData.sign = plain; return face;
  }

  paint(color: number): void { this.coat.color.copy(paintOf(this.make.color ?? color)); }
  dent(x: number, z: number, dx: number, dz: number, deep: number): void {
    const l = Math.hypot(dx, dz) || 1, p = new THREE.Vector3(), R = 0.75;
    for (const s of this.soft) {
      if (s.mesh.geometry === s.whole) s.mesh.geometry = s.whole.clone();
      const at = s.mesh.geometry.getAttribute('position') as THREE.BufferAttribute; let some = false;
      for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i); const d = Math.hypot(p.x - x, (p.y - 0.6) * 0.8, p.z - z); if (d > R) continue; const k = deep * (1 - (d / R) ** 2) * (0.86 + 0.14 * Math.sin(p.x * 21 + p.z * 17 + p.y * 26)); at.setXYZ(i, p.x + (dx / l) * k, p.y, p.z + (dz / l) * k); some = true; }
      if (some) { at.needsUpdate = true; s.mesh.geometry.computeVertexNormals(); }
    }
  }
  mend(): void { for (const s of this.soft) if (s.mesh.geometry !== s.whole) { s.mesh.geometry.dispose(); s.mesh.geometry = s.whole; } }

  /** The driver's place, now in this car. */
  private get cab(): CarModel { const cab = seatFor(this.screen); if (cab.group.parent !== this.body) { this.body.add(cab.group); cab.group.rotation.set(0, 0, 0); } cab.group.visible = true; return cab; }
  arm(to: Arm): Arm | undefined { return this.cab.arm(to); }
  rests(on: boolean): void { this.cab.rests(on); }
  seat(camera: THREE.Camera, yaw: number, pitch: number): void { this.group.updateWorldMatrix(true, false); this.cab.seat(camera, yaw, pitch); }
  renderMirrors(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void { const seen = this.outside.visible; this.outside.visible = false; this.cab.renderMirrors(renderer, scene); this.outside.visible = seen; }

  update(car: Posed, o: { inside: boolean; manned?: boolean; beacon: boolean; wet: boolean; panel: Panel }, dt: number): void {
    const { group, body, lean, at, make: { form } } = this, { wide, axles, wheel } = form!;
    group.position.set(car.x, car.y, car.z); group.rotation.set(car.pitch, car.yaw, -car.roll);
    const nose = THREE.MathUtils.clamp(car.ax, -11, 8) * 0.004, over = THREE.MathUtils.clamp(car.ay, -10, 10) * 0.0045 * (form!.high / 1.5);
    for (let left = Math.min(dt, 0.25); left > 1e-6; left -= 1 / 60) { const t = Math.min(left, 1 / 60); lean.pitching += ((nose - lean.pitch) * 120 - lean.pitching * 12) * t; lean.pitch += lean.pitching * t; lean.rolling += ((over - lean.roll) * 100 - lean.rolling * 11) * t; lean.roll += lean.rolling * t; }
    body.rotation.set(lean.pitch, 0, lean.roll); body.position.y = car.heave ?? 0;
    this.outside.visible = !o.inside; this.below.visible = o.inside;
    let i = 0; const size = wheel / WHEEL;
    for (const z of axles) for (const x of [-1, 1]) { M.makeRotationFromEuler(E.set((x * -car.rolled) / wheel, (z < 0 ? -car.steer : 0) + (x < 0 ? Math.PI : 0), 0, 'YXZ')).scale(S.set(1, size, size)).setPosition(x * (wide / 2 - WIDE / 2 - 0.022), wheel, z); for (const w of this.wheels) w.setMatrixAt(i, M); i++; }
    for (const w of this.wheels) w.instanceMatrix.needsUpdate = true;
    this.stop.emissiveIntensity = car.braking ? 1.6 : moving.dark && o.manned ? 0.55 : 0.14; this.back.emissiveIntensity = car.reversing ? 1.6 : 0;
    if (this.sign) for (const m of [this.sign, group.userData.sign as THREE.MeshBasicMaterial]) m.color.setScalar(moving.dark ? 1 : 0.85);
    if (o.manned) { const { cab } = this; cab.update({ ...car, x: 0, y: at.y, z: at.z, yaw: 0, pitch: 0, roll: 0, ax: 0, ay: 0, heave: 0, steer: car.steer, rolled: 0, braking: false, reversing: false }, o, dt); } else if (place?.group.parent === body) place.group.visible = false;
  }
}
const M = new THREE.Matrix4(), E = new THREE.Euler(), S = new THREE.Vector3();
