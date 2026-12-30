import { rgb, type Mesher, type RGB, type Vec } from '../../mesh';
import { PANES, bar, dice, flat, lid, on, prism, sides, type Set as Basic, type Side, type Spot } from '../gronland/kit';
import { DEEP, DOORS, GALLERY, STOREY, onMap, ownerOf, type Block, type Owner } from './plan';

/** What the blocks are drawn into: `brick` and `board` have pictures that repeat (skins.ts), `roof` is what snow lies on. */
/** `loose`: what gives way when something drives into it, lamps, bushes, hedges and fences, if that is kept apart from the walls. */
export interface Set extends Basic { brick: Mesher; board: Mesher; roof: Mesher; loose?: Mesher }
/** The ground of the game at a spot. */
export type Land = (x: number, z: number) => number;
/** An entrance: metres along the block, how high its floor is, and how wide the paving before it. */
export interface Level { b: Block; u: number; y: number; wide: number }

/** How the blocks of each owner are dressed. */
interface Look {
  /** Slabs and brackets, their undersides, the walls between the flats, and the troughs for flowers. */
  concrete: RGB; under: RGB; box: RGB; box2: RGB; trough: RGB; trough2: RGB; floor: RGB;
  /** The ends and the hill side; none if they are of brick. */
  end?: RGB; end2?: RGB; field?: RGB;
  /** Boards: screens at the ends of the terraces, balustrades and store boxes on the hill side, and the wall behind them. */
  screen: RGB; rail: RGB; pale: RGB; under2: RGB;
  frame: RGB; metal: RGB; door: RGB; plinth: RGB; edge: number;
}
const FRAME = rgb('#f1efe8');
const LOOKS: Record<Owner, Look> = {
  liabakken: {
    concrete: rgb('#bcc2c4'), under: rgb('#a3a9ab'), box: rgb('#a3abae'), box2: rgb('#99a1a5'), trough: rgb('#848d91'), trough2: rgb('#757e82'), floor: rgb('#8f9294'), field: rgb('#a89789'), screen: rgb('#838b8f'), rail: rgb('#7f888c'), pale: rgb('#c3c8c9'), under2: rgb('#8b9397'),
    frame: FRAME, metal: rgb('#667075'), door: rgb('#70797d'), plinth: rgb('#757d82'), edge: 0.85,
  },
  aasly: {
    concrete: rgb('#e6e3da'), under: rgb('#c9c4b8'), box: rgb('#dedacf'), box2: rgb('#d5d1c6'), trough: rgb('#b5a99a'), trough2: rgb('#a39787'), floor: rgb('#c4beb2'), end: rgb('#e4d8c0'), end2: rgb('#e4d8c0'), screen: rgb('#5d5650'), rail: rgb('#58514c'), pale: rgb('#e4dfd1'), under2: rgb('#58514c'),
    frame: FRAME, metal: rgb('#56544e'), door: rgb('#4c4744'), plinth: rgb('#d9d5ca'), edge: 0.5,
  },
  rest: {
    concrete: rgb('#d3cdbf'), under: rgb('#aca698'), box: rgb('#a3917f'), box2: rgb('#988674'), trough: rgb('#a68b71'), trough2: rgb('#93795f'), floor: rgb('#8f8b83'), end: rgb('#dcd8cc'), end2: rgb('#d5d1c4'), screen: rgb('#4c413a'), rail: rgb('#584b43'), pale: rgb('#ddd6c6'), under2: rgb('#6b5647'),
    frame: FRAME, metal: rgb('#4f4b47'), door: rgb('#5c4a3e'), plinth: rgb('#c9c3b5'), edge: 0.5,
  },
};
const ROOF = rgb('#59595b'), SOIL = rgb('#4b5a33'), DARK = rgb('#33373a'), STEEL = rgb('#9aa1a4'), SIGN = rgb('#23272a'), DIGIT = rgb('#f4f2ea'), CLOTH = [rgb('#e3d8bd'), rgb('#d9cfc0'), rgb('#c9a06a'), rgb('#a9b0a4')], WHITE: RGB = [255, 255, 255];
type UV = readonly [u: number, v: number];

