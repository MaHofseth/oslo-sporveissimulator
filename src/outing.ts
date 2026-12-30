/**
 * What comes out round the vehicle on the start menu when free roam is picked: track runs out from under it, both ways, the ground spreads,
 * hills and trees come up as it reaches them, the sun rises, and off it drives. It stays where it is: all the rest goes past, in a round of `SPAN`
 * metres. Put away again, quicker, when a line is picked. Used by src/showroom.ts.
 */
import * as THREE from 'three';
import type { Time } from './choice';
import type { Weather } from './sim/tram';
import { RAIL } from './vehicle/plan';
import { WIRE } from './world/wire';
import { chance, drawn, flat, soft } from './studio';

/** How long it takes to come out, in seconds, how many times as fast it goes in again, and how fast it drives, in metres a second. */
export const LASTS = 3;
const BACK = 4, CRUISE = 13;
/** How far the ground reaches, and how far off the two ridges stand. All of it is inside what the camera sees, however it is turned. */
const REACH = 250, NEAR = 155, FAR = 225;
/** How far off the clouds are, behind the hills, and how much of a stretch of them goes past in a second. */
const HIGHER = 340, DRIFT = 0.004;
/** How far off the sun and the moon are, before the clouds. */
export const SUN = 300;
/** After so many metres the same trees come again. They come in and go out behind the nearer ridge. */
export const SPAN = 2 * NEAR;

/** What it runs on: the metro has no wire over it, and the van a road. */
export type Ride = 'tram' | 'metro' | 'van';
/** How far to each side is kept clear, from the middle of the track or the road. */
export const CLEAR: Record<Ride, number> = { tram: 11, metro: 11, van: 13 };
const KINDS = ['spruce', 'birch', 'cabin', 'tuft', 'field', 'pole', 'post'] as const;
type Kind = (typeof KINDS)[number];
export interface Thing { x: number; z: number; size: number; turn: number; kind: Kind }
/**
 * How much of something so `high`, at (x, z), can be shown to an eye there, from 0 to 1: nothing tall right before the eye, or between it and a vehicle so `long`
 * in the middle, unless the eye is so far up that it sees over it.
 */
export function clearOf(x: number, z: number, high: number, eye: { x: number; y: number; z: number }, long: number): number {
  const off = Math.hypot(eye.x, eye.z) || 1, near = (x * eye.x + z * eye.z) / off ** 2; // from 0 at the vehicle to 1 under the eye
  const part = x / (eye.x || 1e-6), over = (share: number) => smoothstep((share * eye.y) / high, 1, 1.5);
  const meets = part > 0 && part < 0.98 ? Math.abs(eye.z + (z - eye.z) / (1 - part)) : Infinity, wide = 2 / (1 - Math.min(part, 0.98)); // where the line of sight past it meets the track
  const before = 1 - smoothstep(meets, long / 2 + wide, long / 2 + wide + 6);
  return Math.max(1 - smoothstep(near, 0.25, 0.5), over(near)) * (1 - before * (1 - over(part)));
}
/** From where to where the road goes: the van keeps to the right of it. */
export const ROAD = [-5.2, 1.8] as const;
/** All that stands along the way, for one round. */
export function along(ride: Ride): Thing[] {
  const roll = chance(23), clear = CLEAR[ride], all: Thing[] = [], some = (most: number, far: number) => (roll() < 0.5 ? -1 : 1) * (clear + (far - clear) * roll() ** most), place = () => (roll() - 0.5) * SPAN;
  for (let i = 0, trees = 0; trees < 250 && i < 4000; i++) {
    const x = some(0.8, NEAR - 8), z = place(), size = 0.7 + roll() * 0.6, turn = roll() * 7, pick = roll();
    if (Math.sin(x * 0.045 + 1) + Math.sin((z * Math.PI * 4) / SPAN) + Math.sin((z * Math.PI * 6) / SPAN + x * 0.03) < -0.3) continue; // they stand in woods, with fields between
    const kind = pick < 0.035 ? 'cabin' : pick < 0.24 ? 'birch' : 'spruce', room = kind === 'cabin' ? 9 : 2.5;
    if ((kind === 'cabin' && Math.abs(x) < clear + 9) || all.some((p) => Math.hypot(p.x - x, p.z - z) < (p.kind === 'cabin' ? 9 : room))) continue;
    all.push({ x, z, size, turn, kind }); trees++;
  }
  for (let i = 0; i < 170; i++) { const left = roll() < 0.5, by = 42 * roll() ** 1.7; all.push({ x: ride === 'van' ? (left ? ROAD[0] - 0.9 - by : ROAD[1] + 0.9 + by) : (left ? -1 : 1) * (2.6 + by), z: place(), size: 0.6 + roll() * 0.8, turn: roll() * 7, kind: 'tuft' }); }
  for (let i = 0; i < 46; i++) { const size = 2.5 + roll() * 6; all.push({ x: (roll() < 0.5 ? -1 : 1) * (size + 3 + 60 * roll()), z: place(), size, turn: 0, kind: 'field' }); }
  if (ride === 'tram') for (let i = 0; i < 10; i++) all.push({ x: 0, z: (i / 10 - 0.5) * SPAN, size: 1, turn: 0, kind: 'pole' });
  if (ride === 'van') for (let i = 0; i < 20; i++) all.push({ x: i % 2 ? ROAD[1] + 0.8 : ROAD[0] - 0.8, z: (Math.floor(i / 2) / 10 - 0.5) * SPAN, size: 1, turn: 0, kind: 'post' });
  return all;
}
/** Where something is once so many metres have been driven: it goes backwards, towards +z. */
export const passed = (z: number, gone: number): number => { const at = (z + gone + SPAN / 2) % SPAN; return at - SPAN / 2; };

