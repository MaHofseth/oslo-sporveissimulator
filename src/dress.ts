/** Shaders and pictures of single things, made ready before they are drawn: for the town (src/ahead.ts) and for the vehicles behind the menu (src/showroom.ts). */
import * as THREE from 'three';

const LONGEST = 1500; // ms until something is shown whatever its shader says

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
/** Makes the shader of this one thing in the background, as if it were a scene of its own in the light of the real one. Done when it is there, or has taken too long. */
export function compiled(renderer: THREE.WebGLRenderer, o: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene): Promise<unknown> {
  const few = { traverse: (f: (o: THREE.Object3D) => void) => f(o), traverseVisible: () => {} } as unknown as THREE.Object3D;
  return Promise.race([(async () => renderer.compileAsync(few, camera, scene))(), new Promise((done) => setTimeout(done, LONGEST))]).catch(() => {});
}
