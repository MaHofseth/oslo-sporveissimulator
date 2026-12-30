/**
 * The player's own body on foot, under their eyes. The feet stand where they are put down and the body goes on over them, step by step with the way that
 * is really walked, on stairs and in a tram too; it stands still when the player does, and turns a little after the eyes.
 */
import * as THREE from 'three';
import type { Pieces } from '../breath';
import { Holding, loosely } from '../hands/hand';
import { facing } from '../hands/waves';
import { bendLeg, Form, HIP, leg, overHeel, SHOULDER, type Leg, type Stance } from './form';
import type { Posture } from '../car/climb';
import { type Arm, arm, bendArm, placed } from './seated';
import { handed, UNDER, veiled } from './veil';

/** As much of whoever walks as their body follows. */
export interface Walks { x: number; y: number; z: number; yaw: number; pitch: number; walked: number; speed: number; pace: { x: number; z: number }; /** Seconds in the air. */ air?: number; /** On the way up over an edge. */ climbing?: { pose(): Posture }; under(x: number, z: number): number | undefined }
/** Metres from one foot to the next: as often as a step is heard (main.ts). */
export const STRIDE = 0.78;
/** Metres over the ground: the eyes, the shoulders and the hips; how far these are behind the eyes, as whoever looks at their shoes leans over them; and how far each foot is from the middle. */
const EYE = 1.65, SHOULDERS = 1.4, HIPS = 0.925, BEHIND = 0.17, APART = 0.1;
/** Radians the body may be behind the eyes, a foot behind the body, and how far down one looks before anything of it can be seen. */
const LAG = 0.55, TWIST = 0.4, SEEN = -0.3;
/** Seconds for a step on the spot. */
const SHUFFLE = 0.26;
/** Metres: whoever has gone further since the last picture was put there. */
const JUMP = 3, CLIMB = 0.62, BACK = 0.44;
/** Metres from a foot's place back to the heel, and on to the toe. */
const HEEL = 0.2, TOE = 0.07;

export interface Foot { /** From the middle, in the world. */ x: number; z: number; yaw: number; lift: number; /** Radians: toes down when less than 0. */ pitch: number; /** Where it was when it was lifted. */ from: { x: number; z: number; yaw: number } }
const foot = (): Foot => ({ x: 0, z: 0, yaw: 0, lift: 0, pitch: 0, from: { x: 0, z: 0, yaw: 0 } });
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/** Where the feet are. No graphics here. */
export class Steps {
  /** The left one first. */
  readonly feet = [foot(), foot()] as const;
  /** Which way the body faces. */
  yaw = 0;
  private walked = NaN; private at = { x: 0, z: 0 }; private step = 0; private swings = -1; private t = 0; private walking = false;

  /** Both feet under the body at once. */
  stand(w: Walks): void { this.yaw = w.yaw; this.walked = w.walked; this.at = { x: w.x, z: w.z }; this.swings = -1; this.walking = false; this.feet.forEach((f, i) => Object.assign(f, this.under(i), { lift: 0, pitch: 0 })); }
  /** Where a foot belongs when one stands. */
  private under(i: number): { x: number; z: number; yaw: number } { const s = i ? APART : -APART; return { x: Math.cos(this.yaw) * s, z: -Math.sin(this.yaw) * s, yaw: this.yaw }; }