/** An outline without what lies below `least` along one of its axes, or with `sign` -1 above. */
export function cut(p: readonly UV[], axis: 0 | 1, least: number, sign: 1 | -1 = 1): UV[] {
  const out: UV[] = [], far = (q: UV): number => (q[axis] - least) * sign;
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], s = far(a), t = far(b); if (s >= 0) out.push(a); if (s >= 0 !== t >= 0) { const k = s / (s - t); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } });
  return out;
}
/** The parts of a block between the steps of its roof, with their outlines, in metres along and up the hill. */
export function parts(b: Block): { from: number; to: number; top: number; p: UV[] }[] {
  const p = Array.from({ length: b.p.length / 2 }, (_, i): UV => [b.p[2 * i], b.p[2 * i + 1]]);
  return b.tops.flatMap(([a, c, top]) => { const q = cut(cut(p, 0, a), 0, c, -1); return q.length < 3 ? [] : [{ from: Math.max(a, Math.min(...q.map((v) => v[0]))), to: Math.min(c, Math.max(...q.map((v) => v[0]))), top, p: q }]; });
}
const onto = (b: Block, p: readonly UV[]): Spot[] => p.map(([u, v]) => onMap(b, u, v));
/** Metres along the block of a spot on the map. */
const along = (b: Block, [x, z]: Spot): number => (x - b.at[0]) * b.up[1] - (z - b.at[1]) * b.up[0];
/** A line across the block at `v`, seen from the valley, or from the hill. */
const across = (b: Block, u0: number, u1: number, v: number, hill = false): Side => { const l = sides(onto(b, [[u0, v], [u1, v], [u1, v + (hill ? -5 : 5)], [u0, v + (hill ? -5 : 5)]])); return l.find((s) => (s.nx * b.up[0] + s.nz * b.up[1]) * (hill ? 1 : -1) > 0.9)!; };

/** Boards that lie along a wall, 0.15 m each, or stand. */
export function boards(to: Set, s: Side, t0: number, t1: number, y0: number, y1: number, c: RGB, out = 0, standing = false): void {
  const p = (t: number, y: number): Vec => on(s, t, y, out);
  if (standing) to.board.quad(p(t1, y0), p(t1, y1), p(t0, y1), p(t0, y0), c, 255, [y0 / 1.2, -t1 / 1.2, y1 / 1.2, -t0 / 1.2]); else to.board.quad(p(t0, y0), p(t1, y0), p(t1, y1), p(t0, y1), c, 255, [t0 / 1.2, y0 / 1.2, t1 / 1.2, y1 / 1.2]);
}
/** The same as `bar` of boards: it stands out from the wall by `out`. */
function crate(to: Set, s: Side, t0: number, t1: number, y0: number, y1: number, out: number, c: RGB): void {
  boards(to, s, t0, t1, y0, y1, c, out); const p = (t: number, y: number, o: number): Vec => on(s, t, y, o), uv = [0, y0 / 1.2, out / 1.2, y1 / 1.2] as const;
  to.board.quad(p(t0, y0, 0), p(t0, y0, out), p(t0, y1, out), p(t0, y1, 0), c, 255, uv); to.board.quad(p(t1, y0, out), p(t1, y0, 0), p(t1, y1, 0), p(t1, y1, out), c, 255, uv); to.wall.quad(p(t0, y1, out), p(t1, y1, out), p(t1, y1, 0), p(t0, y1, 0), c);
}
/** The wall of an end or of the hill side: brick, plaster or pale panels. */
function clad(to: Set, s: Side, t0: number, t1: number, y0: number, y1: number, k: number, look: Look): void {
  if (look.end) { flat(to.wall, s, t0, t1, y0, y1, k % 2 ? look.end : look.end2!); return; }
  to.brick.quad(on(s, t0, y0), on(s, t1, y0), on(s, t1, y1), on(s, t0, y1), WHITE, 255, [t0 / 2.4, y0 / 1.2, t1 / 2.4, y1 / 1.2]);
}
/** A window with a pale frame that stands a little out from the wall, and a sill. */
function pane(to: Set, s: Side, t: number, w: number, y0: number, y1: number, k: number, out = 0): void {
  bar(to.wall, s, t - w / 2 - 0.09, t + w / 2 + 0.09, y0 - 0.09, y1 + 0.09, out + 0.035, FRAME); bar(to.wall, s, t - w / 2 - 0.12, t + w / 2 + 0.12, y0 - 0.13, y0 - 0.09, out + 0.09, FRAME);
  flat(to.glass, s, t - w / 2, t + w / 2, y0, y1, PANES[(dice(k, y0) < 0.45 ? 2 : 0) + (k & 1)], out + 0.045);
}