const COLOURS = ['land', 'spruce', 'birch', 'near', 'far', 'bed', 'sleeper', 'rail', 'road', 'line', 'cabin', 'field', 'tuft', 'pole', 'post', 'cap'] as const;
export type Palette = Record<(typeof COLOURS)[number], string>;
const LANDS: Record<Time, Palette> = {
  day: { land: '#5b7050', spruce: '#2f5140', birch: '#5a7a42', near: '#46654f', far: '#536a6f', bed: '#80796c', sleeper: '#4d453d', rail: '#cfd6da', road: '#4a4e52', line: '#e2e0d6', cabin: '#8e3b30', field: '#536949', tuft: '#456141', pole: '#343c41', post: '#c9cdc8', cap: '#ffffff' },
  evening: { land: '#474d40', spruce: '#26343a', birch: '#5a5236', near: '#3a4149', far: '#4a4560', bed: '#695c56', sleeper: '#3a3133', rail: '#e8bf9c', road: '#3b3942', line: '#d9b99e', cabin: '#7a3029', field: '#41483c', tuft: '#364035', pole: '#29272f', post: '#c2a392', cap: '#ffffff' },
  night: { land: '#18232a', spruce: '#0e181d', birch: '#1b2827', near: '#131d27', far: '#182233', bed: '#2f3338', sleeper: '#1b1d20', rail: '#77828e', road: '#20252b', line: '#737a82', cabin: '#3a1c1c', field: '#142027', tuft: '#111b20', pole: '#0c1216', post: '#5e666d', cap: '#ffffff' },
};
const mix = new THREE.Color(), other = new THREE.Color();
/** What everything is painted in: under snow as white as the ground there (`snow`), the hills too, but nearer to the sky (`ground`) the further off they are, as all is in rain. */
export function palette(time: Time, weather: Weather, ground: string, snow: string): Palette {
  const own = LANDS[time], to = (color: string, by: string, share: number) => `#${mix.set(color).lerp(other.set(by), share).getHexString()}`;
  if (weather === 'clear') return own;
  const share: Partial<Palette> & Record<string, unknown> = {}, wet: Partial<Record<keyof Palette, number>> = { spruce: 0.12, birch: 0.2, near: 0.35, far: 0.55, land: 0.25, field: 0.25, tuft: 0.2 }, white: Partial<Record<keyof Palette, number>> = { land: 1, cap: 1, near: 1, far: 1, spruce: 0.12, birch: 0.5, field: 0.93, tuft: 0.6, bed: 0.55, sleeper: 0.12, road: 0.35 };
  for (const name of COLOURS) share[name] = weather === 'rain' ? to(own[name], ground, wet[name] ?? 0) : to(own[name], name in white ? snow : ground, white[name] ?? wet[name] ?? 0);
  if (weather === 'snow') { share.near = to(snow, ground, 0.2); share.far = to(snow, ground, 0.45); }
  return share as Palette;
}
/**
 * What is drawn over the ground where it has come behind the page's white words: haze, in the colour of the far hills or of a grey sky, and just so dense that the words can be read on all that lies
 * there (thin white marks need less). With `land` it is over the land of free roam, else over the snow round the vehicle.
 */