  go(dt: number, w: Walks): void {
    const { feet, at } = this;
    if (!(Math.abs(w.walked - this.walked) < JUMP) || (Math.hypot(w.x - at.x, w.z - at.z) > JUMP && w.walked === this.walked)) this.stand(w);
    const gone = w.walked - this.walked, { pace } = w, fast = Math.hypot(pace.x, pace.z); this.walked = w.walked; at.x = w.x; at.z = w.z;
    const off = wrap(w.yaw - this.yaw), follows = off * (1 - Math.exp(-dt * (gone > 0 ? 9 : 6)));
    this.yaw += Math.abs(off - follows) > LAG ? off - Math.sign(off) * LAG : follows;
    const dx = fast > 0.02 ? pace.x / fast : 0, dz = fast > 0.02 ? pace.z / fast : 0;
    // They stay on the ground while the body goes on, but none is left so far behind that the leg would not reach: the first step may be a long one.
    for (const f of feet) { f.x -= dx * gone; f.z -= dz * gone; f.from.x -= dx * gone; f.from.z -= dz * gone; const over = -(f.x * dx + f.z * dz) - BACK; if (over > 0) { f.x += dx * over; f.z += dz * over; } }
    if (w.air) { // the foot that was ahead stays ahead, as far as one flies fast, and the toes hang
      const lead = feet[0].x * dx + feet[0].z * dz > feet[1].x * dx + feet[1].z * dz ? 0 : 1, k = 1 - Math.exp(-dt * 11), apart = Math.min(1, fast / 5.4) * 0.34; this.walking = false; this.swings = -1;
      feet.forEach((f, i) => { const u = this.under(i), s = i === lead ? apart : -apart; f.x += (u.x + dx * s - f.x) * k; f.z += (u.z + dz * s - f.z) * k; f.yaw += wrap(u.yaw - f.yaw) * k; f.lift += ((i === lead ? 0.16 : 0.07) - f.lift) * k; f.pitch += ((i === lead ? -0.15 : -0.6) - f.pitch) * k; });
      return;
    }
    if (gone > 1e-5 && fast > 0.15) {
      const n = w.walked / STRIDE, step = Math.floor(n), t = n - step, i = ((step % 2) + 2) % 2;
      if (!this.walking || step !== this.step) {
        if (this.walking || this.swings !== i) { const f = feet[i]; f.from = { x: f.x, z: f.z, yaw: f.yaw }; this.t = this.walking ? 0 : t; }
        this.step = step; this.swings = i; this.walking = true;
      }
      // One foot is on its way to where the body will be half a step past when it comes down; the other one stands, and its heel comes up at the end.
      const f = feet[i], o = feet[1 - i], to = this.under(i), part = this.t < 1 ? (t - this.t) / (1 - this.t) : 1, k = smooth(part), run = smooth((w.speed - 2.2) / 3), left = (1 - t) * STRIDE;
      const x = to.x + dx * (STRIDE / 2 + left), z = to.z + dz * (STRIDE / 2 + left); // seen from the body now
      f.x = f.from.x + (x - f.from.x) * k; f.z = f.from.z + (z - f.from.z) * k; f.yaw = f.from.yaw + wrap(to.yaw - f.from.yaw) * k;
      f.lift = Math.sin(Math.PI * part) * (0.07 + 0.09 * run); f.pitch = -0.55 * (1 - smooth(part / 0.6)) + 0.28 * smooth((part - 0.45) / 0.4) * (1 - smooth((part - 0.9) / 0.1));
      o.lift *= Math.exp(-dt * 25); o.pitch = -0.55 * smooth((t - 0.55) / 0.45);
      return;
    }
    if (this.walking) { this.walking = false; this.swings = -1; }
    // On the spot, one foot at a time goes back under the body when it is too far off.
    if (this.swings < 0) {
      const far = feet.map((f, i) => { const u = this.under(i); return Math.max(Math.hypot(f.x - u.x, f.z - u.z) / 0.05, Math.abs(wrap(f.yaw - u.yaw)) / TWIST, f.lift / 0.004, Math.abs(f.pitch) / 0.05); }), i = far[0] > far[1] ? 0 : 1;
      if (far[i] > 1) { this.swings = i; this.t = 0; const f = feet[i]; f.from = { x: f.x, z: f.z, yaw: f.yaw }; }
    }
    if (this.swings >= 0) {
      const f = feet[this.swings], to = this.under(this.swings); this.t = Math.min(1, this.t + dt / SHUFFLE); const k = smooth(this.t);
      f.x = f.from.x + (to.x - f.from.x) * k; f.z = f.from.z + (to.z - f.from.z) * k; f.yaw = f.from.yaw + wrap(to.yaw - f.from.yaw) * k;
      f.lift = Math.max(f.lift * Math.exp(-dt * 12), Math.sin(Math.PI * this.t) * 0.04); f.pitch *= Math.exp(-dt * 14);
      if (this.t === 1) { f.lift = f.pitch = 0; this.swings = -1; }
    }
  }
  /** Nothing moves: both feet are down and under the body. */
  get still(): boolean { return !this.walking && this.swings < 0; }
}

