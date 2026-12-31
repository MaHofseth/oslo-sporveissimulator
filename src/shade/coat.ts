/**
 * The outside of vehicles: paint with a clear coat, brushed aluminium, glass, and what is rubber or iron. They mirror a sky and a town
 * worked out from the numbers in `air`, so there is no picture of the surroundings, and nothing is made anew when the time or the
 * weather changes. Used through `coated`; what each corner is made of is in `uv.x` (src/vehicle/finish.ts).
 *
 * It costs one look into the small picture of the weather (for glass that is the clouds it mirrors), and one more into that of the lamps after dark. The simple version has
 * neither: it keeps its colours as they are and mirrors only the sky and the ground.
 */
import type * as THREE from 'three';
import { CLOUDS, HEIGHT } from './air';
import { ACROSS, UNIT } from './pools';
import { SPAN } from './roofs';

const n = (v: number) => v.toFixed(6);

/** What a material covers: parts that say themselves what they are made of, such parts of a door leaf, glass, rubber all over, paint all over, or tram markings with texture coordinates. */
export const COATS = { parts: 1, leaf: 2, glass: 3, dull: 4, paint: 5, markings: 6 } as const;
/** Gives a standard material this look. The colours at a right angle stay as they were. */
export function coated<M extends THREE.Material>(m: M, as: keyof typeof COATS): M { m.defines = { ...m.defines, AIR_COAT: COATS[as], AIR_SMOOTH: '' }; return m; }
export const isGlass = (m: THREE.Material): boolean => m.defines?.AIR_COAT === COATS.glass;

/** In the vertex shader: the place in the frame of the section, whose height is over the rails, and the finish. */
export const COAT_VERTEX = /* glsl */`
  #ifdef AIR_COAT
    vCoat = vec4(position, 0.);
    #if AIR_COAT <= 2
      vCoat.w = uv.x;
    #endif
    #if AIR_COAT == 2
      if (normal.x < -.5) vCoat.w = 1.; // the inner side of a door sees no sky
    #elif AIR_COAT == 4
      vCoat.w = 1.;
      #ifdef USE_INSTANCING
        vCoat.y = .62; // a wheel turns: as dusty all round
      #endif
    #endif
  #endif`;

