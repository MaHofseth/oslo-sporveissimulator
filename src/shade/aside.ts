/**
 * What stands between an outside camera and the vehicle it follows, or right in front of the camera, is thinned out in the picture: walls, roofs, bridges,
 * trees, poles and other trams. So the camera can stay where the player has it, also in a house, and the vehicle is in sight. All of it is one test for a pixel
 * in every shader with fog (chunks.ts puts it there), so there are no more shaders than before (on a phone it is another matter: thins.ts), and it only reads one number while another camera is on. The
 * ground, streets, pavements and platforms do not have it at all, shadows stay, and the vehicle itself, what is behind it and what lies low stays as well.
 */
import type * as THREE from 'three';
import { lean } from '../phone';

/** From which of the shared numbers on it has its own, four at a time, and how many of those: `air` in chunks.ts. */
export const FIRST = 15, OWN = 5;
/** So much of the distance round the middle of the vehicle is kept free, and so much more until all is there again; and no less and no more than so many metres. */
const FREE = [0.19, 1.2, 9], EASE = [0.11, 0.9, 5];
/** The same for what is right in front of the camera, whichever way one looks; and for walls and roofs seen from inside, which would fill the picture where it is in a house. */
const CLOSE = [[0.42, 0, 18], [0.52, 0, 22]], INSIDE = [[1.3, 0, 80], [1.45, 0, 88]];
/** What faces up stays if it lies no higher than this over the ground, metres. */
const LOW = 1.4;

export interface Seen {
  /** Along the middle of what the camera follows, from one end to the other: three places in the world. */
  line: readonly [Spot, Spot, Spot];
  /** So far round that it is the vehicle itself, metres. */ round: number;
  /** The height of the ground under it, and under the camera. */ ground: number; below: number;
  /** How far off the camera is. */ dist: number;
  /** How much gives way, 0 to 1: less and less on the way into a tunnel. */ much: number;
}
interface Spot { x: number; y: number; z: number }
let now: Seen | undefined, by: THREE.Camera | undefined;
/** For this picture and this camera. */
export function clearView(camera: THREE.Camera, seen: Seen): void { by = camera; now = seen; }
/** Whether it is on. */
export const givingWay = (): boolean => !!now;
/** For all other cameras. */
export function noView(): void { now = by = undefined; }

const part = ([share, least, most]: readonly number[], dist: number): number => Math.max(least, Math.min(most, dist * share));
/** Just before something is drawn, by whoever looks: a mirror's picture has nothing of it. */
export function tellAside(air: Float32Array, camera: THREE.Camera, eye: Spot): void {
  const at = FIRST * 4; air[at + 3] = 0; if (!now || camera !== by) return; const { line, round, ground, below, dist, much } = now;
  line.forEach((p, i) => { air[at + i * 4] = p.x - eye.x; air[at + i * 4 + 1] = p.y - eye.y; air[at + i * 4 + 2] = p.z - eye.z; });
  air[at + 3] = much; air[at + 7] = round; air[at + 11] = part(FREE, dist); air[at + 12] = part(EASE, dist); air[at + 13] = ground + LOW - eye.y; air[at + 14] = below + LOW - eye.y; air[at + 15] = part(CLOSE[0], dist); air[at + 16] = part(CLOSE[1], dist); air[at + 17] = part(INSIDE[0], dist); air[at + 18] = part(INSIDE[1], dist);
}

