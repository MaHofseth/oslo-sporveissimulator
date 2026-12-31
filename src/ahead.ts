import * as THREE from 'three';
import { breathe } from './breath';
import { fault } from './blackbox';
import { compiled, worn } from './dress';
import { lean } from './phone';
import { unseen, type Told } from './progress';
import { FAR, keep, NEAR, onCard, putAway, slim, tend, there, wear } from './world/shapes';
import { afar } from './reach';
import { awake, dotsOf, rest, rests, slowly, wake } from './world/drawn';

/** What has been put somewhere since the last look, whether that is in the scene yet or not. */
let added: THREE.Object3D[] = [];
const { add } = THREE.Object3D.prototype;
const sphere = new THREE.Sphere();
const rootOf = (o: THREE.Object3D): THREE.Object3D => { while (o.parent) o = o.parent; return o; };
/** In the menu nobody looks, and what has been taken away again must not be kept for that: what is in no scene goes, as look() would have it. */
let most = 4000;
THREE.Object3D.prototype.add = function (...things) {
  add.apply(this, things); added.push(...things);
  if (added.length > most) { added = added.filter((o) => (rootOf(o) as THREE.Scene).isScene); most = Math.max(4000, added.length * 2); }
  return this;
};

/** Milliseconds of a picture that go to making shaders and sending pictures over, and how many layers of a stack go at once. */
const PICTURE = 3, LAYERS = 4;
/** The same for each go behind the menu or the curtain, where no picture waits. */
const BEHIND = 20;
/** Shaders in the making at a time. Any question to the graphics waits for all that are in line, so with the whole town's in it a phone's page would stand still for seconds. */
const AT_ONCE = lean ? 3 : Infinity;
type Drawn = THREE.Object3D & { material?: THREE.Material | THREE.Material[]; geometry?: THREE.BufferGeometry; instanceColor?: unknown; isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
/** Something in the town: the ball round it, in its own measure, and from how many metres it is seen. */
interface Spot { ball: THREE.Sphere; seen: number }
interface One { /** It rests because it is hidden, though not far away. */ off?: boolean; o: Drawn; mask: number; /** Only of a place of the town: the pictures of all else stay for good. */ spot?: Spot }
interface Dressed extends One { wears: THREE.Texture[]; /** Those not looked at yet. */ left: THREE.Texture[]; /** It would be felt when it comes back. */ heavy?: boolean }
/** What a picture takes on the graphics card, with its smaller copies. */
const sizeOf = (t: THREE.Texture): number => dotsOf(t) * (t.generateMipmaps ? 16 / 3 : 4);
const bytesOf = (g: THREE.BufferGeometry): number => [...Object.values(g.attributes), ...(g.index ? [g.index] : [])].reduce((n, a) => n + a.array.byteLength, 0);
/** Metres from which places are seen, where they do not say so themselves (`userData.seen`): to where the fog ends, and a little. */
const SEEN = 1000;
/** So much before that their pictures are sent to the graphics card, and so far beyond it they are let go of again. */
const [SOON, LATER] = lean ? [120, 240] : [250, 550]; // five seconds at the most any tram does are enough to have them back
/** Whether it can be seen at all just now, wherever the camera looks. */
const shown = (o: THREE.Object3D): boolean => { for (let at: THREE.Object3D | null = o; at; at = at.parent) if (!at.visible) return false; return true; };
/**
 * A computer has room, and to bring things back costs time in a drive. So there what is far away rests only once the places hold more than so many
 * bytes on the graphics card, pictures and shapes together. With the ground and all else that is some 1200 MB, 250 more than at a start: a normal ride does not get
 * there, but a long trip through the town would go on to 1800.
 */
const ROOM = lean ? 0 : 800e6;
/** So many bytes are sent to the graphics card in one picture, about, of what comes back: a whole street of places at once would be felt. What wears a single picture larger than HEAVY, or one that is slow to draw, does not rest on a computer at all, nor what is only seen from close by: a shop, whose pictures would all be wanted at once. */
const LOAD = lean ? Infinity : 4e6, HEAVY = 12e6;
/** How many are looked at in each picture, of those that are there and of those that rest. A computer has them back from further off, so it need not look as often. */
const LOOKS = lean ? 40 : 10;
/** What decides which shader a thing gets, apart from the material itself. */
const kindOf = (o: Drawn) => { const color = o.geometry?.attributes.color; return `${o.isInstancedMesh ? 'i' : ''}${o.instanceColor ? 'c' : ''}${o.isSkinnedMesh ? 's' : ''}${o.receiveShadow ? 'r' : ''}${color ? color.itemSize : ''}${o.type}`; };

/**
 * Shaders made in the background, and pictures sent to the graphics card ahead of time. The first thing of a new kind would otherwise stop the
 * picture until both are there. Here it stays out of the picture instead, for a moment, and as parts of town are put up well before one gets to
 * them, nobody sees it.
 */
export class Ahead {
  private readonly met = new WeakSet<THREE.Object3D>();
  private readonly kinds = new WeakMap<THREE.Material, Set<string>>();
  private begun = false;
  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly scene: THREE.Scene, private readonly camera: THREE.Camera) {}

  /** The places of the town. What stands there has its pictures on the graphics card only while one is not too far away. */
  get places(): readonly THREE.Object3D[] { return this.town; }
  set places(all) { this.town = all; rests.on = !!lean && all.length > 0; }
  private town: readonly THREE.Object3D[] = [];
  /** Where the player is, or will be. While that is not known nothing rests. */
  eye: () => { x: number; y: number; z: number } | undefined = () => undefined;
  /** What the places may hold before those far away rest, 0 for nothing, and what is sent or let go of in one picture, both in bytes. */
  room = ROOM; load = LOAD;
  /** While nobody sees the town, it does not count whether a place is in sight. */
  blind = (): boolean => false;

  /** Before every picture: looks for what is new. */
  look(): void {
    if (!added.length && this.begun) { this.tend(LOOKS); this.work(PICTURE); return; }
    // Only what is new, as the whole town is thousands of things. What is still in pieces outside the scene comes with whatever it is put in there with.
    const roots = this.begun ? added.filter((o) => rootOf(o) === this.scene) : [this.scene], fresh: Drawn[] = [];
    added = []; this.begun = true;
    for (const root of roots) root.traverse((o: Drawn) => {
      if (!o.material || this.met.has(o)) return;
      this.met.add(o);
      const spot = this.spotOf(o);
      if (lean && spot) slim(o.geometry!, !Array.isArray(o.material) && !o.isInstancedMesh && o.material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile); // a shader of somebody's own may ask what the fourth number is
      const kind = kindOf(o); let fits = true;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        let known = this.kinds.get(m); if (!known) this.kinds.set(m, (known = new Set()));
        if (!known.has(kind)) { known.add(kind); fits = false; }
      }
      if (!fits || (spot && !this.shaded(o))) fresh.push(o);
      else if (spot) { const wears = worn(this.renderer, o); this.dress({ o, mask: o.layers.mask, spot, wears, left: wears.filter((t) => !this.there(t)) }); } // its shader is there, but its pictures may rest
      else if (this.places.length) { for (const t of worn(this.renderer, o)) this.stay.add(t); keep(o.geometry); }
    });
    for (const o of fresh) { this.queue.push({ o, mask: o.layers.mask, spot: this.spotOf(o) }); this.hidden.add(o); o.layers.mask = 0; }
    this.tend(LOOKS); this.work(PICTURE);
  }
  private shaded({ material: m }: Drawn): boolean { return (Array.isArray(m) ? m : [m!]).every((one) => (this.renderer.properties.get(one) as { uniforms?: unknown }).uniforms); }
  private there(t: THREE.Texture): boolean { return (this.renderer.properties.get(t) as { __version?: number }).__version === t.version && !this.sent.has(t); }

  /** Whatever stands at a place and has its pictures, whatever has not as it is far away, how many wear a picture, and those that others wear too. */
  private readonly near: Dressed[] = [];
  private readonly resting: Dressed[] = [];
  private readonly wearers = new Map<THREE.Texture, number>();
  private readonly stay = new WeakSet<THREE.Texture>();
  private turn = 0;
  /** How many wear each shape of a place, and how large it is; and the bytes of all that places have on the graphics card, or soon will. */
  private readonly shapes = new Map<THREE.BufferGeometry, { n: number; bytes: number }>();
  private held = 0;
  private count(one: Dressed, by: 1 | -1): void {
    for (const t of one.wears) { const n = (this.wearers.get(t) ?? 0) + by; if (n > 0) this.wearers.set(t, n); else this.wearers.delete(t); if (n === (by > 0 ? 1 : 0)) this.held += by * sizeOf(t); }
    const g = one.o.geometry!; let s = this.shapes.get(g); if (!s) this.shapes.set(g, (s = { n: 0, bytes: bytesOf(g) })); s.n += by; if (s.n === (by > 0 ? 1 : 0)) this.held += by * s.bytes; if (!s.n) this.shapes.delete(g);
  }
  /** Whether it should rest now. */
  private goes(one: Dressed, more: number): boolean {
    if (!one.spot) return false; // a tram, a car, a square of the town
    return (!this.room || (this.held > this.room && !(one.heavy ??= one.spot.seen < SEEN || one.wears.some((t) => slowly(t) || sizeOf(t) > HEAVY)))) && this.far(one, more);
  }
  private spotOf(o: Drawn): Spot | undefined {
    let seen: number | undefined, at: THREE.Object3D | null = o;
    for (; at && !this.places.includes(at); at = at.parent) seen ??= at.userData.seen as number | undefined;
    if (!at || !o.geometry || !o.frustumCulled) return undefined;
    const own = o as Drawn & Partial<THREE.InstancedMesh>; let ball = own.boundingSphere;
    if (!ball && o.isInstancedMesh) { own.computeBoundingSphere!(); ball = own.boundingSphere; }
    if (!ball) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); ball = o.geometry.boundingSphere; }
    if (!ball || !(ball.radius >= 0)) return undefined;
    o.updateWorldMatrix(true, false); // it may never have been drawn
    return { ball, seen: seen ?? at.userData.seen as number ?? SEEN };
  }
  /** How far the player is from the ball round it. */
  private metres(o: Drawn, { ball }: Spot): number {
    const eye = this.eye(); if (!eye) return 0;
    const { center: { x, y, z }, radius } = sphere.copy(ball).applyMatrix4(o.matrixWorld); return Math.hypot(x - eye.x, y - eye.y, z - eye.z) - radius;
  }
  /** Whether nobody sees it, nor will before long. */
  private far({ o, spot }: One, more: number): boolean {
    if (!spot || this.metres(o, spot) < afar(spot.seen) + more) return false;
    if (this.blind()) return true;
    for (let at: THREE.Object3D | null = o; at; at = at.parent) if (!at.visible) return true;
    return false;
  }
  private dress(one: Dressed): void {
    if (this.places.length && !there(one.o.geometry!)) { this.hidden.delete(one.o); one.o.layers.mask = 0; this.resting.push(one); return; } // its shape was put away with others that wear it: once that is back
    if (one.spot) this.count(one, 1); else for (const t of one.wears) this.stay.add(t);
    if (this.places.length) (one.spot ? wear : keep)(one.o.geometry!);
    if (one.spot && !one.left.length && !this.hidden.has(one.o) && one.o.layers.mask && !this.goes(one, SOON)) { this.near.push(one); return; } // it is seen already, and may go on
    this.hidden.add(one.o); one.o.layers.mask = 0; this.dressing.push(one);
  }
  /** Nobody sees it, so it stays out of the picture until one comes near again, and what only such things wear goes. */
  private lay(one: Dressed): void {
    this.resting.push(one); if (one.o.layers.mask) one.mask = one.o.layers.mask; one.o.layers.mask = 0; this.hidden.delete(one.o);
    this.count(one, -1); for (const t of one.wears) if (!this.wearers.has(t) && !this.stay.has(t)) { this.sent.delete(t); rest(t); }
    putAway(one.o.geometry!);
  }
  /** Looks at some of them, or at all, for whether one has come near or gone far away. How many have come near, but wait for a picture to be unpacked. */
  private tend(most: number): number {
    let waits = 0, load = most === Infinity ? -Infinity : 0;
    const { near, resting } = this, take = (all: Dressed[], i: number): Dressed => { const one = all[i], last = all.pop()!; if (last !== one) all[i] = last; return one; };
    // From the end, as the last one fills the place of one that is taken out.
    const some = (all: Dressed[], look: (i: number) => void): void => { const n = Math.min(most, all.length), from = n < all.length ? (this.turn += n) % all.length : n; for (let k = 1; k <= n; k++) { const i = (from - k + all.length) % all.length; if (i < all.length) look(i); } };
    some(resting, (i) => { const it = resting[i]; if (it.off && !shown(it.o) && this.metres(it.o, it.spot!) > NEAR) return; it.off = false; if (this.far(it, SOON)) return; let packed = false; for (const t of resting[i].wears) packed = !wake(t) || packed; packed = !there(resting[i].o.geometry!) || packed; if (packed) { waits++; return; } const one = take(resting, i); one.left = [...one.wears]; this.dress(one); });
    if (lean || !this.room || this.held > this.room) some(near, (i) => { const one = near[i]; // as long as there is room nobody has to go
      if (load < this.load && this.goes(one, LATER)) { const was = this.held; this.lay(take(near, i)); load += was - this.held; } else if (!lean) return;
      else if (!this.blind() && !onCard(one.o.geometry!) && !shown(one.o) && this.metres(one.o, one.spot!) > FAR) { one.off = true; this.lay(take(near, i)); } // the finer or the coarser twin of what one sees
      else tend(one.o.geometry!, this.metres(one.o, one.spot!)); });
    return waits;
  }
  /** When everything there is now has its shader and its pictures. */
  async ready(told: Told = unseen): Promise<void> {
    while (this.tend(Infinity)) await breathe();
    this.look();
    // In pieces, so that the page can show how far it is: the shader is half of a thing, and its pictures the other half.
    const mine = [...this.hidden], all = mine.length * 2;
    for (;;) {
      this.work(BEHIND);
      const dressed = new Set(this.dressing.map(({ o }) => o)), left = mine.reduce((n, o) => n + (this.hidden.has(o) ? dressed.has(o) ? 1 : 2 : 0), 0);
      if (!left) return told(1);
      told(1 - left / all);
      if ((this.queue.length && this.making.size < AT_ONCE) || this.dressing.length) await breathe(); else await Promise.race(this.making);
    }
  }

  /** Whatever stays out of the picture until it has its shader and its pictures. */
  private readonly hidden = new Set<Drawn>();
  private readonly queue: One[] = [];
  private readonly making = new Set<Promise<unknown>>();
  /** Has its shader, but not yet all of its pictures. */
  private readonly dressing: Dressed[] = [];
  /** How many layers of a stack have been sent. */
  private readonly sent = new Map<THREE.Texture, number>();

  private work(ms: number): void {
    const until = performance.now() + ms; let load = ms === PICTURE ? 0 : -Infinity;
    if (this.queue.length && this.making.size < AT_ONCE) {
      const { scene } = this, lights: THREE.Object3D[] = [];
      scene.traverseVisible((o) => { if ((o as THREE.Light).isLight) lights.push(o); });
      scene.traverseVisible = (f) => lights.forEach(f); // it would look for them all over town again for each
      try { do this.make(this.queue.shift()!); while (this.queue.length && performance.now() < until && this.making.size < AT_ONCE); }
      finally { delete (scene as Partial<THREE.Scene>).traverseVisible; }
    }
    while (this.dressing.length && performance.now() < until && load < this.load) {
      const first = this.dressing[0], t = first.left[0];
      if (this.goes(first, SOON)) { this.dressing.shift(); this.lay(first); continue; }
      try { const was = t && this.sent.get(t), fresh = !!t && !this.there(t); if (!t || this.send(t, ms === Infinity)) first.left.shift(); const now = t && this.sent.get(t); if (t && now !== undefined) load += sizeOf(t) * (now - (was ?? 0)) / (t.image as { depth: number }).depth; else if (fresh && this.there(t)) load += sizeOf(t); }
      catch (e) { fault(e); this.dressing.shift(); this.hidden.delete(first.o); continue; } // it stays out of the picture, or whatever comes after it would never be seen
      if (!first.left.length) { this.dressing.shift(); this.show(first); if (first.spot) { this.near.push(first); load += this.shapes.get(first.o.geometry!)?.bytes ?? 0; } }
    }
  }
  private show({ o, mask }: One): void { this.hidden.delete(o); if (!o.layers.mask) o.layers.mask = mask; }

  /** Sends a picture, or some more of a stack. Says whether all of it is there now. */
  private send(t: THREE.Texture, whole: boolean): boolean {
    const { renderer } = this, there = () => (renderer.properties.get(t) as { __version?: number }).__version === t.version, stack = t as THREE.DataArrayTexture;
    const from = this.sent.get(t);
    if (from === undefined && there()) return true;
    if (awake(t)) return false; // painting it was enough for one go
    if ((t.image as { width?: number } | null)?.width === 0) return true; // let go of meanwhile, with what wore it
    if (!stack.isDataArrayTexture || (whole && from === undefined)) { renderer.initTexture(t); (t.userData.sent as (() => void) | undefined)?.(); return true; }
    const { depth } = stack.image, start = from ?? 0, end = whole ? depth : Math.min(depth, start + LAYERS);
    if (start >= depth) return true;
    for (let i = start; i < end; i++) stack.addLayerUpdate(i);
    stack.needsUpdate = true; renderer.initTexture(stack); this.sent.set(t, end);
    if (end >= depth) (t.userData.sent as (() => void) | undefined)?.(); // the page need not keep it
    return end >= depth;
  }

  private make(one: One): void {
    const made: Promise<unknown> = compiled(this.renderer, one.o, this.camera, this.scene)
      .then(() => { this.making.delete(made); const wears = worn(this.renderer, one.o); this.dress({ ...one, wears, left: [...wears] }); });
    this.making.add(made);
  }
}
