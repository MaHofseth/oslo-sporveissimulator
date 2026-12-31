/** Draws the cuttings and tunnels of cut.ts: walls, portals, railings, and the insides with their lamps. */
import { mark, railing, CONCRETE, type Works } from '../decks/model';
import { Deck, out, type Rail, type Station } from '../decks';
import { land, placeAt, surface } from '../land';
import { Mesher, rgb, type RGB, type Vec } from '../mesh';
import type { Cut } from './cut';

const COPING = rgb('#b9b6ad'), DARK = rgb('#8d8a83');
/** Inside the tunnels colours are fixed, as if lit by their own lamps: neither sun nor clouds reach them, and the weather makes no difference. */
const INSIDE = { wall: '#8f8c84', roof: '#6d6b66', floor: '#5a5854' }, LAMPS = 9;
const WALL = 0.35; // thickness of what shows on top of a wall
/** The earth behind a crack too low for a wall, in the colour of rough grass: the step itself is drawn with the ground (rims in ../seams.ts). */
const EARTH = rgb('#7a7f57');
/** A wall's top lies even over dips in the land this many metres to either side, and is rounded off over so many; but no higher over the land than so much. */
const EVEN = 5, ROUND = 3, LIFT = 1, /** And where it falls more than so much within half of that, it ends upright. */ TIP = 0.6;
/** A shorter railing than this is a loose piece in the air. */
const SHORT = 4;
/** Land less than this over a floor needs no wall, and a stretch of wall that gets no higher than this anywhere is a step in the grass. */
const CRACK = 0.25, SLIGHT = 0.9, /** And from this height on a wall begins upright, not as a needle in the grass; so high it stands over a drop to another's floor. */ BLUNT = 0.5, PARAPET = 1, /** And so far behind the step that the ground draws there it is closed once more, where that is not true to the last centimetre. */ LAST = 0.06;

/** The land of the place there alone, going over into the height `y` along its edges: what closes a floor is no higher than that, or it would stand across a track that goes on in a tunnel there, or beside it in another. */
const own = (x: number, z: number, y: number): number => placeAt(x, z)?.surface(x, z, y) ?? y;
/** Metres the land beside a wall may bend between two places on its line before there is one more between them, and how close together they may come. */
const /** So much higher at least the floor beside must be to count as what stands up on the wall: else tracks may go over from the one to the other. */ STEP = 0.3, /** Of one that is less, no more than this: only the crack is closed, and nothing stands up. */ LOW = 0.24, BEND = 0.12, CLOSE = 0.6, /** But where it steps, as at the edge of the place's own land, so close. */ STEPS = 0.08, /** And how much it may bend at a wall that ends under the edge of the ground. */ SLIT = 0.03;
/** Metres outside the edge of a floor at which one beside it is looked for: the first is just behind the wall. */
const STRIP = [WALL + 0.1, 0.6, 0.75, 0.9] as const;
/** So far out from the edge of a floor that of another may begin: between the two is a strip of land, or the one reaches in under the other. */
const BESIDE = [-0.3, -0.15, 0.02, 0.15, 0.3, 0.45] as const;
/** And no more than so much lower than this one: further down is another line's, with walls of its own. */
const NEXT = 1;
/** Metres past the end of a floor at which the land there is asked for: up to 5 cm on it is still the floor (Deck.find). */
const PAST = 0.12;
/** Those places, and more where the land beside the wall bends: else its top would run straight from one to the next, and leave a gap under the land. */
function followed(deck: Deck, l: readonly Station[], land: (q: Station) => number, bend = BEND): Station[] {
  const all: Station[] = [l[0]], ys = new Map<Station, number>(), y = (q: Station): number => { let v = ys.get(q); if (v === undefined) ys.set(q, v = land(q)); return v; };
  const fill = (a: Station, b: Station): void => {
    if (b.s - a.s > CLOSE * 2 || (b.s - a.s > STEPS * 2 && Math.abs(y(b) - y(a)) > b.s - a.s)) { let far = bend, at: Station | undefined; for (const t of [0.25, 0.5, 0.75]) { const q = deck.at(a.s + (b.s - a.s) * t), off = Math.abs(y(q) - y(a) - (y(b) - y(a)) * t); if (off > far) { far = off; at = q; } } if (at) { fill(a, at); fill(at, b); return; } }
    all.push(b);
  };
  for (let i = 1; i < l.length; i++) fill(l[i - 1], l[i]); return all;
}

