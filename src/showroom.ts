/**
 * The vehicles behind the first page of the start menu, drawn from the models of the game itself: the one chosen large and
 * live, and a picture of each for its card. It borrows the game's renderer while the menu is up.
 */
import * as THREE from 'three';
import { Flight, rolled, Turntable } from './camera/showroom';
import { FLY } from './camera/wings';
import { CarModel } from './car/model';
import { vehicleOf, type Choosable, type Livery } from './livery';
import type { Cars } from './sim/cars';
import { breathe, hurrying, quiet, until } from './breath';
import { compiled, worn } from './dress';
import { failed } from './failed';
import { aired, Sky } from './shade';
import { isGlass } from './shade/coat';
import { FloorShade } from './shade/floor';
import { isUnder } from './shade/under';
import { Tram } from './sim/tram';
import type { RailView } from './sim/types';
import { Vehicle } from './vehicle';
import { drawnAs, modelSoon, type TramKind } from './vehicle/kinds';
import { RAIL } from './vehicle/plan';
import { crests, haze, Outing, SUN } from './outing';
import { lean } from './phone';
import { rest } from './world/drawn';
import { panesOf, type Panes } from './nightair';
import { lenses, lensesSoon, PROFILE, Surroundings, type Lens } from './studio';
import { skin } from './vehicle/cab/shape';
import type { Time } from './choice';
import type { Weather } from './sim/tram';

const FLOOR = '#111b21', CARD = '#1d2b33', FOV = 26;
/** Seen from the side, low and close, as from the kerb. How far off the camera is depends on the vehicle only, so that the view is the same in every window but for its scale, and a picture of it (src/pictures/front) can stand in until the model is there. `high` leaves room for the pantograph of the older trams, which is near the front. */
const KERB = { yaw: 0.88, van: 0.8, tilt: 0.05, high: 5.2 };
/** From how low to how high the camera can be lifted, as angles over the ground: from the kerb to where one looks down on the roof. In free roam only to `LIFT`, where the hills and the sky are still in the picture. */
export const TILT = [KERB.tilt, 1.1] as const, LIFT = 0.16;
/** As far off as the camera goes to have room for all of it, in metres: the hills stand further out. From there on it takes in more instead. */
const AWAY = 110;
/** Seconds from one picture to the next while only dust moves, a hand's breadth in some seconds. */
const DRIFT = 0.2;
/** The air round it, in widths of the vehicle: for its shadow, and for a pantograph further back. */
const ROOM = { side: 0.035, under: 0.075, over: 0.012, sl18: 0.075 };
const OLD: string[] = ['sl79', 'sl95'];
/** Side views are drawn to one scale, this many pixels a metre where the window has room, with some air at both ends and over the roof for the pantograph. The van is `van` times as large as that, or it would be a speck beside the trains. */
export const SIDE = { scale: 20, air: 0.8, high: 6.4, under: 0.2, van: 1.8 };
/** Dead straight, level rails. */
const RAILS: RailView = { pose: (s) => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 }), height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 30, limitOver: () => 30, nextLimit: () => undefined, end: Infinity } as RailView;

export interface Size { long: number; wide: number; high: number }
/** The left, right, top and bottom of the box in a picture of focal length 1, from so far off. */
export function seenBox({ long, wide, high }: Size, yaw: number, tilt: number): (off: number) => number[] {
  const sin = Math.sin(yaw), cos = Math.cos(yaw), up = Math.sin(tilt), flat = Math.cos(tilt), corners: number[][] = [];
  for (const x of [-wide / 2, wide / 2]) for (const y of [-high / 2, high / 2]) for (const z of [-long / 2, long / 2]) {
    const near = x * sin - z * cos; // towards the camera, along the floor
    corners.push([-x * cos - z * sin, y * flat - near * up, near * flat + y * up]);
  }
  return (off) => {
    const xs = corners.map(([x, , z]) => x / (off - z)), ys = corners.map(([, y, z]) => -y / (off - z));
    return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  };
}

/**
 * How the camera goes round a vehicle: how far off it is, its focal length in pixels, how far the middle of the picture then
 * lies from what it points at, and how large the picture is on a stage of `sw` by `sh`. `first` is the angle it is seen from before it is
 * turned. Turned by hand it stays as large as it was: the camera comes no nearer to the nose than then, and is further off where the side
 * would not fit in. Seen from higher up (`tilt`) it takes more of the height, and gets smaller where the stage has not got that: as small as `first`
 * needs, and smaller only where its length would not fit in. The van turns before a camera that stands still, which has room for it whichever way it stands.
 * All of it is always on the stage.
 */
