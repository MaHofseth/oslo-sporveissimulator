/**
 * The high-voltage lines over town and woods: towers of steel lattice, or of concrete or wood, and wires that sag between them. Where each stands and how it is
 * built is from OpenStreetMap, how high from Kartverket's laser (tools/pylons.mjs). How wide the arms are and how thick the steel is, are guesses after what is usual.
 */
import type { ChunkData, Pylon } from '../map';
import { Mesher, sphereOf, type Part, type RGB, type Vec } from './mesh';

/** How a tower is built, as FORMS in tools/pylons.mjs. */
const H_FRAME = 0, DELTA = 1, BARREL = 3, TRIANGLE = 4, GANTRY = 5;
const STEEL: RGB = [142, 149, 150], CONCRETE: RGB = [168, 167, 160], WOOD: RGB = [104, 84, 66], GLASS: RGB = [84, 98, 92];
/** Metres that the legs go into the ground: the land is drawn from heights 10 m apart. */
const DEEP = 2.5;
/** A wire on a tower: metres to the side, how high over the foot it hangs, and how high that is which it hangs from. */
export interface Hook { o: number; y: number; from: number }
interface Build { hooks: Hook[]; /** The wires on top, against lightning. */ top: Hook[] }

/** What hangs where on a tower. Offsets are to the right of the way the wires go. */
export function hooksOf([, , , h, form, kv]: Pylon): Build {
  const big = kv >= 200, flat = (o: number, y: number, long: number): Hook => ({ o, y: y - long, from: y });
  if (form === GANTRY) return { hooks: [-2.4, 0, 2.4].map((o) => flat(o, h - 1, 0.3)), top: [] };
  if (form === H_FRAME || form === DELTA) { const arm = h - (big ? 3 : 1.5), w = big ? 9.5 : 3.2, peak = form === DELTA ? 5.5 : big ? 4.5 : 1.9; return { hooks: [-w, 0, w].map((o) => flat(o, arm, big ? 3.2 : 1)), top: big ? [flat(-peak, h, 0), flat(peak, h, 0)] : [] }; }
  const step = big ? 6 : kv >= 100 ? 3.4 : 2.8, w = big ? 6.5 : kv >= 100 ? 3.6 : 2.9, long = big ? 3.2 : 1.1, at = (k: number): number => h - (big ? 2.8 : 1.9) - k * step;
  if (form === TRIANGLE) return { hooks: [flat(w, at(0), long), flat(-w, at(0.6), long), flat(w, at(1.2), long)], top: [flat(0, h, 0)] };
  const wide = (k: number): number => (form === BARREL && k === 1 ? w * 1.35 : w); return { hooks: [-1, 1].flatMap((s) => [0, 1, 2].map((k) => flat(s * wide(k), at(k), long))), top: [flat(0, h, 0)] };
}

/** One square's towers, and its wires as pairs of ends, from its corner. */
export function pylons(power: ChunkData['power'], x0: number, z0: number): { towers?: Part; wires: number[] } {
  const m = new Mesher(x0, z0), wires: number[] = []; if (!power) return { wires };
  const line = (a: Vec, b: Vec): void => { wires.push(a[0] - x0, a[1], a[2] - z0, b[0] - x0, b[1], b[2] - z0); };
  for (const t of power.t) tower(m, line, t);
  for (const [a, b, circuits, sag] of power.s) span(line, a, b, circuits, sag);
  return { towers: m.part(), wires };
}
/** The wires of the trams and these in one. */
export function hung(track: Part | undefined, wires: readonly number[]): Part | undefined {
  if (!wires.length) return track; const pos = new Float32Array((track?.pos.length ?? 0) + wires.length); if (track) pos.set(track.pos); pos.set(wires, track?.pos.length ?? 0); return { pos, sphere: sphereOf(pos) };
}

const place = ([x, z, y, , , , , way]: Pylon) => { const c = Math.cos((way * Math.PI) / 180), s = Math.sin((way * Math.PI) / 180); return (o: number, f: number, up: number): Vec => [x - s * o + c * f, y + up, z + c * o + s * f]; };

/** Wires sag as a parabola, which is as near a catenary as one can see. */
function span(line: (a: Vec, b: Vec) => void, a: Pylon, b: Pylon, circuits: number, sag: number): void {
  const p = hooksOf(a), q = hooksOf(b), A = place(a), B = place(b), dx = b[0] - a[0], dz = b[1] - a[1], n = Math.max(4, Math.min(14, Math.round(Math.hypot(dx, dz) / 25)));
  // Both seen along the same way, or the wires would cross: a tower's own right may be the other's left.
  const right = (at: typeof A): number => { const [ux, , uz] = at(1, 0, 0), [vx, , vz] = at(0, 0, 0); return (ux - vx) * -dz + (uz - vz) * dx >= 0 ? 1 : -1; };
  const sorted = (l: Hook[], s: number): Hook[] => [...l].sort((u, v) => (u.o - v.o) * s || v.y - u.y), pairs = (l: Hook[], r: Hook[], most: number): [Hook, Hook][] => { const k = Math.min(most, l.length, r.length), pick = (w: Hook[]): Hook[] => (w.length > k ? w.slice(0, k) : w), [u, v] = [pick(sorted(l, right(A))), pick(sorted(r, right(B)))]; return u.map((e, i) => [e, v[i]]); };
  const hang = (l: [Hook, Hook][], deep: number): void => { for (const [u, v] of l) { const s = A(u.o, 0, u.y), e = B(v.o, 0, v.y); let last = s; for (let i = 1; i <= n; i++) { const t = i / n, w: Vec = [s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t - deep * 4 * t * (1 - t), s[2] + (e[2] - s[2]) * t]; line(last, w); last = w; } } };
  hang(pairs(p.hooks, q.hooks, circuits * 3), sag); hang(pairs(p.top, q.top, 2), sag * 0.8);
}