/** The terraces of one storey: rounded troughs of concrete at their edge, walls between the flats, and glass at the back. `s` is the line of the edge. */
function terraces(to: Set, s: Side, y: number, bays: number, look: Look, last: boolean, first: boolean, n: number): void {
  const w = s.long / bays, p = (t: number, h: number, o = 0): Vec => on(s, t, h, o), q = (t0: number, t1: number, [o0, h0]: readonly number[], [o1, h1]: readonly number[], c: RGB): void => to.wall.quad(p(t0, y + h0, o0), p(t1, y + h0, o0), p(t1, y + h1, o1), p(t0, y + h1, o1), c);
  flat(to.wall, s, 0, s.long, y - 0.28, y + 0.12, look.concrete, 0.02); q(0, s.long, [0, 0.02], [-DEEP, 0.02], look.floor); to.wall.quad(p(0, y - 0.28, -DEEP), p(s.long, y - 0.28, -DEEP), p(s.long, y - 0.28), p(0, y - 0.28), look.under);
  boards(to, s, 0, s.long, y, y + STOREY - 0.28, look.pale, -DEEP);
  const PROFILE = [[0.04, 0.12], [0.34, 0.26], [0.46, 0.55], [0.36, 0.86], [0.08, 1]] as const;
  for (let k = 0; k < bays; k++) {
    const a = k * w + (k ? 0.55 : 0.1), b = (k + 1) * w - (k < bays - 1 ? 0.55 : 0.1), r = dice(n * 7 + k, y);
    for (let i = 0; i < 4; i++) q(a, b, PROFILE[i], PROFILE[i + 1], i % 3 ? look.trough : look.trough2); q(a, b, [0.08, 1], [-0.4, 0.96], r < 0.6 ? SOIL : look.trough2); to.wall.quad(p(b, y, -0.4), p(a, y, -0.4), p(a, y + 0.96, -0.4), p(b, y + 0.96, -0.4), look.trough2);
    for (const [t, dir] of [[a, 1], [b, -1]]) { const c = p(t, y + 0.5, 0); for (let i = 0; i < 4; i++) { const f = p(t, y + PROFILE[i][1], PROFILE[i][0]), g = p(t, y + PROFILE[i + 1][1], PROFILE[i + 1][0]); if (dir > 0) to.wall.quad(c, f, g, g, look.trough2); else to.wall.quad(c, g, f, f, look.trough2); } }
    const c = (a + b) / 2; for (const [t0, t1, e] of [[a + 0.35, c - 0.3, 0], [c + 0.1, b - 0.5, 1]]) { flat(to.wall, s, t0 - 0.07, t1 + 0.07, y + 0.08, y + 2.2, FRAME, 0.03 - DEEP); const m = (t0 + t1) / 2, tone = PANES[(r < 0.45 ? 2 : 0) + e]; flat(to.glass, s, t0, m - 0.03, y + 0.15, y + 2.13, tone, 0.05 - DEEP); flat(to.glass, s, m + 0.03, t1, y + 0.15, y + 2.13, tone, 0.05 - DEEP); }
    if (!first && dice(k + 5, n * 3 + y) < 0.4) { const css = CLOTH[Math.floor(dice(n, k * 5 + y) * 4)], o = -0.55, h = y + STOREY - 0.35; to.wall.quad(p(a, h - 0.45, o), p(b, h - 0.45, o), p(b, h, -DEEP), p(a, h, -DEEP), css); to.wall.quad(p(b, h - 0.45, o), p(a, h - 0.45, o), p(a, h, -DEEP), p(b, h, -DEEP), css); flat(to.wall, s, a, b, h - 0.65, h - 0.45, css, o); } // a sunblind
  }
  const wall = inwards(s, DEEP);
  for (let k = 1; k < bays; k++) bar(to.wall, wall, k * w - 0.55, k * w + 0.55, y - 0.28, y + (last ? 1.6 : STOREY - 0.28), DEEP + 0.12, k % 2 ? look.box : look.box2);
  for (const t of [0, s.long - 0.12]) { crate(to, wall, t, t + 0.12, y - 0.28, y + 1.05, DEEP + 0.35, look.screen); crate(to, wall, t, t + 0.12, y + 1.05, y + STOREY - 0.28, 1.1, look.screen); }
}
const inwards = (s: Side, d: number): Side => ({ ...s, a: [s.a[0] - s.nx * d, s.a[1] - s.nz * d], b: [s.b[0] - s.nx * d, s.b[1] - s.nz * d] });

