/**
 * The light that a vehicle on the start menu throws into the air after dark: soft shafts from its windows down to the ground, and the beams of its headlamps.
 * It is worked out dot by dot from where the panes and the lamps on board are (vehicle/roommap.ts), in one go for all of it, so there are no sheets with
 * edges to be seen. Dust drifts in it, and drops and flakes light up there (`caught`). Where no light goes nothing is drawn. Used by src/studio.ts.
 */
import * as THREE from 'three';
import { lean } from './phone';
import { weatherPicture } from './shade';
import { FAR, ROWS, type Room } from './shade/cabin';
import { RAIL } from './vehicle/plan';
import type { TramKind } from './vehicle/kinds';
import type { Lens } from './studio';

/** How thick the air is: 1 is just enough for the light to be seen, half of it hardly shows, and twice as much is mist. */
export const THICK = { air: 1 };
/** How far out from the side the light can be seen, how far ahead of the lamps, and how far past both ends of the vehicle, m. */
const REACH = 3.8, AHEAD = 13, PAST = 2;
/** How many places along a line of sight are looked at. */
const STEPS = lean ? 10 : 24;
/** Dots along a vehicle, and how many distances from the glass it is known for. */
const LONG = 1024, DEEP = 16;

/** The panes of a vehicle that stands with its nose at -long / 2, and the lamps behind them. */
export interface Panes { /** How open the right and the left side are along it, seen from further and further off. */ map: THREE.DataTexture; half: number; /** From how high to how high the glass is, and where the lamps hang. */ sill: number; head: number; ceiling: number; lamp: number }
export function panesOf(kind: TramKind): Panes | undefined {
  const { sections, half } = kind.plan, { parts } = kind.model(), long = sections.at(-1)!.to, data = new Uint8Array(LONG * DEEP * 2), rooms = parts.map((p) => p.room?.userData.room as Room | undefined);
  const all = rooms.filter((r) => r !== undefined); if (!all.length) return undefined;
  sections.forEach(({ centre }, i) => {
    const room = rooms[i]; if (!room) return;
    const { data: from, width } = room.map.image as unknown as { data: Uint8Array; width: number }, way = parts[i].turned ? -1 : 1;
    for (let a = 0; a < LONG; a++) {
      const z = (((a + 0.5) / LONG) * (long + 2 * PAST) - PAST - centre) * way, past = Math.max(room.from - z, z - room.to, 0), u = Math.min(width - 1, Math.max(0, Math.floor(((z - room.from) / (room.to - room.from)) * width)));
      for (let r = 0; r < DEEP; r++) {
        const off = (r / (DEEP - 1)) * REACH * 0.45, row = Math.min(FAR - 1, Math.round((off * (FAR - 1)) / (2 * room.wall))), at = ((ROWS + row) * width + u) * 4, to = (r * LONG + a) * 2, less = (1 + (past / Math.max(0.06, off)) ** 2) ** -2;
        for (const s of [0, 1]) data[to + s] = Math.max(data[to + s], from[at + (way > 0 ? s : 1 - s)] * less); // the other way round, right is left; and beyond its ends it fades
      }
    }
  });
  const map = new THREE.DataTexture(data, LONG, DEEP, THREE.RGFormat); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  const mean = (f: (r: Room) => number) => all.reduce((sum, r) => sum + f(r), 0) / all.length - RAIL;
  return { map, half, sill: mean((r) => r.pane[0]), head: mean((r) => r.pane[1]), ceiling: mean((r) => r.ceiling), lamp: all[0].lamp };
}

