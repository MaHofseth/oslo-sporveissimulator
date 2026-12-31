import type * as THREE from 'three';

/** How blue a colour of the picture is: panes are bluish in every picture of windows, and frames, doors and goods are not. */
const BLUISH = 'smoothstep(.14, .34, (diffuseColor.b - diffuseColor.r) / (diffuseColor.b + .02))';

/**
 * Lamps behind the panes of a material as it gets dark. Light gathers in rooms of some 5 m, so that windows beside each other
 * go together and others stay dark. `pane` is shader code for how much of a spot is glass, `many` how much of a house is lit, and
 * `shown` for what is behind a shop window, if there are any: all of them are lit, and show their things in their own colours.
 * `lamp` is for fronts that know their windows: code for how bright each is, 0 to 1, in place of the rooms of 5 m.
 * Where the shape says so itself for each pane (`panes`, in the attribute `room`), it is that.
 */
export function rooms<M extends THREE.MeshStandardMaterial>(m: M, { pane = BLUISH, many = 0.55, strength = 0.42, shown = '', lamp = '(vPane > .001 ? vPane : roomLight(vRoom))' } = {}): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, renderer) => {
    before.call(m, s, renderer);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoom; attribute float room; varying float vPane;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRoom = (modelMatrix * vec4(transformed, 1.)).xyz * vec3(.21, .3, .21); vPane = room;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRoom; varying float vPane;
      float roomAt(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float roomLight(vec3 p) {
        vec3 i = floor(p), f = smoothstep(.25, .75, fract(p)); vec2 o = vec2(0., 1.);
        return mix(mix(mix(roomAt(i), roomAt(i + o.yxx), f.x), mix(roomAt(i + o.xxy), roomAt(i + o.yxy), f.x), f.z),
          mix(mix(roomAt(i + o.xyx), roomAt(i + o.yyx), f.x), mix(roomAt(i + o.xyy), roomAt(i + o.yyy), f.x), f.z), f.y);
      }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef airNight
      if (airNight > .01) {
        float lamp = ${lamp}, limit = 1. - ${many.toFixed(2)} * smoothstep(.1, .9, airNight);
        totalEmissiveRadiance += mix(vec3(1., .5, .18), vec3(1., .74, .42), lamp) * (${pane}) * smoothstep(limit - .06, limit + .1, lamp) * ${strength.toFixed(2)};${shown && `
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .84, .6) * (${shown}) * (smoothstep(.1, .5, airNight) * (.5 + .35 * lamp));`}
      }
      #endif`);
  };
  m.customProgramCacheKey = () => `${key}|rooms|${pane}|${many}|${strength}|${shown}${lamp.startsWith('(vPane') ? '' : `|${lamp}`}`;
  return m;
}

/** The same light as `roomLight` in the shader, 0 to 1, for a place in a model. */
function light(x: number, y: number, z: number): number {
  const at = (a: number, b: number, c: number): number => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };
  const [i, j, k] = [x * 0.21, y * 0.3, z * 0.21].map(Math.floor), [f, g, h] = [x * 0.21 - i, y * 0.3 - j, z * 0.21 - k].map((v) => { const t = Math.max(0, Math.min(1, (v - 0.25) * 2)); return t * t * (3 - 2 * t); }), mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  return mix(mix(mix(at(i, j, k), at(i + 1, j, k), f), mix(at(i, j, k + 1), at(i + 1, j, k + 1), f), h), mix(mix(at(i, j + 1, k), at(i + 1, j + 1, k), f), mix(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), f), h), g);
}
/** How bright the lamp behind each pane is, 1 to 255: the same all over a pane, or a room would end in the middle of one. A pane is what lies between corners of its own, with its triangles after one another from the same corner. */
export function panes(pos: ArrayLike<number>, idx: ArrayLike<number>): Uint8Array {
  const out = new Uint8Array(pos.length / 3);
  for (let i = 0, to = 0; i < idx.length; i = to) {
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (to = i; to < idx.length && idx[to] === idx[i]; to += 3) for (let k = to; k < to + 3; k++) for (let c = 0; c < 3; c++) { const v = pos[idx[k] * 3 + c]; low[c] = Math.min(low[c], v); high[c] = Math.max(high[c], v); }
    const v = 1 + Math.round(light((low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2) * 254); for (let k = i; k < to; k++) out[idx[k]] = v;
  }
  return out;
}