export function haze(time: Time, weather: Weather, ground: string, snow: string, land: boolean, shadow = false): { color: string; dense: number } {
  const p = palette(time, weather, ground, snow), color = land && weather === 'clear' ? p.far : ground, under = land ? COLOURS.filter((name) => name !== 'cap' || weather === 'snow').map((name) => [p[name], THIN.includes(name) ? 3.1 : 4.6] as const) : [[snow, 4.6] as const];
  const soft = shadow && time === 'day' && weather === 'snow';
  const parts = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), over = parts(color); let dense = 0.5;
  const light = (c: number[]) => c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0.05);
  for (const [c, least] of under) { const own = parts(c); while (dense < 0.97 && 1.05 / light(own.map((v, i) => v + (over[i] - v) * dense)) < (soft ? 3.85 : least)) dense = Math.min(0.97, dense + 0.01); }
  return { color, dense: +dense.toFixed(2) };
}
const THIN: string[] = ['line', 'rail', 'post'];
/** The clear evening sky from the horizon upwards, up to the colour of the page (`skyOf`): how far up, as a share of the clouds' height, and the colour there. The white words must be read on each. */
export const DUSK: [up: number, color: string][] = [[-1.5, '#b5482a'], [0.1, '#b5482a'], [0.2, '#a84545'], [0.34, '#86446a'], [0.52, '#5a4480'], [0.8, '#3a4084']];
const SUNS: Record<Time, [disc: string, glow: string]> = { day: ['255 226 140', '255 214 130'], evening: ['255 170 92', '255 140 70'], night: ['232 238 248', '170 190 230'] };

const { smoothstep, clamp } = THREE.MathUtils;
/** Comes up a little too far and settles. */
const spring = (t: number) => { const u = clamp(t, 0, 1) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2; };

type Flat = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
/** How much of what fades out further off (`band`) is seen there all the same, as from above it is not too thin. */
const lifted = { value: 0 };
const seenFar = (s: { uniforms: Record<string, unknown>; fragmentShader: string }): void => {
  s.uniforms.lifted = lifted;
  s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float lifted;\nvoid main() {').replace('#include <color_fragment>', '#ifdef USE_COLOR_ALPHA\n diffuseColor.a *= mix(vColor.a, 1., lifted);\n#endif');
};
/** On the ground: drawn one over the other in this order, after what stands on it. */
const laid = (order: number, fades = false): Flat => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ ...flat, vertexColors: fades, side: THREE.DoubleSide })); m.renderOrder = order; m.frustumCulled = false; if (fades) m.material.onBeforeCompile = seenFar; return m; };
/**
 * Bands along the way, from so far to so far to the side of its middle, ahead (`to` is -1) or behind; or, with `every`, pieces of a band so long, and so far apart. The triangles come in the
 * order of the way. What is narrow fades out further off, where it would be thinner than a pixel and break up into dots.
 */