const NONE = new THREE.DataTexture(new Uint8Array(2), 1, 1, THREE.RGFormat); NONE.needsUpdate = true;
/** What the light is worked out from, the same for the air, the dust and what falls. */
const light = {
  paneMap: { value: NONE as THREE.Texture }, /** Half its length and width, and where the lamps hang. */ body: { value: new THREE.Vector4(1, 1, 2, 0.5) }, /** The glass, from and to, and how strong the light from the windows and that of the headlamps is. */ glow: { value: new THREE.Vector4(1, 2, 0, 0) },
  lensAt: { value: [new THREE.Vector3(), new THREE.Vector3()] }, turn: { value: new THREE.Vector2(0, 1) },
};
const LIGHT = /* glsl */`
  uniform sampler2D paneMap; uniform vec4 body, glow; uniform vec3 lensAt[2];
  // Out of the windows: two long lines of lamps under the ceiling, as far as they are seen from here through the glass.
  float fromPanes(vec3 p) {
    float x = abs(p.x), off = x - body.y; if (glow.z <= 0. || off < 0. || off > ${REACH.toFixed(1)}) return 0.;
    vec2 open = texture2D(paneMap, vec2(p.z / (2. * body.x + ${(2 * PAST).toFixed(1)}) + .5, (.5 + off * ${((DEEP - 1) / REACH).toFixed(4)}) / ${DEEP.toFixed(1)})).rg; float sum = 0.;
    for (float s = -1.; s < 2.; s += 2.) {
      float from = s * body.w, y = body.z + (p.y - body.z) * (body.y - from) / (x - from), soft = .05 + .15 * off;
      sum += smoothstep(glow.x - soft, glow.x + soft, y) * (1. - smoothstep(glow.y - soft, glow.y + soft, y)) / length(vec2(x - from, p.y - body.z));
    }
    float left = 1. - off * ${(1 / REACH).toFixed(4)};
    return glow.z * sum * (p.x > 0. ? open.r : open.g) * (.7 + .6 * exp(-off * 1.7)) * left * left;
  }
  // The headlamps: a narrow beam from each, dipped a little.
  float fromLamps(vec3 p) {
    if (glow.w <= 0.) return 0.; float sum = 0.;
    for (int i = 0; i < 2; i++) { vec3 v = p - lensAt[i]; float d = -v.z, wide = .1 + .15 * d; v.y += .05 * d; if (d > 0.) sum += exp(-dot(v.xy, v.xy) / (wide * wide)) / (1. + 22. * wide * wide) * smoothstep(0., .12, d); }
    float left = clamp(1. + (p.z + body.x) * ${(1 / AHEAD).toFixed(4)}, 0., 1.);
    return glow.w * sum * left * left * 3.5;
  }`;
const WARM = 'vec3(1., .87, .64)';

const AIR = {
  vertex: /* glsl */`
    attribute float box; uniform vec3 low[3], size[3]; varying vec3 vAt, vEye, vLow, vHigh; varying float vBox, vWithin;
    void main() {
      int i = int(box + .5); vec3 a = low[i], b = a + size[i]; vAt = a + position * size[i]; vLow = a; vHigh = b; vBox = box;
      vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; vWithin = all(greaterThan(vEye, a)) && all(lessThan(vEye, b)) ? 1. : 0.;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.); if (vWithin > .5) gl_Position.z = -.99 * gl_Position.w; // the eye is in it: from here to the far side of it
      if (size[i].x <= 0.) gl_Position = vec4(2., 2., 2., 1.);
    }`,
  fragment: /* glsl */`
    ${LIGHT} uniform sampler2D dustMap; uniform vec2 drift; uniform float thick; varying vec3 vAt, vEye, vLow, vHigh; varying float vBox, vWithin;
    void main() {
      if (gl_FrontFacing == (vWithin > .5)) discard;
      vec3 way = normalize(vAt - vEye), over = 1. / (way + vec3(equal(way, vec3(0.))) * 1e-5), a = (vLow - vEye) * over, b = (vHigh - vEye) * over, first = min(a, b), last = max(a, b);
      float from = max(max(first.x, first.y), max(first.z, 0.)), to = min(last.x, min(last.y, last.z)), all = to - from; if (all <= 0.) discard;
      // Each dot begins a little further on than the next, or the places looked at would show as sheets.
      float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), sum = 0.;
      // Closer together by the glass, or before the headlamps, where the light is strongest.
      bool ends = vBox > 1.5 ? way.z > 0. : (vEye.x + way.x * from) * way.x < 0.;
      for (int i = 0; i < ${STEPS}; i++) {
        float s = (float(i) + .5 + (grain - .5) * .6) * ${(1 / STEPS).toFixed(5)}; vec3 p = vEye + way * (ends ? to - all * s * s : from + all * s * s);
        float k = vBox > 1.5 ? fromLamps(p) : fromPanes(p);
        sum += k * s * mix(.6, 1.4, texture2D(dustMap, vec2(p.z * .05 + p.x * .031, p.y * .09 - p.x * .043) + drift).r);
      }
      float much = 1. - exp(-sum * all * thick * ${(0.56 / STEPS).toFixed(5)}); if (much < .0008) discard;
      gl_FragColor = vec4(${WARM} * much + (fract(grain * 7.31 + .37) - .5) * min(much * 200., 1.) / 255., 1.); // a grain finer than one step of the screen's, against bands
    }`,
};
const DUST = {
  vertex: /* glsl */`
    ${LIGHT} uniform float time, dots, thick; varying float vLit;
    void main() {
      vec3 p = position, a = fract(p * 7.); bool ahead = a.x < .2;
      if (ahead) p = vec3((p.x - .5) * 3., .15 + p.y * 1.3, -body.x - .3 - p.z * 7.);
      else p = vec3((a.y < .5 ? -1. : 1.) * (body.y + .1 + p.x * p.x * 2.4), .1 + p.y * 2.3, (p.z * 2. - 1.) * body.x);
      p += vec3(.16, .11, .24) * sin(time * vec3(.11, .083, .071) + a.yzx * 40.);
      vLit = min(ahead ? fromLamps(p) * 2. : fromPanes(p), 1.) * (.35 + .65 * a.z) * min(thick, 1.6);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      gl_PointSize = clamp(dots * projectionMatrix[1][1] * (.012 + .014 * a.y) / gl_Position.w, 1.6, 6.);
      if (vLit < .02) gl_Position = vec4(2., 2., 2., 1.);
    }`,
  fragment: /* glsl */`varying float vLit; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(${WARM} * vLit * .5 * max(1. - r * r, 0.), 1.); }`,
};
/** Laid over what is there as light is: it never gets lighter than white. */
const laid = { transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor } as const;
const SPECKS = 420;