/** Before the light: colour, gloss and the small waves in the sheets. Then what they mirror. */
export const COAT = /* glsl */`
  #ifdef AIR_COAT
    varying vec4 vCoat;
    float coatOn = 0., coatMetal = 0., coatLine = 0., coatDull = 0., coatDark = 0.;
    // The light of the plain sky that trams mirrored before, which is part of their colours. The van had none.
    vec3 coatFill(vec3 normal) {
      #if AIR_COAT == 5 || AIR_COAT == 4
        return vec3(0.);
      #else
        return vec3(.89, 1., 1.11) * ((.226 + .163 * dot(normal, viewMatrix[1].xyz)) * (1. - .8 * airNight));
      #endif
    }
    void airCoat(inout vec3 color, inout float rough, inout vec3 normal) {
      if (vFogDepth < airInside) return;
      coatOn = 1.;
      if (airFull < .5) return;
      vec3 up = viewMatrix[1].xyz, p = vCoat.xyz; float rise = dot(normal, up);
      #if AIR_COAT == 3
        // Flat, but for the water that runs down it. A little green, as glass is.
        float run = p.z * 9. + p.x * 7. + 1.2 * sin(p.y * 3.);
        normal = normalize(normal + (sin(run) * cross(up, normal) + sin(run * 1.7 + p.y * 5.) * up) * (.0022 * airWetness));
        color = color * .7 + vec3(.004, .0085, .006); rough = .09;
      #else
        float dull = step(.5, vCoat.w) * step(vCoat.w, 1.5), metal = step(1.5, vCoat.w);
        // Sheets are a little uneven over a metre or so, more along them than up; brushed metal has fine lines instead.
        vec4 g = texture2D(airMap, metal > .5 ? vec2((p.z + p.x) * .05, (p.y + p.x * .3) * 9.7) : vec2((p.z + p.x * .6) * .17, p.y * .07 + p.x * .05)) - .5;
        float wet = airWetness * (1. - .55 * dull), y = max(p.y, 0.), salt = step(1.5, max(airRoofAt.w, airSnowAt));
        // Dirt from the road: thick at the skirt, gone at the windows, in runs that go down. In winter it is salt.
        float low = 1. - smoothstep(.1, 1.1, y), dirt = low * low * (.7 + .9 * g.r * (1. - metal)) * mix(.2, .34, dull) + dull * (.03 + .06 * low);
        color = mix(color, mix(vec3(.19, .175, .155), vec3(.34, .35, .36), salt) * (1. - .45 * wet), dirt * (1. - .35 * wet));
        // From below little light gets in, and none between the leaves of a door.
        color *= 1. - .35 * smoothstep(.1, .9, -rise);
        #if AIR_COAT == 2
          color *= 1. - .4 * exp(-45. * min(abs(p.z), .8 - min(abs(p.z), .8)));
        #endif
        rough = mix(mix(.4 + .1 * g.g, .5 + .1 * g.r, metal), .94, dull);
        rough = clamp(rough + .5 * dirt + .22 * smoothstep(.75, .97, rise), .08, 1.);
        color *= 1. - wet * mix(.1, .3, dull); rough = mix(rough, .24 + .1 * dirt, .85 * wet);
        normal = normalize(normal + (g.b * cross(up, normal) + g.a * up) * ((1. - metal) * (1. - dull) * (.016 + .02 * wet)));
        coatMetal = metal * (1. - dirt); coatLine = g.b; coatDull = dull;
        coatDark = (1. - metal) * (1. - smoothstep(.015, .09, dot(color, vec3(.3, .6, .1))));
      #endif
    }
    // What is seen along a reflected ray: the ground, a dark line of houses and trees whose height changes with the direction, and the sky over it.
    vec3 airTown(vec3 d, float rough) {
      float soft = .035 + .55 * rough; vec3 ground = AIR_BELOW, far = airHaze * .52, c = mix(airSky(d), airHaze, .3 * step(.5, airFull)); // thin clouds: things that face up shine
      ground *= ground; far = far * far + vec3(.05, .032, .015) * (airNight * airFull); c *= c * (airFull < .5 ? vec3(1.) : 1.9 - 1.2 * c); // from here on light, and a sky has more of it than a screen can show
      if (airFull > .5) {
        // In a street the houses stand higher. Close by the wheels the ground lies in the shade of the vehicle itself.
        float top = .08 + .42 * airNook.r + .035 * sin(d.x * 9. + d.z * 4.) + .02 * sin(d.x * 17. - d.z * 23.);
        c = mix(far, c, smoothstep(top - soft, top + soft, d.y));
        ground *= mix(.12, 1., smoothstep(0., 2.6, max(vCoat.y, 0.) * length(d.xz) / max(-d.y, .02)));
      }
      c = mix(ground, c, smoothstep(-soft, soft * .5, d.y));
      return mix(c, vec3(1., .955, .87) * (airTubes * (.03 + .16 * smoothstep(.2, .9, d.y))), airBelow) * (coatOn * airSheen);
    }
    // Lamps of the street, drawn out as on wet asphalt.
    vec3 airStreet(vec3 d, float rough) {
      if (airPoolAt.w <= 0. || rough > .6 || d.y < .02) return vec3(0.);
      vec2 away = d.xz / max(length(d.xz), .001); float lift = 5.6 / d.y; if (lift > 60.) return vec3(0.);
      vec4 p = texture2D(airPools, (vAir.xz + d.xz * lift) * ${n(1 / ACROSS)} + airPoolAt.xy); if (p.r < .05) return vec3(0.);
      vec2 off = p.ba * (${n(UNIT)} / p.r); float across = dot(off, vec2(-away.y, away.x)), along = dot(off, away) * d.y;
      return AIR_WARM * (.55 * coatOn * airPoolAt.w * min(p.r, 1.) * exp(-across * across * 1.6 - along * along * 1.6) * (1. - lift / 60.) * (.95 - 1.2 * rough));
    }
    #if AIR_COAT == 3
      // What a pane mirrors, as sharp as it is: clouds, and a row of houses along the other side of the street. Those stand still on the map, so
      // they glide past when the vehicle drives. Where houses hide little of the sky they are low and far off, without windows.
      vec3 coatTown(vec3 d, vec3 normal) {
        vec3 n = (vec4(normal, 0.) * viewMatrix).xyz; float near = smoothstep(.04, .28, airNook.r), to = mix(60., 13., near) / max(dot(d.xz, n.xz) / max(length(n.xz), .1), .02);
        vec2 at = (vAir.xz + d.xz * to) + airRoofAt.xy * ${n(SPAN)}, cell = mod(floor(at / 16.), ${n(SPAN / 16)}), wide = fwidth(at);
        float y = vCoat.y + d.y * to, line = max(fwidth(y), .05), plain = smoothstep(2., 10., max(wide.x, wide.y));
        float own = mix(rand(cell), .5, plain), tone = mix(rand(cell.yx + 7.), .5, plain), top = mix(4. + 11. * own, 10. + 9. * own, near);
        vec3 c = airSky(d), wall = airHaze * .56, ground = AIR_BELOW; wall *= wall; ground *= ground;
        float cloud = texture2D(airMap, d.xz / (max(d.y, 0.) + .05) * ${n(HEIGHT / CLOUDS)} + airCloudAt).r;
        c = mix(c, airHaze * 1.12, smoothstep(airClear, airClear + airSoft, cloud) * smoothstep(.03, .4, d.y) * airClouds); c *= c * (1.9 - 1.2 * c);
        wall = wall * (.55 + .95 * tone) * mix(vec3(.95, 1., 1.05), vec3(1.25, .95, .7), own) + vec3(.03, .019, .009) * airNight;
        vec2 w = vec2(abs(n.x) > abs(n.z) ? at.y : at.x, y) * vec2(.37, .3), off = abs(fract(w) - .5), thin = fwidth(w);
        float pane = (1. - smoothstep(.2, .25, off.x)) * (1. - smoothstep(.27, .32, off.y)) * near * (1. - smoothstep(.2, .6, max(thin.x, thin.y)));
        wall = mix(wall, mix(wall * .45, vec3(.5, .31, .12), airNight * step(.62, rand(floor(w) + cell))), pane);
        wall = mix(airHaze * airHaze, wall, exp(-to * .004));
        ground *= mix(.12, 1., smoothstep(0., 2.6, max(vCoat.y, 0.) * length(d.xz) / max(-d.y, .02)));
        c = mix(ground, mix(wall, c, smoothstep(top - line, top + line, y)), smoothstep(-line, line, y));
        return mix(c, vec3(1., .955, .87) * (airTubes * (.03 + .16 * smoothstep(.2, .9, d.y))), airBelow) * vec3(.92, 1., .96) * airSheen;
      }
    #endif
    vec3 coatWay(vec3 eye, vec3 normal) { return (vec4(reflect(-eye, normal), 0.) * viewMatrix).xyz; }
    // For paint, before three.js has weighed it by the angle.
    vec3 coatMirror(vec3 eye, vec3 normal, float rough) {
      if (coatOn < .5 || rough > .9) return vec3(0.);
      vec3 d = coatWay(eye, normal);
      // Softer than glass and far less of a mirror, and least of all on black, where it would show the most.
      float slant = 1. - max(dot(normal, eye), 0.);
      return (airTown(d, rough) + airStreet(d, rough)) * (min(1., 5. * (.9 - rough)) * (airFull < .5 ? 1. : (.5 + 1.3 * slant * (1. - slant)) * (1. - .5 * coatDark)));
    }
    // Aluminium: far more of the light, drawn out along the car. \`sun\` is the sunlight that gets here.
    vec3 coatBrushed(vec3 eye, vec3 normal, vec3 tint, vec3 sun) {
      vec3 d = coatWay(eye, normal), to = (viewMatrix * vec4(airSun, 0.)).xyz, h = normalize(to + eye), up = normalize(viewMatrix[1].xyz - normal * dot(normal, viewMatrix[1].xyz) + 1e-4);
      d.y += coatLine * .1; float hn = max(dot(h, normal), .05), hu = dot(h, up) / hn, ha = dot(h, cross(up, normal)) / hn;
      vec3 c = airTown(d, .3);
      return tint * (mix(vec3(dot(c, vec3(.333))), c, .55) * .4 + sun * exp(-hu * hu * 9. - ha * ha * 1.2) * (.2 + .09 * coatLine));
    }
  #endif`;

