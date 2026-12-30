/** Soft smoke, glow and sparks of a rocket: its trail, what comes out behind the tube, and the cloud where it goes off. One draw call, and none when the air is clear. */
import * as THREE from 'three';

/** So many there are at once. Then the oldest go. */
export const MOST = 420;
export interface Puff { x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; /** Seconds. */ life: number; /** Seconds until it begins. */ late?: number; /** Metres across, at first and in the end. */ from: number; to: number; /** How thick it is, 0 to 1, and how much of it is light. */ much: number; glow?: number; tint: THREE.Color; /** How much it slows down, per second, and rises. */ drag?: number; rise?: number }

export class Smoke {
  readonly points: THREE.Points;
  private readonly at = new Float32Array(MOST * 3); private readonly look = new Float32Array(MOST * 4); private readonly tint = new Float32Array(MOST * 3);
  private readonly list: (Puff & { age: number })[] = Array.from({ length: MOST }); private next = 0; private there = 0;
  private readonly own = { uTall: { value: 1 } }; private made = false;

  constructor() {
    const g = new THREE.BufferGeometry(), put = (name: string, a: Float32Array, n: number) => g.setAttribute(name, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage)); put('position', this.at, 3); put('aLook', this.look, 4); put('aTint', this.tint, 3);
    const m = new THREE.PointsMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTall = this.own.uTall;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLook; attribute vec3 aTint; varying vec4 vLook; varying vec3 vTint; uniform float uTall;').replace('gl_PointSize = size;', 'gl_PointSize = size; vLook = aLook; vTint = aTint;')
        .replace('#include <logdepthbuf_vertex>', 'gl_PointSize = aLook.y > 0. ? min(900., aLook.x * uTall * projectionMatrix[1][1] * .5 / max(.2, -mvPosition.z)) : 0.;\nif (aLook.y <= 0.) gl_Position = vec4(2., 2., 2., 1.);\n#include <logdepthbuf_vertex>');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLook; varying vec3 vTint;').replace('#include <color_fragment>', `#include <color_fragment>
  vec2 q = gl_PointCoord * 2. - 1.; float r = length(q), turn = vLook.w * 6.28, a = atan(q.y, q.x) + turn, lump = .8 + .1 * sin(a * 3. + turn * 5.) + .06 * sin(a * 7. - turn * 3.) + .1 * sin(q.x * 6. + turn * 9.) * sin(q.y * 5. - turn);
  float body = mix(1. - smoothstep(.1, lump, r), exp(-r * r * 5.) * (1. - smoothstep(.8, 1., r)), vLook.z);
  diffuseColor = vec4(vTint * (1. + vLook.z * 1.6), vLook.y * body); if (diffuseColor.a < .004) discard;`)
        .replace('#include <premultiplied_alpha_fragment>', '#include <premultiplied_alpha_fragment>\n  gl_FragColor.a *= 1. - vLook.z;'); // light is laid on top of what is behind it
    };
    m.customProgramCacheKey = () => 'rocketsmoke';
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.renderOrder = 8; this.points.name = 'rocketsmoke'; this.points.userData.flesh = true; // no shot stops at it
    this.points.onBeforeRender = (r) => { this.made = true; this.own.uTall.value = r.getRenderTarget()?.height ?? r.domElement.height; }; // drawn once with nothing in it, so that its shader is there when it is needed
  }
  get count(): number { return this.list.reduce((n, p) => n + (p ? 1 : 0), 0); }
  add(p: Puff): void { this.list[this.next] = { ...p, age: -(p.late ?? 0) }; this.next = (this.next + 1) % MOST; this.there = MOST; }
  clear(): void { this.list.fill(undefined!); this.look.fill(0); this.there = 0; this.points.visible = !this.made; this.points.geometry.attributes.aLook.needsUpdate = true; }

  /** `light` is how bright it is about, 0 to 1. */
  step(dt: number, light: number): void {
    if (!this.there) { this.points.visible = !this.made; return; }
    let any = false; const { at, look, tint, list } = this;
    for (let i = 0; i < MOST; i++) {
      const p = list[i], j = i * 3, k = i * 4; if (!p) { look[k + 1] = 0; continue; }
      const f = (p.age += dt) / p.life; if (f >= 1) { list[i] = undefined!; look[k + 1] = 0; continue; } any = true; if (f < 0) { look[k + 1] = 0; continue; }
      const slow = Math.exp(-dt * (p.drag ?? 1.5)); p.vx = (p.vx ?? 0) * slow; p.vy = (p.vy ?? 0) * slow + (p.rise ?? 0) * dt; p.vz = (p.vz ?? 0) * slow; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const glow = p.glow ?? 0, bright = glow + (1 - glow) * light; at[j] = p.x; at[j + 1] = p.y; at[j + 2] = p.z; tint[j] = p.tint.r * bright; tint[j + 1] = p.tint.g * bright; tint[j + 2] = p.tint.b * bright;
      look[k] = p.from + (p.to - p.from) * Math.sqrt(f); look[k + 1] = p.much * (glow > 0.5 ? 1 - f : Math.min(1, f * 12) * (1 - f) ** 1.4); look[k + 2] = glow; look[k + 3] = (i * 0.618) % 1;
    }
    this.points.visible = any || !this.made; if (!any) this.there = 0; const { position, aLook, aTint } = this.points.geometry.attributes; position.needsUpdate = aLook.needsUpdate = aTint.needsUpdate = true;
  }
}