const size = (p: Spot): number => Math.hypot(p.x, p.y, p.z), dot = (a: Spot, b: Spot): number => a.x * b.x + a.y * b.y + a.z * b.z, less = (a: Spot, b: Spot): Spot => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const clamp = (v: number): number => Math.max(0, Math.min(1, v)), rise = (a: number, b: number, v: number): number => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
/** The same in plain numbers as `airAside` below, for the tests: how much of something at `p` is left out, 0 to 1. `level`: it faces up; `back`: it is seen from inside. */
export function leftOut(p: Spot, eye: Spot, { line, round, ground, below, dist, much }: Seen, level = false, back = false): number {
  const v = less(p, eye), off = size(v), way = { x: v.x / off, y: v.y / off, z: v.z / off }, l = line.map((q) => less(q, eye)); let gap = Infinity, far = 0, own = Infinity;
  for (const [a, b] of [[l[0], l[1]], [l[1], l[2]]]) {
    const ab = less(b, a), on = (t: number): Spot => ({ x: a.x + ab.x * t, y: a.y + ab.y * t, z: a.z + ab.z * t }), k = dot(way, ab), t = dot(way, a), q = on(clamp((t * k - dot(ab, a)) / Math.max(dot(ab, ab) - k * k, 1e-3))), f = Math.max(dot(way, q), 0), g = size(less(q, { x: way.x * f, y: way.y * f, z: way.z * f })), c = way.x * ab.z - way.z * ab.x, s = (a.x * way.z - a.z * way.x) / c, u = (a.x * ab.z - a.z * ab.x) / c; if (g < gap) { gap = g; far = Math.abs(c) > 1e-4 && s > 0 && s < 1 && u > 0 ? Math.min(f, u) : f; }
    const h = less(v, on(clamp(dot(less(v, a), ab) / Math.max(dot(ab, ab), 1e-3)))); own = Math.min(own, Math.hypot(h.x, h.y * (h.y > 0 ? 0.6 : 0.8), h.z));
  }
  const free = part(FREE, dist), near = back ? INSIDE : CLOSE, low = below + LOW + (ground - below) * clamp(Math.hypot(v.x, v.z) / Math.max(Math.hypot(l[1].x, l[1].z), 1));
  return own < round || (level && p.y < low) ? 0 : much * Math.max((1 - rise(free, free + part(EASE, dist), gap)) * (1 - rise(far - 4, far - 1.5, off)), 1 - rise(part(near[0], dist), part(near[1], dist), off));
}

const at = (k: number): string => `air[${FIRST + k}]`;
/** Goes with the other functions of the air. `vAir` is from the eye to here. */
export const ASIDE = /* glsl */`
  #if ${lean ? 'defined(AIR_THINS)' /* only what thins.ts sees to */ : '!defined(AIR_PUDDLES) && !defined(AIR_GROUND) && !defined(AIR_STAYS)'}
    #define AIR_ASIDE
    // How far past a stretch of the vehicle's middle one looks that way, and how far off that is.
    vec2 airPast(vec3 way, vec3 a, vec3 b) {
      vec3 ab = b - a; float k = dot(way, ab), t = dot(way, a);
      vec3 q = a + ab * clamp((t * k - dot(ab, a)) / max(dot(ab, ab) - k * k, 1e-3), 0., 1.); float far = max(dot(way, q), 0.), gap = distance(q, way * far), c = way.x * ab.z - way.z * ab.x;
      if (abs(c) > 1e-4) { float s = (a.x * way.z - a.z * way.x) / c, u = (a.x * ab.z - a.z * ab.x) / c; if (s > 0. && s < 1. && u > 0.) far = min(far, u); } // over it and on, one is past it
      return vec2(gap, far);
    }
    // How far from it this place is; less for what is above it, as the pantograph.
    float airFrom(vec3 a, vec3 b) { vec3 ab = b - a, p = vAir - a; p -= ab * clamp(dot(p, ab) / max(dot(ab, ab), 1e-3), 0., 1.); p.y *= p.y > 0. ? .6 : .8; return length(p); }
    void airAside() {
      vec3 flat_ = cross(dFdx(vAir), dFdy(vAir)); float off = length(vAir); vec3 way = vAir / off;
      vec2 p = airPast(way, ${at(0)}.xyz, ${at(1)}.xyz), q = airPast(way, ${at(1)}.xyz, ${at(2)}.xyz); if (q.x < p.x) p = q;
      float gone = max((1. - smoothstep(${at(2)}.w, ${at(2)}.w + ${at(3)}.x, p.x)) * (1. - smoothstep(p.y - 4., p.y - 1.5, off)), 1. - smoothstep(${at(3)}.w, ${at(4)}.x, off));
      #if defined(OPAQUE) || defined(USE_MAP) // walls, and the letters and frames painted on them
        if (!gl_FrontFacing) gone = max(gone, 1. - smoothstep(${at(4)}.y, ${at(4)}.z, off));
      #else
        if (!gl_FrontFacing) gone = max(gone, 1. - smoothstep(${at(4)}.y, ${at(4)}.z, off * 2.)); // but the panes of a shelter by the tram stay
      #endif
      gone *= ${at(0)}.w; if (gone <= 0. || fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= gone) return;
      if (min(airFrom(${at(0)}.xyz, ${at(1)}.xyz), airFrom(${at(1)}.xyz, ${at(2)}.xyz)) < ${at(1)}.w) return;
      float low = mix(${at(3)}.z, ${at(3)}.y, clamp(length(vAir.xz) / max(length(${at(1)}.xz), 1.), 0., 1.));
      if (vAir.y < low && abs(flat_.y) > .7 * length(flat_)) return;
      discard;
    }
  #endif`;