/** How high the top of a wall is at places along it, where the land behind is as high as `raw`: over its dips, not up and down with each hump. Only where it stands `free`, and no bridge lies on it. */
export function evened(s: readonly number[], raw: readonly number[], free: readonly boolean[]): number[] {
  const out = [...raw];
  for (let i = 0; i < s.length; i++) {
    if (!free[i]) continue; let j = i; while (j + 1 < s.length && free[j + 1]) j++;
    const over = (by: number, put: (a: number, b: number) => void): void => { let a = i, b = i; for (let k = i; k <= j; k++) { while (s[a] < s[k] - by) a++; while (b < j && s[b + 1] <= s[k] + by) b++; put(a, b); } };
    const high: number[] = [], low: number[] = [], wide: number[] = [], mean: number[] = [];
    over(EVEN, (a, b) => { let y = -Infinity; for (let k = a; k <= b; k++) y = Math.max(y, raw[k]); high.push(y); });
    over(EVEN, (a, b) => { let y = Infinity; for (let k = a; k <= b; k++) y = Math.min(y, high[k - i]); low.push(y); });
    over(ROUND, (a, b) => { let y = -Infinity; for (let k = a; k <= b; k++) y = Math.max(y, low[k - i]); wide.push(y); }); // so that the mean of it is nowhere under the land
    over(ROUND, (a, b) => { let y = 0, w = 0; for (let k = a; k <= b; k++) { const m = (s[Math.min(j, k + 1)] - s[Math.max(i, k - 1)]) || 1e-6; y += wide[k - i] * m; w += m; } mean.push(y / w); }); // places lie closer where the land bends
    for (let k = i; k <= j; k++) { const by = Math.min(1, (s[k] - s[i]) / ROUND, (s[j] - s[k]) / ROUND); out[k] = raw[k] + Math.max(0, Math.min(LIFT, mean[k - i] - raw[k])) * by; }
    i = j;
  }
  return out;
}

