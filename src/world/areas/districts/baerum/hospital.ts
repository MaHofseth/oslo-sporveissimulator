/** Bærum sykehus: the brick blocks with their hall of glass, and beside them the white hospital of the 1920s, its wings at angles round a clock tower under a copper dome. */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

type Rect = [number, number, number, number];
type Spot = [number, number];
type F = ReturnType<typeof House.face>;
const box = ([u0, v0, u1, v1]: Rect): Spot[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

/** The brick blocks, seven floors on the slope. */
export function hospital(site: Site): House {
  const m = new House(site); m.deep = 11; const H = (y: number): number => m.h(y), BRICK = '#9a5a43', DARK = '#3a3d3e', GREY = '#c4c6c2', CAP = '#8a6a58';
  const brick: Coat = { wall: BRICK, layer: 'brick', roof: '#6c6e6c', edge: '#b9b7b0', over: 0.08 }, metal: Coat = { wall: GREY, roof: '#6c6e6c', edge: '#a9aca9', over: 0.08 }, low: Coat = { ...brick, edge: '#5e5a56' };
  /** Upright strips of windows with pale sheets between the floors, and piers of brick between the strips. */
  const strips = (f: F, top: number, foot: number, a = 0.8, b = f.len - 0.8): void => { const n = Math.round((b - a) / 3.7); for (let i = 0; i < n; i++) { const x = a + ((b - a) * (i + 0.5)) / n; for (let y = top - 2.9; y > foot; y -= 3.45) { m.panel('stone', f, x - 1.2, x + 1.2, H(y - 1.2), H(y), 0.05, GREY); m.panel('glass', f, x - 1.2, x + 1.2, H(y), H(y + 1.7), 0.03, (i * 5 + Math.round(y)) % 4 ? '#c3ced2' : '#efede4', 0.92, PANE.two); } } };
  /** Windows in long bands. */
  const bands = (f: F, top: number, foot: number, a = 0.8, b = f.len - 0.8, floor = 3.45): void => { if (b - a < 2) return; const n = Math.max(1, Math.round((b - a) / 2.4)), w = (b - a) / n; for (let y = top - 2.7; y > foot; y -= floor) { m.panel('stone', f, a, b, H(y), H(y + 1.6), 0.02, DARK); for (let i = 0; i < n; i++) m.panel('glass', f, a + i * w + 0.07, a + (i + 1) * w - 0.07, H(y + 0.08), H(y + 1.52), 0.04, (i * 7 + Math.round(y)) % 4 ? '#bccad0' : '#eceae2', 0.92, PANE.two); } };
  /** The house for the machines on a roof, with sides that lean inwards. */
  const cap = ([u0, v0, u1, v1]: Rect, y: number, top: number): void => { const o = box([u0, v0, u1, v1]), i = box([u0 + 1.6, v0 + 1.6, u1 - 1.6, v1 - 1.6]); m.loft(o, H(y - 0.2), i, H(top), CAP); m.cap(i, H(top), '#77706a'); };

  // ---------- the two tall blocks, set a step apart ----------
  { const w = m.flatted(box([-18.6, -31.4, 4.4, 22.6]), 21.3, brick); strips(w[1], 21.3, 0, 1, 53); strips(w[3], 21.3, 7.6, 1, 53); cap([-16, -29.5, 2.4, 3.6], 21.3, 24.3); cap([-13.4, 4.6, 2, 19.6], 21.3, 22.4); }
  { const w = m.flatted(box([-10.2, -81.6, 13.4, -26]), 21.3, brick); strips(w[1], 21.3, 14, 42.8, 54); strips(w[1], 21.3, 8.5, 1, 42.8); strips(w[3], 21.3, 11.6, 6, 55); strips(w[3], 11.6, 0, 10, 43); bands(w[0], 21.3, 11); cap([-7.6, -61.5, 11, -27.6], 21.3, 24.6); cap([-7.6, -79, 11, -62], 21.3, 22.4); }
  // The stairs between them and the block to the north, in pale sheets.
  { const w = m.flatted(box([-13.4, 22.4, 5.4, 34.2]), 22.8, metal); bands(w[1], 22.8, 1); bands(w[3], 22.8, 8); }
  { const w = m.flatted(box([-13, 34, 10.6, 87.7]), 14.2, metal); bands(w[1], 14.2, 8, 1, 29); bands(w[1], 14.2, 2.5, 30.6, 52.8); for (const f of [w[0], w[2]]) bands(f, 14.2, 7.6); bands(w[3], 14.2, 3, 1, 29.6); bands(w[3], 14.2, 7.6, 30.2, 53); m.flatted(box([-7, 38.4, 4.4, 76.6]), 17, { ...metal, wall: '#a9acaa' }); }

  // ---------- the hall of glass along the front ----------
  { const w = m.flatted(box([-24.2, -26, -12.8, 57.8]), 7.3, { wall: '#d5d6d0', roof: '#6c6e6c', edge: '#4e6663', over: 0.7 }), f = w[3]; for (const [a, b, n] of [[0.6, 20, 9], [20.6, 62, 19]]) { m.panel('stone', f, a, b, H(0), H(6.7), 0.03, '#38504e'); m.lights(f, a, b, n, (b - a) / n - 0.14, 0.15, 3.3, PANE.curtain, undefined, 0.06); m.lights(f, a, b, n, (b - a) / n - 0.14, 3.45, 6.6, PANE.curtain, undefined, 0.06); } m.panel('glass', f, 44, 47.4, H(0), H(2.6), 0.09, '#ffffff', 0.9, PANE.room); m.slab('stone', f, 41.6, 49.8, H(3), H(3.25), 0, 3.2, '#4e6663'); bands(f, 7.3, 0, 63, 83, 3.4); bands(w[2], 7.3, 3, 0.6, 10.8); }

  // ---------- the low houses ----------
  // Round the yard to the south-west.
  { const w = m.flatted(box([-51.8, -87.7, -23.4, -25.3]), 7.4, low); bands(w[3], 7.4, 0); bands(w[0], 7.4, -5); bands(w[2], 7.4, 0); bands(w[1], 7.4, -3, 15.6, 46.4); const t = m.flatted(box([-46.4, -76.4, -28, -38.2]), 11.1, low, 7); for (const f of t) bands(f, 11.1, 8); }
  { const w = m.flatted(box([-23.6, -87.7, 24.5, -73.8]), 7.4, low); bands(w[0], 7.4, -5); bands(w[1], 7.4, -5); bands(w[2], 7.4, -3, 34.6, 47); m.flatted(box([-23.6, -38.6, -10, -25.4]), 7.6, low); m.flatted(box([-28.2, -85.4, -8, -80.6]), 9, low, 7); }
  { const w = m.flatted(box([13.2, -74, 24.5, -38]), 8, low); bands(w[1], 8, -5); }
  // The wing to the east with its upper floor set back, and the way over to the old hospital.
  { const w = m.flatted(box([10, -39.3, 38.4, -13.9]), 13, brick); bands(w[2], 13, 0); bands(w[1], 13, -3); bands(w[0], 13, -4, 14.8, 28); const t = m.flatted(box([16.6, -34.2, 35.2, -21.6]), 16.5, { ...brick, wall: '#8c8580', layer: 'stone' }, 12.8); for (const f of t) bands(f, 16.5, 13, 0.6, f.len - 0.6); }
  { const w = m.flatted(box([38.2, -31.3, 44.7, -22.9]), 10.2, metal); for (const f of [w[0], w[2]]) m.lights(f, 0.4, 6.1, 3, 1.75, 6.4, 9.2, PANE.curtain, DARK); }
  // The long low wing to the north-east.
  { const w = m.flatted(box([10.4, 41, 51.7, 57.6]), 7.2, low); for (const f of [w[0], w[1], w[2]]) bands(f, 7.2, 0); m.flatted(box([5.2, 22.7, 10.4, 33.2]), 4.4, low); }
  return m;
}

/** The old hospital, and the long house at the back of its yard. */
export function clocktower(site: Site): House {
  const m = new House(site); m.deep = 8; const H = (y: number): number => m.h(y), WHITE = '#ece9df', ROOF = '#4a3c37', TRIM = '#dcd8cc', GREEN = '#5f9484', WOOD = '#4b3b33', LEAD = '#59646c', IRON = '#2e2f2f';
  const white: Coat = { wall: WHITE, roof: ROOF, edge: TRIM, over: 0.1 }, wood: Coat = { wall: WOOD, roof: ROOF, edge: WOOD, over: 0.12 };
  /** How an end of a wing is closed: its roof slopes from `cut` metres up, and meets the ridge `far` metres in. A plain gable has none. */
  type End = { far: number; cut?: number } | undefined;
  /** A wing from the corner `o` along `d`, `long` by `wide` metres, its body to the left of `d`. Gives its walls (along, far end, back along, near end) and the spot a metres along and b across. */
  const wing = (o: Spot, d: Spot, long: number, wide: number, eaves: number, ridge: number, near: End, far: End): { w: F[]; p: (a: number, b: number) => Spot } => {
    const n = Math.hypot(d[0], d[1]), c = d[0] / n, s = d[1] / n, p = (a: number, b: number): Spot => [o[0] + a * c - b * s, o[1] + a * s + b * c], k = (ridge - eaves) / (wide / 2), out = 0.5, lowest = eaves - k * out + 0.12, plan = [p(0, 0), p(long, 0), p(long, wide), p(0, wide)], w = m.shell(plan, eaves, white), P = (a: number, b: number, y: number): [number, number, number] => [...p(a, b), y];
    m.prism(plan, H(-8), H(eaves)); const mid = wide / 2, end = (e: End): { y: number; b: number; r: number } => (e ? { y: e.cut ?? lowest, b: e.cut === undefined ? -out : (e.cut - eaves) / k, r: e.far } : { y: ridge, b: mid, r: -0.3 }), A = end(near), Z = end(far);
    m.tilt([P(-out, -out, lowest), P(long + out, -out, lowest), P(long + out, Z.b, Z.y), P(long - Z.r, mid, ridge), P(A.r, mid, ridge), P(-out, A.b, A.y)], ROOF); m.tilt([P(long + out, wide + out, lowest), P(-out, wide + out, lowest), P(-out, wide - A.b, A.y), P(A.r, mid, ridge), P(long - Z.r, mid, ridge), P(long + out, wide - Z.b, Z.y)], ROOF);
    if (far) m.tilt([P(long + out, Z.b, Z.y), P(long + out, wide - Z.b, Z.y), P(long - Z.r, mid, ridge)], ROOF); if (near) m.tilt([P(-out, wide - A.b, A.y), P(-out, A.b, A.y), P(A.r, mid, ridge)], ROOF);
    for (const [f, e] of [[w[1], far], [w[3], near]] as const) if (!e || e.cut !== undefined) { const y = e?.cut ?? ridge, b = e ? (y - eaves) / k : mid; m.shape('stone', f, [[0, H(eaves)], [wide, H(eaves)], [wide - b, H(y)], [b, H(y)]], 0, WHITE); for (const [q, r] of [[[-out, lowest], [b, y]], [[wide - b, y], [wide + out, lowest]]]) m.rake('stone', f, [q[0], H(q[1])], [r[0], H(r[1])], 0.3, 0.02, out + 0.04, TRIM); }
    for (const f of w) m.slab('stone', f, -0.3, f.len + 0.3, H(eaves - 0.32), H(eaves), 0, 0.3, TRIM); return { w, p };
  };
  /** Rows of windows in pairs of tall panes, one row for each height. */
  const rows = (f: F, ys: readonly number[], a = 1, b = f.len - 1, w = 1.25, h = 2): void => { const n = Math.max(1, Math.round((b - a) / 2.9)); for (const y of ys) for (let i = 0; i < n; i++) { const x = a + ((b - a) * (i + 0.5)) / n; m.panel('stone', f, x - w / 2 - 0.1, x + w / 2 + 0.1, H(y - 0.1), H(y + h + 0.1), 0.03, '#f4f2ea'); m.panel('glass', f, x - w / 2, x + w / 2, H(y), H(y + h), 0.05, '#ffffff', 0.86 + 0.035 * ((i * 5 + Math.round(y)) % 4), PANE.two); } };
  const stack = ([u, v]: Spot, y0: number, y1: number): void => { m.box('stone', [u - 0.55, v - 0.4, u + 0.55, v + 0.4], H(y0), H(y1), '#8e8a82'); m.box('stone', [u - 0.7, v - 0.55, u + 0.7, v + 0.55], H(y1), H(y1 + 0.18), IRON); };

  // ---------- the great wing, four floors and a row of small windows under the eaves ----------
  { const { w, p } = wing([17.6, -45], [0, 1], 42.6, 16.9, 17.2, 23, { far: 6 }, { far: 6.5 }); for (const f of [w[0], w[2], w[3]]) { rows(f, [12.6, 9.2, 5.8, 2.4, -1], 1, f.len - 1, 1.25, 1.9); m.panel('stone', f, 0.2, f.len - 0.2, H(15.4), H(16.85), 0.03, WOOD); m.lights(f, 1, f.len - 1, Math.round((f.len - 2) / 2.9), 1.1, 15.6, 16.7, PANE.two, '#f4f2ea', 0.05); }
    for (const a of [9, 17, 25, 33]) stack(p(a, 8.45), 21, 24.2); for (let i = 0; i < 9; i++) { const x = 3.9 + i * 4.3; for (const f of [w[0], w[2]]) { m.panel('stone', f, x - 0.05, x + 0.05, H(11.5), H(12.3), 0.05, IRON); m.panel('stone', f, x - 0.3, x + 0.3, H(11.95), H(12.05), 0.05, IRON); } }
    const f = w[2]; m.arched(f, 32.4, 2, 2, 5.1, WOOD, '#d2cec2'); for (const x of [30.6, 34.2]) m.post(m.at(f, x, 0, 1.9)[0], m.at(f, x, 0, 1.9)[2], H(0), H(5.3), 0.12, WHITE); const e = (x: number, o: number, y: number): [number, number, number] => { const q = m.at(f, x, 0, o); return [q[0], q[2], y]; }; m.tilt([e(30, 2.4, 5.2), e(34.8, 2.4, 5.2), e(33.6, 0, 6.7), e(31.2, 0, 6.7)], '#7b4032'); }
  // ---------- the wing from its corner to the tower ----------
  { const { w, p } = wing([6.5, 4.7], [-26.4, 14.6], 30.2, 16.1, 13.4, 19.3, undefined, undefined); rows(w[0], [10.4, 6.9, 3.4, 0], 1, 29); rows(w[2], [10.4, 6.9, 3.6], 8, 23); m.shape('stone', w[1], [[0, H(8)], [9, H(8)], [9, H(18.5)], [8, H(19.3)], [0, H(13.4)]], 0.01, WHITE); for (const a of [6, 14, 21]) stack(p(a, 8.05), 17.6, 20.6); for (const a of [5, 9.5, 14, 18.5, 23]) m.dormer(w[0], a, 1.7, 13.9, 15.9, -1, 2.2, wood, PANE.two, '#f4f2ea'); }
  // ---------- the wing to the south ----------
  { const { w, p } = wing([19.2, -14.9], [1, 0], 43.9, 17.3, 11, 15.6, { far: 8 }, { far: 8 }); for (const f of [w[0], w[2]]) rows(f, [8, 4.6, 1.2, -2.2]); rows(w[1], [8, 4.6, 1.2, -2.2]); for (const a of [12, 18, 24, 30, 36]) stack(p(a, 8.65), 14, 16.8); m.flatted([[14.2, -11.8], [19.6, -11.8], [19.6, -3.2], [14.2, -3.2]], 10.2, white); }

  // ---------- the wing with the great gable, its bays of glass towards the road ----------
  { const { w, p } = wing([-32.9, -16.5], [11.5, 18.2], 21.4, 16.1, 11, 18.2, { far: 2.4, cut: 15.4 }, { far: 6 }), g = w[3], f = w[2]; for (const y of [4.7, 8]) for (const [x, c, k] of [[5.1, 1.5, PANE.two], [7.9, 2.3, PANE.three], [10.6, 1.4, PANE.two]] as const) m.lights(g, x - c / 2 - 0.1, x + c / 2 + 0.1, 1, c, y, y + 2.2, k, '#f4f2ea');
    for (const x of [6, 8.05, 10.1]) m.arched(g, x, 1.35, 11.4, 13.3, PANE.two, WHITE); for (const x of [6.7, 9.4]) { m.panel('stone', g, x - 0.05, x + 0.05, H(10.4), H(11.2), 0.05, IRON); m.panel('stone', g, x - 0.3, x + 0.3, H(10.8), H(10.92), 0.05, IRON); }
    rows(f, [7.9], 0.8, 20.6); rows(w[0], [7.9, 4.7], 0.8, 20.6); for (const a of [7.4, 10.2, 13]) m.dormer(f, a, 1.8, 11.8, 14, -0.9, 3, { ...wood, roof: '#3f3835' }, PANE.two, '#f4f2ea'); for (const a of [4, 9.5, 15]) stack(p(a, 8.05), 17, 19.6);
    for (const x of [6, 14.6]) { const q = (r: number): Spot[] => ([[2.5, 0], [2.5, 1.3], [1.3, 2.6], [-1.3, 2.6], [-2.5, 1.3], [-2.5, 0]] as const).map(([a, b]): Spot => { const t = m.at(f, x - a * r, 0, b * r); return [t[0], t[2]]; }).reverse(), base = q(1), roof = q(1.14), b = m.flatted(base, 6.3, { ...white, roof: LEAD, edge: LEAD }); for (const s of b) if (s.len > 1.2) m.lights(s, 0.1, s.len - 0.1, Math.round(s.len / 1.2), 1, 4.3, 6, PANE.one, '#5f6a6e'); m.loft(roof, H(6.3), q(0.2), H(7.7), LEAD); m.cap(q(0.2), H(7.7), LEAD); } }

  // ---------- the wing to the north-east, with a long attic of dark wood on either side ----------
  { const { w, p } = wing([-31, 25.6], [-23.3, 19.4], 30.3, 14, 11.3, 16.6, { far: 4 }, { far: 5 }); for (const f of [w[0], w[2]]) { rows(f, [8.2, 4.9, 1.6], 0.8, 29.5); const long: Spot[] = ([[24.5, -0.7], [6, -0.7], [6, -4.6], [24.5, -4.6]] as const).map(([x, o]): Spot => { const t = m.at(f, x, 0, o); return [t[0], t[2]]; }), q = m.flatted(long.reverse(), 14.5, wood, 11.4), front = q.reduce((a, b) => (Math.hypot(m.at(a, a.len / 2, 0, 0)[0] - m.at(f, 15.2, 0, 0)[0], m.at(a, a.len / 2, 0, 0)[2] - m.at(f, 15.2, 0, 0)[2]) < Math.hypot(m.at(b, b.len / 2, 0, 0)[0] - m.at(f, 15.2, 0, 0)[0], m.at(b, b.len / 2, 0, 0)[2] - m.at(f, 15.2, 0, 0)[2]) ? a : b)); m.lights(front, 0.4, front.len - 0.4, 6, 1.3, 12.5, 14.1, PANE.two, '#f4f2ea'); }
    const e = w[1]; for (const y of [8.2, 4.9, 1.6]) { m.lights(e, 1, 5, 1, 1.5, y, y + 2.1, PANE.two, '#f4f2ea'); m.lights(e, 9, 13, 1, 1.5, y, y + 2.1, PANE.two, '#f4f2ea'); m.panel('stone', e, 6, 8, H(y - 0.4), H(y + 2.2), 0.02, '#8d8a83'); m.panel('glass', e, 6.3, 7.7, H(y - 0.3), H(y + 1.9), 0.03, '#ffffff', 0.9, PANE.two); m.slab('stone', e, 5.8, 8.2, H(y - 0.5), H(y - 0.35), 0, 0.5, '#cfcbc0'); m.slab('stone', e, 5.8, 8.2, H(y + 0.5), H(y + 0.58), 0.45, 0.5, IRON); for (let i = 0; i <= 8; i++) m.slab('stone', e, 5.8 + i * 0.29, 5.84 + i * 0.29, H(y - 0.35), H(y + 0.5), 0.45, 0.49, IRON); }
    m.dormer(e, 7, 1.9, 11.9, 14, -0.9, 3, wood, PANE.two, '#f4f2ea'); for (const a of [8, 16, 24]) stack(p(a, 7), 15.4, 18);
    // The low part between it and the tower: a flat edge to the south, then a long slope up to its ridge.
    m.flatted([p(-10.6, 1.2), p(0.2, 1.2), p(0.2, 5), p(-10.6, 5)], 7.1, white); m.shell([p(-10.6, 4.9), p(0.3, 4.9), p(0.3, 14), p(-10.6, 14)], 7, white); m.prism([p(-10.6, 4.9), p(0.3, 4.9), p(0.3, 14), p(-10.6, 14)], H(-8), H(10)); const P = (a: number, b: number, y: number): [number, number, number] => [...p(a, b), y];
    m.tilt([P(-10.6, 4.6, 7), P(3, 4.6, 7), P(3, 10, 14.4), P(-10.6, 10, 14.4)], ROOF); m.tilt([P(3, 14.4, 9.9), P(-7.2, 14.4, 9.9), P(-7.2, 10, 14.4), P(3, 10, 14.4)], ROOF); const back = House.face(p(0, 14), p(-6.8, 14)); m.panel('stone', back, 0, 6.8, H(-4), H(10.3), 0.01, WHITE); m.lights(back, 0.2, 6.6, 3, 1.2, 7.4, 9.3, PANE.two, '#f4f2ea', 0.05); m.arched(back, 3.4, 2, 3.8, 5.4, PANE.two, WHITE, 0.08); }

  // ---------- the clock tower ----------
  { const n = Math.hypot(26.4, 14.6), c = -26.4 / n, s = 14.6 / n, p = (a: number, b: number): Spot => [6.5 + a * c - b * s, 4.7 + a * s + b * c], sq = (r: number): Spot[] => [p(30.1 - r, 12.6 - r), p(30.1 + r, 12.6 - r), p(30.1 + r, 12.6 + r), p(30.1 - r, 12.6 + r)], t = p(30.1, 12.6), body = sq(3.55), w = m.shell(body, 24.4, white); m.prism(body, H(-8), H(24.4));
    m.loft(sq(4), H(24.3), sq(4), H(24.55), IRON); m.loft(sq(4), H(24.55), sq(2.7), H(25.5), GREEN); m.loft(sq(2.7), H(25.5), sq(1.5), H(26.8), GREEN);
    for (const f of w) { m.panel('stone', f, 2.35, 4.75, H(20.9), H(23.3), 0.05, '#77705f'); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, x = 3.55 + 0.95 * Math.sin(a), y = 22.1 + 0.95 * Math.cos(a); m.panel('stone', f, x - 0.1, x + 0.1, H(y - 0.13), H(y + 0.13), 0.08, '#d9c98f'); } m.panel('stone', f, 3.5, 3.6, H(22.1), H(22.95), 0.09, '#e6d79c'); m.panel('stone', f, 3.55, 4.15, H(22.05), H(22.15), 0.09, '#e6d79c'); m.lights(f, 2.9, 4.2, 1, 0.6, 16.6, 18.2, PANE.two, '#f4f2ea'); m.lights(f, 2.9, 4.2, 1, 0.6, 12.4, 13.8, PANE.two, '#f4f2ea'); }
    m.lathe('stone', t, [[1.55, H(26)], [2.05, H(27)], [2.2, H(27.9)], [1.95, H(28.9)], [1.3, H(29.7)], [1.1, H(30.1)]], GREEN, 12); m.lathe('stone', t, [[0.55, H(30)], [0.55, H(31.9)]], '#33413c', 8); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * Math.PI; m.post(t[0] + 0.9 * Math.cos(a), t[1] + 0.9 * Math.sin(a), H(30), H(31.9), 0.12, GREEN); }
    m.lathe('stone', t, [[1.15, H(31.8)], [1.2, H(32.1)], [1.05, H(33)], [0.55, H(33.8)], [0.16, H(34.6)], [0.1, H(35.2)]], GREEN, 12); m.lathe('stone', t, [[0.05, H(35.1)], [0.22, H(35.35)], [0.05, H(35.6)], [0.04, H(37.4)]], '#b79c4c', 6);
    // The wall in steps beside it.
    for (let i = 0; i < 4; i++) { const a = p(26.6 - i * 1.3, 13); m.box('stone', [a[0] - 0.65, a[1] - 0.65, a[0] + 0.65, a[1] + 0.65], H(12), H(20.4 - i * 1), WHITE); } }

  // ---------- the long house at the back, its yard, and the tall chimney ----------
  { const O: Spot = [-24.6, -39.56], D: Spot = [-0.8412, 0.5407], q = (a: number, b: number): Spot => [O[0] + a * D[0] - b * D[1], O[1] + a * D[1] + b * D[0]], quad = (a0: number, b0: number, a1: number, b1: number): Spot[] => [q(a0, b0), q(a1, b0), q(a1, b1), q(a0, b1)];
    const { w } = wing(q(-21.4, 1.3), D, 47.6, 9.8, 10.7, 14.4, undefined, undefined); for (const f of [w[0], w[2]]) rows(f, [8, 4.6], 1, 46.6, 1.2, 1.7); rows(w[1], [8, 4.6], 1, 8.8, 1.2, 1.7); rows(w[3], [8, 4.6], 1, 8.8, 1.2, 1.7);
    for (const [a0, b0, a1, b1, y] of [[-20.6, -1.2, 26.2, 1.5, 7.6], [14, -5.3, 26.2, -1.1, 7], [-1.6, 11, 11.9, 15.9, 9.4]]) { const f = m.flatted(quad(a0, b0, a1, b1), y, white); rows(b0 > 5 ? f[2] : f[0], [y - 3], 0.8, a1 - a0 - 0.8, 1.2, 1.6); }
    m.flatted([q(-20.8, -1.1), q(-23.2, -3.1), q(-26.2, -10.4), q(-24.1, -9), q(-19.3, -15.9), q(-17.9, -15), q(-22.1, -8.7), q(-19, -1.2)], 6.4, white); m.lathe('stone', q(8.4, 12.6), [[1.05, H(8)], [0.85, H(35.6)], [0.95, H(35.7)], [0.95, H(36.2)]], '#3c3f40', 12); }
  return m;
}
