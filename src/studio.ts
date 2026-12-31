/**
 * The time of day and the weather round the vehicle on the new start menu: where the light comes from, what its lamps and windows throw,
 * snow on the ground and on roofs, and a wet ground that mirrors it. Used by src/showroom.ts.
 */
import * as THREE from 'three';
import { atOnce, type Pieces } from './breath';
import type { Time } from './choice';
import type { Weather } from './sim/tram';
import type { Mood, Sky } from './shade';
import { caught, NightAir, type Panes } from './nightair';

type Studio = ReturnType<typeof Sky.studio>;
/** Seen from above, `from` is how far round from the nose, to its right, the light stands, and `high` its height, against one along the ground. */
/** `shadow` is none at night: all light there is comes from the vehicle and the sky. */
interface Light extends Mood { from: number; high: number; shadow: number; shade: string; snow: string; lamps: number; windows: number }
const DAY: Light = { dark: 0, sun: 3, sunlight: '#fff3e2', fill: 1.5, above: '#cfe2f2', below: '#59656c', haze: '#8fb0c6', zenith: '#2b4657', glow: '#2a2419', room: 1, wet: 0, soft: 1, from: 1.37, high: 1.4, shadow: 0.5, shade: '#000000', snow: '#eef3f7', lamps: 0, windows: 0, aboard: [1, 1, 1] };
const TIMES: Record<Time, Light> = {
  day: DAY,
  evening: { ...DAY, dark: 0.55, sun: 3, sunlight: '#ffbf86', fill: 0.95, above: '#a3b4e6', below: '#6b5148', haze: '#9a8a92', zenith: '#33406e', glow: '#6a3a16', room: 0.45, from: 2.2, high: 0.3, shadow: 0.55, shade: '#1c0c26', snow: '#dcbcae', lamps: 0.7, windows: 0.16, aboard: [2.2, 1.85, 1.4] },
  night: { ...DAY, dark: 1, sun: 0.7, sunlight: '#cbd6f2', fill: 0.62, above: '#a4b1d4', below: '#4a4238', haze: '#1b2136', zenith: '#090e1c', glow: '#000000', room: 0.1, from: 2, high: 1.1, shadow: 0, snow: '#58658a', lamps: 1, windows: 0.5, aboard: [5.4, 4.1, 2.55] },
};
/**
 * For the small pictures from the side (src/pictures), whatever the time and the weather on the stage. Less light from all over than there, darker surroundings to mirror
 * and a white sun: the warm one, straight onto the side, makes blue paint pale and flat.
 */
export const PROFILE: Light = { ...DAY, sun: 4, sunlight: '#f3f8ff', fill: 0.8, above: '#b4d8f5', below: '#4a5a66', haze: '#4f6f86', zenith: '#1c2f3c', from: 1.15, high: 1.3 };
export function lightOf(time: Time, weather: Weather): Light {
  const l = TIMES[time];
  if (weather === 'clear') return l;
  // From all over a grey sky: no sun to be seen, soft shade close round the vehicle.
  const grey = { sunlight: time === 'night' ? l.sunlight : '#eef1f4', from: 1.5, high: 3.2, soft: 6, glow: '#050505' };
  return weather === 'rain' ? { ...l, ...grey, sun: l.sun * 0.38, fill: l.fill * 0.92, shadow: l.shadow && 0.3, wet: 1, haze: time === 'day' ? '#98a4ab' : l.haze, lamps: Math.max(0.6, l.lamps) }
    : { ...l, ...grey, sun: l.sun * 0.5, fill: l.fill * 1.15, shadow: l.shadow && 0.24, lamps: Math.max(0.5, l.lamps), snow: time === 'evening' ? '#b9b6c6' : l.snow };
}