export class NightAir {
  readonly group = new THREE.Group();
  private readonly uniforms = { ...light, thick: { value: 1 }, dustMap: weatherPicture, drift: { value: new THREE.Vector2() }, time: { value: 0 }, dots: { value: 1 }, low: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, size: { value: [0, 1, 2].map(() => new THREE.Vector3()) } };
  private readonly dust: THREE.Points;

  constructor(roll: () => number) {
    const one = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5), n = one.attributes.position.count, box = new THREE.BufferGeometry(), at = one.attributes.position.array, index = one.index!.array;
    box.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [...at]), 3)); box.setAttribute('box', new THREE.Float32BufferAttribute([0, 1, 2].flatMap((i) => Array<number>(n).fill(i)), 1)); box.setIndex([0, 1, 2].flatMap((i) => [...index].map((k) => k + i * n)));
    const air = new THREE.Mesh(box, new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: AIR.vertex, fragmentShader: AIR.fragment, side: THREE.DoubleSide, ...laid }));
    this.dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from({ length: SPECKS * 3 }, roll), 3)), new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: DUST.vertex, fragmentShader: DUST.fragment, ...laid }));
    for (const o of [air, this.dust]) { o.frustumCulled = false; o.renderOrder = 3; this.group.add(o); } // after the glass, as the air is before it
  }
  /** Whether there is any light to be seen, and dust in it. */
  get lit(): boolean { return this.group.visible; }

  /** Round a vehicle so long, turned so far on the spot. `windows` and `lamps` are how strong their light is, from 0 by day to 1 at night, and `dry` whether dust is in the air, and neither drops nor flakes. */
  fit(long: number, wide: number, panes: Panes | undefined, lenses: Lens[], turned: number, windows: number, lamps: number, dry: boolean): void {
    const { low, size, thick } = this.uniforms, half = panes?.half ?? wide / 2, out = panes ? windows : 0;
    this.group.visible = out > 0 || lamps > 0; this.dust.visible = dry; this.group.rotation.y = turned; thick.value = THICK.air;
    light.paneMap.value = panes?.map ?? NONE; light.body.value.set(long / 2, half, panes?.ceiling ?? 2, panes?.lamp ?? 0); light.glow.value.set(panes?.sill ?? 1, panes?.head ?? 2, out, lamps);
    lenses.forEach(({ at }, i) => light.lensAt.value[i].copy(at)); light.turn.value.set(Math.sin(turned), Math.cos(turned));
    [-half - REACH, half].forEach((x, i) => { low.value[i].set(x, 0, -long / 2 - PAST); size.value[i].set(out > 0 ? REACH : 0, panes?.ceiling ?? 0, long + 2 * PAST); });
    low.value[2].set(-2.8, 0, -long / 2 - AHEAD); size.value[2].set(lamps > 0 ? 5.6 : 0, 2.6, AHEAD + 0.9);
  }
  /** The dust so many seconds on, in a picture so many dots high. It never goes far, so it can go on for ever. */
  drift(time: number, dots: number): void { const { uniforms: u } = this; u.time.value = time; u.dots.value = dots; u.drift.value.set((time * 0.0021) % 1, (time * -0.0009) % 1); }
}

/** For drops and flakes: they are brighter where that light falls on them. Those whose `own` is 1 are seen nowhere else. */
export function caught<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, light);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${LIGHT}\nuniform vec2 turn; attribute float own; varying float vCaught, vOwn;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec3 fallAt = (modelMatrix * vec4(transformed, 1.)).xyz; fallAt.xz = vec2(fallAt.x * turn.y - fallAt.z * turn.x, fallAt.x * turn.x + fallAt.z * turn.y); vOwn = own; vCaught = min(1.4 * fromPanes(fallAt) + 2.5 * fromLamps(fallAt), 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCaught, vOwn;').replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, ${WARM.replace('.87, .64', '.93, .8')}, vCaught); diffuseColor.a = mix(diffuseColor.a * (1. - vOwn), .95, vCaught);`);
  };
  m.customProgramCacheKey = () => 'caught';
  return m;
}
