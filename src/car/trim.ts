/** Everything on the van's bodywork, and its wheels: glass, lamps, shut lines, handles, roof bars. Only shapes, for `model.ts`. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Shapes } from '../world/traffic/models';
import { AXLES, DOOR, Faces, FRONT, fromEnd, fromSide, HOLES, LAMP, mirrored, onEnd, onSide, panel, path, raised, rounded, shell, side, sides, sideways, spot, strip, surround, top, WELL, wells, WHEEL, windscreen, type Outline, type Spot } from './body';
import { BLACK } from './livery';

export const PLASTIC = '#17191b';
const GAP = '#010101', EDGE = '#80868c', RED = '#450607', SATIN = '#2b2e32';
/** Adds a shape for the right side, and the same for the left. */
const both = (s: Shapes, g: THREE.BufferGeometry, color: string, smooth = true): Shapes => s.add(mirrored(g), color, [0, 0, 0], smooth).add(g, color, [0, 0, 0], smooth);
/** Turns a shape made round the origin, lying along z with its outside to +x, to lie on the body. */
const put = (g: THREE.BufferGeometry, { p, n }: Spot, out: number): THREE.BufferGeometry => {
  const along = new THREE.Vector3(0, 0, 1).addScaledVector(n, -n.z).normalize();
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(n, along.clone().cross(n), along).setPosition(p.clone().addScaledVector(n, out)));
};
/** A gap between two panels: the paint rolls in on both sides of a black line. */
function gap(s: Shapes, line: Spot[], wide = 0.006): void {
  both(s, strip(line, [[-0.012, 0.0008, 0], [-wide / 2, 0.0012, 0.9]]), BLACK); both(s, strip(line, [[wide / 2, 0.0012, -0.9], [0.012, 0.0008, 0]]), BLACK);
  both(s, strip(line, [[-wide / 2, 0.0085], [wide / 2, 0.0085]]), GAP);
}
const nose = (points: readonly (readonly [number, number])[], step = 0.07) => path(points, spot, step);

// Glass, seen from the side.
const SLIDER = sideways([[-0.055, 1.243, 0.03], [1.04, 1.243, 0.03], [1.055, 1.77, 0.04], [-0.02, 1.773, 0.04]]);
const QUARTER = sideways([[1.1, 1.243, 0.03], [2.255, 1.243, 0.07], [2.085, 1.712, 0.2], [1.5, 1.762, 0.3], [1.112, 1.77, 0.04]]);
const at = (z: number, y: number): [number, number] => [fromSide(z, y), y];
const BEHIND: Outline = rounded([[-0.7, 1.215, 0.07], [0.7, 1.215, 0.07], [0.6, 1.73, 0.09], [-0.6, 1.73, 0.09]]).map(([x, y]) => [fromEnd(x, y, true), y]);
/** The tail lamp goes from the side round the corner, in even rows, so that its edge follows the corner. `less` keeps it inside another. */
const TAIL = [fromSide(2.335, 1), fromEnd(0.79, 1, true)] as const;
function tail(low: number, high: number, r: number, out: number, less = 0): THREE.BufferGeometry {
  const f = new Faces(), n = 12, m = 6, rows = Array.from({ length: m + 1 }, (_, k) => {
    const t = (1 - Math.cos((Math.PI * k) / m)) / 2, y = low + (high - low) * t, d = Math.max(0, r - Math.min(y - low, high - y)), round = r - Math.sqrt(Math.max(0, r * r - d * d));
    return Array.from({ length: n + 1 }, (_, i) => { const s0 = TAIL[0] + less + round, s1 = TAIL[1] - less - round; return raised(spot(s0 + ((s1 - s0) * i) / n, y), out); });
  });
  // The sides of it, down to the paint.
  const edge = [...rows[0], ...rows.slice(1).map((q) => q[n]), ...rows[m].slice(0, n).reverse(), ...rows.slice(0, m).reverse().map((q) => q[0])], mid = rows[m / 2][n / 2].p;
  const wall = edge.map(({ p, n }) => ({ p, n: p.clone().sub(mid).addScaledVector(n, -n.dot(p.clone().sub(mid))).normalize() }));
  return f.rows(rows).rows([wall, wall.map(({ p, n }, i) => ({ p: p.clone().addScaledVector(edge[i].n, -out), n }))]).done();
}