/** Which strokes of an 8 each digit has: top, upper right, lower right, bottom, lower left, upper left, middle. */
const STROKES = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];
/** A dark plate with a number that is lit from behind. */
function number(to: Set, s: Side, t: number, y: number, out: number, no: string): void {
  const digits = no.replace(/\D/g, ''), h = 0.2, w = 0.11, r = 0.022, wide = digits.length * (w + 0.06) + 0.12; bar(to.wall, s, t - wide / 2, t + wide / 2, y - 0.07, y + h + 0.07, out + 0.04, SIGN);
  [...digits].forEach((d, i) => { const a = t - wide / 2 + 0.09 + i * (w + 0.06), e = out + 0.05, l = (x0: number, x1: number, y0: number, y1: number): void => flat(to.wall, s, a + x0, a + x1, y + y0, y + y1, DIGIT, e), on7 = STROKES[+d];
    const m = h / 2; [[-r, w + r, h - r, h + r], [w - r, w + r, m, h], [w - r, w + r, 0, m], [-r, w + r, -r, r], [-r, r, 0, m], [-r, r, m, h], [-r, w + r, m - r, m + r]].forEach(([x0, x1, y0, y1], k) => { if (on7[k] === '1') l(x0, x1, y0, y1); }); });
}
/** A door of glass in a frame, with a fixed pane beside it, 1.9 m wide about t. */
function door(to: Set, s: Side, t: number, y: number, look: Look, out = 0.02): void {
  bar(to.wall, s, t - 0.98, t + 0.98, y, y + 2.28, out + 0.04, look.door);
  for (const [a, b] of [[t - 0.86, t - 0.06], [t + 0.12, t + 0.86]]) for (const [c, d] of [[0.16, 0.9], [1, 1.28], [1.38, 2.14]]) flat(to.glass, s, a, b, y + c, y + d, PANES[2], out + 0.055);
  bar(to.wall, s, t - 0.16, t - 0.1, y + 0.95, y + 1.35, out + 0.12, STEEL);
}

