/** Shaders and pictures of single things, made ready before they are drawn: for the town (src/ahead.ts) and for the vehicles behind the menu (src/showroom.ts). */
import * as THREE from 'three';
import { breathe, hurrying } from './breath';
import { lean } from './phone';

/** Milliseconds until something is shown whatever its shader says: while one drives, and behind the bar on a phone, where a picture with a shader that is not there would only stop the page until it is. */
const LONGEST = 1500, BEHIND = 20_000;

/** The pictures a thing wears: in its material's own fields, and in what has been added to its shader. */
export function worn(renderer: THREE.WebGLRenderer, o: { material?: THREE.Material | THREE.Material[] }): THREE.Texture[] {
  const all = new Set<THREE.Texture>(), take = (v: unknown) => { const t = v as THREE.Texture | null; if (t?.isTexture && !t.isRenderTargetTexture && t.version) all.add(t); };
  for (const m of Array.isArray(o.material) ? o.material : [o.material!]) {
    Object.values(m).forEach(take);
    const { uniforms } = renderer.properties.get(m) as { uniforms?: Record<string, { value: unknown }> };
    for (const u of Object.values(uniforms ?? {})) take(u?.value);
  }
  return [...all];
}
/** Shaders that have said what numbers they want. three.js asks each of them when it is first drawn with, one question after the other, and the page waits for every answer: for a whole town that is seconds. */
const known = new WeakSet<object>(); let turn: Promise<void> = Promise.resolve();
/** Asks those of one thing now that they are there, one shader at a time and with a breath between. */
function asked(renderer: THREE.WebGLRenderer, o: { material?: THREE.Material | THREE.Material[] }): Promise<void> {
  return turn = turn.then(async () => {
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
      const { programs } = renderer.properties.get(m) as { programs?: Map<string, { getUniforms(): unknown; getAttributes(): unknown }> };
      for (const p of programs?.values() ?? []) if (!known.has(p)) { known.add(p); await breathe(); p.getUniforms(); p.getAttributes(); }
    }
  }).catch(() => {});
}
/** Makes the shader of this one thing in the background, as if it were a scene of its own in the light of the real one. Done when it is there, or has taken too long. */
export function compiled(renderer: THREE.WebGLRenderer, o: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene): Promise<unknown> {
  const few = { traverse: (f: (o: THREE.Object3D) => void) => f(o), traverseVisible: () => {} } as unknown as THREE.Object3D;
  const most = lean && hurrying() ? BEHIND : LONGEST;
  return Promise.race([(async () => { await renderer.compileAsync(few, camera, scene); if (lean) await asked(renderer, o as THREE.Mesh); })(), new Promise((done) => setTimeout(done, most))]).catch(() => {});
}