/** The case of a door mirror: a rounded shell, flat towards the driver and drawn in to the front. */
export function mirrorCase(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 16, 12), p = g.getAttribute('position'), sq = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, sq(x, 0.5) * 0.114, sq(y, 0.5) * 0.132, z < 0 ? z * 0.115 : sq(z, 0.35) * 0.026); }
  g.computeVertexNormals();
  return g.rotateY(-0.22).translate(1.15, 1.215, -1.29);
}

/** All that is painted or glossy. */
export function paintwork(): THREE.BufferGeometry {
  const s = new Shapes();
  both(s, shell(), BLACK);
  for (const h of Object.values(HOLES)) both(s, surround(h), BLACK);
  // The edge of each wheel opening is folded in, and those of the lamps and grilles go deeper.
  for (const h of [HOLES.front, HOLES.rear]) both(s, sides(h.outline, h.middle, 0.035, true), BLACK);
  both(s, sides(DOOR, HOLES.door.middle, 0.02), GAP); both(s, sides(LAMP, HOLES.lamp.middle, 0.07), '#0b0c0d');

  // Doors: front, sliding and rear, and the line under them all.
  gap(s, path([[-1.42, 1.13], [-1.335, 1.04], [-1.295, 0.94], [-1.285, 0.66], [-1.262, 0.57], [-1.215, 0.45], [-1.17, 0.36]]));
  gap(s, path([[-0.15, 1.8], [-0.175, 1.3], [-0.185, 1.2], [-0.185, 0.77], [-0.2, 0.735], [-0.275, 0.715], [-0.292, 0.68], [-0.292, 0.36]]));
  gap(s, path([[1.085, 1.8], [1.072, 1.2], [1.07, 0.36]]));
  gap(s, path([[-1.17, 0.36], [1.07, 0.36]]), 0.007); gap(s, path([[-1.52, 1.165], [-0.42, 1.8], [2.05, 1.8]]));
  gap(s, path([[2.335, 1.18], [2.325, 1.5], [2.3, 1.74], [2.24, 1.8]])); gap(s, path([[1.92, 0.572], [2.33, 0.572]]));
  gap(s, nose([[2.02, 0.572], [3, 0.572]], 0.08)); gap(s, nose([[2.35, 0.8], [2.35, 0.6]])); gap(s, nose([[2.62, 1.18], [2.6, 1.5], [2.55, 1.79], [2.7, 1.81], [3, 1.815]]));
  both(s, strip(path([[1.09, 1.052], [2.29, 1.052]]), [[-0.012, 0.004], [0.012, 0.004]]), GAP); // the rail of the sliding door
  both(s, strip(path([[1.09, 1.052], [2.29, 1.052]]), [[-0.018, 0.001], [-0.013, 0.006], [-0.011, 0.002]]), BLACK);
  // The bonnet, and the bumper up to the lamps.
  gap(s, nose([[0, 0.905], [0.4, 0.903], [0.7, 0.908], [0.86, 0.93], [0.95, 1.0], [0.985, 1.08], [0.97, 1.15]])); gap(s, nose([[0.985, 0.74], [1.01, 0.7], [1.03, 0.665]]));

  both(s, strip(path([[-0.955, 1.176], [-0.93, 1.468]]), [[-0.017, 0.0005], [-0.014, 0.004], [0.014, 0.004], [0.017, 0.0005]]), BLACK); // between the small triangle of glass and the window

  // A thin light edge under the glass, all the way, and round the last window.
  both(s, strip(path([[-1.5, 1.15], [-0.2, 1.209], [0, 1.231], [1.09, 1.231], [2.2, 1.231]]), [[-0.004, 0.003], [-0.002, 0.007], [0.002, 0.007], [0.004, 0.003]]), EDGE);
  both(s, strip(QUARTER.map((q) => spot(...q)), [[-0.004, 0.003], [0, 0.006], [0.003, 0.003]], true), '#3d4146');
  for (const [z, y] of [[-0.42, 1.1], [0.045, 1.1]]) { // handles: a grip across a shallow bowl
    both(s, panel(rounded([[z - 0.075, y - 0.032, 0.03], [z + 0.07, y - 0.032, 0.03], [z + 0.07, y + 0.026, 0.026], [z - 0.075, y + 0.026, 0.026]], 0.03).map(([u, v]) => at(u, v)), at(z, y), 0.002, false, 2), '#050506');
    both(s, put(new THREE.CapsuleGeometry(0.0175, 0.165, 2, 8).rotateX(Math.PI / 2).scale(0.8, 1, 1), onSide(z, y + 0.006), 0.021), BLACK);
  }
  both(s, put(new THREE.CapsuleGeometry(0.014, 0.022, 2, 8).rotateX(Math.PI / 2).scale(0.5, 1, 1), onSide(-1.4, 0.8), 0.001), '#c9c6bd');
  // Door mirrors.
  both(s, mirrorCase(), BLACK); both(s, new RoundedBoxGeometry(0.2, 0.045, 0.1, 1, 0.015).rotateZ(0.2).translate(0.985, 1.115, -1.32), PLASTIC);
  both(s, new RoundedBoxGeometry(0.1, 0.012, 0.02, 1, 0.005).rotateY(-0.45).translate(1.2, 1.222, -1.392), '#a5560f');

  // Lamps at the back: red, with a clear band low down.
  both(s, tail(0.812, 0.84, 0.01, 0.013), RED); both(s, tail(0.874, 1.172, 0.03, 0.013), RED);
  both(s, strip(nose([[2.3, 0.47], [2.62, 0.47]]), [[-0.014, 0.003], [-0.011, 0.007], [0.011, 0.007], [0.014, 0.003]]), RED); // reflectors in the bumper
  s.box(0.56, 0.14, 0.02, '#08090a', [0, 0.9, 2.545]).add(new RoundedBoxGeometry(0.66, 0.035, 0.035, 1, 0.01), BLACK, [0, 0.985, 2.548]); // plate, and the grip over it
  return s.build();
}