/** The galleries of a long block towards the hill: a frame of concrete, boards behind it, balustrades and store boxes, and the entrances from the path. `s` is the line of the wall behind them. */
function galleries(to: Set, b: Block, s: Side, top: number, look: Look, land: Land, ends: readonly [boolean, boolean], n: number, levels: Level[]): void {
  const bays = Math.max(1, Math.round(s.long / 7.25)), w = s.long / bays, G = GALLERY, low = Array.from({ length: bays }, (_, i) => land(...onSpot(s, (i + 0.5) * w, G + 0.8))), p = (t: number, h: number, o: number): Vec => on(s, t, h, o);
  const doors = (DOORS[b.id] ?? []).map(([u, no]) => { const a = along(b, s.a), c = along(b, s.b); return { t: ((u - a) / (c - a)) * s.long, no }; }).filter((d) => d.t > -1 && d.t < s.long + 1);
  let deepest = top;
  for (let i = 0; i < bays; i++) {
    const t0 = i * w, t1 = t0 + w, turn = i % 2 === 1, way = doors.find((d) => Math.floor(Math.max(0, Math.min(s.long - 0.1, d.t)) / w) === i); let entry = true;
    // From the ground up: the first storey one can step out of has the entrance.
    for (let k = b.floors; k >= 1; k--) {
      const y = top - 0.35 - STOREY * k; if (y + 1.3 < low[i]) continue; const high = y > low[i] + 0.7, roof = y + STOREY - 0.22, seed = n * 31 + i * 7 + k; deepest = Math.min(deepest, y);
      flat(to.wall, s, t0, t1, y - 0.22, y, look.concrete, G); to.wall.quad(p(t0, y, G), p(t1, y, G), p(t1, y, 0), p(t0, y, 0), look.floor); to.wall.quad(p(t0, y - 0.22, 0), p(t1, y - 0.22, 0), p(t1, y - 0.22, G), p(t0, y - 0.22, G), look.under);
      boards(to, s, t0, t1, y, roof + 0.02, look.pale);
      const X = (t: number): number => (turn ? t1 - t : t0 + t), span = (a: number, c: number): [number, number] => (turn ? [t1 - c, t1 - a] : [t0 + a, t0 + c]);
      const enter = way && entry; entry = false;
      crate(to, s, ...span(0.09, 1.35), y, roof, G - 0.04, look.rail); // a store box
      if (enter) { // a dark way in between boards, on the other side of the bay
        const [a, c] = span(w - 2.7, w - 0.09); crate(to, s, a, a + 0.14, y, roof, G, look.rail); crate(to, s, c - 0.14, c, y, roof, G, look.rail); boards(to, s, a + 0.14, c - 0.14, y, roof, look.rail, 0.02); door(to, s, (a + c) / 2, y, look, 0.03); levels.push({ b, u: along(b, onSpot(s, (a + c) / 2, 0)), y, wide: 2.2 }); number(to, s, turn ? c - 0.35 : a + 0.35, y + 1.75, 0.05, way.no);
        bar(to.wall, inwards(s, -G), a - 0.1, c + 0.1, roof - 0.12, roof + 0.1, 0.5, look.metal);
      } else { pane(to, s, X(w - 0.95), 0.85, y + 0.12, y + 2.08, seed); pane(to, s, X(w - 2.15), 1.05, y + 0.85, y + 2.05, seed + 1); }
      pane(to, s, X(2.45), 1.05, y + 0.85, y + 2.05, seed + 2); if (w > 6.6 && !enter) pane(to, s, X(3.85), 0.75, y + 0.85, y + 2.05, seed + 3);
      if (high) {
        const o = G + 0.03, r = [0.1, 0.42, 0.74]; for (const h of r) for (const [face, x] of [[1, 0], [-1, -0.05]]) { const l = p(t0, y + h, o + x), m = p(t1, y + h, o + x), q = p(t1, y + h + 0.27, o + x), v = p(t0, y + h + 0.27, o + x); if (face > 0) to.wall.quad(l, m, q, v, look.rail); else to.wall.quad(m, l, v, q, look.rail); }
        bar(to.wall, inwards(s, -(G - 0.08)), t0, t1, y + 1.03, y + 1.12, 0.16, look.rail); const posts = Math.round(w / 1.9); for (let j = 0; j < posts; j++) bar(to.wall, inwards(s, -G), t0 + ((j + 0.5) * w) / posts - 0.05, t0 + ((j + 0.5) * w) / posts + 0.05, y - 0.2, y + 1.05, 0.1, look.rail);
        if (dice(seed, 3) < 0.06) { const [a, c] = span(1.35, w - 0.1), m = 4; for (let j = 0; j < m; j++) { const e = a + ((c - a) * j) / m, f = a + ((c - a) * (j + 1)) / m; flat(to.glass, s, e + 0.03, f - 0.03, y + 1.15, roof, PANES[j % 2], G - 0.1); } bar(to.wall, inwards(s, -(G - 0.12)), a, c, roof - 0.06, roof, 0.06, FRAME); } // glazed in
      }
    }
  }
  // The frame: a thin wall between the bays, and a post at the corners, where the galleries are open to the side.
  const foot = Math.min(...low) - 1.2, roof = top - 0.35;
  for (let i = 1; i < bays; i++) { const f = Math.min(low[i - 1], low[i]) - 0.6; bar(to.wall, s, i * w - 0.09, i * w + 0.09, f, roof, G + 0.09, look.concrete); }
  ([0, 1] as const).forEach((e) => {
    const t = e ? s.long : 0, c = e ? s.long - 0.32 : 0, g = low[e ? bays - 1 : 0];
    if (!ends[e]) { bar(to.wall, s, e ? s.long - 0.18 : 0, e ? s.long : 0.18, foot, roof, G + 0.09, look.concrete); return; }
    const edge = inwards(s, -(G - 0.36)); bar(to.wall, edge, c, c + 0.32, g - 1.2, roof, 0.36, look.concrete); to.wall.quad(p(c, roof, G - 0.36), p(c + 0.32, roof, G - 0.36), p(c + 0.32, g - 1.2, G - 0.36), p(c, g - 1.2, G - 0.36), look.concrete);
    for (let k = 1; k <= b.floors; k++) { const y = top - 0.35 - STOREY * k; if (y < g + 0.7) continue; const o = e ? 0.02 : -0.02, a = p(t + o, y + 0.1, 0), d = p(t + o, y + 0.1, G), f = p(t + o, y + 1.05, G), h = p(t + o, y + 1.05, 0); to.wall.quad(a, d, f, h, look.rail); to.wall.quad(d, a, h, f, look.rail); const [i, j] = e ? [G, 0] : [0, G]; to.wall.quad(p(t, y - 0.22, i), p(t, y - 0.22, j), p(t, y, j), p(t, y, i), look.concrete); }
  });
  to.wall.quad(p(0, roof, 0), p(s.long, roof, 0), p(s.long, roof, G), p(0, roof, G), look.under);
  // Under the lowest floor the house goes down to the ground.
  flat(to.wall, s, 0, s.long, foot - 1, deepest, look.plinth);
}
const onSpot = (s: Side, t: number, out: number): Spot => { const [x, , z] = on(s, t, 0, out); return [x, z]; };