/** Walls, mouths and insides of one cutting. `inner` takes the insides of tunnels. */
export function drawCut(to: Works, inner: Mesher, cut: Cut): void { const steps = cutting(to, inner, cut); while (!steps.next().done); }
/** The same a little at a time, for a long one. */
export function* cutting(to: Works, inner: Mesher, cut: Cut): Generator<void> {
  const { plan, deck } = cut, top = (x: number, z: number, y: number): number => surface(x, z, y), edge = (q: Station, side: number): number => (side < 0 ? -q.l : q.r);
  for (const { open, from, to: till, stations } of cut.parts) {
    if (!open) { tunnel(to, inner, cut, from, till, stations); yield; continue; }
    for (const side of [-1, 1] as const) {
      /** What stands up on the wall there: the land, or the floor of the cutting beside this one, which may begin only behind the wall's thickness. */
      const floor = (q: Station, by: number): number | undefined => { const p = out(q, edge(q, side) + side * by), f = placeAt(p[0], p[2])?.floor(p[0], p[2]); return f && f.cut !== cut ? f.y : undefined; };
/** How far out the floor beside begins, if it lies higher: between the two there may be a strip of land less than a metre wide, whose few points would cut the wall's top into teeth. */
      const reach = (q: Station): number | undefined => STRIP.find((by) => { const f = floor(q, by); return f !== undefined && f > q.y + STEP; });
      const land = (q: Station): number => { const p = out(q, edge(q, side) + side * 0.2); const h = top(p[0], p[2], q.y), f = floor(q, reach(q) ?? STRIP[0]);
        // Where the floor of another lies right behind the wall, at another height, the land there is dug away: that floor is all there is to hold up, or to stand on (Brynseng).
        const by = plan.kind === 'plain' ? floor(q, 0.2) : undefined; if (by !== undefined && f !== undefined && Math.max(by, f) < h && Math.abs(f - q.y) > NEXT) return f; return f !== undefined && f > h ? (f > q.y + STEP ? f : Math.max(h, Math.min(f, q.y + LOW))) : h; };
      /** The edge of the ground there, as it is drawn: where a road lies on the wall its face goes on up to that, as a slit under it would show the sky. */
      const brim = (q: Station): number => { const p = out(q, edge(q, side) + side * 0.02); return top(p[0], p[2], q.y); };
      const l = followed(deck, followed(deck, stations, land), (q) => (cut.walled(side, q.s) && cut.carries(side, q.s, top) ? brim(q) : land(q)), SLIT);
      // Where a low wall begins or ends its places lie close, so that it can end upright there.
      if (plan.kind === 'plain') for (let i = l.length - 1; i > 0; i--) { const a = l[i - 1], b = l[i], n = Math.ceil((b.s - a.s) / CLOSE); if (n > 1 && land(a) - a.y < BLUNT !== land(b) - b.y < BLUNT) l.splice(i, 0, ...Array.from({ length: n - 1 }, (_, k) => deck.at(a.s + ((b.s - a.s) * (k + 1)) / n))); }
      const raw = l.map(land), free = l.map((q) => cut.walled(side, q.s) && !cut.carries(side, q.s, top)), tops = plan.kind === 'plain' ? evened(l.map((q) => q.s), raw, free) : raw; // not where tracks come in over a wall that is low there, as at Sinsen
      // A stretch that is low all along has none: a loose slab in the grass.
      if (plan.kind === 'plain') for (let i = 0; i < l.length; i++) { if (!free[i] || tops[i] - l[i].y < CRACK) continue; let j = i, most = 0; for (; j < l.length && free[j] && tops[j] - l[j].y >= CRACK; j++) most = Math.max(most, raw[j] - l[j].y); if (most < SLIGHT && (i === 0 || free[i - 1]) && (j === l.length || free[j])) for (let k = i; k < j; k++) tops[k] = Math.min(raw[k], l[k].y + CRACK - 0.01); i = j - 1; }
      if (plan.kind === 'plain') for (const way of [1, -1]) for (let i = way > 0 ? 0 : l.length - 1, tail = true; i >= 0 && i < l.length; i += way) { const h = tops[i] - l[i].y; tail = free[i] && h < BLUNT && (tail || h < CRACK); if (h < CRACK) continue; if (tail) tops[i] = Math.min(raw[i], l[i].y + CRACK - 0.01); }
      yield;
      for (let i = 1; i < l.length; i++) {
        if (i % 8 === 0) yield;
        // Its face is towards the middle, and what shows of its back above the ground away from it.
        const mid = (l[i - 1].s + l[i].s) / 2, flush = cut.carries(side, mid, top), bare = !cut.walled(side, mid);
        const [n, m] = side > 0 ? [i - 1, i] : [i, i - 1], [p, q] = [l[n], l[m]], [ya, yb] = flush ? [raw[n], raw[m]] : [tops[n], tops[m]], w = (q: Station): number => edge(q, side);
        // Where the land steps down, as at the edge of a place's own, the wall ends upright: its coping would run down the step as a white strip (Manglerud).
        const ends = plan.kind === 'plain' && Math.min(ya - p.y, yb - q.y) < CRACK && Math.min(ya - p.y, yb - q.y) > -CRACK && Math.max(ya - p.y, yb - q.y) >= BLUNT && Math.abs(p.s - q.s) < SHORT / 2;
        const falls = !flush && !bare && ((Math.abs(ya - yb) > TIP && Math.abs(p.s - q.s) < TIP / 2) || ends), on = (o: Station, from: Station): Station => deck.at(o.s + Math.sign(o.s - from.s) * PAST), a = falls && ya < yb ? on(p, q) : p, b = falls && ya > yb ? on(q, p) : q, fall = falls ? (ya < yb ? a : b) : undefined, [A, B] = falls ? [Math.max(ya, yb), Math.max(ya, yb)] : [ya, yb];
        if (bare) { // no wall, but nothing to look through either: the land bends every 5 m, so in short pieces
          const n = Math.ceil(Math.abs(b.s - a.s)), at = Array.from({ length: n + 1 }, (_, k) => deck.at(a.s + ((b.s - a.s) * k) / n));
          // Up to the land, or to the floor of another a step higher that begins there, and down to whatever lies lower; but not where the land only just begins to rise: tracks may go over there.
          const up = (q: Station): number => { const p = out(q, w(q)); return own(p[0], p[2], q.y) - q.y; }, next = (q: Station): number[] => BESIDE.map((by) => (floor(q, by) ?? q.y) - q.y).filter((y) => Math.abs(y) < NEXT);
          const low = (q: Station): number => Math.min(0, up(q), brim(q) - q.y, ...next(q)) - 0.2, high = (q: Station): number => { const f = floor(q, 0.02); return Math.max(0, up(q), f === undefined ? (up(q) > STEP ? brim(q) - q.y - 0.1 : 0) : f - q.y < NEXT ? f - q.y - 0.1 : 0) + 0.1; };
          // Where its edge lies in the floor of the other, that one's edge is where the step is.
          const mid = deck.at((a.s + b.s) / 2), inside = floor(mid, -0.05); if (inside !== undefined && Math.abs(inside - mid.y) < NEXT) continue;
          const lip = (q: Station): number => { const h = high(q), f = floor(q, 0.02); return h > 0.11 ? h : f !== undefined && f > q.y ? f - q.y : 0.01; }; // and nothing stands up where nothing lies higher
          // A low one is a step in the grass, not a wall.
          for (let k = 1; k <= n; k++) if (plan.kind === 'plain' && Math.max(high(at[k]) - low(at[k]), high(at[k - 1]) - low(at[k - 1])) < BLUNT + 0.3) { const p = at[k], q = at[k - 1]; for (const [u, v] of [[p, q], [q, p]]) { const [c, d, e, f] = [out(u, w(u), low(u)), out(v, w(v), low(v)), out(v, w(v), lip(v)), out(u, w(u), lip(u))].map((g) => to.stone.vertex(...g, 0, 1, 0, EARTH)); to.stone.idx.push(c, d, e, c, e, f); } } else for (const [p, q] of [[at[k], at[k - 1]], [at[k - 1], at[k]]]) to.stone.quad(out(p, w(p), low(p)), out(q, w(q), low(q)), out(q, w(q), high(q)), out(p, w(p), high(p)), DARK);
          continue;
        }
        if (Math.max(Math.abs(A - a.y), Math.abs(B - b.y)) < CRACK) { // only the crack between floor and land is closed, also where the floor leans down to its edge: the ground does it, and this is what one sees through the last of it
          // Lit from above and coloured as the grass there, so that nobody sees where it shows: the ground is not drawn to the last decimetre.
          const step = (q: Station, y: number): [Vec, Vec] => { const o = w(q) + (y < q.y ? -side : side) * LAST; return [out(q, o, Math.min(0, y - q.y) - 0.4), out(q, o, Math.max(0, y - q.y) - 0.01)]; }, [[p0, p1], [q0, q1]] = [step(a, raw[n]), step(b, raw[m])]; // all of the step, which may be more than a crack where a low wall was left out
          for (const l of [[p0, q0, q1, p1], [q0, p0, p1, q1]]) { const [c, d, e, f] = l.map((v) => to.stone.vertex(...v, 0, 1, 0, EARTH)); to.stone.idx.push(c, d, e, c, e, f); }
          continue;
        }
        const high = (q: Station, y: number): number => Math.max(y, q.y) - q.y + (flush ? -0.06 : y < q.y - NEXT && plan.kind === 'plain' && floor(q, STRIP[0]) !== undefined ? PARAPET : 0.14), low = (q: Station, y: number): number => Math.min(y, q.y) - q.y - 0.5, [ra, rb] = [raw[n], raw[m]];
        const face = (q: Station, y: number): number => (flush ? Math.max(high(q, y), brim(q) - q.y + 0.01) : high(q, y));
        // Under a bank that comes down onto it a wall has no top to show: where it is low it is a step in the grass, not a needle of concrete (Lillevann).
        if (flush && plan.kind === 'plain' && Math.max(A - a.y, B - b.y) < BLUNT + 0.05 && Math.min(A - a.y, B - b.y) > -CRACK) { const [c, d, e, f] = [out(b, w(b), -0.5), out(a, w(a), -0.5), out(a, w(a), face(a, A)), out(b, w(b), face(b, B))].map((v) => to.stone.vertex(...v, 0, 1, 0, EARTH)); to.stone.idx.push(c, d, e, c, e, f); continue; }
        to.stone.quad(out(b, w(b), -0.5), out(a, w(a), -0.5), out(a, w(a), face(a, A)), out(b, w(b), face(b, B)), CONCRETE);
        const o = side * WALL, over = (q: Station): number => w(q) + side * Math.max(WALL, reach(q) ?? 0); // its top goes on to the floor beside
        to.stone.quad(out(a, w(a), high(a, A)), out(a, over(a), high(a, A)), out(b, over(b), high(b, B)), out(b, w(b), high(b, B)), COPING);
        to.stone.quad(out(a, w(a) + o, low(a, ra)), out(b, w(b) + o, low(b, rb)), out(b, w(b) + o, high(b, B)), out(a, w(a) + o, high(a, A)), DARK);
        // Where it ends in the open, its end is closed too: else one looks in between its face and its back.
        for (const [q, y, r] of [[a, A, ra], [b, B, rb]] as const) if (q === l[0] || q === l[l.length - 1] || q === fall) for (const [u, v] of [[w(q), over(q)], [over(q), w(q)]]) to.stone.quad(out(q, u, Math.min(low(q, r), -0.5)), out(q, v, Math.min(low(q, r), -0.5)), out(q, v, high(q, y)), out(q, u, high(q, y)), CONCRETE);
      }
      // A railing where one could fall down.
      const rail: Rail = plan.rail ?? 'bars';
      let run: Station[] = []; const at = new Map(l.map((q, i) => [q, tops[i]]));
      const end = (): void => { if (run.length > 1 && run[run.length - 1].s - run[0].s >= SHORT) along(to, run, rail, (q) => edge(q, side) + side * WALL / 2, (q) => Math.max(at.get(q)!, q.y) + 0.14); run = []; };
      for (const q of l) { if (at.get(q)! - q.y > (rail === 'bars' ? 1.5 : 0.5) && cut.walled(side, q.s) && !cut.carries(side, q.s, top)) run.push(q); else end(); }
      end(); yield;
    }
  }
  sills(to, cut);
  for (const [a, b] of plan.covered) { if (a > 0.1) mouth(to, cut, a, 1); if (b < deck.length - 0.1) mouth(to, cut, b, -1); }
  yield;
  if (plan.kind === 'road') {
    const [middle, half, many = 2] = plan.lanes ?? [5.75, 3.6];
    for (const c of [-middle, middle]) { for (let k = 1; k < many; k++) mark(to, deck, { at: c + half * ((2 * k) / many - 1), dash: [3, 6], lift: 0.05 }); for (const e of [-half, half]) mark(to, deck, { at: c + e, w: 0.15, lift: 0.05 }); yield; }
    if (!plan.wall) railing(to, deck, 'guard', () => 0); else for (const p of cut.parts) if (p.open) railing(to, deck, 'guard', () => 0, p.from, p.to);
  }
}