/** After three.js has added up the light. Glass is seen through, but what it mirrors is not: that is as bright however clear the pane is. */
export const COAT_END = /* glsl */`
#if defined( AIR_COAT ) && defined( AIR_LIT )
  #if AIR_COAT == 3
    if (coatOn > .5) {
      vec3 way = coatWay(geometryViewDir, geometryNormal); float edge = 1. - max(dot(geometryNormal, geometryViewDir), 0.), much = edge * edge;
      much = .04 + .96 * much * much * edge; much = 2.6 * much / (1. + 1.6 * much); // more than one face throws light back, so it grows fast
      float held = diffuseColor.a, solid = held + (1. - held) * much;
      reflectedLight.directDiffuse *= held / solid; reflectedLight.indirectDiffuse *= held / solid;
      reflectedLight.directSpecular /= solid; reflectedLight.indirectSpecular = ((airFull < .5 ? airTown(way, .03) : coatTown(way, geometryNormal)) + airStreet(way, .05)) * (much / solid);
      diffuseColor.a = solid;
    }
  #elif AIR_COAT != 5
    reflectedLight.directSpecular *= (1. - coatDull) * (1. - .7 * coatDark); reflectedLight.indirectSpecular *= 1. - coatDull; // rubber has no sheen at all, and black lacquer little of the sun's
  #endif
  #if AIR_COAT <= 2
    if (coatMetal > 0.) {
      vec3 sun = min(reflectedLight.directDiffuse * PI / max(material.diffuseContribution, vec3(.02)), vec3(6.));
      reflectedLight.indirectSpecular += coatMetal * coatBrushed(geometryViewDir, geometryNormal, mix(vec3(.95, .97, 1.), diffuseColor.rgb, .5), sun);
      reflectedLight.directDiffuse *= 1. - .2 * coatMetal; reflectedLight.indirectDiffuse *= 1. - .2 * coatMetal;
    }
  #endif
#endif`;