/** The side of a short block towards the hill: windows in pairs with plaster between them, and the porch in the middle. */
function uphill(to: Set, b: Block, s: Side, y: number, k: number, half: readonly [number, number], first: boolean, look: Look, land: Land, levels: Level[]): void {
  const a = along(b, s.a), dir = along(b, s.b) > a ? 1 : -1, T = (u: number): number => (u - a) * dir, mid = (half[0] + half[1]) / 2, h = (half[1] - half[0]) / 2, fits = (t0: number, t1: number): boolean => Math.min(t0, t1) > 0.1 && Math.max(t0, t1) < s.long - 0.1;
  for (const e of [-1, 1]) {
    const t = (d: number): number => T(mid + e * (h - d)), [w0, w1, f1, n1] = [t(2.6), t(3.8), t(5), t(5.7)]; if (!fits(w0, n1)) continue;
    pane(to, s, (w0 + w1) / 2, 1.15, y + 0.85, y + 2.1, k * 3 + e); pane(to, s, (f1 + n1) / 2, 0.62, y + 0.85, y + 2.1, k * 5 + e); if (look.field) flat(to.wall, s, Math.min(w1, f1), Math.max(w1, f1), y + 0.8, y + 2.15, look.field, 0.015);
  }
  const c = T(mid); if (c < 1.2 || c > s.long - 1.2) return;
  if (!first) { const r = Math.min(2.1, c - 0.15, s.long - c - 0.15); if (look.field) flat(to.wall, s, c - r, c + r, y - 0.05, y + STOREY - 0.25, look.field, 0.015); else pane(to, s, c, 1.2, y + 0.9, y + 2.1, k); return; }
  // The porch: a roof with a broad edge of metal, the doors to the left under it and a box of boards to the right.
  const no = DOORS[b.id]?.[0][1] ?? '', r = Math.min(1.95, c, s.long - c), out = 1.65, foot = Math.min(y - 0.7, ...[-r, 0, r].map((t) => land(...onSpot(s, c + t, out)) - 0.4), ...[-r, 0, r].map((t) => land(...onSpot(s, c + t, 0)) - 0.4)); levels.push({ b, u: mid, y, wide: 2 * r - 0.4 }); boards(to, s, c - r, c + r, y - 0.1, y + 2.4, look.under2, 0.02); door(to, s, c - r + 1.08, y, look, 0.03); crate(to, s, c + r - 1.6, c + r, foot, y + 2.4, out - 0.1, look.under2); crate(to, s, c - r - 0.02, c - r + 0.08, y - 0.3, y + 2.4, out - 0.5, look.under2);
  bar(to.wall, s, c - r - 0.15, c + r + 0.15, y + 2.4, y + 2.86, out, look.metal); to.wall.quad(on(s, c - r - 0.15, y + 2.4), on(s, c + r + 0.15, y + 2.4), on(s, c + r + 0.15, y + 2.4, out), on(s, c - r - 0.15, y + 2.4, out), look.under);
  number(to, s, c + r - 1.25, y + 1.75, out - 0.1, no); bar(to.wall, s, c - r - 0.1, c + r - 1.6, foot, y - 0.02, out + 0.1, look.plinth); // the slab one steps in from
}
/** One storey of an end wall. `d` is measured from its corner up the hill. */
function gable(to: Set, s: Side, y: number, k: number, floors: number, uphillFirst: boolean, look: Look, land: Land, long: boolean): void {
  const T = (d: number): number => (uphillFirst ? d : s.long - d), open = (d: number): boolean => y + 0.6 > land(...onSpot(s, T(d), 0.6)), put = (d: number, w: number, j: number): void => { if (d + w / 2 < s.long - 0.5 && open(d)) pane(to, s, T(d), w, y + 0.85, y + 2.1, k * 7 + j); }, base = floors - k;
  if (look.field) { // plaster from the window on towards the valley, and lower down more windows in it
    const last = Math.min(s.long - 1.3, base <= 2 ? 6.6 : 5.9); if (open(3) && last > 3) { const [a, b] = [T(2.2), T(last)]; flat(to.wall, s, Math.min(a, b), Math.max(a, b), y + 0.8, y + 2.15, look.field, 0.015); }
    put(1.55, 1.3, 1); if (base <= 2) put(3.85, 1.2, 2); if (base === 1) put(6, 1.1, 3); return;
  }
  put(long ? 1.9 : 1.6, 0.95, 1); if (base <= 1) { put(s.long * 0.45, 0.8, 2); put(s.long * 0.72, 0.8, 3); } if (base === 0) put(3.6, 1.4, 4);
}