/**
 * Where it comes out of the ground, what is left between floor and land is closed: the land as it lies just past the end, which is another
 * cutting's floor where the track goes straight on into that one. As high as that land wherever the cutting knows its tracks (`low`), which hold it down beside them.
 */
export function sills(to: Works, cut: Cut): void {
  const { deck, plan } = cut;
  for (const [s, way] of [[0, -1], [deck.length, 1]]) {
    const q = deck.at(s), held = (o: number): number => { const p = out(q, o); return plan.low?.(p[0], p[2]) ?? Infinity; }, at = (o: number): readonly [number, number, number] => {
      const p = out(q, o), up = cut.lean(s, o), past = land(p[0] + q.dx * way * PAST, p[2] + q.dz * way * PAST, q.y + up) - q.y; const top = plan.shut || plan.kind === 'path' || plan.low ? past : Math.min(past, own(p[0], p[2], q.y + up) - q.y);
      return [o, Math.min(up, past) - 0.1, Math.min(Math.max(up - (plan.lean ? 0.01 : 0), top), held(o) - q.y)]; // as high as the higher of the two, or one sees the sky through the crack between them
    };
    if (way > 0 && plan.on) { // but for the tubes that go on there, which are higher than this one
      const wall = (a: number, b: number, low: number): void => { for (const [o, p] of [[a, b], [b, a]]) to.stone.quad(out(q, o, low), out(q, p, low), out(q, p, plan.clear + 2.4), out(q, o, plan.clear + 2.4), DARK); };
      // Between two of them stands a pier, this deep, as they need not begin side by side: the wall of the one that comes further out lies in it.
      const deep = 2.05, back = (o: number, y: number, by: number): Vec => { const p = out(q, o, y); return [p[0] - q.dx * by, p[1], p[2] - q.dz * by]; }, top = plan.clear + 0.1;
      const pier = (a: number, b: number): void => {
        to.stone.quad(back(b, -0.4, deep), back(a, -0.4, deep), back(a, top, deep), back(b, top, deep), DARK); to.stone.quad(back(a, -0.4, deep), back(b, -0.4, deep), back(b, top, deep), back(a, top, deep), DARK);
        for (const o of [a + 0.03, b - 0.03]) for (const [u, v] of [[0, deep], [deep, 0]]) to.stone.quad(back(o, -0.4, u), back(o, -0.4, v), back(o, top, v), back(o, top, u), DARK);
      };
      let o = -q.l; for (const [i, [a, b]] of plan.on.entries()) { wall(o, a, -0.1); if (i) pier(o, a); wall(a, b, plan.clear); o = b; } wall(o, q.r, -0.1); continue;
    }
    const all: (readonly [ReturnType<typeof at>, ReturnType<typeof at>])[] = [];
    const many = Math.max(6, Math.ceil(q.l + q.r)); // the land past a wide one is not even
    for (let k = 1; k <= many; k++) {
      const side = (j: number): number => -q.l + ((q.l + q.r) * j) / many, a = at(side(k - 1)), b = at(side(k)); let c = a, d = b;
      // By a track, which holds one end of it down, a step where the land has one or the track's hold ends: a slope to its far end would lean into the train (Lambertseter).
      if (held(a[0]) < Infinity !== held(b[0]) < Infinity) for (let n = 0; n < 9; n++) { const m = at((c[0] + d[0]) / 2); if (Math.abs(m[2] - c[2]) > Math.abs(d[2] - m[2])) d = m; else c = m; }
      if (c !== a && d !== b && Math.abs(d[2] - c[2]) > 0.5) all.push([a, c], [d, b]); else all.push([a, b]);
    }
    for (const [c, d] of all) for (const [a, b] of [[c, d], [d, c]]) to.stone.quad(out(q, a[0], a[1]), out(q, b[0], b[1]), out(q, b[0], b[2]), out(q, a[0], a[2]), DARK);
  }
}

