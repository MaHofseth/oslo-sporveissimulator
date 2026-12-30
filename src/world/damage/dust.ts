/** The dust of a wall that breaks: soft clouds that spread, sink and are gone after a second or two. One draw call, and none when the air is clear. */
import * as THREE from 'three';

const MOST = 96;
export class Dust {
  readonly points: THREE.Points;
  private readonly at = new Float32Array(MOST * 3); private readonly look = new Float32Array(MOST * 2); private readonly v = new Float32Array(MOST * 3);
  private readonly age = new Float32Array(MOST); private readonly life = new Float32Array(MOST); private readonly size = new Float32Array(MOST); private next = 0; private there = 0;
  private readonly own = { uTall: { value: 1 } };

  /** `falls` is how fast it comes down again, m/s2, and `thick` how much it hides. */
  constructor(private readonly tint = '#a8a196', private readonly falls = 0.12, private readonly thick = 0.55) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aLook', new THREE.BufferAttribute(this.look, 2).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.PointsMaterial({ color: tint, transparent: true, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTall = this.own.uTall;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLook; varying float vThick; varying float vTurn; uniform float uTall;').replace('gl_PointSize = size;', 'gl_PointSize = size; vThick = aLook.y; vTurn = fract(aLook.x * 37.7) * 6.28;')
        .replace('#include <logdepthbuf_vertex>', 'gl_PointSize = aLook.y > 0. ? min(700., aLook.x * uTall * projectionMatrix[1][1] / max(.2, -mvPosition.z)) : 0.;\n#include <logdepthbuf_vertex>');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vThick; varying float vTurn;').replace('#include <color_fragment>', `#include <color_fragment>
  vec2 q = gl_PointCoord * 2. - 1.; float r = length(q), a = atan(q.y, q.x) + vTurn, lump = .8 + .1 * sin(a * 3. + vTurn * 5.) + .07 * sin(a * 7. - vTurn * 3.) + .1 * sin(q.x * 6. + vTurn * 9.) * sin(q.y * 5. - vTurn);
  diffuseColor.a *= vThick * (1. - smoothstep(.1, lump, r)); if (diffuseColor.a < .004) discard;`);
    };
    m.customProgramCacheKey = () => 'dust';
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.visible = false; this.points.renderOrder = 7; this.points.name = 'dust'; this.points.userData.flesh = true;
    this.points.onBeforeRender = (r) => { this.own.uTall.value = r.getRenderTarget()?.height ?? r.domElement.height; };
  }
  /** `k` from 0 to 1: how much of the wall it is. */
  puff(at: THREE.Vector3, out: THREE.Vector3, k: number): void {
    const n = Math.round(5 + 34 * k), wide = 0.08 + 1.9 * k, go = 1.4 + 5 * k, s = (w: number) => (Math.random() * 2 - 1) * w;
    for (let q = 0; q < n; q++) {
      const i = this.next, j = i * 3; this.next = (i + 1) % MOST; const push = go * Math.random();
      this.at[j] = at.x + s(wide) + out.x * 0.15; this.at[j + 1] = at.y + s(wide); this.at[j + 2] = at.z + s(wide) + out.z * 0.15;
      this.v[j] = out.x * push + s(0.4 + k); this.v[j + 1] = 0.25 + s(0.5 + k); this.v[j + 2] = out.z * push + s(0.4 + k);
      this.age[i] = -Math.random() * 0.08; this.life[i] = 0.8 + Math.random() * (0.8 + 1.6 * k); this.size[i] = 0.25 + Math.random() * (0.35 + 1.7 * k);
    }
    this.there = MOST;
  }
  /** Water thrown up all along something that goes into it, `half` metres to each end along (dx, dz). */
  splash(at: THREE.Vector3, dx: number, dz: number, half: number, k: number): void {
    const n = Math.round(14 + 26 * k), s = (w: number) => (Math.random() * 2 - 1) * w;
    for (let q = 0; q < n; q++) {
      const i = this.next, j = i * 3, l = s(half), side = q % 2 ? 1 : -1, out = side * (1.4 + Math.random() * 0.8), go = side * (0.6 + 2.6 * k * Math.random()); this.next = (i + 1) % MOST;
      this.at[j] = at.x + dx * l - dz * out; this.at[j + 1] = at.y; this.at[j + 2] = at.z + dz * l + dx * out; this.v[j] = -dz * go + s(0.6); this.v[j + 1] = (3 + 7 * k) * (0.35 + 0.65 * Math.random()); this.v[j + 2] = dx * go + s(0.6);
      this.age[i] = -Math.random() * 0.15; this.life[i] = 0.9 + Math.random() * (0.5 + k); this.size[i] = 0.6 + Math.random() * (0.6 + 1.5 * k);
    }
    this.there = MOST;
  }
  clear(): void { this.life.fill(0); this.look.fill(0); this.there = 0; this.points.visible = false; }
  /** `light` is how bright it is about, 0 to 1. */
  step(dt: number, light: number): void {
    if (!this.there) return; let any = false; const { at, v, look } = this; (this.points.material as THREE.PointsMaterial).color.setStyle(this.tint).multiplyScalar(light);
    for (let i = 0; i < MOST; i++) {
      if (this.life[i] <= 0) continue; const j = i * 3, f = (this.age[i] += dt) / this.life[i]; if (f >= 1) { this.life[i] = look[i * 2 + 1] = 0; continue; } any = true; if (f < 0) continue;
      const drag = Math.exp(-dt * 2.4); v[j] *= drag; v[j + 1] = v[j + 1] * drag - this.falls * dt; v[j + 2] *= drag; for (let k = 0; k < 3; k++) at[j + k] += v[j + k] * dt;
      look[i * 2] = this.size[i] * (0.5 + 1.6 * Math.sqrt(f)); look[i * 2 + 1] = Math.min(1, f * 9) * (1 - f) ** 1.5 * this.thick;
    }
    this.points.visible = any; if (!any) this.there = 0; const { position, aLook } = this.points.geometry.attributes; position.needsUpdate = aLook.needsUpdate = true;
  }
}