export const flat = { transparent: true, depthWrite: false, fog: false, toneMapped: false };
const level = (w: number, l: number) => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2);
export function drawn(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** The same blots every time. */
export function chance(seed: number): () => number { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
export const soft = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, ink = '255 255 255') => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgb(${ink} / ${a})`); f.addColorStop(0.5, `rgb(${ink} / ${a * 0.45})`); f.addColorStop(1, `rgb(${ink} / 0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
/** A lamp seen from in front: bright in the middle, with a glow that fades to nothing so slowly that no rim shows. */
const shining = () => drawn(256, 256, (g) => {
  const f = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 32; i++) { const r = i / 32, core = Math.max(0, 1 - (r / 0.2) ** 2) ** 2; f.addColorStop(r, `rgb(255 ${Math.round(226 + 26 * core)} ${Math.round(170 + 70 * core)} / ${(core + (1 - core) * 0.42 * (1 - r) ** 3).toFixed(4)})`); }
  g.fillStyle = f; g.fillRect(0, 0, 256, 256);
});
/** How far towards the camera a lamp's glow is drawn, m: clear of the lamp's own glass and the front round it, but behind whatever stands before them. */
const FORE = 0.3;
/** What two headlights throw on the ground: brightest a little ahead, and wider and weaker further off. Upwards is ahead. */
const thrown = () => drawn(128, 256, (g) => { for (let i = 0; i < 26; i++) { const t = i / 25; for (const s of [-1, 1]) soft(g, 64 + s * (9 + t * 7), 244 - t * 200, 12 + t * 36, 0.3 * (1 - t) ** 1.3 + 0.012); } });
/** Draws only the soft shadow of what is drawn, as not every browser can blur a canvas in another way. */
function blurred(g: CanvasRenderingContext2D, by: number): number { Object.assign(g, { shadowColor: '#fff', shadowBlur: by, shadowOffsetX: 2000, fillStyle: '#fff' }); return -2000; }
const spill = () => drawn(64, 256, (g) => { const off = blurred(g, 18); g.fillRect(off + 16, 26, 32, 204); });
/** Snow that ends in an uneven edge. */
const snowfield = () => drawn(512, 512, (g) => {
  const roll = chance(7), off = blurred(g, 26); g.beginPath();
  for (let i = 0; i <= 90; i++) { const a = (i % 90) * (Math.PI / 45), r = 196 + 16 * Math.sin(a * 3 + 1) + 11 * Math.sin(a * 7) + 9 * Math.sin(a * 13 + 2); g.lineTo(off + 256 + r * Math.cos(a), 256 + r * Math.sin(a)); }
  g.fill(); g.shadowColor = 'transparent'; g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 260; i++) soft(g, roll() * 512, roll() * 512, 8 + roll() * 26, 0.1, '150 170 196');
});
/** How much of the ground covers what it mirrors: less where water stands. */
const puddles = () => { const t = drawn(512, 512, (g) => { const roll = chance(11); g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 46; i++) { const x = roll() * 512, y = roll() * 512, r = 26 + roll() * 60; for (const a of [-512, 0, 512]) for (const b of [-512, 0, 512]) soft(g, x + a, y + b, r, 0.75, '70 70 70'); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.colorSpace = THREE.NoColorSpace; return t; };

/** How many fall, and after dark how many more close by, which only show in the vehicle's own light. */
const DROPS = 620, FLAKES = 1100, CLOSE = 420, ROOM = { x: 15, y: 11, low: 3.2 };

/** The glass of a headlamp, and which way it faces. */
export interface Lens { at: THREE.Vector3; out: THREE.Vector3 }
/** Finds both of a vehicle that stands with its nose at -long / 2: what is met first from straight ahead, so far to each side and so high. */
export const lenses = (...of: Parameters<typeof lensesSoon>): Lens[] => atOnce(lensesSoon(...of));
export function* lensesSoon(vehicle: THREE.Object3D, long: number, [side, up]: readonly [number, number]): Pieces<Lens[]> {
  const meshes: THREE.Object3D[] = [], ray = new THREE.Raycaster(); vehicle.updateMatrixWorld(true);
  for (const part of vehicle.children) part.traverseVisible((m) => { if ((m as THREE.Mesh).isMesh) meshes.push(m); }); // it may be hidden itself: it is got ready while another one stands on the stage
  const found: Lens[] = [];
  for (const s of [-1, 1]) {
    ray.set(new THREE.Vector3(s * side, up, -long / 2 - 3), new THREE.Vector3(0, 0, 1)); ray.far = 6;
    let hit: THREE.Intersection | undefined; // the nearest, one thing at a time
    for (const m of meshes) { yield; const [first] = ray.intersectObject(m, false); if (first && !(hit && hit.distance <= first.distance)) hit = first; }
    const out = hit?.normal?.clone().transformDirection(hit.object.matrixWorld);
    found.push({ at: hit?.point.clone() ?? new THREE.Vector3(s * side, up, -long / 2), out: out && out.z < -0.2 ? out : new THREE.Vector3(0, 0, -1) });
  }
  return found;
}

export class Surroundings {
  readonly group = new THREE.Group();
  /** The lamps' glow, which the wet ground mirrors with the vehicle. */
  readonly halos = new THREE.Group();
  /** Everything that falls. Left out of the pictures in src/pictures. */
  readonly air = new THREE.Group();
  light = DAY; private weather: Weather = 'clear'; private readonly tint = new THREE.Color();
  private readonly beam = new THREE.Mesh(level(9, 17), new THREE.MeshBasicMaterial({ ...flat })); private readonly sides = [-1, 1].map(() => new THREE.Mesh(level(5.5, 1), new THREE.MeshBasicMaterial({ ...flat })));
  private readonly snow = new THREE.Mesh(level(1, 1), new THREE.MeshBasicMaterial({ ...flat })); private readonly film = new THREE.Mesh(level(150, 150), new THREE.MeshBasicMaterial({ ...flat }));
  private readonly rain: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>; private readonly flakes: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly fall: { x: number; y: number; z: number; v: number; sway: number }[]; private clock = 0;
  /** The light in the air, and how far from the middle the side of the vehicle is, if it has lit windows. */
  private readonly night: NightAir; private side = 0;

  constructor(private readonly studio: Studio, private readonly shade: THREE.ShadowMaterial) {
    const glow = shining();
    for (let i = 0; i < 2; i++) this.halos.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, ...flat, blending: THREE.AdditiveBlending })));
    this.beam.material.map = thrown(); this.snow.material.map = snowfield(); this.film.material.alphaMap = puddles();
    const pool = spill(); for (const s of this.sides) s.material.map = pool;
    this.film.position.y = -0.03; this.film.renderOrder = -6; this.snow.position.y = -0.015; this.snow.renderOrder = -5; this.beam.position.y = 0.004; this.beam.renderOrder = -4; for (const s of this.sides) { s.position.y = 0.006; s.renderOrder = -4; }
    const roll = chance(3); this.fall = Array.from({ length: FLAKES + CLOSE }, () => ({ x: (roll() * 2 - 1) * ROOM.x, y: roll() * ROOM.y, z: roll() * 2 - 1, v: 0.8 + roll() * 0.5, sway: roll() * 7 }));
    const points = (n: number, each: number) => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + CLOSE) * each * 3), 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('own', new THREE.BufferAttribute(Uint8Array.from({ length: (n + CLOSE) * each }, (_, i) => (i < n * each ? 0 : 1)), 1));
    this.rain = new THREE.LineSegments(points(DROPS, 2), caught(new THREE.LineBasicMaterial({ color: '#f2f7fa', ...flat, opacity: 0.4 })));
    this.flakes = new THREE.Points(points(FLAKES, 1), caught(new THREE.PointsMaterial({ color: '#ffffff', ...flat, size: 0.13, map: drawn(32, 32, (g) => soft(g, 16, 16, 16, 1)) })));
    this.night = new NightAir(roll);
    this.rain.frustumCulled = this.flakes.frustumCulled = false; this.rain.renderOrder = this.flakes.renderOrder = 5;
    this.air.add(this.rain, this.flakes); this.group.add(this.film, this.snow, this.beam, ...this.sides, this.air, this.night.group); this.group.visible = this.halos.visible = false;
  }

  /** `roof`: how high up snow lies on the vehicle. */
  set(time: Time, weather: Weather): void {
    const l = this.light = lightOf(time, weather); this.weather = weather;
    this.studio.mood(l); this.shade.opacity = l.shadow; this.shade.color.set(l.shade);
    this.film.visible = l.wet > 0; this.snow.visible = this.flakes.visible = weather === 'snow'; this.rain.visible = weather === 'rain';
    this.snow.material.color.set(l.snow); this.rain.material.opacity = time === 'day' ? 0.42 : 0.26; this.flakes.material.opacity = time === 'night' ? 0.6 : 0.95;
  }
  /** What lies on the bare ground makes way as other ground spreads over it, which has its own snow and mirrors by itself. `steep`, from 0 to 1, is how much from above it is seen: then the film covers what it mirrors, but for the deepest water, and snow and what falls reach further out, as more of the ground is in the picture. Call it after `fit`. */
  under(share: number, steep = 0): void {
    this.snow.scale.multiplyScalar(1 + 2.5 * steep); this.air.scale.set(1 + 1.2 * steep, 1, 1 + 0.5 * steep); this.snow.material.opacity = 1 - share; this.film.material.opacity = (1 - share) * (1 + 2 * steep);
  }
  /** How far to each side, and ahead and behind, the snow on the bare ground reaches. */
  get field(): [x: number, z: number] { const { x, z } = this.snow.scale; return [x * 0.44, z * 0.44]; }
  /** Whether something is falling, so that every picture is another. */
  get falls(): boolean { return this.weather !== 'clear' && this.air.visible; }
  get wet(): boolean { return this.light.wet > 0; }
  /** Whether dust drifts in the light: so slowly that a few pictures a second are enough. */
  get drifts(): boolean { return this.weather === 'clear' && this.light.dark > 0; }
  /** The dust as it is after so many seconds, for a picture so many dots high. */
  drift(time: number, dots: number): void { this.night.drift(time, dots); }

  /** Round a vehicle of this size, on ground of this colour, seen from `eye`, and turned so far on the spot. */
  fit(long: number, wide: number, ground: string, lamps: Lens[], roof: number, panes: Panes | undefined, eye: THREE.Vector3, turned = 0): void {
    const { light: l, tint } = this, warm = (share: number) => tint.set(ground).lerp(LAMP, share);
    this.studio.over(eye.y, this.weather === 'snow' ? roof : 0);
    this.film.material.color.set(ground); this.snow.scale.set(58, 1, long + 62);
    this.halos.rotation.y = this.beam.rotation.y = turned; near.copy(eye).applyAxisAngle(UP, -turned); // the lamps are told as if it had not been turned
    this.halos.children.forEach((h, i) => { const { at, out } = lamps[i], facing = THREE.MathUtils.smoothstep(way.copy(near).sub(at).normalize().dot(out), 0, 0.5); h.position.copy(at).addScaledVector(out, 0.04); const off = near.distanceTo(h.position), fore = Math.min(FORE, off * 0.2); h.position.lerp(near, fore / off); h.scale.setScalar((0.5 + 0.5 * l.dark) * (1 - fore / off)); (h as THREE.Sprite).material.opacity = Math.min(1, l.lamps * 1.1) * facing; });
    this.halos.visible = l.lamps > 0;
    this.beam.visible = l.dark > 0; const ahead = -long / 2 - 8.2; this.beam.position.x = Math.sin(turned) * ahead; this.beam.position.z = Math.cos(turned) * ahead; this.beam.material.color.copy(warm(0.72)); this.beam.material.opacity = 0.95 * l.lamps * l.dark;
    this.sides.forEach((s, i) => { s.visible = !!panes && l.windows > 0; s.position.x = (i ? 1 : -1) * (wide / 2 + 1.7); s.scale.z = long * 1.16; s.material.color.copy(warm(0.6)); s.material.opacity = l.windows; });
    this.night.fit(long, wide, panes, lamps, turned, l.windows / TIMES.night.windows, l.lamps * l.dark, this.weather === 'clear'); this.side = panes && this.night.lit ? panes.half : 0;
  }

  tick(dt: number, long: number): void {
    if (this.weather === 'clear' || !this.air.visible) return;
    this.clock += dt;
    const rain = this.weather === 'rain', at = (rain ? this.rain : this.flakes).geometry.attributes.position as THREE.BufferAttribute, deep = long / 2 + 12;
    const all = rain ? DROPS : FLAKES, close = this.night.lit ? CLOSE : 0; (rain ? this.rain : this.flakes).geometry.setDrawRange(0, (all + close) * (rain ? 2 : 1));
    for (let i = 0; i < all + close; i++) {
      const f = this.fall[i], own = i >= all, top = own ? ROOM.low : ROOM.y; f.y -= dt * f.v * (rain ? 11 : 0.95); if (f.y < 0 || f.y > top) f.y = ((f.y % top) + top) % top;
      let x = f.x + (rain ? f.y * 0.1 : 0.35 * Math.sin(this.clock * 0.9 + f.sway)), z = f.z * deep;
      if (own) { if (this.side && i % 4) { x = Math.sign(f.x) * this.side + x * 0.2; z = (f.z * long) / 2; } else { x *= 0.15; z = -long / 2 - 0.3 - Math.abs(f.z) * 9; } } // beside its windows, and before its lamps
      if (rain) { at.setXYZ(i * 2, x, f.y, z); at.setXYZ(i * 2 + 1, x + 0.045, f.y + 0.45 * f.v, z); } else at.setXYZ(i, x, f.y, z + 0.25 * Math.cos(this.clock * 0.7 + f.sway));
    }
    at.needsUpdate = true;
  }
}
const LAMP = new THREE.Color('#ffe6b4'), way = new THREE.Vector3(), near = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