/** Dark glass that lies flush over the bodywork: the sliding door, the long window behind it and the one at the back. */
export function darkGlass(): THREE.BufferGeometry {
  const s = new Shapes();
  both(s, panel(SLIDER, at(0.5, 1.5), 0.003), '#ffffff'); both(s, panel(QUARTER, at(1.65, 1.48), 0.003, false, 4), '#ffffff');
  return s.add(panel(BEHIND, [3, 1.47], 0.003, false, 5), '#ffffff', [0, 0, 0], true).build();
}
/** The glass one can look in through. */
export const clearGlass = (): THREE.BufferGeometry => { const s = new Shapes(); both(s, windscreen(), '#ffffff'); return both(s, panel(DOOR, HOLES.door.middle, -0.002), '#ffffff').build(); };
export const covers = (): THREE.BufferGeometry => both(new Shapes(), panel(LAMP, HOLES.lamp.middle, 0.001), '#ffffff').build();

const EYES: readonly (readonly [s: number, y: number, r: number])[] = [[0.475, 0.745, 0.043], [0.665, 0.757, 0.047]];
/** The strips of the daytime lamps and what shines in them. */
export function dayLamps(): THREE.BufferGeometry {
  const s = new Shapes(), rod = [[-0.0045, -0.018], [-0.003, -0.012], [0.003, -0.012], [0.0045, -0.018]] as const;
  both(s, strip(nose([[0.365, 0.722], [0.362, 0.776], [0.5, 0.803], [0.64, 0.83], [0.8, 0.852], [0.945, 0.864]], 0.03), rod), '#ffffff');
  for (const [u, y, r] of EYES) both(s, put(new THREE.CircleGeometry(r * 0.34, 16).rotateY(Math.PI / 2), spot(u, y), -0.036), '#c4d2de');
  return s.build();
}

const reach = (z: number, x: number) => { const { p } = onSide(z, 1.84); return p.y + (top(z) - p.y) * (1 - (Math.abs(x) / p.x) ** 2.2); };
/** Where the bars on the roof are, and how high the middle of their amber lights is. */
export const BARS = [0.14, 2.02] as const, LIT = top(BARS[0]) + 0.052;
/** The amber lights of one half: five small ones at that end of each bar. */
export function beacons(x: 1 | -1): THREE.BufferGeometry {
  const s = new Shapes();
  for (const z of BARS) for (let i = 0; i < 5; i++) s.add(new THREE.BoxGeometry(0.043, 0.034, 0.124), '#ffffff', [x * (0.41 + i * 0.048), LIT, z]);
  return s.build();
}