function tower(m: Mesher, line: (a: Vec, b: Vec) => void, t: Pylon): void {
  const [, , , h, form, kv, of] = t, at = place(t), big = kv >= 200, { hooks } = hooksOf(t), css = of === 2 ? WOOD : of === 1 ? CONCRETE : STEEL, thick = big ? 0.1 : 0.07;
  const bar = (a: Vec, b: Vec, r = thick, c = css): void => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, flat = Math.hypot(d[0], d[2]) / l; // two directions across it
    const u: Vec = flat > 0.02 ? [-d[2] / l / flat, 0, d[0] / l / flat] : [1, 0, 0], v: Vec = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l], p = (e: Vec, i: number, j: number): Vec => [e[0] + (u[0] * i + v[0] * j) * r, e[1] + (u[1] * i + v[1] * j) * r, e[2] + (u[2] * i + v[2] * j) * r];
    for (const [i, j, k, w] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) m.quad(p(a, i, j), p(a, k, w), p(b, k, w), p(b, i, j), c);
  };
  /** A leg of four corners from one place and width to another, with crosses of thin steel on its sides; or one round pole. */
  const leg = (o0: number, w0: number, y0: number, o1: number, w1: number, y1: number): void => {
    if (of) { bar(at(o0, 0, y0), at(o1, 0, y1), of === 2 ? 0.17 : 0.28); return; }
    const on = (k: number, o: number, f: number): Vec => { const w = w0 + (w1 - w0) * k; return at(o0 + (o1 - o0) * k + o * w, f * w, y0 + (y1 - y0) * k); }, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    for (const [o, f] of C) bar(on(0, o, f), on(1, o, f));
    let k = 0; const tall = Math.abs(y1 - y0); while (k < 0.999) { const next = Math.min(1, k + Math.max(0.05, ((w0 + (w1 - w0) * k) * 2.3) / tall)); C.forEach(([o, f], i) => { const [p, q] = C[(i + 1) % 4]; line(on(k, o, f), on(next, p, q)); line(on(k, p, q), on(next, o, f)); line(on(next, o, f), on(next, p, q)); }); k = next; }
  };
  /** An arm out to both sides: two bars with a zigzag between them. */
  const arm = (w: number, y: number, deep: number): void => { if (of) { bar(at(-w, 0, y), at(w, 0, y), 0.16); return; } for (const f of [-0.45, 0.45]) { bar(at(-w, f, y), at(w, f, y)); bar(at(-w * 0.72, f, y + deep), at(w * 0.72, f, y + deep), 0.06); line(at(-w, f, y), at(-w * 0.72, f, y + deep)); line(at(w, f, y), at(w * 0.72, f, y + deep)); const n = Math.round(w / deep); for (let i = 0; i < n; i++) { const a = w * 0.72 * ((2 * i) / n - 1), b = w * 0.72 * ((2 * i + 2) / n - 1); line(at(a, f, y + deep), at((a + b) / 2, f, y)); line(at((a + b) / 2, f, y), at(b, f, y + deep)); } } };

  if (form === GANTRY) { for (const s of [-1, 1]) leg(s * 3, 0.5, -DEEP, s * 3, 0.35, h); arm(3.4, h - 1, 0.6); }
  else if (form === H_FRAME) { const o = big ? 4.5 : 1.9, y = hooks[0].from; for (const s of [-1, 1]) { leg(s * o, 0.3, -DEEP, s * o, big ? 0.6 : 0.35, y); bar(at(s * o, 0, y), at(s * o, 0, h), 0.12); } arm(hooks[2].o + 0.6, y, big ? 1.1 : 0.6); if (of || !big) { bar(at(-o, 0, y * 0.45), at(o, 0, y - 0.5), 0.06); bar(at(o, 0, y * 0.45), at(-o, 0, y - 0.5), 0.06); } }
  else if (form === DELTA) { const y = hooks[0].from, waist = Math.max(4, y - 9); leg(0, 1.1 + h * 0.055, -DEEP, 0, 0.6, waist); for (const s of [-1, 1]) { leg(s * 0.3, 0.35, waist, s * 5.5, 0.45, y); bar(at(s * 5.5, 0, y), at(s * 5.5, 0, h), 0.12); } arm(hooks[2].o + 0.6, y, 1.1); }
  else { leg(0, big ? 3 : 0.55 + h * 0.045, -DEEP, 0, big ? 0.6 : 0.28, h); for (const { o, from } of hooks) { const s = Math.sign(o), i = big ? 0.7 : 0.35, up = big ? 2 : 0.9; for (const f of [-i, i]) bar(at(s * i, f, from), at(o, 0, from), 0.06); bar(at(s * i * 0.8, 0, from + up), at(o, 0, from), 0.05); } }
  for (const { o, y, from } of hooks) if (from - y > 0.5) bar(at(o, 0, from), at(o, 0, y), 0.09, GLASS);
}
