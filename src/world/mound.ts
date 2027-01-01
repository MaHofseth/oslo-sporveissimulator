/**
 * The earth over a tunnel's lid as a part of the ground: it lies in the ground's own mesh and wears the ground's own picture, so that it is the same grass in every weather
 * and light, and costs no draw call of its own. The picture is cut away over a tube (ground.ts). Under earth it keeps its colours there, only so clear that the land is not
 * drawn, and the shader (street/look.ts) takes them for what is marked here. No graphics: the worker that makes the ground uses it.
 */
import { rgb, sphereOf, type Part } from './mesh';

/** Earth in its own mesh, before it is laid onto the ground: nobody sees this colour, by which the tests know it. */
export const TURF = rgb('#5f7044');
/** What is added to the first number of a place in the picture to mark it as earth over a tunnel. */
export const MARK = 2;
/**
 * How much of the picture is left where the land is cut away and earth lies over it; and from how much on the ground is drawn: in the middle between all of it and that, or
 * none, give or take a fourteenth of a dot, so that a cut ends where it should. Else a bank right behind the edge of one would hang down before a tunnel's mouth.
 */
export const FAINT = 0.25, DRAWN = 0.56;

interface Corner { p: readonly [number, number, number]; n: readonly [number, number, number] }
const mix = (a: Corner, b: Corner, t: number): Corner => ({ p: [0, 1, 2].map((i) => a.p[i] + (b.p[i] - a.p[i]) * t) as [number, number, number], n: [0, 1, 2].map((i) => a.n[i] + (b.n[i] - a.n[i]) * t) as [number, number, number] });
/** What of an outline lies on one side of a line along x (axis 0) or z (axis 2). */
function side(l: readonly Corner[], axis: 0 | 2, at: number, way: 1 | -1): Corner[] {
  const out: Corner[] = [], far = (c: Corner): number => (c.p[axis] - at) * way;
  l.forEach((a, i) => { const b = l[(i + 1) % l.length], u = far(a), v = far(b); if (u >= 0) out.push(a); if ((u > 0 && v < 0) || (u < 0 && v > 0)) out.push(mix(a, b, u / (u - v))); });
  return out;
}

/** A square of ground with what lies in it of the earth over tunnels. Both have their places from the same corner; the square begins at (ox, oz) from there and is `span` metres wide. */
export function onto(ground: Part, earth: Part | undefined, ox: number, oz: number, span: number): Part {
  if (!earth?.idx) return ground;
  const { pos, nor, idx } = earth, P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], first = ground.pos.length / 3, known = new Map<number, number>();
  const put = ({ p, n }: Corner): number => { P.push(...p); const l = Math.hypot(...n) / 127 || 1; N.push(n[0] / l, n[1] / l, n[2] / l, 0); U.push((p[0] - ox) / span + MARK, (p[2] - oz) / span); return first + P.length / 3 - 1; };
  for (let t = 0; t < idx.length; t += 3) {
    const c = [idx[t], idx[t + 1], idx[t + 2]], lies = (k: number, axis: 0 | 2, o: number): number => (pos[k * 3 + axis] < o ? -1 : pos[k * 3 + axis] > o + span ? 1 : 0);
    const u = c.map((k) => lies(k, 0, ox)), v = c.map((k) => lies(k, 2, oz)); if ([u, v].some((w) => w.every((s) => s < 0) || w.every((s) => s > 0))) continue;
    const at = (k: number): Corner => ({ p: [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], n: [nor![k * 4], nor![k * 4 + 1], nor![k * 4 + 2]] });
    if (![...u, ...v].some(Boolean)) { I.push(...c.map((k) => { let i = known.get(k); if (i === undefined) known.set(k, i = put(at(k))); return i; })); continue; }
    const l = side(side(side(side(c.map(at), 0, ox, 1), 0, ox + span, -1), 2, oz, 1), 2, oz + span, -1); if (l.length < 3) continue;
    const q = l.map(put); for (let i = 2; i < q.length; i++) I.push(q[0], q[i - 1], q[i]);
  }
  if (!I.length) return ground;
  const count = first + P.length / 3, join = <T extends Float32Array | Int8Array>(a: T, b: number[]): T => { const o = new (a.constructor as new (n: number) => T)(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  const all = join(ground.pos, P), list = new (count > 65535 ? Uint32Array : Uint16Array)(ground.idx!.length + I.length); list.set(ground.idx!); list.set(I, ground.idx!.length);
  return { pos: all, nor: join(ground.nor!, N), uv: join(ground.uv!, U), idx: list, sphere: sphereOf(all) };
}

/** Where earth lies, seen from above: its triangles, all the same way round, moved to (x0, z0). */
export function shadow(earth: Part | undefined, x0: number, z0: number): number[][] {
  const out: number[][] = []; if (!earth?.idx) return out;
  for (let t = 0; t < earth.idx.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((i) => { const k = earth.idx![t + i] * 3; return [earth.pos[k] + x0, earth.pos[k + 2] + z0]; }), turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(turn) > 1e-3) out.push(turn > 0 ? [...a, ...b, ...c] : [...a, ...c, ...b]);
  }
  return out;
}