function band(to: number, sides: [from: number, to: number][], every = { long: 4, apart: 4 }): THREE.BufferGeometry {
  const at: number[] = [], ink: number[] = [];
  for (let s = 0; s < REACH - 10; s += every.apart) for (const [a, b] of sides) {
    const [z, y] = [s * to, (s + every.long) * to]; at.push(a, 0, z, b, 0, z, b, 0, y, a, 0, z, b, 0, y, a, 0, y);
    const [i, j] = [s, s + every.long].map((far) => 1 - smoothstep(far, 34, 95)); for (const alpha of [i, i, j, i, j, j]) ink.push(1, 1, 1, alpha);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('color', new THREE.Float32BufferAttribute(ink, 4));
}
/** Something solid of flat faces, each as light as the way it faces: [corners], and how light it is besides. */
function solid(parts: [THREE.BufferGeometry, light?: number][]): THREE.BufferGeometry {
  const at: number[] = [], shade: number[] = [], [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()), sun = new THREE.Vector3(0.55, 0.75, -0.35).normalize();
  for (const [part, light = 1] of parts) {
    const p = part.toNonIndexed().attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); at.push(...a, ...b, ...c);
      const lit = light * (0.86 + 0.2 * b.sub(a).cross(c.sub(a)).normalize().dot(sun)); for (let k = 0; k < 9; k++) shade.push(lit);
    }
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
}
const cone = (r: number, h: number, up: number, sides = 7) => new THREE.ConeGeometry(r, h, sides, 1).translate(0, up + h / 2, 0);
const box = (w: number, h: number, l: number, x: number, y: number) => new THREE.BoxGeometry(w, h, l).translate(x, y, 0);
const OVER = WIRE - RAIL;
/** The snow on what is tall: a little outside of it, from above. */
const CAPS = {
  spruce: () => solid([[cone(1.5, 2.6, 1.78)], [cone(1.2, 2.5, 3.58)], [cone(0.86, 2.4, 5.4)]]),
  birch: () => solid([[new THREE.IcosahedronGeometry(1.62, 1).scale(1, 0.95, 1).translate(0, 5.32, 0)]]),
  cabin: () => solid([[new THREE.CylinderGeometry(3.1, 3.1, 6.8, 3, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.5, 1.02).translate(0, 3.72, 0)]]),
};
type Tall = keyof typeof CAPS;
/** How high they are with it, a little more than so for the bounce as they come up. */
const HIGH: Record<Tall, number> = { spruce: 8.2, birch: 7.2, cabin: 5.5 };
const TALL = Object.keys(CAPS) as Tall[], isTall = (kind: Kind): kind is Tall => kind in CAPS;
const SHAPES: Record<Kind, () => THREE.BufferGeometry> = {
  spruce: () => solid([[cone(2.1, 3.6, 0.7), 0.88], [cone(1.65, 3.4, 2.6), 0.96], [cone(1.1, 3, 4.7), 1.06], [new THREE.CylinderGeometry(0.2, 0.25, 1, 5).translate(0, 0.4, 0), 0.6]]),
  birch: () => solid([[new THREE.IcosahedronGeometry(1.9, 1).scale(1, 1.25, 1).translate(0, 4.4, 0)], [new THREE.CylinderGeometry(0.12, 0.16, 2.6, 5).translate(0, 1.3, 0), 1.7]]),
  cabin: () => solid([[box(6, 2.8, 4.4, 0, 1.4)], [new THREE.CylinderGeometry(3.1, 3.1, 6.6, 3, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.52, 1).translate(0, 3.5, 0), 0.42]]),
  tuft: () => solid([[new THREE.IcosahedronGeometry(0.42, 0).scale(1, 0.75, 1).translate(0, 0.14, 0)]]),
  field: () => new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2).scale(1, 1, 2.6),
  pole: () => solid([[new THREE.CylinderGeometry(0.09, 0.13, OVER + 1.1, 6).translate(-2.7, (OVER + 1.1) / 2, 0)], [box(2.9, 0.07, 0.07, -1.3, OVER + 0.45)], [box(0.05, 0.45, 0.05, 0, OVER + 0.22)]]),
  post: () => solid([[box(0.13, 1, 0.08, 0, 0.5)], [box(0.14, 0.18, 0.09, 0, 0.8), 0.25]]),
};
/** How high the land is, in the land itself, from about -2 to 2. */
const heaves = (x: number, z: number) => Math.sin(x * 0.031 + z * 0.043 + 1) + 0.6 * Math.sin(z * 0.071 - x * 0.02 + 2) + 0.35 * Math.sin(z * 0.13 + x * 0.09);
/** The highest hill there can be, in metres. */
const TOP = 15 + 4.2 * 1.95, LOW = 7.5 + 2.6 * 1.95, BEHIND = 75, ROUND = 180;
/** As high as anything can stand for an eye at the kerb, so far off, when nothing is to be higher over its horizon than the angle `top`. */
const most = (eye: THREE.Vector3, top: number, far: number) => eye.y + top * (far + (Math.hypot(eye.x, eye.z) || 1));
/** How far out the hills' tops are, and how high at the most: the nearer ridge, and the further one, which goes on behind its top. */
export const crests = (eye: THREE.Vector3, top: number): [out: number, high: number][] => [[NEAR, (most(eye, top, NEAR) * LOW) / TOP], [FAR, most(eye, top, FAR)], [FAR + BEHIND, most(eye, top, FAR)]];
/** A ridge all the way round, lighter towards its foot, where the air is thick. Behind its top it goes on, `back` metres and down to a share `fall` of its height, for whoever sees over it. */
class Ridge extends THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  constructor(r: number, back: number, private readonly fall: number, private readonly high: (x: number, z: number, gone: number) => number) {
    const at: number[] = [], shade: number[] = [], index: number[] = [];
    for (let i = 0; i <= ROUND; i++) { const a = (i / ROUND) * Math.PI * 2; for (const [by, light] of [[-10, 1.05], [0, 0.93], [back, 1]]) { at.push((r + by) * Math.cos(a), -1, (r + by) * Math.sin(a)); shade.push(light, light, light); } if (i < ROUND) for (const k of [i * 3, i * 3 + 1]) index.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('color', new THREE.Float32BufferAttribute(shade, 3)); g.setIndex(index);
    super(g, standing()); this.frustumCulled = false;
  }
  /** As it is seen once so many metres have been driven, `tall` times as high as it is. */
  pass(gone: number, tall: number): void {
    const p = this.geometry.attributes.position; this.visible = tall > 0.001;
    for (let i = 1; i < p.count; i += 3) { const y = this.high(p.getX(i), p.getZ(i), gone) * tall; p.setY(i, y); p.setY(i + 1, y * this.fall); }
    p.needsUpdate = true;
  }
}
const standing = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide });

/** The lightest that a cloud is on a sky of that colour: the page's white words must still be read on it. */
export const cloud = (sky: string): string => `#${mix.set(sky).lerp(other.set('#ffffff'), 0.022).getHexString()}`;
/** Smooth hills and hollows between 0 and 1 that come again after `wide` steps to the side. */
const noise = (seed: number, wide: number) => {
  const roll = chance(seed), high = 64, at = Float32Array.from({ length: wide * high }, roll), ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x: number, y: number): number => {
    const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j), of = (a: number, b: number) => at[((a % wide) + wide) % wide + (((b % high) + high) % high) * wide];
    return (of(i, j) * (1 - u) + of(i + 1, j) * u) * (1 - v) + (of(i, j + 1) * (1 - u) + of(i + 1, j + 1) * u) * v;
  };
};
/** How thick the clouds are at a place in the stretch, both ways from 0 to 1: long and soft, and only a little of what is small, or they look like smoke. */
export const thick = (() => {
  const layers = [[5, 0.6], [10, 0.28], [20, 0.12]].map(([wide, share], i) => ({ wide, share, of: noise(41 + i, wide) }));
  return (x: number, y: number): number => layers.reduce((sum, { wide, share, of }) => sum + share * of(x * wide, y * wide * 0.8 + 7.3), 0);
})();
/** A stretch of clouds, light on top and darker below, that fits on to itself at the sides. White is the lightest: the material gives it its colour. Small, as nothing in it is sharp. */
const clouds = (): THREE.CanvasTexture => {
  const [w, h] = [512, 128], t = drawn(w, h, (g) => {
    const all = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const d = thick(x / w, y / h), ink = 208 + 47 * smoothstep(d - thick(x / w, y / h - 0.09), -0.16, 0.16);
      all.data[i] = ink; all.data[i + 1] = ink + (255 - ink) * 0.05; all.data[i + 2] = ink + (255 - ink) * 0.12;
      all.data[i + 3] = 235 * smoothstep(d, 0.3, 0.68) * smoothstep(y / h, 0, 0.2);
    }
    g.putImageData(all, 0, 0);
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.MirroredRepeatWrapping; return t;
};
/** What the clouds are on: one high, and as far below the horizon, for whoever is higher up before the land is out. */
function round(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(HIGHER, HIGHER, 2, 64, 1, true), { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i));
  return g;
}
/** The evening sky all the way round, one high: its colours lie one over the other, and the last fades into the page's own. */
function dusk(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(HIGHER + 5, HIGHER + 5, 1, 64, DUSK.length, true), p = g.attributes.position, ink: number[] = [], row = 65;
  for (let i = 0; i < p.count; i++) { const k = DUSK.length - Math.floor(i / row), [up, color] = DUSK[k] ?? [1.15, DUSK[DUSK.length - 1][1]]; p.setY(i, up); mix.set(color); ink.push(mix.r, mix.g, mix.b, k < DUSK.length ? 1 : 0); }
  return g.setAttribute('color', new THREE.Float32BufferAttribute(ink, 4));
}

