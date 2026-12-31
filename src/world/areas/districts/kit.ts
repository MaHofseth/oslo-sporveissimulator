/** What most buildings of the districts are put together from: bodies with flat, pitched and hipped roofs, and rows of windows. Heights are metres over the ground at the site. */
import type { Cell, Face, Rect } from '../../landmarks/builder';
import { PLAIN, face, walls, type Plan } from '../../jernbanetorget/kit';
import { Church } from '../churches/kit';
import type { Site } from '../churches/plan';

/** How a body is dressed. `over`: how far the roof reaches out over the walls. `metal`: a roof of sheets with standing seams, and not of tiles. */
/** How far a house's foot stands out: less than its doors and gates (0.04 at the least), or the two flicker in one plane. */
const FOOT = 0.025;
export interface Coat { wall: string; layer?: 'stone' | 'brick' | 'yellow'; roof?: string; metal?: boolean; edge?: string; over?: number; foot?: string }
export const box = (u0: number, v0: number, u1: number, v1: number): Plan => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

/** Letters as strokes on a grid of 4 by 6: each two digits are a spot, and `|` lifts the pen. */
const STROKES: Record<string, string> = {
  A: '002640|1232', B: '0006364534330333424130|3000', C: '45361605011030 41', D: '00062644422000', E: '46060040|0333', F: '460600|0333', G: '453616050110304143 23', H: '0006|4046|0343', I: '2026', J: '4641301001', K: '0006|4602|1440', L: '060040', M: '0006234640', N: '00064046', O: '100105163645413010', P: '00063645443303', Q: '100105163645413010|2240', R: '00063645443303|2340', S: '011030413304051636 45', T: '0646|2620', U: '060110304146', V: '062046', W: '0610233046', X: '0046|0640', Y: '062346|2320', Z: '06460040',
  Æ: '002646|262040|2343|1323', Ø: '100105163645413010|0046', Å: '002440|1232|1526', 0: '100105163645413010', 1: '152620', 2: '05163645440040', 3: '051636453313|3342413010 01', 4: '30360242', 5: '460603334241301001', 6: '4536160501103041423303', 7: '064610', 8: '133344453616050413020110304142 33', 9: '01103041453616050413 43', '-': '1333', '.': '2021', '&': '40041516252410001011 42',
};

export class House extends Church {
  /** Metres that the walls go down under the ground at the doors: more where the land falls. */
  deep = 4;
  constructor(readonly site: Site, plaster = true) { super(plaster); }
  /** A height over the ground, above the sea. */
  h(y: number): number { return this.site.ground + y; }