/** One of the blocks. `walls` gets what one bumps into. */
export function* block(to: Set, b: Block, walls: number[], levels: Level[] = [], land: Land = (x, z) => { const v = (x - b.at[0]) * b.up[0] + (z - b.at[1]) * b.up[1]; return b.low + (b.high - b.low) * Math.max(0, Math.min(1, (v + 10) / 20)); }): Generator<void> {
  const look = LOOKS[ownerOf(b)], long = b.stairs > 1, V = b.p.filter((_, i) => i % 2), v0 = Math.min(...V), v1 = Math.max(...V) - (long ? GALLERY : 0), all = parts(b), tallest = Math.max(...all.map((q) => q.top));
  let n = 0;
  for (const q of all) {
    const under = b.low - 2.5;
    if (q.top < tallest - 6) { const p = onto(b, q.p); for (const s of sides(p)) flat(to.wall, s, 0, s.long, under, q.top, look.concrete); lid(to.roof, p, q.top, ROOF); prism(walls, p, under, q.top); continue; } // a low part that the cars stand in
    const edge = (k: number): number => v0 + (b.floors - k) * b.back, lowest = q.top - 0.35 - STOREY * b.floors, wide = cut(cut(q.p, 1, v0 + 1), 1, v0 + DEEP, -1), u0 = Math.min(...wide.map((v) => v[0])), u1 = Math.max(...wide.map((v) => v[0])), bays = Math.max(1, Math.round((u1 - u0) / 7.3)), ends = [all[0] === q, all.at(-1) === q];
    const line = (v: number): Side => across(b, u0, u1, v), body = long ? cut(q.p, 1, v1, -1) : q.p, high = body.filter((v) => v[1] > v1 - 1.2).map((v) => v[0]), front: [number, number] = long ? [Math.min(...body.filter((v) => v[1] > v1 - 0.05).map((v) => v[0])), Math.max(...body.filter((v) => v[1] > v1 - 0.05).map((v) => v[0]))] : [Math.min(...high), Math.max(...high)];
    let entered = false;
    for (let k = b.floors; k >= 1; k--) {
      const y = q.top - 0.35 - STOREY * k, bottom = k === b.floors ? under : y - 0.28, glass = edge(k) + DEEP, p = onto(b, cut(body, 1, glass)), first = !entered && y > b.high - 1.6; n++; if (first) entered = true;
      terraces(to, line(edge(k)), y, bays, look, k === 1, k === 1, n);
      for (const s of sides(p)) {
        const face = s.nx * b.up[0] + s.nz * b.up[1], side = s.nx * b.up[1] - s.nz * b.up[0], top = y + STOREY, foot = !long && y < b.high + STOREY - 1.6 && y > b.high - 1.6;
        if (face < -0.9 && s.long > 8) { if (k === b.floors) under_(to, s, bottom, y, lowest - b.low, bays, look, long); continue; } // the terraces have the wall there
        if (face > 0.9 && long) { if (s.long > 8) { if (k === b.floors) flat(to.wall, s, 0, s.long, bottom, y, look.plinth); } else clad(to, s, 0, s.long, bottom, top, k, look); continue; } // the galleries are in front of it
        const corner = !long && Math.abs(face) <= 0.9 && Math.abs(side) <= 0.98, strip = corner && face < 0;
        if (k === b.floors || foot) { const g = foot ? Math.min(y, land(...onSpot(s, s.long / 2, 0.3)) + 0.45) : Math.min(y, b.low + 0.5); if (g > bottom) flat(to.wall, s, 0, s.long, bottom, g, look.plinth, -0.02); }
        const from = k === b.floors ? Math.min(y, b.low + 0.5) : bottom;
        if (strip) { // tall windows one over another at the slanted corner
          flat(to.wall, s, 0, s.long, from, top, look.metal, -0.04); if (y + 0.6 > land(...onSpot(s, s.long / 2, 0.6))) { pane(to, s, s.long / 2, Math.min(0.95, s.long - 0.45), y + 0.5, y + 2.3, k, -0.03); if (look.field) flat(to.wall, s, s.long / 2 - 0.5, s.long / 2 + 0.5, y - 0.28, y + 0.35, look.field, -0.02); } continue;
        }
        clad(to, s, 0, s.long, from, top, k, look);
        if (corner || s.long < 1.5) continue;
        if (face > 0.9) { if (y > b.high - 1.6) uphill(to, b, s, y, k, front, first, look, land, levels); continue; }
        if (Math.abs(side) > 0.9 && s.long > 5 && ends[side > 0 ? 1 : 0]) { const a = (s.a[0] - b.at[0]) * b.up[0] + (s.a[1] - b.at[1]) * b.up[1], c = (s.b[0] - b.at[0]) * b.up[0] + (s.b[1] - b.at[1]) * b.up[1]; gable(to, s, y, k, b.floors, a > c, look, land, long); }
      }
      yield;
    }
    if (long) { galleries(to, b, across(b, front[0], front[1], v1, true), q.top, look, land, along(b, across(b, front[0], front[1], v1, true).a) < 0 === front[0] < 0 ? [ends[0], ends[1]] : [ends[1], ends[0]], n, levels); yield; }
    // The roof with its edge of metal, out over the top terraces and the galleries, and what stands on it.
    const r = onto(b, cut(q.p, 1, edge(1) + 0.5)); lid(to.roof, r, q.top, ROOF); lid(to.wall, r, q.top - 0.35, look.under, true);
    for (const s of sides(r)) {
      const face = s.nx * b.up[0] + s.nz * b.up[1], deep = face < -0.9 && s.long > 8 ? 0.4 : long && face > 0.9 ? Math.min(0.5, look.edge) : look.edge; flat(to.wall, s, -0.06, s.long + 0.06, q.top + 0.1 - deep, q.top + 0.1, look.metal, 0.07); to.wall.quad(on(s, -0.06, q.top + 0.1, 0.07), on(s, s.long + 0.06, q.top + 0.1, 0.07), on(s, s.long, q.top + 0.1, -0.25), on(s, 0, q.top + 0.1, -0.25), look.metal); to.wall.quad(on(s, 0, q.top + 0.1 - deep), on(s, s.long, q.top + 0.1 - deep), on(s, s.long, q.top + 0.1 - deep, 0.07), on(s, 0, q.top + 0.1 - deep, 0.07), look.under);
      if (s.long > 2) { const m = Math.round(s.long / 1.3); for (let i = 1; i < m; i++) flat(to.wall, s, (i * s.long) / m - 0.018, (i * s.long) / m + 0.018, q.top + 0.1 - deep, q.top + 0.1, look.plinth, 0.085); }
    }
    const vents = Math.max(1, Math.round((q.to - q.from) / 15));
    for (let i = 0; i < vents; i++) { const c = q.from + ((i + 0.5) * (q.to - q.from)) / vents, o = onto(b, [[c - 1.3, 1], [c + 1.3, 1], [c + 1.3, 3.4], [c - 1.3, 3.4]]); for (const s of sides(o)) flat(to.wall, s, 0, s.long, q.top, q.top + 0.7, look.metal); lid(to.roof, o, q.top + 0.7, ROOF); for (const du of [-3, 3.2]) { const [x, z] = onMap(b, c + du, 2); if (c + du > q.from + 1 && c + du < q.to - 1) { to.wall.post(x, q.top, z, 0.3, 0.45, STEEL, 8); to.roof.box(x, q.top + 0.45, z, 1, 0, 0.75, 0.1, 0.75, STEEL); } } }
    // Brackets of concrete carry the lowest terraces out over the slope.
    const f = line(edge(b.floors)), g = b.low - 1;
    if (lowest - b.low > 0.8) for (let k = 0; k <= bays; k++) {
      const t = Math.min(f.long - 0.3, (k * f.long) / bays), z = lowest - 0.28, foot = Math.max(g, z - 4.2), pt = (x: number, h: number, o: number): Vec => on(f, x, h, o);
      to.wall.quad(pt(t, foot, -DEEP), pt(t + 0.3, foot, -DEEP), pt(t + 0.3, z, 0), pt(t, z, 0), look.concrete); to.wall.quad(pt(t, z, -DEEP), pt(t, foot, -DEEP), pt(t, z, 0), pt(t, z, 0), look.concrete); to.wall.quad(pt(t + 0.3, foot, -DEEP), pt(t + 0.3, z, -DEEP), pt(t + 0.3, z, 0), pt(t + 0.3, z, 0), look.under);
    }
    const solid = onto(b, cut(body, 1, edge(b.floors) + DEEP)); prism(walls, solid, under, q.top); prism(walls, onto(b, [[u0, v0], [u1, v0], [u1, v0 + DEEP], [u0, v0 + DEEP]]), lowest - 0.3, lowest + 1);
    yield;
  }
}
/** The wall under the lowest terraces: of concrete, or of standing boards with the dark grilles of the garage in them. */
function under_(to: Set, s: Side, y0: number, y1: number, tall: number, bays: number, look: Look, long: boolean): void {
  if (!long || tall < 2.5) { flat(to.wall, s, 0, s.long, y0, y1, look.concrete); return; }
  boards(to, s, 0, s.long, y0, y1, look.under2, 0, true); const w = s.long / bays, foot = y1 - tall;
  for (let k = 0; k < bays; k++) { const a = k * w + 0.6, b = (k + 1) * w - 0.35, top = Math.min(y1 - 0.8, foot + 2.5); if (top - foot < 1.6) continue; flat(to.wall, s, a, b, foot + 0.9, top, DARK, 0.02); for (let t = a; t < b; t += 0.42) flat(to.wall, s, t, t + 0.12, foot + 0.9, top, look.under2, 0.05); bar(to.wall, s, a - 0.05, b + 0.05, foot + 0.82, foot + 0.94, 0.08, look.concrete); }
}