export function orbit(id: string, size: Size, yaw: number, first: number, sw: number, sh: number, tilt: number = KERB.tilt): { focus: number; off: number; x: number; y: number; w: number; h: number } {
  const { long, wide: broad } = size, across = (a: number) => long * Math.abs(Math.sin(a)) + broad * Math.abs(Math.cos(a)), far = long * 0.62 + (id === 'car' ? 5 : 10);
  const away = (a: number) => { const nose = far + (long / 2) * (Math.abs(Math.cos(a)) - Math.cos(first)), side = (far * across(a)) / across(first); return (nose + side + Math.hypot(nose - side, 3)) / 2; };
  const [l0, r0, t0, b0] = seenBox(size, first, KERB.tilt)(away(first)), one = r0 - l0, side = 2 * ROOM.side * one, over = (t: number) => Math.max(ROOM.over, id === 'sl18' ? (ROOM.sl18 * reach(t)) / reach(KERB.tilt) : 0) * one, under = ROOM.under * one, W = one + side, H = b0 - t0 + over(KERB.tilt) + under, focus = Math.min(sw / W, sh / H);
  const up = THREE.MathUtils.smoothstep(tilt, KERB.tilt, KERB.tilt + 0.2), turns = id === 'car' && up > 0 ? TURNS : [];
  const box = (a: number, t: number, off: number) => {
    const own = seenBox(size, a, t)(off); if (!turns.length || t === KERB.tilt) return own;
    const all = turns.map((b) => seenBox(size, b, t)(off)); return own.map((v, i) => v + (Math[i % 2 ? 'max' : 'min'](...all.map((o) => o[i])) - v) * up);
  };
  /** How many times too wide and too high it is, with the air round it, which gets smaller as it does, for so much room. What there is of that at the kerb, a little of the air, only goes as the camera is lifted. */
  const much = (a: number, off: number, w: number, h: number) => {
    const of = (t: number, d: number) => { const [left, right, top, low] = box(a, t, d), k = away(a) / d; return [(right - left + side * k) / w, (low - top + (over(t) + under) * k) / h]; }, then = of(KERB.tilt, away(a));
    return of(tilt, off).map((v, i) => v / (1 + Math.max(0, then[i] - 1) * (1 - up)));
  };
  const fit = (grown: number) => Math.max(1, ...[yaw, first].flatMap((a) => much(a, Math.max(away(a), Math.min(AWAY, away(a) * grown)), sw / focus, sh / focus))), grown = fit(1), zoom = focus / fit(grown);
  const off = Math.max(away(yaw), Math.min(AWAY, away(yaw) * grown)), [left, right, top, low] = box(yaw, tilt, off), [wide, high] = much(yaw, off, W, H).map((v, i) => Math.max(1, v) * [W, H][i]);
  const y0 = Math.min(top, low + (under * away(yaw)) / off - high); // what is on the roof never out of it
  return { focus: zoom, off, x: ((left + right) / 2) * zoom, y: (y0 + high / 2) * zoom, w: wide * zoom, h: high * zoom };
}
/** How far a pantograph in the middle reaches over the far edge of the roof: less and less as one looks down on it. */
const reach = (tilt: number) => Math.max(0, Math.cos(tilt) - 0.8 * Math.sin(tilt));
/** Every way the van can stand. */
const TURNS = Array.from({ length: 36 }, (_, i) => (i * Math.PI) / 18);

/** How high the camera is after a drag of `by`, with `top` the highest it may go. One that is still on its way down to there (`lowered`) is not lifted again. */
export const lifted = (tilt: number, by: number, top: number): number => THREE.MathUtils.clamp(tilt + by, TILT[0], Math.max(top, tilt));
/** Free roam has been picked while the camera was higher than it may be there: it comes down in a second or so. */
export const lowered = (tilt: number, top: number, dt: number): number => { const left = (tilt - top) * Math.exp(-dt * 4.5); return tilt <= top ? tilt : left < 5e-4 ? top : top + left; };

interface Exhibit { group: THREE.Object3D; size: Size; /** Its windows, for the light that falls out of them. */ panes?: Panes; /** Its headlamps: how far to each side, and how high; and from what height up snow lies on it. */ lamps: readonly [number, number]; lenses?: Lens[]; roof: number; headlights?(on: boolean): void; /** As if it had driven so many metres, at this share of its speed. */ drive?(gone: number, pace: number): void; tick(dt: number, shown: Choosable, sign?: [string, string]): void }