  /** Plain walls round an outline, from the earth up to `y`, or from `from`. */
  shell(p: Plan, y: number, c: Coat, from?: number): Face[] {
    const w = walls(p), layer = c.layer ?? 'stone', y0 = from === undefined ? this.site.ground - this.deep : this.h(from);
    for (const f of w) { this.panel(layer, f, 0, f.len, y0, this.h(y), 0, c.wall, 1, layer === 'stone' && this.plaster ? PLAIN : undefined); if (c.foot && from === undefined) this.panel('stone', f, 0, f.len, y0, this.h(0.5), FOOT, c.foot, 1, PLAIN); }
    return w;
  }
  /** A body with a flat roof behind a low edge; gives its walls, in the order of the outline. */
  flatted(p: Plan, y: number, c: Coat, from?: number): Face[] {
    const w = this.shell(p, y, c, from), edge = c.edge ?? '#6d7072'; this.cap(p, this.h(y - 0.25), c.roof ?? '#6a6c6b');
    for (const f of w) this.slab('stone', f, 0, f.len, this.h(y - 0.3), this.h(y + 0.06), -0.25, 0.06 + (c.over ?? 0), edge);
    this.prism(p, from === undefined ? this.site.ground - this.deep : this.h(from), this.h(y)); return w;
  }
  /** A plane of a roof, a and b along the eaves from left to right as seen from outside. Tiles, or metal with a seam every 0.6 m or so. */
  private plane(a: [number, number, number], b: [number, number, number], c: [number, number, number], d: [number, number, number], coat: Coat): void {
    const css = coat.roof ?? '#7c3b2b'; if (!coat.metal) { this.slope(a, b, c, d, css); return; }
    this.quad('top', a, b, c, d, css, PLAIN); const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.2)), at = (p: typeof a, q: typeof a, t: number): [number, number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + 0.03, p[2] + (q[2] - p[2]) * t], w = 0.035 / Math.max(1, Math.hypot(b[0] - a[0], b[2] - a[2]));
    for (let i = 1; i < n; i++) { const t = i / n; this.quad('top', at(a, b, t - w), at(a, b, t + w), at(d, c, t + w), at(d, c, t - w), css, PLAIN, 0.68); }
  }
  /** A body under a roof with two sides, its ridge along u or v; gives its four walls: v0, u1, v1, u0. */
  pitched([u0, v0, u1, v1]: Rect, eaves: number, ridge: number, along: 'u' | 'v', c: Coat, from?: number): Face[] {
    const w = this.shell(box(u0, v0, u1, v1), eaves, c, from), layer = c.layer ?? 'stone', over = c.over ?? 0.5, edge = c.edge ?? '#e4e0d6', R = this.h(ridge), E = this.h(eaves), half = (along === 'u' ? v1 - v0 : u1 - u0) / 2, drop = ((ridge - eaves) / half) * over;
    for (const f of along === 'u' ? [w[1], w[3]] : [w[0], w[2]]) {
      this.shape(layer, f, [[0, E], [f.len, E], [f.len / 2, R]], 0, c.wall);
      this.rake('stone', f, [-over, E - drop], [f.len / 2, R], 0.24, over - 0.05, over + 0.04, edge); this.rake('stone', f, [f.len / 2, R], [f.len + over, E - drop], 0.24, over - 0.05, over + 0.04, edge);
    }
    const y = E - drop + 0.16, t = R + 0.16;
    if (along === 'u') { const m = (v0 + v1) / 2; this.plane([u0 - over, y, v0 - over], [u1 + over, y, v0 - over], [u1 + over, t, m], [u0 - over, t, m], c); this.plane([u1 + over, y, v1 + over], [u0 - over, y, v1 + over], [u0 - over, t, m], [u1 + over, t, m], c); }
    else { const m = (u0 + u1) / 2; this.plane([u1 + over, y, v0 - over], [u1 + over, y, v1 + over], [m, t, v1 + over], [m, t, v0 - over], c); this.plane([u0 - over, y, v1 + over], [u0 - over, y, v0 - over], [m, t, v0 - over], [m, t, v1 + over], c); }
    for (const f of along === 'u' ? [w[0], w[2]] : [w[1], w[3]]) this.slab('stone', f, -over, f.len + over, y - 0.2, y + 0.02, over - 0.12, over + 0.03, edge);
    this.block([u0, v0, u1, v1], from === undefined ? this.site.ground - this.deep : this.h(from), E); return w;
  }
  /** A body under a roof with four sides: with a ridge as long as `flat`, or as long as an even slope leaves. */
  hipped([u0, v0, u1, v1]: Rect, eaves: number, ridge: number, c: Coat, from?: number, flat?: number): Face[] {
    const w = this.shell(box(u0, v0, u1, v1), eaves, c, from), over = c.over ?? 0.5, wide = u1 - u0 >= v1 - v0, mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, l = (flat ?? Math.abs(u1 - u0 - (v1 - v0))) / 2, half = Math.min(u1 - u0, v1 - v0) / 2, y = this.h(eaves) - ((ridge - eaves) / half) * over * 0.6 + 0.1, t = this.h(ridge);
    const p = box(u0 - over, v0 - over, u1 + over, v1 + over), a: [number, number, number] = wide ? [mu - l, t, mv] : [mu, t, mv - l], b: [number, number, number] = wide ? [mu + l, t, mv] : [mu, t, mv + l], e = p.map(([u, v]): [number, number, number] => [u, y, v]);
    if (wide) { this.plane(e[0], e[1], b, a, c); this.plane(e[1], e[2], b, b, c); this.plane(e[2], e[3], a, b, c); this.plane(e[3], e[0], a, a, c); } else { this.plane(e[0], e[1], a, a, c); this.plane(e[1], e[2], b, a, c); this.plane(e[2], e[3], b, b, c); this.plane(e[3], e[0], a, b, c); }
    for (const f of w) this.slab('stone', f, -over, f.len + over, y - 0.22, y, over - 0.12, over + 0.02, c.edge ?? '#e4e0d6'); this.block([u0, v0, u1, v1], from === undefined ? this.site.ground - this.deep : this.h(from), this.h(eaves)); return w;
  }
  /** A body under a roof that falls one way: `a` high where u (or v) is lowest and `b` where it is highest. Gives its four walls: v0, u1, v1, u0. */
  lean([u0, v0, u1, v1]: Rect, a: number, b: number, along: 'u' | 'v', c: Coat, from?: number): Face[] {
    const p = box(u0, v0, u1, v1), low = Math.min(a, b), w = this.shell(p, low, c, from), layer = c.layer ?? 'stone', over = c.over ?? 0.3, edge = c.edge ?? '#4a4c4d', k = (b - a) / (along === 'u' ? u1 - u0 : v1 - v0), y = (u: number, v: number): number => this.h(a + k * (along === 'u' ? u - u0 : v - v0)), L = this.h(low);
    w.forEach((f, i) => {
      const s = y(...p[i]), e = y(...p[(i + 1) % 4]), o: [number, number][] = [[0, L], [f.len, L]]; if (e > L + 0.01) o.push([f.len, e]); if (s > L + 0.01) o.push([0, s]);
      if (o.length > 2) this.shape(layer, f, o, 0, c.wall); this.rake('stone', f, [0, s + 0.14], [f.len, e + 0.14], 0.32, -0.1, over + 0.03, edge);
    });
    const q = box(u0 - over, v0 - over, u1 + over, v1 + over).map(([u, v]): [number, number, number] => [u, y(u, v) + 0.15, v]), n = (along === 'v' ? 0 : 3) + (b < a ? 2 : 0); this.plane(q[n % 4], q[(n + 1) % 4], q[(n + 2) % 4], q[(n + 3) % 4], c);
    this.block([u0, v0, u1, v1], from === undefined ? this.site.ground - this.deep : this.h(from), L); return w;
  }
  /** A body under a roof that is an arch, as over an ice rink, the arch the same all along u or v. A larger `bend` keeps it flat in the middle and rounds it off at the sides. Gives its four walls: v0, u1, v1, u0. */
  vaulted([u0, v0, u1, v1]: Rect, eaves: number, crown: number, along: 'u' | 'v', c: Coat, bend = 2, from?: number): Face[] {
    const w = this.shell(box(u0, v0, u1, v1), eaves, c, from), over = c.over ?? 0.3, n = 12, css = c.roof ?? '#7d8488', long = along === 'u', half = long ? (v1 - v0) / 2 : (u1 - u0) / 2, mid = long ? (v0 + v1) / 2 : (u0 + u1) / 2, a = (long ? u0 : v0) - over, b = (long ? u1 : v1) + over;
    // The points lie closer together towards the sides, where the arch bends most.
    const arch = Array.from({ length: n + 1 }, (_, i): [number, number] => { const t = Math.sin(((i / n) * 2 - 1) * (Math.PI / 2)); return [t * half, eaves + (crown - eaves) * (1 - Math.abs(t) ** bend)]; });
    for (const f of long ? [w[1], w[3]] : [w[0], w[2]]) { this.shape(c.layer ?? 'stone', f, [...arch].reverse().map(([t, y]): [number, number] => [half + t, this.h(y)]), 0, c.wall); for (let i = 0; i < n; i++) this.rake('stone', f, [half + arch[i][0], this.h(arch[i][1] + 0.12)], [half + arch[i + 1][0], this.h(arch[i + 1][1] + 0.12)], 0.4, 0, over + 0.03, c.edge ?? '#4a4c4d'); }
    for (let i = 0; i < n; i++) { const [p, y] = arch[i], [q, z] = arch[i + 1], P = mid + p, Q = mid + q; this.tilt(long ? [[a, Q, z + 0.1], [a, P, y + 0.1], [b, P, y + 0.1], [b, Q, z + 0.1]] : [[P, a, y + 0.1], [Q, a, z + 0.1], [Q, b, z + 0.1], [P, b, y + 0.1]], css); }
    this.block([u0, v0, u1, v1], from === undefined ? this.site.ground - this.deep : this.h(from), this.h(eaves)); return w;
  }
  /** Walls round an outline whose top is at `ys` over each of its corners. */
  sided(p: Plan, ys: readonly number[], c: Coat, from?: number): Face[] {
    const w = walls(p), layer = c.layer ?? 'stone', y0 = from === undefined ? this.site.ground - this.deep : this.h(from);
    w.forEach((f, i) => this.shape(layer, f, [[0, y0], [f.len, y0], [f.len, this.h(ys[(i + 1) % p.length])], [0, this.h(ys[i])]], 0, c.wall)); this.prism(p, y0, this.h(Math.min(...ys))); return w;
  }
  /** A tilted piece of roof with any number of corners (u, v and height), counter-clockwise as seen from above, with seams from its first edge upwards if it has four corners or three. */
  tilt(p: readonly (readonly [number, number, number])[], css: string, seams = 0): void {
    const q = p.map(([u, v, y]): [number, number, number] => [u, this.h(y), v]); for (let i = 1; i + 1 < q.length; i++) this.quad('top', q[0], q[i], q[i + 1], q[i + 1], css, PLAIN);
    const at = (a: typeof q[0], b: typeof q[0], t: number, up = 0.04): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t], c = q[2], d = q[3] ?? q[2], w = 0.05 / Math.max(1, Math.hypot(q[1][0] - q[0][0], q[1][2] - q[0][2]));
    for (let i = 1; i < seams; i++) { const t = i / seams; this.quad('top', at(q[0], q[1], t - w), at(q[0], q[1], t + w), at(d, c, t + w), at(d, c, t - w), css, PLAIN, 0.7); }
  }
  /** `n` windows of one size, spread evenly from x0 to x1 along a wall, with a frame round each and a sill. */
  lights(f: Face, x0: number, x1: number, n: number, w: number, y0: number, y1: number, cell: Cell, frame?: string, out = 0.03): void {
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.5) / n) * (x1 - x0), a = x - w / 2, b = x + w / 2, r = 0.09; this.panel('glass', f, a, b, this.h(y0), this.h(y1), out, '#ffffff', 0.86 + 0.14 * ((i * 5 + Math.round(y0)) % 4) / 3, cell);
      if (!frame) continue; for (const [p, q, s, t] of [[a - r, a, y0 - r, y1 + r], [b, b + r, y0 - r, y1 + r], [a, b, y1, y1 + r], [a - 0.05, b + 0.05, y0 - r, y0]]) this.slab('stone', f, p, q, this.h(s), this.h(t), 0, out + 0.06, frame, 1, false);
    }
  }
  /** A window or a door with a round head, `w` wide about x, in a ring of stone. `pane`: a colour, or a picture for the part below the head. */
  arched(f: Face, x: number, w: number, y0: number, y1: number, pane: string | Cell, ring: string, out = 0.05): void {
    const r = w / 2, y = this.h(y1 - r), head = Array.from({ length: 9 }, (_, i): [number, number] => [x + r * Math.cos((i / 8) * Math.PI), y + r * Math.sin((i / 8) * Math.PI)]), k = 1 + 0.14 / r;
    this.shape('stone', f, [[x - r - 0.14, this.h(y0 - 0.1)], [x + r + 0.14, this.h(y0 - 0.1)], ...head.map(([a, b]): [number, number] => [x + (a - x) * k, y + (b - y) * k])], out - 0.02, ring);
    if (typeof pane === 'string') this.shape('stone', f, [[x - r, this.h(y0)], [x + r, this.h(y0)], ...head], out, pane); else { this.shape('stone', f, head, out, '#3f4a52'); this.panel('glass', f, x - r, x + r, this.h(y0), y, out, '#ffffff', 0.95, pane); }
  }
  /** A window that stands up out of a roof over a wall: `w` wide about x, from y0 to y1, its front `out` metres from the wall (inwards is less than none) and `d` metres deep. */
  dormer(f: Face, x: number, w: number, y0: number, y1: number, out: number, d: number, c: Coat, pane: Cell, frame: string): void {
    const q = (r: number): Plan => ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([i, j]): [number, number] => { const p = this.at(f, x + i * (w / 2 + r), 0, j > 0 ? out + r : out - d - r); return [p[0], p[2]]; });
    this.lights(this.flatted(q(0), y1, { ...c, over: 0.08 }, y0)[0], 0.12, w - 0.12, 1, w - 0.4, y0 + 0.35, y1 - 0.3, pane, frame); this.loft(q(0.17), this.h(y1 - 0.03), q(0.17), this.h(y1 + 0.07), c.roof ?? '#6a6c6b'); this.cap(q(0.17), this.h(y1 + 0.07), c.roof ?? '#6a6c6b');
  }
  /** Steps of masonry up along both sides of a gable. */
  steps(f: Face, eaves: number, ridge: number, n: number, c: Coat, thick = 0.5): void {
    const k = f.len / 2 / (n + 0.5), dy = (ridge - eaves) / n; for (let i = 0; i <= n; i++) { const a = i === n ? f.len / 2 - k / 2 : i * k, b = i === n ? f.len / 2 + k / 2 : a + k, y = this.h(eaves + i * dy + 0.75); for (const [p, q] of i === n ? [[a, b]] : [[a, b], [f.len - b, f.len - a]]) { this.slab(c.layer ?? 'stone', f, p, q, this.h(eaves - 0.4 + Math.max(0, i - 1) * dy), y, -thick, 0.06, c.wall); this.slab('stone', f, p - 0.06, q + 0.06, y, y + 0.12, -thick - 0.06, 0.14, c.edge ?? '#6d6a64'); } }
  }
  /** Boards that stand up along a wall, as thin lines of shadow; `lying` ones, or round logs, run along it instead. */
  boards(f: Face, y0: number, y1: number, css: string, o: { step?: number; lying?: boolean; k?: number; wide?: number } = {}): void {
    const step = o.step ?? 0.36, w = o.wide ?? 0.07, k = o.k ?? 0.8;
    if (o.lying) for (let y = y0 + step; y < y1; y += step) this.panel('stone', f, 0, f.len, this.h(y), this.h(y + w), 0.016, css, k, PLAIN); else for (let x = step / 2; x < f.len; x += step) this.panel('stone', f, x, x + w, this.h(y0), this.h(y1), 0.016, css, k, PLAIN);
  }
  /** A chimney about (u, v), with a flat stone on it. */
  chimney(u: number, v: number, y0: number, y1: number, css: string, r = 0.45, q = r): void { this.box('stone', [u - r, v - q, u + r, v + q], this.h(y0), this.h(y1), css); this.box('stone', [u - r - 0.08, v - q - 0.08, u + r + 0.08, v + q + 0.08], this.h(y1), this.h(y1 + 0.12), '#6a6b69'); }
  /** The head of a dragon at the end of a ridge, looking the way (du, dv). */
  dragon(u: number, v: number, y: number, du: number, dv: number, css: string, size = 1): void {
    const p = (d: number, h: number, r: number): { p: [number, number, number]; r: number } => ({ p: [u + du * d * size, this.h(y + h * size), v + dv * d * size], r: r * size });
    this.tube([p(-0.5, 0, 0.16), p(0.1, 0.35, 0.15), p(0.35, 0.95, 0.13), p(0.3, 1.45, 0.12), p(0.65, 1.8, 0.13), p(1.15, 1.75, 0.05)], css, 5); this.tube([p(0.45, 1.7, 0.07), p(0.05, 2.05, 0.03)], css, 4);
  }
  /** Letters `size` high standing on a wall, from x on, or about it. `turn`: the line climbs (1) or falls (-1) from there instead. */
  sign(f: Face, x: number, y: number, size: number, text: string, css: string, o: { out?: number; middle?: boolean; bold?: number; turn?: 1 | -1 } = {}): void {
    const e = size / 6, t = e * (o.bold ?? 0.42), step = e * 5.4, narrow = (c: string): number => (c === ' ' ? 0.6 : c === 'I' || c === '.' ? 0.5 : 1), out = o.out ?? 0.09; let at = x - (o.middle ? ([...text].reduce((s, c) => s + narrow(c), 0) * step - e * 1.4) / 2 : 0);
    for (const c of text.toUpperCase()) {
      const left = at - (narrow(c) < 1 ? e * 1.35 : 0);
      for (const line of (STROKES[c] ?? '').replaceAll(' ', '').split('|')) for (let i = 0; i + 3 < line.length; i += 2) {
        const [a, b, p, q] = [...line.slice(i, i + 4)].map((n) => Number(n) * e), l = Math.hypot(p - a, q - b) || 1, du = ((p - a) / l) * t, dv = ((q - b) / l) * t, w = (u: number, v: number) => (o.turn ? this.at(f, x - o.turn * v, this.h(y) + o.turn * (left + u - x), out) : this.at(f, left + u, this.h(y) + v, out));
        this.quad('stone', w(a - du + dv, b - dv - du), w(p + du + dv, q + dv - du), w(p + du - dv, q + dv + du), w(a - du - dv, b - dv + du), css, PLAIN);
      }
      at += step * narrow(c);
    }
  }
  /** A flat roof on posts, `d` metres out from a wall. */
  porch(f: Face, x0: number, x1: number, y: number, d: number, css: string, post: string, thick = 0.25): void { this.slab('stone', f, x0, x1, this.h(y - thick), this.h(y), 0, d, css); for (const x of [x0 + 0.2, x1 - 0.2]) { const p = this.at(f, x, 0, d - 0.25); this.post(p[0], p[2], this.site.ground - 0.6, this.h(y - thick), 0.07, post, 6); } }
  /** A wall of its own between two spots, looking to the right of the way from a to b. */
  static face(a: [number, number], b: [number, number]): Face { return face(a, b); }
}