export class Outing {
  readonly group = new THREE.Group();
  /** How far out it is, in seconds, and whether it is to be. */
  private t = 0; private out = false;
  /** How many metres have been driven. */
  gone = 0;
  private made?: Ride; private painted = ''; private wet = false; private grey = false; private bright = 1; private colours = LANDS.day;
  private readonly land = laid(-20);
  /** Ahead of it, and behind. */
  private readonly ways = [-1, 1].map((to) => ({ to, bed: laid(-18), ties: laid(-17, true), rails: laid(-16, true) }));
  private readonly near = new Ridge(NEAR, FAR - NEAR - 5, 0, (x, z, gone) => 7.5 + 2.6 * heaves(x, z - gone)); private readonly far = new Ridge(FAR, BEHIND, 1, (x, z, gone) => 15 + 4.2 * heaves(x * 0.6, (z - gone * 0.35) * 0.6));
  private readonly stock: Record<Kind, THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>;
  private readonly caps: Record<Tall, THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>;
  private readonly wire = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, OVER, -REACH, 0, OVER, REACH], 3)), new THREE.LineBasicMaterial({ fog: false, toneMapped: false }));
  private things: Thing[] = [];
  private readonly sun = new THREE.Sprite(new THREE.SpriteMaterial({ ...flat }));
  private readonly suns = new Map<Time, THREE.Texture>();
  /** The overcast sky of rain and snow, all the way round, before the moon and behind the hills. Drawn when it is first wanted. */
  private readonly clouds = new THREE.Mesh(round(), new THREE.MeshBasicMaterial({ ...flat, side: THREE.BackSide }));

  /** The colours of a clear evening, behind the sun. */
  private readonly dusk = new THREE.Mesh(dusk(), new THREE.MeshBasicMaterial({ ...flat, vertexColors: true, side: THREE.BackSide })); private late = false;

  constructor() {
    const many = (kind: Kind, shape = SHAPES[kind]()) => { const m = new THREE.InstancedMesh(shape, kind === 'field' ? new THREE.MeshBasicMaterial({ ...flat, side: THREE.DoubleSide }) : standing(), 260); m.frustumCulled = false; m.count = 0; return m; };
    this.stock = Object.fromEntries(KINDS.map((kind) => [kind, many(kind)])) as typeof this.stock; this.caps = Object.fromEntries(TALL.map((kind) => [kind, many(kind, CAPS[kind]())])) as typeof this.caps; this.stock.field.renderOrder = -19;
    this.land.geometry = new THREE.CircleGeometry(REACH, 96).rotateX(-Math.PI / 2);
    this.sun.renderOrder = -22; // behind the hills, which are drawn before it and hide it
    this.wire.frustumCulled = this.clouds.frustumCulled = this.dusk.frustumCulled = false; this.clouds.renderOrder = -21; this.dusk.renderOrder = -23; this.clouds.visible = this.dusk.visible = false;
    this.group.add(this.land, ...this.ways.flatMap(({ bed, ties, rails }) => [bed, ties, rails]), this.near, this.far, ...Object.values(this.stock), ...Object.values(this.caps), this.wire, this.sun, this.clouds, this.dusk);
    this.group.visible = false;
  }

  /** Sends it out, or takes it in. */
  go(out: boolean): void { this.out = out; }
  /** Whether it is on its way out or in. */
  get moving(): boolean { return this.out ? this.t < LASTS : this.t > 0; }
  /** Whether any of it is to be seen: then it drives. */
  get on(): boolean { return this.out || this.t > 0; }
  /** How much of the ground is out, and how fast it drives against how fast it will, both from 0 to 1. */
  get share(): number { return smoothstep(this.t, 0.35, 1.7); }
  get pace(): number { return smoothstep(this.t, 0.5, LASTS); }
  /** `still`: for those who want nothing to move, it is there at once, and stands. */
  tick(dt: number, still: boolean): void {
    this.t = still ? (this.out ? LASTS : 0) : clamp(this.t + (this.out ? dt : -dt * BACK), 0, LASTS);
    if (still) return;
    this.gone += this.pace * CRUISE * dt; const { map } = this.clouds.material; if (map) map.offset.x = (map.offset.x + dt * DRIFT) % 1;
  }

  /** The light it lies in. The page's own words stand on the sky, which is `ground`. */
  paint(time: Time, weather: Weather, ground: string, snow: string): void {
    const now = `${time} ${weather} ${ground}`; if (now === this.painted) return;
    this.painted = now; const p = palette(time, weather, ground, snow), van = this.made === 'van', wet = weather === 'rain';
    const put = (m: { material: THREE.MeshBasicMaterial }, color: string) => m.material.color.set(color);
    put(this.land, p.land); this.colours = p; for (const kind of KINDS) put(this.stock[kind], p[kind]);
    for (const kind of TALL) { put(this.caps[kind], p.cap); this.caps[kind].visible = weather === 'snow'; }
    for (const { bed, ties, rails } of this.ways) { put(bed, van ? p.road : p.bed); put(ties, van ? p.line : p.sleeper); put(rails, van ? p.line : p.rail); }
    this.wire.material.color.set(p.pole); this.wet = wet;
    this.bright = weather === 'clear' ? 1 : time === 'night' ? 0.85 : 0; this.sun.material.map = this.disc(time); // clouds hide the sun, and let the moon through
    const sky = this.clouds; if (weather !== 'clear' && !sky.material.map) { sky.material.map = clouds(); sky.material.needsUpdate = true; } sky.material.color.set(cloud(ground)); this.grey = weather !== 'clear'; this.late = time === 'evening' && !this.grey;
  }
  /** How much from above it is seen, from 0 to 1. Wet ground then mirrors hardly any of the vehicle, the hills are coloured as the land, or they would lie round it as a ring, and the rails are seen further off. */
  dull(steep: number): void {
    this.near.material.color.set(this.colours.near).lerp(mix.set(this.colours.land), steep); this.far.material.color.set(this.colours.far).lerp(mix.set(this.colours.land), steep); lifted.value = 0.85 * steep;
    const through = this.wet ? 1 - 0.85 * steep : 0; this.land.material.opacity = this.stock.field.material.opacity = 1 - 0.2 * through;
    for (const { bed } of this.ways) bed.material.opacity = 1 - 0.15 * through;
  }
  private disc(time: Time): THREE.Texture {
    let t = this.suns.get(time); if (t) return t;
    const [disc, glow] = SUNS[time];
    this.suns.set(time, t = drawn(256, 256, (g) => {
      soft(g, 128, 128, 128, time === 'night' ? 0.28 : 0.5, glow); g.fillStyle = `rgb(${disc})`; g.beginPath();
      // By night a crescent, as in the menu's own picture of a dry night: a whole one, pale behind snow, looks like a sun.
      if (time === 'night') { g.arc(128, 128, 44, 0.12, 4.59); g.arc(146, 110, 36.4, 3.94, 0.77, true); } else g.arc(128, 128, 44, 0, 7);
      g.fill();
    })); return t;
  }

  /** Lays out what this one runs on, and what stands along it. */
  lay(ride: Ride): void {
    if (ride === this.made) return;
    this.made = ride; this.painted = ''; this.things = along(ride); this.wire.visible = ride === 'tram'; const van = ride === 'van';
    for (const { to, bed, ties, rails } of this.ways) {
      for (const m of [bed, ties, rails]) m.geometry.dispose();
      bed.geometry = band(to, [van ? [...ROAD] : [-1.55, 1.55]]);
      ties.geometry = van ? band(to, [[-1.78, -1.62]], { long: 3, apart: APART.van }) : band(to, [[-1.2, 1.2]], { long: 0.26, apart: APART.rails }); ties.material.vertexColors = !van; ties.material.needsUpdate = true; // the marks are wide enough, and each goes far before the next takes its place
      rails.geometry = band(to, van ? [[ROAD[0] + 0.3, ROAD[0] + 0.42], [ROAD[1] - 0.42, ROAD[1] - 0.3]] : [[-0.76, -0.68], [0.68, 0.76]]);
    }
  }

  /**
   * Puts everything where it is by now. Nothing but the masts stands higher over the horizon than the angle `top`: over that are the page's white words, which could not be read on snow. The sun stands that way
   * round (`way`, from +z towards -x) and `up` over the horizon, both as angles, and is so `big`. All of it is laid out for
   * an `eye` at the kerb, and seen from `from`, which may be higher up: nothing tall comes close before that, or between it and the vehicle, which is so `long`.
   * The sky goes along with it to the side, but not up: it stays where it is behind the hills.
   */
  place(top: number, way: number, up: number, big: number, eye: THREE.Vector3, from = eye, long = 0): void {
    const { t, gone, group } = this; group.visible = t > 0; if (!group.visible) return;
    const share = Math.max(1e-3, this.share), off = Math.hypot(eye.x, eye.z) || 1, tall = most(eye, top, NEAR) / TOP, low = clamp(tall * 1.6, 0.5, 1); this.land.scale.set(share, 1, share);
    const run = (m: Flat, from: number) => { const all = m.geometry.attributes.position.count; m.geometry.setDrawRange(0, Math.floor((all * smoothstep(t, from, from + 1.7)) / 6) * 6); };
    for (const { bed, ties, rails } of this.ways) { run(bed, 0); run(ties, 0.12); run(rails, 0.24); ties.position.z = gone % (this.made === 'van' ? APART.van : APART.rails); }
    this.near.pass(gone, t > 1 ? tall * spring((t - 1) / 0.8) : 0); this.far.pass(gone, t > 1.2 ? (most(eye, top, FAR) / TOP) * spring((t - 1.2) / 0.9) : 0);
    const count = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>;
    for (const p of this.things) {
      const { kind } = p, z = passed(p.z, gone), r = Math.hypot(p.x, z), tree = isTall(kind), deep = -(p.x * eye.x + z * eye.z) / off;
      const up = spring((t - 0.65 - r / 130) / 0.55) * (1 - smoothstep(r, NEAR - 18, NEAR - 4)); // as the ground reaches them
      const full = tree ? Math.min(p.size * low, Math.max(0.1, most(eye, top, deep) / HIGH[kind])) : p.size, close = tree ? clearOf(p.x, z, full * HIGH[kind], from, long) : 1;
      if (up <= 0.01 || close <= 0.01) continue;
      const k = full * close, wood = this.stock[kind];
      wood.setMatrixAt(count[kind]++, spot.compose(at.set(p.x, 0, z), turn.setFromAxisAngle(UP, p.turn), kind === 'field' ? size.set(k * up, 1, k * up) : size.set(k, k * up, k)));
    }
    for (const kind of TALL) { const cap = this.caps[kind]; cap.count = count[kind]; if (cap.visible) { cap.instanceMatrix.copy(this.stock[kind].instanceMatrix as THREE.InstancedBufferAttribute); cap.instanceMatrix.needsUpdate = true; } }
    for (const kind of KINDS) { this.stock[kind].count = count[kind]; this.stock[kind].instanceMatrix.needsUpdate = true; }
    this.wire.scale.z = smoothstep(t, 0.6, 2);
    const rise = smoothstep(t, 1.15, LASTS), high = THREE.MathUtils.lerp(-big - (from.y * 0.2) / SUN, up, 1 - (1 - rise) ** 2), far = SUN;
    this.sun.visible = t > 1.15 && this.bright > 0; this.sun.material.opacity = this.bright; this.sun.position.set(-Math.sin(way) * far, Math.tan(high) * far, Math.cos(way) * far); this.sun.scale.setScalar(far * big * (256 / 44));
    const sky = this.clouds, { dusk } = this; sky.visible = this.grey && t > 0.4; dusk.visible = this.late && t > 0.4;
    for (const s of [sky, dusk]) { s.material.opacity = smoothstep(t, 0.4, 2); s.position.set(from.x, eye.y, from.z); s.scale.y = Math.tan(Math.min(1.2, big * 8)) * HIGHER; }
    if (sky.visible) sky.material.map!.repeat.x = Math.max(4, Math.round(6.28 / (big * 32))); // so many times the sun's own size, whatever the window
  }
}
/** From one sleeper to the next, and from one mark on the road to the next. */
const APART = { rails: 0.75, van: 9 };
const spot = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