/** Where an arm goes, as the body has it: the wrist, where the fingers point, which way the palm faces, where the elbow goes, and radians the fingers are bent. */
export interface Reach { wrist: THREE.Vector3; way: THREE.Vector3; palm: THREE.Vector3; out: THREE.Vector3; bent: number }
const reach = (): Reach => ({ wrist: new THREE.Vector3(), way: new THREE.Vector3(), palm: new THREE.Vector3(), out: new THREE.Vector3(), bent: 0 });
/** From an edge to the wrist of whoever hangs from it, in and up, with the fingers over it; and of whoever pushes down on it. */
const HANGS = [-0.04, -0.082] as const, PUSHES = [-0.015, 0.045] as const;
/** Fingers over an edge: degrees at each joint. */
const HOOK = [70, 22, 10, 0] as const;
/** How far a leg reaches, metres. */
const LEGS = 0.84;

export class Afoot {
  /** Both arms, the left one first. */
  readonly reach = [reach(), reach()] as const;
  private readonly holds: Holding[] = []; private climbed = false;
  readonly group = new THREE.Group();
  readonly steps = new Steps();
  private form?: Form; private readonly arms: THREE.Mesh[] = [];
  private readonly rest = arm(); private readonly to = arm();
  private readonly legs: Stance['legs'] = [leg(), leg()];
  private drawn = ''; private readonly high = [0, 0]; private readonly short = [0, 0];
  constructor(private readonly material: THREE.Material = veiled(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }))) { this.group.visible = false; this.group.rotation.order = 'YXZ'; }

  private readonly making = this.make();
  /** Whether all of it is there. */
  ready = false;
  /** Makes one more piece of it, in a quiet moment of the drive: its shader is then there, too, before somebody first gets up (src/ahead.ts). */
  prepare(): void { if (this.making.next().done) this.ready = true; }
  private *make(): Pieces<void> {
    const { rest: a, legs, group, material } = this;
    legs.forEach((l, i) => this.lay(l, i, 0, 0, 0, 0, 0, 0));
    const form = this.form = new Form({ shoulder: new THREE.Vector3(0, SHOULDERS, BEHIND), hip: new THREE.Vector3(0, HIPS, BEHIND), legs }, 0.11);
    const body = new THREE.Mesh(form.geometry, material); body.renderOrder = UNDER; body.frustumCulled = false; group.add(body);
    // The arms hang down, a little bent, and swing from the shoulders.
    a.elbow.set(0.045, -0.3, 0.035); a.wrist.set(0.04, -0.565, -0.045); a.turn.copy(facing([-0.1, -1, -0.22], [-1, 0.1, 0.12]));
    for (const right of [false, true]) {
      yield;
      const h = new Holding({ fingers: [HOOK, HOOK, HOOK, HOOK], thumb: [[-0.04, 0, -0.05], [-0.06, 0, -0.07], [-0.07, 0, -0.09]] }, loosely('relaxed'), right), m = new THREE.Mesh(handed(h), material);
      this.holds.push(h); h.shape(1, a.turn, a.wrist, a.elbow, a.shoulder, ROOT);
      m.position.set(right ? SHOULDER : -SHOULDER, SHOULDERS, BEHIND); m.frustumCulled = false; this.arms.push(m); group.add(m);
    }
  }
  /** A leg to a foot at (x, z) from the middle, as the body has it, `y` over where one stands. */
  private lay(l: Leg, i: number, x: number, y: number, z: number, yaw: number, pitch: number, drop: number, wide = 0.12, up = 0.1): void {
    const s = Math.sin(yaw), c = Math.cos(yaw), out = (i ? -1 : 1) * 0.12, ts = Math.sin(yaw + out), tc = Math.cos(yaw + out);
    l.hip.set(i ? HIP : -HIP, HIPS, BEHIND);
    l.along.set(-ts * Math.cos(pitch), Math.sin(pitch), -tc * Math.cos(pitch)); l.up.set(ts * Math.sin(pitch), Math.cos(pitch), tc * Math.sin(pitch));
    // It stands on the heel when the toes are up, and on the toes when they are down.
    const toe = 0.25; l.heel.set(x + ts * 0.09, y - drop, z + BEHIND * 0.6 + tc * 0.09);
    if (pitch < 0) l.heel.set(l.heel.x - ts * toe * (1 - Math.cos(pitch)), l.heel.y - Math.sin(pitch) * toe, l.heel.z - tc * toe * (1 - Math.cos(pitch)));
    overHeel(l); bendLeg(l, AHEAD.set(-s + (i ? wide : -wide), up, -c));
  }

  legsOnly(): THREE.BufferGeometry { while (!this.ready) this.prepare(); return this.form!.legsOnly(); }
  /** On the way up over an edge. */
  private climb({ eye, yaw, lean, feet, hands }: Posture): void {
    const { group, legs, arms, holds, rest } = this; this.climbed = true; this.drawn = ''; group.visible = true; group.rotation.set(-lean, yaw, 0); BACK_Q.copy(group.quaternion).invert();
    group.position.set(eye.x, eye.y, eye.z).sub(P.set(0, EYE, 0).applyQuaternion(group.quaternion)); this.steps.yaw = yaw;
    feet.forEach((f, i) => {
      P.set(f.x, f.y, f.z).sub(group.position).applyQuaternion(BACK_Q); Q3.set(i ? HIP : -HIP, HIPS, 0); P.sub(Q3); if (P.length() > LEGS) P.setLength(LEGS); P.add(Q3);
      this.lay(legs[i], i, P.x, P.y, P.z, 0, f.pitch + lean, 0, 0.45, 0.45);
    });
    this.form!.walk(legs);
    hands.forEach((h, i) => {
      const r = this.reach[i], side = i ? 1 : -1, k = smooth(h.holds), g = h.pushes, up = smooth(g); this.hangs(i, 0);
      // From how the arm hangs to how it holds, the fingers over the edge and the palm to the wall, and on to the palm flat on top.
      P.set(h.x, h.y, h.z).sub(group.position).applyQuaternion(BACK_Q); IN.set(0, 0, -1).applyAxisAngle(XX, lean); UP3.set(0, 1, 0).applyAxisAngle(XX, lean);
      P.addScaledVector(IN, HANGS[0] + (PUSHES[0] - HANGS[0]) * up).addScaledVector(UP3, HANGS[1] + (PUSHES[1] - HANGS[1]) * up); r.wrist.lerp(P, k);
      const a = (Math.PI / 2) * up, c = Math.cos(a), s = Math.sin(a); r.way.lerp(P.copy(UP3).multiplyScalar(c).addScaledVector(IN, s), k).normalize(); r.palm.lerp(P.copy(IN).multiplyScalar(c).addScaledVector(UP3, -s), k).normalize();
      r.out.lerp(P.set(side * 0.75, -0.6 + 0.9 * up, 0.35 + 0.5 * up), k).normalize(); r.bent = 0.3 + k * (1 - up) * 0.9;
      // The left one is worked out in a mirror.
      const m = arms[i], flip = (v: THREE.Vector3): readonly [number, number, number] => [v.x * side, v.y, v.z]; m.rotation.x = 0;
      WRIST.set(...flip(r.wrist)); WRIST.x -= SHOULDER; WRIST.y -= SHOULDERS; WRIST.z -= BEHIND; bendArm(rest.shoulder, WRIST, OUT.set(...flip(r.out)), ELBOW);
      holds[i].shape(1 - k * (1 - 0.8 * up), facing(flip(r.way), flip(r.palm)), WRIST, ELBOW, rest.shoulder, ROOT);
    });
  }
  /** An arm that hangs down and swings by so much. */
  private hangs(i: number, swing: number): void {
    const r = this.reach[i], side = i ? 1 : -1, { rest } = this; r.wrist.copy(rest.wrist).applyAxisAngle(XX, swing); r.wrist.set(side * (SHOULDER + r.wrist.x), SHOULDERS + r.wrist.y, BEHIND + r.wrist.z);
    r.way.set(-0.1 * side, -1, -0.22).applyAxisAngle(XX, swing); r.palm.set(-side, 0.1, 0.12); r.out.set(side * 0.35, -0.2, 0.9); r.bent = 0.3;
  }

  /** Under the eyes of `w`, which are at `eyes` metres. Gives the right arm, in the world. */
  update(dt: number, w: Walks, eyes: number, outside = false): Arm {
    const { steps, group, arms, legs } = this; while (!this.ready) this.prepare();
    if (w.climbing) { this.climb(w.climbing.pose()); group.updateMatrixWorld(true); return placed(this.rest, arms[1].matrixWorld, this.to); }
    if (this.climbed) { this.climbed = false; const { rest: a } = this; for (const h of this.holds) h.shape(1, a.turn, a.wrist, a.elbow, a.shoulder, ROOT); const { yaw } = steps; steps.stand(w); steps.yaw = yaw; }
    if (dt > 0) steps.go(dt, w);
    group.position.set(w.x, eyes - EYE, w.z); group.rotation.set(0, steps.yaw, 0); group.visible = outside || w.pitch < SEEN;
    const c = Math.cos(steps.yaw), s = Math.sin(steps.yaw), ahead = steps.feet.map((f) => -f.x * s - f.z * c);
    arms.forEach((m, right) => { m.rotation.x = Math.max(-0.7, Math.min(0.9, ahead[1 - right] * 1.15 * (1 + 0.35 * smooth((w.speed - 2.2) / 3)))); this.hangs(right, m.rotation.x); });
    if (group.visible) {
      // On stairs a heel rests on the step it reaches back over, and the toes stop at the step ahead. Down to a lower one takes a moment, but not after a leap.
      steps.feet.forEach((f, i) => {
        const fs = Math.sin(f.yaw), fc = Math.cos(f.yaw), floor = (back: number) => { const h = w.under(w.x + f.x + fs * back, w.z + f.z + fc * back); return h !== undefined && Math.abs(h - w.y) < CLIMB ? h : undefined; };
        const to = w.air ? w.y : Math.max(floor(0) ?? floor(HEEL) ?? w.y, floor(HEEL) ?? -Infinity), far = to - this.high[i]; this.short[i] = !w.air && (floor(-TOE) ?? to) > to + 0.05 ? TOE : 0; this.high[i] = dt > 0 && far < 0 && far > -CLIMB ? this.high[i] + far * Math.min(1, dt * 25) : to;
      });
      const { high, short } = this;
      const key = steps.feet.map((f, i) => [f.x, f.z, f.yaw - steps.yaw, f.lift, f.pitch, high[i] - group.position.y, short[i]].map((n) => n.toFixed(4)).join()).join();
      if (key !== this.drawn) {
        this.drawn = key;
        legs.forEach((l, i) => { const f = steps.feet[i]; const x = f.x + Math.sin(f.yaw) * short[i], z = f.z + Math.cos(f.yaw) * short[i]; this.lay(l, i, x * c - z * s, high[i] + f.lift - group.position.y, x * s + z * c, f.yaw - steps.yaw, f.pitch, 0); });
        this.form!.walk(legs);
      }
    }
    group.updateMatrixWorld(true);
    return placed(this.rest, arms[1].matrixWorld, this.to);
  }
  /** The right arm hangs there, unless it holds or presses something (src/hands). */
  rests(on: boolean): void { if (this.arms[1]) this.arms[1].visible = on; }
}
const AHEAD = new THREE.Vector3(), P = new THREE.Vector3(), Q3 = new THREE.Vector3(), IN = new THREE.Vector3(), UP3 = new THREE.Vector3(), WRIST = new THREE.Vector3(), ELBOW = new THREE.Vector3(), OUT = new THREE.Vector3(), ROOT = new THREE.Vector3(-0.05, 0, 0), XX = new THREE.Vector3(1, 0, 0), BACK_Q = new THREE.Quaternion();
