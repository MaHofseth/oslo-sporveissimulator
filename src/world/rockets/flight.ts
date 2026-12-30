/** The way of a rocket: how it goes and what it meets first. No graphics here. */
import * as THREE from 'three';
import type { Struck } from '../struck';

export const ROCKET = {
  /** m/s, what pulls it down (it has a motor, so that is much less than what pulls a stone), and seconds until it goes off by itself. */
  fast: 72, drop: 3, life: 5,
} as const;
/** So far ahead the town is looked through at once, metres, as that is too much work for every picture. What moves is looked for in each. */
export const LEAP = 24;

export interface Hit {
  what: 'town' | 'tram' | 'car' | 'ground' | 'air';
  at: THREE.Vector3; /** The way out of what it hit. */ out: THREE.Vector3; /** Metres from where it was looked for. */ far: number;
  /** The very triangle, if it is known, and what it is a part of, if that moves. */ on?: Struck; thing?: unknown;
}
export interface Sky {
  /** The first surface in a direction that stands where it stands. */
  town(from: THREE.Vector3, dir: THREE.Vector3, far: number): Hit | undefined;
  /** The same for trams and cars. */
  movers(from: THREE.Vector3, dir: THREE.Vector3, far: number): Hit | undefined;
  /** What it would fall on at a place. */
  ground(x: number, y: number, z: number): number | undefined;
}

export class Flight {
  readonly at: THREE.Vector3; readonly v: THREE.Vector3;
  age = 0; /** Metres since it was fired. */ gone = 0;
  /** What the town was last looked through for: from where, which way, how far, and what is there. */
  private readonly from = new THREE.Vector3(); private readonly dir = new THREE.Vector3(); private seen = -1; private hit?: Hit;

  constructor(at: THREE.Vector3, dir: THREE.Vector3, private readonly sky: Sky) { this.at = at.clone(); this.v = dir.clone().normalize().multiplyScalar(ROCKET.fast); }

  /** Flies on. Says where it goes off, if it does. */
  step(dt: number): Hit | undefined {
    const { at, v, sky } = this, was = A.copy(at); this.age += dt;
    const next = B.copy(at).addScaledVector(v, dt); next.y -= (ROCKET.drop * dt * dt) / 2; v.y -= ROCKET.drop * dt;
    const way = D.subVectors(next, was), long = way.length(); if (long < 1e-6) return undefined; way.divideScalar(long);
    let end = sky.movers(was, way, long);
    if (this.seen < 0 || this.from.distanceTo(next) > this.seen) this.look(was);
    const { hit } = this; if (hit) { const left = hit.far - this.from.distanceTo(was); if (left <= long && !(end && end.far < left)) end = hit; }
    if (!end) for (const f of [0.5, 1]) { const h = sky.ground(was.x + way.x * long * f, was.y + way.y * long * f, was.z + way.z * long * f); if (h !== undefined && was.y + way.y * long * f < h) { const x = was.x + way.x * long * f, z = was.z + way.z * long * f; end = { what: 'ground', at: new THREE.Vector3(x, h, z), out: new THREE.Vector3(0, 1, 0), far: long * f }; break; } } // further off than the town is drawn
    if (!end && this.age >= ROCKET.life) end = { what: 'air', at: next.clone(), out: new THREE.Vector3(0, 1, 0), far: long };
    this.gone += end ? Math.min(long, was.distanceTo(end.at)) : long; at.copy(end ? end.at : next); return end;
  }
  /** Looks along the next stretch of its way. It bends by a few centimetres there, so that is taken as straight. */
  private look(at: THREE.Vector3): void {
    const t = LEAP / this.v.length(); this.from.copy(at); this.dir.set(this.v.x * t, this.v.y * t - (ROCKET.drop * t * t) / 2, this.v.z * t); this.seen = this.dir.length(); this.dir.normalize();
    this.hit = this.sky.town(this.from, this.dir, this.seen + 3); // a little of the next stretch, too, as a picture may take long
  }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