/** Rubber, plastic and all else that does not shine: wells and floor, grilles, wipers, roof bars, tow bar. */
export function dullParts(): THREE.BufferGeometry {
  const s = new Shapes(), face = side(AXLES[0], 0.6) - WELL - 0.01;
  both(s, wells(), '#050606');
  s.box(1.72, 0.02, 2.24, '#0a0b0c', [0, 0.25, -0.06]).box(face * 2, 0.02, 4.8, '#0a0b0c', [0, 0.245, 0]).box(1.6, 0.02, 0.3, '#0a0b0c', [0, 0.25, 2.2]).box(1.4, 0.02, 0.2, '#0a0b0c', [0, 0.25, -2.24]);
  // Lamps: a dark bowl with two lenses standing in it. Each has a ring round it and a clear face.
  both(s, panel(LAMP, HOLES.lamp.middle, -0.068), '#1a1c1f');
  for (const [u, y, r] of EYES) {
    both(s, put(new THREE.CylinderGeometry(r, r * 0.9, 0.055, 16, 1, true).rotateZ(-Math.PI / 2), spot(u, y), -0.04), '#7b838a'); both(s, put(new THREE.TorusGeometry(r, 0.0028, 4, 20).rotateY(Math.PI / 2), spot(u, y), -0.013), '#8d949a');
    both(s, put(new THREE.SphereGeometry(r * 0.94, 14, 4, 0, 2 * Math.PI, 0, 1.1).rotateZ(-Math.PI / 2).scale(0.55, 1, 1), spot(u, y), -0.062), '#30383f');
    both(s, put(new THREE.BoxGeometry(0.004, 0.009, r * 3.1), spot(u, y), -0.064), '#6f777e');
  }
  // Grilles: a dark hole with plain bars across it.
  for (const h of [HOLES.grille, HOLES.intake]) both(s, sides(h.outline, h.middle, 0.05, true), '#0a0b0c'), both(s, panel(h.outline, h.middle, -0.05, true, 3), '#040505');
  for (const y of [0.688, 0.7275, 0.767]) both(s, strip(nose([[0, y], [0.27 + (y - 0.688) * 0.25, y]]), [[-0.011, -0.04], [-0.01, -0.012], [-0.004, -0.004], [0.004, -0.004], [0.01, -0.012], [0.011, -0.04]]), SATIN);
  for (const y of [0.333, 0.38]) both(s, strip(nose([[0, y], [0.415, y]]), [[-0.007, -0.04], [-0.005, -0.012], [0.005, -0.012], [0.007, -0.04]]), '#1b1d20');
  both(s, strip(nose([[0.95, 0.243], [0, 0.243]]), [[-0.02, 0.004], [0, 0.01], [0.02, 0.004]]), PLASTIC);
  // Wipers, resting along the foot of the windscreen and on the rear window.
  for (const [from, to] of [[-0.72, 0], [0.02, 0.68]]) s.add(strip(path([[from, 1.215], [to, 1.225]], (x, y) => onEnd(x, y)), [[-0.007, 0.004], [-0.004, 0.02], [0.004, 0.02], [0.007, 0.004]]), '#08090a', [0, 0, 0], true);
  s.add(strip(path([[0, 1.2], [0.05, 1.235], [0.42, 1.28]], (x, y) => onEnd(x, y, true)), [[-0.012, 0.004], [-0.006, 0.03], [0.006, 0.03], [0.012, 0.004]]), '#08090a', [0, 0, 0], true);
  // Black bars on feet across the roof, with a thin edge under the lights.
  for (const z of BARS) {
    s.add(new RoundedBoxGeometry(1.34, 0.036, 0.116, 1, 0.01), PLASTIC, [0, LIT, z]).box(1.3, 0.012, 0.09, '#0b0c0d', [0, LIT - 0.022, z]);
    for (const x of [-0.56, 0.56]) { const y = reach(z, x); const g = new THREE.BoxGeometry(0.09, LIT - y, 0.11); s.add(g, PLASTIC, [x, (LIT + y) / 2 - 0.008, z]); }
  }
  s.box(0.085, 0.1, 0.075, PLASTIC, [-0.2, LIT + 0.045, BARS[1]]).add(new RoundedBoxGeometry(0.1, 0.085, 0.045, 1, 0.008), PLASTIC, [-0.42, LIT + 0.03, BARS[1] + 0.15]).box(0.085, 0.066, 0.004, '#aeb4b8', [-0.42, LIT + 0.03, BARS[1] + 0.174]).box(0.025, 0.05, 0.1, PLASTIC, [-0.42, LIT - 0.01, BARS[1] + 0.1]);
  s.add(new THREE.CylinderGeometry(0.0025, 0.004, 0.24, 6).rotateX(0.15), '#0b0c0d', [0.24, top(2.15) + 0.11, 2.16]).add(new THREE.CylinderGeometry(0.018, 0.024, 0.02, 12), '#0b0c0d', [0.24, top(2.15) + 0.005, 2.145]);
  // Tow bar.
  const hook = new THREE.CatmullRomCurve3([[0.31, 2.44], [0.305, 2.6], [0.315, 2.68], [0.36, 2.715], [0.415, 2.715]].map(([y, z]) => new THREE.Vector3(0, y, z)));
  s.add(new THREE.TubeGeometry(hook, 9, 0.017, 7), '#0c0d0e', [0, 0, 0], true).add(new THREE.SphereGeometry(0.026, 10, 7), '#101112', [0, 0.435, 2.715], true);
  s.box(0.53, 0.115, 0.01, '#0b0c0d', [0, 0.53, FRONT - 0.014]);
  return s.build();
}
/** What is seen in the front through the glass, from outside: another one than the driver sees. */
export function seats(wall = true): THREE.BufferGeometry {
  const s = new Shapes(), CLOTH = '#1c1f23';
  s.add(new RoundedBoxGeometry(1.62, 0.22, 0.6, 1, 0.05).rotateX(0.05), '#1a1c1f', [0, 1.03, -1.3], true).box(1.72, 0.03, 1.9, '#0c0d0e', [0, 0.4, -0.6]);
  if (wall) s.box(1.5, 1.42, 0.03, '#0b0c0d', [0, 0.98, 0.34]); // to the load behind
  for (const x of [-0.41, 0.41]) s.add(new RoundedBoxGeometry(0.5, 0.16, 0.52, 1, 0.04), CLOTH, [x, 0.72, -0.3], true).add(new RoundedBoxGeometry(0.48, 0.7, 0.15, 1, 0.045).rotateX(0.2), CLOTH, [x, 1.08, 0.04], true).add(new RoundedBoxGeometry(0.27, 0.2, 0.11, 1, 0.04).rotateX(0.15), CLOTH, [x, 1.53, 0.12], true);
  s.add(new THREE.TorusGeometry(0.185, 0.015, 5, 20).rotateX(-0.42), '#101113', [-0.41, 1.05, -0.95], true).box(0.3, 0.03, 0.02, '#101113', [-0.41, 1.05, -0.95]).add(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 10).rotateX(1.15), '#101113', [-0.41, 0.99, -1.08]);
  return s.build();
}

