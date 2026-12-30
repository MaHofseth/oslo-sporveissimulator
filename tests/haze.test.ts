/** What lies wholly in the fog has the colour of the sky behind it, or whole hills stand out against it: on the canvas, in the filter's picture and in the mirrors. */
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Pixels, Smooth } from '../src/pixels';
import { mirrorPicture } from '../src/reflection';
import { Sky } from '../src/shade';

beforeAll(() => { vi.stubGlobal('innerWidth', 1500); vi.stubGlobal('innerHeight', 900); vi.stubGlobal('matchMedia', () => ({ matches: false })); });
afterAll(() => { vi.unstubAllGlobals(); });

/** The picture the town is drawn to with the filter on or off, as the filter itself has it. */
function picture(on: boolean): THREE.WebGLRenderTarget {
  let to: THREE.WebGLRenderTarget | null = null, seen: THREE.WebGLRenderTarget | null = null;
  const renderer = { getDrawingBufferSize: (v: THREE.Vector2) => v.set(300, 200), setRenderTarget: (t: THREE.WebGLRenderTarget | null) => { to = t; }, getRenderTarget: () => to, render: () => {}, getPixelRatio: () => 1, getContext: () => ({}), getViewport: (v: THREE.Vector4) => v, getScissor: (v: THREE.Vector4) => v, getScissorTest: () => false } as unknown as THREE.WebGLRenderer, filter = new Pixels(renderer, new Smooth(renderer)); filter.on = on;
  filter.show(new THREE.PerspectiveCamera(), () => { seen = to; });
  return seen!;
}
/** What the shader of everything in town makes of a colour that lies `far` into the fog, 1 for wholly, where the sky behind has the colour `sky`. */
function drawn(own: number, sky: number, far: number, squared: number): number {
  const line = /gl_FragColor\.rgb = mix\((.*), fogFactor\);/.exec(THREE.ShaderChunk.fog_fragment)?.[1]; expect(line).toBe('gl_FragColor.rgb, mix(airColor, airColor * airColor, airLinear)');
  const mix = (a: number, b: number, t: number): number => a * (1 - t) + b * t; return mix(own, mix(sky, sky * sky, squared), far);
}

/** three.js says beforehand who looks, and what is drawn to. */
type Before = (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera, to: THREE.WebGLRenderTarget | null) => void;

describe('the haze', () => {
  const scene = (): { scene: THREE.Scene; air: () => Float32Array } => {
    const s = new THREE.Scene(); new Sky(s); const dome = s.children.find((o) => ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms?.air) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    return { scene: s, air: () => dome.material.uniforms.air.value as Float32Array };
  };
  const renderer = { shadowMap: { enabled: false }, toneMappingExposure: 1 } as unknown as THREE.WebGLRenderer;

  it.each<[string, () => THREE.WebGLRenderTarget | null]>([['on the canvas', () => null], ['with the filter', () => picture(true)], ['without it', () => picture(false)], ['in a mirror', () => mirrorPicture(100, 50)]])('has the colour of the sky %s', (_, to) => {
    const { scene: s, air } = scene(), eye = new THREE.PerspectiveCamera(); (s.onBeforeRender as unknown as Before)(renderer, s, eye, to());
    for (const own of [0, 0.4, 1]) expect(drawn(own, 0.8, 1, air()[3])).toBeCloseTo(0.8, 9);
    expect(drawn(0.2, 0.8, 0.5, air()[3])).toBeCloseTo(0.5, 9);
  });
  it('is made darker only for a picture that is worked on further', () => {
    const { scene: s, air } = scene(); (s.onBeforeRender as unknown as Before)(renderer, s, new THREE.PerspectiveCamera(), new THREE.WebGLRenderTarget(8, 8)); expect(air()[3]).toBe(1);
  });
});