export class Showroom {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
  /** For the cards: straight at the front, flat. */
  private readonly face = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 100);
  private readonly light: ReturnType<typeof Sky.studio>; private around!: Surroundings; private readonly outing = new Outing();
  /** Stands along the middle of the vehicle in the pictures from the side: the rooms behind the windows are dark, and the page does not show through them. */
  private readonly dim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2).setAttribute('color', new THREE.Float32BufferAttribute(['#3f5562', '#3f5562', '#0d1418', '#0d1418'].flatMap((c) => new THREE.Color(c).toArray()), 3)), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }));
  private readonly shade = new FloorShade(); private readonly carpet: THREE.Object3D;
  private readonly made = new Map<TramKind | 'car', Exhibit>();
  private shown: Choosable = 'standard'; private cars: Cars = 3;
  private told = true;
  /** Called when the one chosen has been drawn: a picture of it that stood in can go. */
  onSeen: (id: Choosable, cars: Cars) => void = () => {};
  /** Where it was last fitted in, with the air round it: left, top, width and height. */
  spot = [0, 0, 0, 0];
  /** Those that are ready to be drawn, and those on their way there. */
  private readonly fit = new Set<string>(); private readonly coming = new Set<string>();
  private ground = FLOOR; private sign?: [line: string, to: string];
  private readonly pending: { id: Choosable; to?: HTMLCanvasElement; done?: () => void }[] = [];
  /** How far it has been turned by hand. */
  private turned = 0;
  /** How high the camera is, as an angle, and where it would be at the kerb: the land is laid out for that, and is only looked at from higher up. */
  private tilt: number = TILT[0]; private top: number = TILT[1]; private readonly kerb = { eye: new THREE.Vector3(), horizon: 0, focus: 1 };
  /** Only the van turns itself, before a camera that stands still. A tram is too long for that: its nose would come into the camera. */
  private readonly table = new Turntable();
  private ready = false;
  /** The free camera: whether it is on, where it is once it has taken off, and the keys it is flown with. */
  private free = false; private flight?: Flight; private readonly held = new Set<string>();

  /** `stage` is the part of the page that the vehicle should fill. */
  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly stage: HTMLElement, private readonly still: () => boolean, private readonly smooth?: { show(draw: () => void, over?: boolean): void }) {
    this.light = Sky.studio(this.scene, FLOOR);
    const shade = this.carpet = new THREE.Mesh(new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2), this.shade);
    shade.receiveShadow = true; shade.position.y = 0.01;
    shade.renderOrder = 0.5; // after the beacon's glow on the floor, which would light it up, and before the glass
    this.dim.visible = false; this.scene.add(shade, this.dim);
    const around = this.around = new Surroundings(this.light, this.shade); this.setMood('day', 'clear'); around.group.add(this.outing.group); this.scene.add(around.group, around.halos);
    this.steer();
  }

  /** The mouse, the fingers and the keys. */
  private steer(): void {
    const { stage, held } = this, down = new Map<number, { x: number; y: number }>();
    /** The middle of all the fingers. */
    const grip = () => { const [a, b = a] = down.values(); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    stage.addEventListener('pointerdown', (e) => { if (down.size < 2) { down.set(e.pointerId, { x: e.clientX, y: e.clientY }); stage.setPointerCapture(e.pointerId); this.table.grab(); } });
    stage.addEventListener('pointermove', (e) => {
      if (!down.has(e.pointerId)) return;
      const was = grip(); down.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const now = grip(), dx = now.x - was.x, dy = now.y - was.y, { flight } = this;
      if (down.size > 1) return; // the whole vehicle is always seen
      if (flight) return flight.swing(dx, dy);
      if (this.shown === 'car') this.table.push(dx * 0.008);
      else this.turned += dx * 0.008; // the model follows the hand: the camera goes round the other way
      if (e.pointerType !== 'touch' || stage.dataset.scrolls === undefined) this.tilt = lifted(this.tilt, dy * 0.008, this.top); // and over it; but a finger moves the page where that scrolls
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) stage.addEventListener(end, (e) => { down.delete(e.pointerId); if (!down.size) this.table.release(this.still()); });
    stage.addEventListener('wheel', (e) => {
      if (!this.flight) return; // then it moves the page
      e.preventDefault(); this.flight.move(0, 0, rolled(e) * 10);
    }, { passive: false });
    addEventListener('keydown', (e) => {
      if (!this.free || !FLY.test(e.code) || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      if (e.code.startsWith('Arrow') && e.target instanceof HTMLInputElement) return; // they choose among the cards
      if (e.code === 'Space' && e.target instanceof Element && e.target.matches(':focus-visible')) return; // it presses what Tab has led to
      if (!e.repeat) this.flight?.wings.press(e.code, e.timeStamp);
      held.add(e.code); e.preventDefault();
    });
    addEventListener('keyup', (e) => { held.delete(e.code); });
    addEventListener('blur', () => held.clear());
  }
  /** Lets go of the camera, to be flown from where it is, or puts it back. */
  fly(free: boolean): void {
    if (free === this.free) return;
    this.free = free; this.land();
    if (free && document.activeElement instanceof HTMLElement) document.activeElement.blur(); // or Space would press the button for it again
  }
  /** Back to where the whole vehicle is seen. While the free camera is on, it takes off from there. */
  private land(): void { this.flight = undefined; this.held.clear(); }

  /** Puts another one on the floor; the MX3000 with as many cars as are asked for. */
  show(id: Choosable, cars: Cars = 3): void {
    this.told = false;
    if (id === this.shown && (cars === this.cars || id !== 'mx3000') && this.ready && (!lean || this.there)) { this.cars = cars; return; }
    const same = id !== 'car' && this.shown !== 'car' && drawnAs(id, cars) === drawnAs(this.shown, this.cars);
    this.cars = cars; this.shown = id;
    if (this.flight && same) return; // another paint, seen from the same place
    this.table.stop(); this.turned = 0; this.tilt = TILT[0]; this.land();
    this.prepare(id, cars).catch(failed); // its picture stands in until the model is there
  }
  /** What the last picture was of, and of which the shadows are. */
  private drawn = ''; private cast = '';
  /** Whether a new picture would differ from the last one, which stays on the screen until then: a menu that is only looked at costs nothing. */
  get due(): boolean {
    if (!this.there) return false;
    if (!this.ready || !this.told || this.flight || this.free || this.tilt > this.top || (this.still() ? this.outing.moving : this.outing.on)) return true;
    if (!this.still() && (this.around.falls || this.shown === 'car' || this.shown.startsWith('christmas'))) return true; // rain and snow, the beacon, the strings of lights
    if (this.dusty && performance.now() - this.last > DRIFT * 1000) return true;
    return this.table.moving || this.drawn !== this.now();
  }
  /** Which of those waiting comes first: the one chosen. */
  private get first(): number { return Math.max(0, this.pending.findIndex((p) => p.id === this.shown)); }
  /** Whether the one chosen can be drawn. Nothing is until then, and its picture stands in. */
  get there(): boolean { return this.fit.has(called(this.shown, this.cars)); }
  /** What was on the canvas is gone: it has got another size, or something else was drawn on it. */
  again(): void { this.drawn = this.cast = ''; }
  /** While the player drives, its shadows need no room on the graphics card. */
  rest(): void { this.light.rest(); this.again(); if (lean) this.empty(); }
  /** A phone has no room for what stands in the menu while one drives. It is made again when the menu is up, and its picture stands in until then. */
  private empty(): void {
    for (const { group } of this.made.values()) {
      group.removeFromParent();
      group.traverse((o) => { const m = o as THREE.Mesh; if (!m.material) return; for (const t of worn(this.renderer, m)) rest(t); m.geometry.dispose(); this.dressed.delete(m); });
    }
    this.made.clear(); this.fit.clear(); this.coming.clear();
  }
  /** Whether dust drifts in the light round it. A phone draws none of that by itself: it has a battery to think of. */
  private get dusty(): boolean { return !lean && !this.still() && this.around.drifts; }
  /** When it was last drawn. */
  private last = 0;
  private now(): string {
    const { left, top, width, height } = this.stage.getBoundingClientRect(), { domElement: c } = this.renderer;
    return [this.shown, this.cars, this.turned, this.tilt, this.ground, this.sign, this.mood, left, top, width, height, c.width, c.height].join();
  }
  private mood = ''; private hour: [Time, Weather] = ['day', 'clear'];
  /** The time of day and the weather. */
  setMood(time: Time, weather: Weather): void { const mood = `${time} ${weather}`; if (mood !== this.mood) { this.mood = mood; this.hour = [time, weather]; this.around.set(time, weather); } }
  setGround(color: string): void { this.ground = color; }
  /** Free roam: track, land and a sunrise come out round the vehicle. */
  roam(on: boolean): void { this.outing.go(on); this.top = on ? LIFT : TILT[1]; }
  setSign(line: string, to: string): void { this.sign = [line, to]; }
  /** Copies what stands behind a canvas onto it. */
  snap(to: HTMLCanvasElement): void {
    const { renderer } = this, r = to.getBoundingClientRect(), dots = renderer.getPixelRatio();
    to.width = Math.max(1, Math.round(r.width * dots)); to.height = Math.max(1, Math.round(r.height * dots));
    if (!this.ready) return;
    this.frame(0); // what was drawn before is gone from the canvas by now
    renderer.getContext().finish();
    to.getContext('2d')!.drawImage(renderer.domElement, Math.round(r.left * dots), Math.round(r.top * dots), to.width, to.height, 0, 0, to.width, to.height);
  }
  /** Draws a picture of it, as soon as there is time: its face for a card, or its side if the canvas is marked for that. */
  picture(id: Choosable, to: HTMLCanvasElement, done?: () => void): void { this.pending.push({ id, to, done }); }
  /** Whether the menu is up. */
  up: () => boolean = () => true;
  /** Gets these ready one after the other while nobody touches the page, so that each is there at once when it is chosen. */
  async prepareAll(ids: Choosable[]): Promise<void> { for (const id of ids) { await until(() => this.idle); await this.prepare(id, this.cars); } }
  /** Whether there is time for the vehicles that nobody has chosen yet. */
  private get idle(): boolean { return this.there && this.up() && quiet() && !hurrying(); }
  /** Builds it off the screen, a little at a time, with its shaders and pictures. If it is not the one chosen it waits for a quiet moment before each step. */
  private async prepare(id: Choosable, cars: Cars): Promise<void> {
    const name = called(id, cars), { renderer, scene, camera } = this;
    if (this.coming.has(name)) return;
    this.coming.add(name);
    const may = () => this.idle || name === called(this.shown, this.cars), step = () => (may() ? breathe() : until(may)), key = id === 'car' ? id : drawnAs(id, cars);
    await aired;
    if (key !== 'car') await modelSoon(key, may);
    await step(); const e = this.exhibit(id, cars), chosen = this.shown !== 'car' && id !== 'car' && drawnAs(this.shown, this.cars) === key ? this.shown : id;
    e.group.visible = this.made.get(this.shown === 'car' ? 'car' : drawnAs(this.shown, this.cars)) === e;
    await step(); e.tick(0, id, this.sign); if (chosen !== id) e.tick(0, chosen, this.sign); // its Christmas lights are put up, and hidden again
    const things: THREE.Mesh[] = [], shaders: Promise<unknown>[] = [];
    for (const from of [e.group, this.carpet, this.around.group, this.around.halos]) from.traverse((o: THREE.Object3D) => {
      const m = o as THREE.Mesh; if (!m.material || isUnder(m) || this.dressed.has(m)) return;
      this.dressed.add(m); things.push(m);
    });
    for (const o of things) { await step(); renderer.setRenderTarget(null); shaders.push(compiled(renderer, o, camera, scene)); }
    if (!e.lenses) for (const pieces = lensesSoon(e.group, e.size.long, e.lamps); ;) { await step(); const { done, value } = pieces.next(); if (done) { e.lenses = value; break; } }
    await Promise.all(shaders);
    for (const o of things) for (const t of worn(renderer, o)) { await step(); renderer.initTexture(t); }
    await step(); this.fit.add(name);
  }
  /** What has its shader already. */
  private readonly dressed = new WeakSet<THREE.Object3D>();
  /** Whether the one chosen has no picture yet: the second page wants that, too. The other cards can wait until the first is up again. */
  get busy(): boolean { return this.pending.some((p) => p.id === this.shown); }

  /** The models are built once, when first seen. */
  private exhibit(id: Choosable, cars = this.cars): Exhibit {
    const key = id === 'car' ? 'car' : drawnAs(id, cars);
    let e = this.made.get(key);
    if (!e) { this.made.set(key, e = key === 'car' ? van() : tram(key)); shaded(e.group); this.scene.add(e.group); }
    return e;
  }
  private place(id: Choosable, dt: number): Exhibit {
    const e = this.exhibit(id);
    for (const other of this.made.values()) other.group.visible = other === e;
    this.carpet.rotation.y = 0;
    this.shade.fit(e.size.wide, e.size.long, this.around.light.dark === 1);
    const { gone, pace } = this.outing; e.drive?.(gone, pace);
    e.tick(dt, id, this.sign);
    return e;
  }
  /** Points the camera so that the box fills so much of the page, given in pixels of a picture `full` across and high. */
  private aim(size: Size, yaw: number, from: number, full: [number, number], at: { x: number; y: number; w: number; h: number }): void {
    const { camera, tilt, kerb } = this, id = vehicleOf(this.shown).id, low = orbit(id, size, yaw, from, at.w, at.h), over = (to: THREE.Vector3, t: number, d: number) => to.set(Math.sin(yaw) * Math.cos(t) * d, size.high / 2 + Math.sin(t) * d, -Math.cos(yaw) * Math.cos(t) * d);
    over(kerb.eye, KERB.tilt, low.off); kerb.focus = low.focus; kerb.horizon = at.y + (at.h - low.h) / 2 - low.y - low.focus * Math.tan(KERB.tilt);
    const { focus, off, x, y } = this.stand(size, yaw, from, at);
    camera.fov = (Math.atan(full[1] / 2 / focus) * 360) / Math.PI;
    this.lens(full, at, x, y, 1, Math.max(400, off + size.long, off * Math.cos(tilt) + 330)); // the hills and the sun are still in it
    over(camera.position, tilt, off);
    camera.lookAt(0, size.high / 2, 0);
    if (this.free) this.flight = new Flight(camera.position.clone(), new THREE.Vector3(x, -y, -focus).normalize().applyQuaternion(camera.quaternion)); // the free camera takes off with the same picture, looking at the middle of the stage
  }
  /** As large as the stage has room for, in the middle of its lower edge. Moves `at` to where that is. */
  private stand(size: Size, yaw: number, first: number, at: { x: number; y: number; w: number; h: number }): { focus: number; off: number; x: number; y: number } {
    const { w, h, ...aim } = orbit(vehicleOf(this.shown).id, size, yaw, first, at.w, at.h, this.tilt);
    at.y += (at.h - h) / 2; this.spot = [at.x - w / 2, at.y - h / 2, w, h];
    return aim;
  }
  /** What the camera points at is drawn (`mx`, `my`) pixels from the middle of the stage, up and to the left. */
  private lens(full: [number, number], at: { x: number; y: number }, mx: number, my: number, near: number, far: number): void {
    const { camera } = this;
    Object.assign(camera, { aspect: full[0] / full[1], near, far });
    camera.setViewOffset(full[0], full[1], full[0] / 2 + mx - at.x, full[1] / 2 + my - at.y, full[0], full[1]); // brings the projection up to date
  }
  private lamp(size: Size): void {
    // The lamp stays where it is when the view is turned, so the shadow stays put under the vehicle instead of swinging round
    // it; from where it shone at the first view, a little higher so the shadow lies close.
    const { from, high } = this.around.light;
    this.light.from(Math.sin(from), high, -Math.cos(from), Math.max(21, size.long / 2 + 4));
  }

  /** Once a frame while the page is up. */
  frame(dt: number): void {
    const { renderer, scene, camera } = this, full: [number, number] = [innerWidth, innerHeight], r = this.stage.getBoundingClientRect();
    if (!this.there) return;
    const next = this.ready && this.pending.length ? this.pending.splice(this.first, 1)[0] : undefined; // one a frame, as a new model takes a moment to build
    if (next) { this.take(next.id, next.to, full); next.done?.(); }
    const car = this.shown === 'car', e = this.place(this.shown, this.still() ? 0 : dt), { size: own } = e, size = OLD.includes(vehicleOf(this.shown).id) ? { ...own, high: KERB.high } : own, from = car ? KERB.van : KERB.yaw;
    if (car) {
      e.lenses ??= lenses(e.group, own.long, e.lamps); // found from straight ahead, so before it is turned
      if (!this.flight) this.turned += this.table.step(dt);
      e.group.rotation.y = this.carpet.rotation.y = this.turned;
    }
    const yaw = car ? from : from + this.turned;
    if (r.width < 20 || r.height < 20 || r.bottom < 0) { this.ready = true; return; } // out of sight
    const at = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    this.tilt = lowered(this.tilt, this.top, this.still() ? Infinity : dt);
    if (!this.flight) this.aim(size, yaw, from, full, at);
    if (this.flight) {
      this.flight.step(dt, this.held);
      camera.position.copy(this.flight.at); camera.quaternion.setFromEuler(this.flight.look);
      this.lens(full, at, 0, 0, 0.1, 600);
    }
    this.lamp(size);
    const cast = `${this.shown} ${this.cars} ${this.mood} ${car ? this.turned : ''}`; if (cast !== this.cast) { this.cast = cast; this.light.shades(); }
    scene.background = tint.set(this.ground);
    renderer.setRenderTarget(null);
    this.last = performance.now(); this.around.drift(this.still() ? 0 : this.last / 1000, renderer.domElement.height);
    this.surround(dt);
    this.ready = true; this.drawn = this.now();
    if (!this.told) { this.told = true; this.onSeen(this.shown, this.cars); }
  }

  /** Only the vehicle, in the light there is, and nothing on the ground: for the pictures of it in src/pictures/front. */
  bare = false;
  /** What the pictures from the side are drawn on: black and white in turn gives one that can be seen through. */
  paper = '#ffffff';
  /** Draws it on the part of the window it can be seen in: the page covers the rest. */
  private surround(dt: number): void {
    const { renderer } = this, r = this.stage.parentElement?.getBoundingClientRect();
    const draw = (): void => { if (this.smooth) this.smooth.show(() => this.weathered(dt), !!this.around.wet && !this.bare); else this.weathered(dt); };
    if (!r) return draw();
    renderer.setScissorTest(true); renderer.setScissor(r.left, innerHeight - r.bottom, r.width, r.height);
    try { draw(); } finally { renderer.setScissorTest(false); }
  }
  /** Draws it with the weather round it, and on wet ground first what that mirrors. */
  private weathered(dt: number): void {
    const { renderer, scene, camera, around } = this, e = this.exhibit(this.shown), { long, wide } = e.size, own = e.group.position.y;
    around.group.visible = true; around.fit(long, wide, this.ground, e.lenses ??= lenses(e.group, long, e.lamps), e.roof, e.panes, camera.position, e.group.rotation.y); around.tick(this.still() ? 0 : dt, long); this.outside(dt, e.group.rotation.y); e.headlights?.(around.light.lamps > 0);
    if (this.bare) { around.group.visible = around.halos.visible = false; this.shade.visible = false; renderer.render(scene, camera); this.shade.visible = true; return; }
    if (around.wet) {
      const flip = (by: number) => { e.group.scale.y = by; e.group.position.y = own * by; around.halos.scale.y = by; }, clears = renderer.autoClear;
      try {
        around.group.visible = this.shade.visible = false; flip(-1);
        this.light.mirrored(() => renderer.render(scene, camera));
      } finally { flip(1); around.group.visible = this.shade.visible = true; }
      try { scene.background = null; renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); } finally { renderer.autoClear = clears; }
    } else renderer.render(scene, camera);
    around.group.visible = around.halos.visible = false; // the pictures for the cards have none of it
  }

  /** The land round it, for free roam. The sun comes up between the words at the top of the page, wherever the vehicle is seen from: behind them it would be in their way. */
  private outside(dt: number, turned: number): void {
    const { outing, camera, around, kerb } = this, { height } = this.stage.getBoundingClientRect(), top = this.stage.parentElement ?? this.stage, { left, width } = top.getBoundingClientRect(), dot = 1 / kerb.focus; // the angle of a pixel
    outing.tick(dt, this.still()); outing.lay(this.shown === 'car' ? 'van' : this.shown === 'mx3000' ? 'metro' : 'tram'); outing.paint(...this.hour, this.ground, around.light.snow);
    // Seen from above, wet ground mirrors hardly anything.
    const steep = THREE.MathUtils.smoothstep(this.tilt, 0.2, 0.9); around.under(outing.share, steep); outing.dull(steep);
    camera.updateMatrixWorld(); const level = camera.getWorldDirection(ahead).setY(0).normalize().multiplyScalar(1e3).add(camera.position).project(camera).y; // the horizon is as high as the eye
    sunny.set(((left + width * 0.77) / innerWidth) * 2 - 1, level, 0.5).unproject(camera).sub(camera.position);
    // From the horizon, as it is from the kerb, up to the lowest of the words, where there is less room than the hills would have.
    const words = top.querySelector('.say')?.getBoundingClientRect().bottom ?? 0, hill = Math.max(3, Math.min(height * 0.17, kerb.horizon - words - 4)), sun = Math.min(32, height * 0.12), up = outing.group.up;
    const picks = top.querySelector('.airs')?.getBoundingClientRect().bottom ?? 0, sight = camera.getWorldDirection(ahead).setY(0).normalize(), sunward = sunny.setY(0).normalize();
    /** How far down the window something so high is seen, so far out that way. */
    const seen = (to: THREE.Vector3, out: number, high: number) => (1 - spot.copy(to).multiplyScalar(out).setY(high).project(camera).y) * (innerHeight / 2);
    // The land and the sun with it go up the page as the camera is lifted. The sun goes no higher than to the choices at the top, which are white: there the hills rise before it.
    const full = Math.tan((hill * 0.75 + sun * 0.95) * dot) * SUN, foot = seen(sunward, SUN, 0), head = seen(sunward, SUN, full), under = Math.max(head, Math.min(picks + 4, kerb.horizon - hill * 0.75 - sun * 1.95) + sun), high = (full * (foot - under)) / Math.max(1, foot - head);
    const land = Math.min(...crests(kerb.eye, hill * dot).map(([out, high]) => seen(sight, out, high)));
    outing.group.rotation.y = turned; // the van takes its road along when it is turned
    outing.place(hill * dot, Math.atan2(-sunward.x, sunward.z) + turned, Math.atan(high / SUN), sun * dot, eye.copy(kerb.eye).applyAxisAngle(up, -turned), spot.copy(camera.position).applyAxisAngle(up, -turned), this.exhibit(this.shown).size.long);
    this.behind(top, words, picks, land);
  }
  /**
   * With the camera up, the ground comes behind the words at the top of the page, which are white: haze then lies over it there (departure.css), from a little over the hills down past the words. It thickens
   * as the ground comes up behind them. The sky needs none, as all of it is dark enough. `land` is how high up the window the hills reach, `words` and `picks` how far down the headline and the choices do.
   */
  private behind(top: HTMLElement, words: number, picks: number, land: number): void {
    const { outing, around } = this, [time, weather] = this.hour, white = weather === 'snow', [x, z] = around.field, { on, share } = outing; let high = Infinity;
    if (this.tilt > TILT[0] && !this.flight) {
      if (on) high = land;
      if (white && share < 1) for (let a = 0; a < 6.28; a += 0.4) { const p = ahead.set(x * Math.cos(a), 0, z * Math.sin(a)).project(this.camera); if (p.z < 1) high = Math.min(high, (1 - p.y) * (innerHeight / 2)); } // the snow that lies round it, but for what is behind the camera
    }
    const { left, top: up } = top.getBoundingClientRect(), px = (v: number) => `${v.toFixed(1)}px`, set = (name: string, v: string) => { if (top.style.getPropertyValue(name) !== v) top.style.setProperty(name, v); };
    const out = Math.min(1, (this.tilt - TILT[0]) / 0.03) * (white ? 1 : share), [some, more] = [words + 4, picks - 4].map((low) => out * THREE.MathUtils.clamp((low - high) / 10, 0, 1)); // there is air under the choices
    const snow = white && time === 'day' && some + more > 0;
    top.toggleAttribute('data-snow-veil', snow);
    if (some + more === 0) { set('--said', '0'); set('--picked', '0'); return; }
    const key = `${time} ${weather} ${this.ground} ${on}`;
    if (key !== this.hazy) {
      this.hazy = key;
      this.haze = haze(time, weather, this.ground, around.light.snow, on, snow);
    }
    const { color, dense } = this.haze;
    set('--haze', color); set('--said', ((snow ? Math.max(some, more) : some) * dense).toFixed(3)); set('--picked', (more * dense).toFixed(3)); set('--land', px(high - up - (white ? 34 : 0))); // snow must be covered from its very top, and grass is dark enough by itself
    set('--words', px(words - up)); set('--picks', px(picks - up));
    set('--wide', px((top.querySelector('.say')?.getBoundingClientRect().right ?? left) - left));
  }
  private hazy = ''; private haze = { color: '', dense: 0 };

  /** In a corner of the window, and from there onto the card. What is drawn next covers it before anybody has seen it. */
  private take(id: Choosable, to: HTMLCanvasElement | undefined, full: [number, number]): void {
    if (!to || to.dataset.view === 'side') return this.side(id, to, full);
    const w = Math.min(200, full[0]), h = w / 2;
    const { size } = this.place(id, 0), face = this.face, half = (size.high / 2) / (id === 'car' ? 0.62 : 0.86);
    // Its face, flat and straight on, with no perspective: that is what tells them apart. Lit from in front, a little from the right.
    face.top = half; face.bottom = -half; face.left = -half * (w / h); face.right = half * (w / h); face.far = size.long + 60;
    face.position.set(0, size.high / 2, -size.long / 2 - 30); face.lookAt(0, size.high / 2, 0); face.updateProjectionMatrix();
    this.light.from(Math.sin(0.45), 1.1, -Math.cos(0.45));
    this.shoot(face, CARD, to, w, h, full);
  }
  /** The whole of it from the side, flat, with its nose to the right. The metro's train has three cars here, however many are chosen. */
  private side(id: Choosable, to: HTMLCanvasElement | undefined, full: [number, number]): void {
    const { cars, face } = this;
    this.cars = 3;
    const { size } = this.place(id, 0), long = size.long + 2 * SIDE.air, more = id === 'car' ? SIDE.van : 1, high = SIDE.high / more, under = SIDE.under / more, k = Math.min(SIDE.scale * more, (full[0] - 2) / long), w = Math.round(long * k), h = Math.round(high * k);
    face.left = -long / 2; face.right = long / 2; face.bottom = -under; face.top = high - under; face.far = 100;
    face.position.set(50, 0, 0); face.lookAt(0, 0, 0); face.updateProjectionMatrix();
    this.light.mood(PROFILE); this.light.from(Math.sin(PROFILE.from), PROFILE.high, -Math.cos(PROFILE.from), Math.max(21, size.long / 2 + 4));
    const van = id === 'car', upright = id === 'sl79' || id === 'original79' || id === 'christmas79', { dim } = this, [low, top] = van ? [0.85, 1.6] : [0.5, id === 'mx3000' ? 3 : 2.8], room = size.long - (van ? 2.4 : upright ? 0.7 : id === 'sl95' ? 1 : 1.9);
    dim.visible = !!to; dim.scale.set(1, top - low, room); dim.position.set(0, (top + low) / 2, van ? 0.3 : 0);
    dim.geometry.attributes.position.setZ(1, (van ? 1.15 : 0) / room - 0.5).needsUpdate = true; // its upper corner by the nose: the van's windscreen leans back
    this.shade.visible = false;
    this.shoot(face, this.paper, to, w, h, full);
    this.shade.visible = true; dim.visible = false; this.cars = cars;
    this.light.mood(this.around.light);
  }
  private shoot(face: THREE.Camera, on: string, to: HTMLCanvasElement | undefined, w: number, h: number, full: [number, number]): void {
    const { renderer, scene } = this, dots = renderer.getPixelRatio();
    scene.background = tint.set(on);
    renderer.setRenderTarget(null);
    renderer.setScissorTest(true); renderer.setScissor(0, 0, w, h); renderer.setViewport(0, 0, w, h);
    this.light.shades(); this.cast = ''; this.drawn = '';
    if (this.smooth) this.smooth.show(() => renderer.render(scene, face)); else renderer.render(scene, face);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, ...full);
    if (!to) return; // only to have it ready
    renderer.getContext().finish(); // or the copy may be made before all of it is drawn: one in five lacked the body
    to.width = Math.round(w * dots); to.height = Math.round(h * dots);
    to.getContext('2d')!.drawImage(renderer.domElement, 0, renderer.domElement.height - to.height, to.width, to.height, 0, 0, to.width, to.height);
    to.classList.add('in');
  }
}
const tint = new THREE.Color(), sunny = new THREE.Vector3(), ahead = new THREE.Vector3(), eye = new THREE.Vector3(), spot = new THREE.Vector3();
/** A name for each that is got ready by itself. */
const called = (id: Choosable, cars: Cars): string => (id === 'mx3000' ? id + cars : id);
/** On this floor `FloorShade` draws all the shade, not the patches it has in town; and its windows throw shade too, or the shadow is full of holes. */
function shaded(group: THREE.Object3D): void {
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (isUnder(o)) o.visible = false; else if (isGlass(o.material)) o.castShadow = true;
  });
}