const RIM = 0.236, WIDE = 0.22, SPOKES = 20;
/** Round the axle, which lies along x: a profile of places from the middle and along it. */
const turned = (points: [r: number, x: number][], n = 40) => new THREE.LatheGeometry(points.map(([r, x]) => new THREE.Vector2(r, x)), n).rotateZ(-Math.PI / 2);
/** The tyre: a round side wall, a shoulder and grooves in the tread. Outside is +x. */
export function tyre(): THREE.BufferGeometry {
  const w = WIDE / 2, half: [number, number][] = [[RIM - 0.004, w - 0.02], [RIM + 0.004, w - 0.007], [RIM + 0.032, w + 0.001], [WHEEL - 0.016, w - 0.01], [WHEEL - 0.003, w - 0.028], [WHEEL, w - 0.052], [WHEEL, 0.035], [WHEEL - 0.007, 0.032], [WHEEL - 0.007, 0.022], [WHEEL, 0.019]];
  const inner: [number, number][] = [[WHEEL, -w + 0.05], [WHEEL - 0.014, -w + 0.012], [RIM + 0.03, -w], [RIM - 0.004, -w + 0.02]];
  return new Shapes().add(turned([...half, ...inner].reverse(), 36), '#141517', [0, 0, 0], true).build();
}
/** The alloy: a lip, twenty thin spokes that curve in to a hub with five bolts, and a brake disc behind them. */
export function alloy(): THREE.BufferGeometry {
  const s = new Shapes(), w = WIDE / 2, SILVER = '#8f9599', f = new THREE.Vector3();
  s.add(turned([[RIM - 0.004, -w + 0.02], [RIM - 0.02, -w + 0.03], [RIM - 0.013, w - 0.03]].reverse() as [number, number][], 24), '#3a3d40', [0, 0, 0], true); // the barrel
  s.add(turned([[RIM - 0.013, w - 0.03], [RIM - 0.009, w - 0.008], [RIM + 0.001, w - 0.005], [RIM + 0.003, w - 0.014]].reverse() as [number, number][], 36), SILVER, [0, 0, 0], true);
  // Along a spoke: how far from the middle, how far out, and half its width at the face.
  const along: [number, number, number][] = [[0.05, w - 0.032, 0.0072], [0.12, w - 0.027, 0.0072], [0.18, w - 0.019, 0.0084], [RIM - 0.01, w - 0.013, 0.0105]];
  const spoke: number[] = [], quad = (...q: THREE.Vector3[]) => { for (const k of [0, 2, 1, 0, 3, 2]) spoke.push(q[k].x, q[k].y, q[k].z); };
  for (let i = 0; i < SPOKES; i++) {
    const t = (i * 2 * Math.PI) / SPOKES, up = new THREE.Vector3(0, Math.cos(t), Math.sin(t)), over = new THREE.Vector3(0, -Math.sin(t), Math.cos(t));
    const cut = along.map(([r, x, h]) => [[-h * 1.35, x - 0.022], [-h, x], [h, x], [h * 1.35, x - 0.022]].map(([o, q]) => f.set(q, 0, 0).addScaledVector(up, r).addScaledVector(over, o).clone()));
    for (let k = 1; k < cut.length; k++) for (let j = 1; j < 4; j++) quad(cut[k - 1][j - 1], cut[k - 1][j], cut[k][j], cut[k][j - 1]);
  }
  s.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(spoke, 3)), SILVER);
  s.add(turned([[0.074, w - 0.05], [0.072, w - 0.033], [0.062, w - 0.027], [0.034, w - 0.027], [0.027, w - 0.018], [0.0001, w - 0.017]], 20), '#878d91', [0, 0, 0], true).add(new THREE.CircleGeometry(0.0225, 14).rotateY(Math.PI / 2), '#17191b', [w - 0.0155, 0, 0]);
  for (let i = 0; i < 5; i++) { const t = (i * 2 * Math.PI) / 5; s.add(new THREE.CircleGeometry(0.0085, 8).rotateY(Math.PI / 2), '#1a1c1e', [w - 0.0255, Math.cos(t) * 0.049, Math.sin(t) * 0.049]); }
  s.add(turned([[0.15, w - 0.08], [0.149, w - 0.068], [0.075, w - 0.068]], 24), '#6c7073', [0, 0, 0], true).add(new THREE.CircleGeometry(RIM - 0.02, 20).rotateY(Math.PI / 2), '#050606', [w - 0.1, 0, 0]);
  return s.build();
}
/** What shines red in the tail lamps, a tall frame of light inside each, and high in the middle. */
export function stopLamps(): THREE.BufferGeometry {
  const s = new Shapes(), [a, b] = [TAIL[0] + 0.07, TAIL[1] - 0.07], rod = [[-0.009, 0.0125], [-0.007, 0.0155], [0.007, 0.0155], [0.009, 0.0125]] as const;
  both(s, strip(nose([[a, 0.905], [a, 1.14], [b, 1.14], [b, 0.905]], 0.03), rod), '#ffffff'); both(s, tail(0.905, 0.99, 0.01, 0.0145, 0.12), '#ffffff');
  return s.add(strip(path([[-0.17, 1.775], [0.17, 1.775]], (x, y) => onEnd(x, y, true)), [[-0.009, 0.004], [-0.007, 0.012], [0.007, 0.012], [0.009, 0.004]]), '#ffffff', [0, 0, 0], true).build();
}
export const backLamps = (): THREE.BufferGeometry => both(new Shapes(), tail(0.843, 0.871, 0.006, 0.0125), '#ffffff').build();
/** How far out the middle of a wheel is: its outside stays just inside the bodywork. */
export const hub = (axle: number): number => side(axle, 0.5) - WIDE / 2 - 0.018;