/** A railing at heights of its own. */
function along(to: Works, l: Station[], kind: Rail, side: (q: Station) => number, y: (q: Station) => number): void {
  const p = l.map((q) => { const [x, , z] = out(q, side(q)); return [x, z, y(q)] as const; });
  if (Math.hypot(p[p.length - 1][0] - p[0][0], p[p.length - 1][1] - p[0][1]) < 1) return;
  railing(to, new Deck({ name: '', line: p, half: [0, 0], beam: 0 }), kind, () => 0);
}

/** The inside of a tunnel: floor, walls, roof and lamps, and a lid above it so that the sun stays out. */
function tunnel(to: Works, inner: Mesher, { plan }: Cut, from: number, till: number, l: readonly Station[]): void {
  const w = plan.inner, h = plan.clear, count = Math.max(1, Math.round((till - from) / LAMPS)), gap = (till - from) / count, lit = (s: number): number => {
    let k = 0.13; for (let i = 0; i < count; i++) k += 0.36 * Math.exp(-(((s - from - (i + 0.5) * gap) / 4) ** 2)); // under the lamps
    return Math.min(1, k + 0.35 * Math.exp(-Math.min(s - from, till - s) / 2.5)); // and near the mouths
  };
  const quad = (a: Vec, b: Vec, c: Vec, d: Vec, css: string, s: number, t: number): void => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n: Vec = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], long = Math.hypot(...n) || 1, [x, y, z] = [n[0] / long, n[1] / long, n[2] / long]; // which way it faces, for the grain
    const p: RGB = rgb(css, lit(s)), q: RGB = rgb(css, lit(t)), i = inner.vertex(...a, x, y, z, p); inner.vertex(...b, x, y, z, q); inner.vertex(...c, x, y, z, q); inner.vertex(...d, x, y, z, p); inner.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  for (let i = 1; i < l.length; i++) {
    const a = l[i - 1], b = l[i], floor = plan.kind === 'tram' || plan.kind === 'rail' ? 0 : 0.01;
    quad(out(a, w, floor), out(b, w, floor), out(b, -w, floor), out(a, -w, floor), INSIDE.floor, a.s, b.s);
    quad(out(a, -w, h), out(b, -w, h), out(b, w, h), out(a, w, h), INSIDE.roof, a.s, b.s);
    quad(out(a, w, h), out(b, w, h), out(b, w, floor), out(a, w, floor), INSIDE.wall, a.s, b.s);
    quad(out(a, -w, floor), out(b, -w, floor), out(b, -w, h), out(a, -w, h), INSIDE.wall, a.s, b.s);
    if (plan.wall) for (const [p, q, o] of [[b, a, plan.wall], [a, b, -plan.wall]] as const) quad(out(q, o, h), out(p, o, h), out(p, o, floor), out(q, o, floor), INSIDE.wall, q.s, p.s); // between two tubes
    to.stone.quad(out(a, -w - 0.3, h + 0.06), out(a, w + 0.3, h + 0.06), out(b, w + 0.3, h + 0.06), out(b, -w - 0.3, h + 0.06), DARK);
    for (const [p, q, o] of [[a, b, w + 0.3], [b, a, -w - 0.3]] as const) to.stone.quad(out(p, o, -0.3), out(q, o, -0.3), out(q, o, h + 0.06), out(p, o, h + 0.06), DARK);
  }
}