/** What the signs say: a line each has run on. The 9 went to Jar when the SL79 was new. */
const SIGNS: Record<Livery, [string, string]> = { standard: ['12', 'Majorstuen'], sl95: ['13', 'Bekkestua'], sl79: ['19', 'Majorstuen'], original79: ['9', 'Jar'], christmas: ['', 'God jul'], christmas79: ['', 'God jul'], mx3000: ['5', 'Vestli'] };
function tram(of: TramKind): Exhibit {
  const vehicle = new Vehicle(RAILS, of), { sections } = of.plan, long = sections.at(-1)!.to, t = new Tram(RAILS, 'clear', of.drive), lamp = of.glow?.front;
  t.s = long / 2;
  vehicle.update(t, 30, false, 0);
  vehicle.group.position.y = -RAIL;
  let livery: Choosable | undefined, said = '';
  return {
    group: vehicle.group, size: { long, wide: 2.65, high: 4 }, panes: panesOf(of), lamps: lamp ? [lamp[0], lamp[1]] : [skin(0.8, 0.9).x, skin(0.8, 0.9).y], roof: 2.8, drive: (gone, pace) => { vehicle.group.rotation.z = pace * (0.0035 * Math.sin(gone * 0.17) + 0.0015 * Math.sin(gone * 0.41)); }, headlights: (on) => vehicle.headlights(on),
    tick(dt, shown, sign) {
      if (shown !== livery && shown !== 'car') { livery = shown; vehicle.setLivery(shown); said = ''; }
      const [line, to] = sign ?? SIGNS[livery === undefined || livery === 'car' ? 'standard' : livery];
      if (said !== `${line}|${to}`) { said = `${line}|${to}`; vehicle.setDestination(line, to); }
      vehicle.twinkle(dt);
    },
  };
}
function van(): Exhibit {
  const model = new CarModel(document.createElement('canvas')), at = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, ax: 0, ay: 0, rolled: 0, steer: 0, braking: false, reversing: false, heave: 0 };
  return { group: model.group, size: { long: 5.14, wide: 2.1, high: 2.12 }, lamps: [0.76, 0.78], roof: 1.84, drive: (gone, pace) => { at.ax = pace > 0 && pace < 1 ? 5 : 0; at.rolled = gone; at.heave = pace * (0.007 * Math.sin(gone * 0.7) + 0.004 * Math.sin(gone * 1.9)); }, tick: (dt) => model.update(at, { inside: false, beacon: dt > 0, wet: false, panel: { kmh: 0, gear: 'P', near: '', tram: '' } }, dt) };
}
