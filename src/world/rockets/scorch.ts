/**
 * Black places on streets, bridges and tunnel walls where a rocket has gone off. Each is laid on the very triangles that are there, so it follows kerbs and slopes. It only ever makes the
 * picture darker, down to a tone and no further, so it does not matter how many layers of street lie on top of each other. All of them are one draw call.
 */
import * as THREE from 'three';

/** So many there are at once, and so many triangles in each at the most. Then the oldest goes. */
export const MOST = 24, EACH = 160;
export class Scorch {
  readonly mesh: THREE.Mesh;
  private readonly at = new Float32Array(MOST * EACH * 9); private readonly spot = new Float32Array(MOST * EACH * 9); private next = 0; private there = 0;

  constructor() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.at, 3)); g.setAttribute('aSpot', new THREE.BufferAttribute(this.spot, 3)); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12,
      blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendEquationAlpha: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: /* glsl */`
  attribute vec3 aSpot; varying vec3 vSpot; varying float vFar;
  void main() { vSpot = aSpot; vec4 at = modelViewMatrix * vec4(position, 1.); vFar = -at.z; gl_Position = projectionMatrix * at; }`,
      fragmentShader: /* glsl */`
  varying vec3 vSpot; varying float vFar;
  float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + vSpot.z * 43.7) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + 1.), f.x), f.y); }
  void main() {
    float r = length(vSpot.xy); if (r > 1.) discard;
    float a = atan(vSpot.y, vSpot.x), rays = soft(vec2(a * 5. + 20., vSpot.z * 9.)), spots = soft(vSpot.xy * 5.) * .6 + soft(vSpot.xy * 17.) * .4;
    float dark = 1. - smoothstep(.12, .62 + .36 * rays, r + (spots - .5) * .42); dark = max(dark, .8 * step(.8, soft(vSpot.xy * 23.)) * (1. - smoothstep(.55, .95, r)));
    dark *= 1. - smoothstep(.85, 1., r); dark *= 1. - smoothstep(130., 200., vFar);
    if (dark < .01) discard; gl_FragColor = vec4(vec3(mix(1., .055 + .05 * spots, sqrt(dark))), 1.);
  }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 1; this.mesh.name = 'scorch'; this.mesh.userData.flesh = true;
  }
  get count(): number { return this.there; }
  /** `facets` are the triangles there, nine numbers each, `out` the way they face, and `r` metres how far it goes. */
  add(at: THREE.Vector3, out: THREE.Vector3, r: number, facets: ArrayLike<number>, seed = Math.random()): void {
    const n = Math.min(EACH, Math.floor(facets.length / 9)); if (!n) return; const from = this.next * EACH * 9; this.next = (this.next + 1) % MOST; this.there = Math.min(MOST, this.there + 1);
    U.set(Math.abs(out.y) > 0.9 ? 1 : 0, Math.abs(out.y) > 0.9 ? 0 : 1, 0).cross(out).normalize(); W.crossVectors(out, U); this.at.fill(0, from, from + EACH * 9); // what is left over is triangles of no size
    for (let i = 0; i < n * 9; i += 3) { P.set(facets[i], facets[i + 1], facets[i + 2]); P.toArray(this.at, from + i); P.sub(at); this.spot[from + i] = P.dot(U) / r; this.spot[from + i + 1] = P.dot(W) / r; this.spot[from + i + 2] = seed; }
    const g = this.mesh.geometry; g.setDrawRange(0, this.there * EACH * 3); for (const name of ['position', 'aSpot']) { const a = g.attributes[name] as THREE.BufferAttribute; a.addUpdateRange(from, EACH * 9); a.needsUpdate = true; }
  }
  clear(): void { this.there = this.next = 0; this.mesh.geometry.setDrawRange(0, 0); }
}
const U = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3();