/** Where a tunnel begins: the wall round its mouth, as high as the land above, with a railing on it. `way` is 1 if the tunnel lies ahead. */
function mouth(to: Works, cut: Cut, s: number, way: 1 | -1): void {
  const { plan, deck } = cut, road = cut.roofed(s, (x, z, y) => surface(x, z, y));
  const q = deck.at(s), w = plan.inner, [x, , z] = out(q, 0), l = Math.max(q.l, w + 0.35) + (plan.kind === 'tram' || plan.kind === 'rail' ? 0 : 0.1), r = Math.max(q.r, w + 0.35) + (plan.kind === 'tram' || plan.kind === 'rail' ? 0 : 0.1), behind = (o: number): number => { const p = out(q, o); return surface(p[0] + q.dx * way, p[2] + q.dz * way, q.y) - q.y; };
  const high = road === undefined ? Math.max(plan.clear + 0.3, behind(0), behind(-l), behind(r), surface(x, z, q.y) - q.y) + 0.3 : Math.max(plan.clear + 0.12, road - q.y - 0.06);
  // Corners of a flat piece of wall facing out of the tunnel, `back` for the side that shows above ground.
  const face = (a: number, b: number, lo: number, hi: number, f: number, back = false): void => {
    const p = (o: number, y: number): Vec => { const v = out(q, o, y); return [v[0] + q.dx * f, v[1], v[2] + q.dz * f]; }, [m, n] = (way > 0) !== back ? [a, b] : [b, a];
    to.stone.quad(p(m, lo), p(n, lo), p(n, hi), p(m, hi), CONCRETE);
  };
  const front = -0.06 * way, rear = 0.4 * way;
  face(-l, -w, -0.5, high, front); face(w, r, -0.5, high, front); face(-w, w, plan.clear, high, front); if (plan.wall) face(-plan.wall, plan.wall, -0.1, plan.clear, front);
  face(-l, r, plan.clear + 0.1, high, rear, true);
  const c = (o: number, f: number): Vec => { const v = out(q, o, high); return [v[0] + q.dx * f, v[1], v[2] + q.dz * f]; }, [n, f] = way > 0 ? [front, rear] : [rear, front];
  to.stone.quad(c(-l, n), c(r, n), c(r, f), c(-l, f), COPING);
  // The edges of the opening are as thick as the wall.
  const deep = (o: number, y0: number, y1: number, turn: boolean): void => { const a = out(q, o, y0), b = out(q, o, y1), g = (v: readonly number[], k: number): Vec => [v[0] + q.dx * k, v[1], v[2] + q.dz * k], [i, j] = turn ? [0, front] : [front, 0]; to.stone.quad(g(a, i), g(a, j), g(b, j), g(b, i), DARK); };
  deep(-w, -0.1, plan.clear, way < 0); deep(w, -0.1, plan.clear, way > 0);
  const a = out(q, -l, high), b = out(q, r, high), mid = (front + rear) / 2, at = (v: readonly number[]): [number, number, number] => [v[0] + q.dx * mid, v[2] + q.dz * mid, v[1]];
  if (high > 1.5 && road === undefined) railing(to, new Deck({ name: '', line: [at(a), at(b)], half: [0, 0], beam: 0 }), plan.rail ?? 'bars', () => 0);
}

/** Lamps in the roof of the tunnels. They are drawn apart from everything, in one bright colour. */
export function lampsIn(to: Works, cut: Cut): void {
  for (const [a, b] of cut.plan.covered) {
    const n = Math.max(1, Math.round((b - a) / LAMPS)), wide = cut.plan.kind !== 'path';
    for (let i = 0; i < n; i++) for (const side of wide ? [-1, 1] : [0]) { const q = cut.deck.at(a + ((i + 0.5) * (b - a)) / n), [x, y, z] = out(q, side * (cut.plan.inner - 0.45), cut.plan.clear - 0.1); to.lamp.box(x, y, z, q.dx, q.dz, 0.16, 0.07, 1.3, rgb('#ffffff')); }
  }
}
