import { bar, front, grow, length, lerp, outward, runs, type Kit3, type Spot, type V3 } from './kit';
import { within } from './land';
import { LEVELS } from './levels';
import { NAMES, type Skin } from './surfaces';

/**
 * The houses of Aker brygge and Tjuvholmen. Outlines are OSM's and the heights of roofs, set-back storeys and lift houses the
 * laser's (levels.ts); what the fronts are made of is read off photographs, house by house, and how many storeys there are follows from the height.
 */
export interface Look {
  body: Skin;
  /** The ground floor: shops unless it says otherwise, and how high it is. */
  foot?: Skin; high?: number;
  /** What stands back on the roof. */
  top?: Skin;
  /** Balconies: some, staggered, with glass; or a slab right round every storey. */
  out?: 'some' | 'bands';
  /** Another skin on some walls, given their middle and which way they look. */
  side?: (x: number, z: number, nx: number, nz: number) => Skin | undefined;
  /** The ground floor stands back this far behind columns. */
  arcade?: number;
  /** A roof that leans in by so much while it rises so much. */
  hip?: [inn: number, up: number, css: string];
  /** Long pitched roofs along the longest wall: a spot under the ridge, half the width, and the ridge's height. */
  ridges?: [x: number, z: number, half: number, top: number][];
  /** Eaves that sweep outwards. */
  flare?: string;
  /** Beams on posts round the roof. */
  pergola?: boolean;
  /** One storey only, as high as the house. */
  whole?: boolean;
}
export const LOOKS: Record<string, Look> = {
  // Aker brygge. The old workshops: brown offices built on to them in the west, the brick halls in the middle and the east.
  '92648077': { body: 'umber', top: 'steel', side: (x) => (x > -34 ? 'works' : undefined), ridges: [[-33.5, 904.9, 8.8, 29]] },
  '92657718': { body: 'umber', top: 'steel', out: 'some' }, '1089115166': { body: 'umber', top: 'hall' }, '1089115167': { body: 'umber', top: 'hall' },
  '92657714': { body: 'hall', foot: 'hall', top: 'steel' }, '92657717': { body: 'steel', top: 'hall' },
  '92659206': { body: 'umber', top: 'dark', out: 'some' }, '92659210': { body: 'umber', top: 'dark', flare: '#4f6b5e', out: 'some' }, '1039892225': { body: 'hall', foot: 'hall' },
  '92654020': { body: 'pale', top: 'hall', arcade: 2 }, '92652810': { body: 'umber', top: 'hall' }, '92650910': { body: 'hall', top: 'steel', out: 'bands' }, '1089732874': { body: 'hall', foot: 'hall', top: 'steel' }, '1089732875': { body: 'hall', foot: 'hall' },
  '92651531': { body: 'gold', top: 'steel' }, '92652811': { body: 'gold', top: 'steel' }, '92654022': { body: 'umber', top: 'hall', pergola: true },
  '92649935': { body: 'redbrick', foot: 'works', whole: true, ridges: [[-83.6, 838.8, 9, 17.6]] }, '1039892285': { body: 'rouge', hip: [5, 3.2, '#4c5156'] }, '669303898': { body: 'works', whole: true, top: 'steel' },
  // Odden.
  '92667755': { body: 'white', top: 'hall' }, '92667927': { body: 'gold', side: (_x, _z, nx) => (nx < 0 ? 'ribbons' : 'offices'), top: 'hall' }, '92667758': { body: 'slate', out: 'some' }, '92667749': { body: 'verdigris', out: 'some' },
  '92667744': { body: 'dark', out: 'some', pergola: true }, '92667754': { body: 'cedar', out: 'some' }, '949207938': { body: 'cedar', top: 'verdigris', out: 'some' }, '910955664': { body: 'white', side: (x) => (x < -349 ? 'dark' : undefined), top: 'steel', out: 'some' },
  '910955663': { body: 'white', top: 'hall', out: 'some' }, '112413617': { body: 'dark', top: 'hall', out: 'bands' }, '92667761': { body: 'board', top: 'hall', out: 'some' }, '1039892286': { body: 'hall', foot: 'hall' }, '1039892582': { body: 'board' }, '275380404': { body: 'board', out: 'some' },
  // Holmen.
  '910984285': { body: 'verdigris', side: (_x, _z, nx, nz) => (nx * 0.79 - nz * 0.61 > 0.4 ? 'cedar' : undefined), top: 'hall' }, '910984283': { body: 'dark', out: 'bands' }, '910984286': { body: 'dark', top: 'hall' },
  '275380405': { body: 'dark', top: 'hall', out: 'some' }, '275380406': { body: 'dark', top: 'hall', out: 'bands' }, '275380407': { body: 'slate', top: 'slate', out: 'some' }, '275380408': { body: 'white', top: 'hall', out: 'bands' },
  '910984290': { body: 'ribbons', top: 'steel' }, '910984289': { body: 'dark', top: 'hall', out: 'bands' }, '1039892287': { body: 'slate', top: 'hall', out: 'some' }, '1039892430': { body: 'dark', top: 'hall', out: 'some' }, '910984280': { body: 'white', top: 'hall', out: 'some' },
  '218364246': { body: 'white', top: 'hall', out: 'bands', arcade: 2 },
};
const SLAB = { some: '#c9c9c4', bands: '#e6e5e0' } as const, STONE = '#8d8a84', CAP = '#54585a';

export interface House { way: string; p: Spot[] }
/** What a wall of one house stands against: the roof of the neighbour that covers all of it, or nothing. */
function behind(all: readonly House[], me: House, a: Spot, b: Spot, out: V3): number {
  let low = Infinity;
  for (const t of [0.12, 0.5, 0.88]) { const m = lerp(a, b, t), x = m[0] + out[0] * 0.7, z = m[1] + out[2] * 0.7, h = all.find((q) => q !== me && LEVELS[q.way] && within(q.p as [number, number][], x, z)); low = Math.min(low, h ? LEVELS[h.way].eave : -Infinity); if (low === -Infinity) return low; }
  return low;
}
/** The part of an outline inside a turned box. */
function cut(p: readonly Spot[], cx: number, cz: number, ux: number, uz: number, sides: readonly [number, number, number, number]): Spot[] {
  let q = [...p]; const [a0, a1, b0, b1] = sides;
  for (const [nx, nz, d] of [[ux, uz, a1], [-ux, -uz, -a0], [-uz, ux, b1], [uz, -ux, -b0]] as const) {
    const far = ([x, z]: Spot): number => (x - cx) * nx + (z - cz) * nz - d, out: Spot[] = [];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length], u = far(a), v = far(b); if (u <= 0) out.push(a); if (u * v < 0) out.push(lerp(a, b, u / (u - v))); }); q = out; if (q.length < 3) return [];
  }
  return q.filter((a, i) => length(a, q[(i + 1) % q.length]) > 0.05);
}
/** The side of an outline that a shorter wall lies on, if any. */
const lies = (p: readonly Spot[], a: Spot, b: Spot): number => p.findIndex((c, i) => { const d = p[(i + 1) % p.length], l = length(c, d); if (l < 0.05) return false; const off = (q: Spot): number => Math.abs((q[0] - c[0]) * (d[1] - c[1]) - (q[1] - c[1]) * (d[0] - c[0])) / l, on = (q: Spot): number => ((q[0] - c[0]) * (d[0] - c[0]) + (q[1] - c[1]) * (d[1] - c[1])) / l; return off(a) < 0.06 && off(b) < 0.06 && Math.min(on(a), on(b)) > -0.1 && Math.max(on(a), on(b)) < l + 0.1; });

function balconies(k: Kit3, a: Spot, b: Spot, out: V3, y0: number, y1: number, storey: number, how: 'some' | 'bands', salt: number): void {
  const l = length(a, b), deep = how === 'bands' ? 1.35 : 1.5, floors = Math.floor((y1 - y0 + 0.2) / storey); if (l < (how === 'bands' ? 1 : 5)) return;
  const n = how === 'bands' ? 1 : Math.max(1, Math.round(l / 6.6)), w = how === 'bands' ? l : Math.min(4.4, (l / n) * 0.62), step = l / n;
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    if (how === 'some' && (i * 7 + f * 3 + salt) % 5 === 4) continue;
    const y = y0 + f * storey, lean = how === 'some' ? ((f + salt) % 2 ? 0.12 : -0.12) * step : 0, m = step * (i + 0.5) + lean, s = Math.max(0, (m - w / 2) / l), e = Math.min(1, (m + w / 2) / l), c = lerp(a, b, s), d = lerp(a, b, e);
    const C: Spot = [c[0] + out[0] * deep, c[1] + out[2] * deep], D: Spot = [d[0] + out[0] * deep, d[1] + out[2] * deep], ends: [Spot, Spot][] = how === 'bands' ? [[C, D]] : [[c, C], [C, D], [d, D]], css = SLAB[how];
    k.from = [c[0], y, c[1]];
    k.face('plain', [[c[0], y, c[1]], [d[0], y, d[1]], [D[0], y, D[1]], [C[0], y, C[1]]], [0, 1, 0], '#a29b92', { k: 0.95 });
    k.face('plain', [[c[0], y - 0.24, c[1]], [d[0], y - 0.24, d[1]], [D[0], y - 0.24, D[1]], [C[0], y - 0.24, C[1]]], [0, -1, 0], css, { k: 0.75 });
    for (const [p, q] of ends) {
      const n: V3 = p === C && q === D ? out : p === c ? [a[0] - b[0], 0, a[1] - b[1]] : [b[0] - a[0], 0, b[1] - a[1]];
      k.face('plain', [[p[0], y - 0.24, p[1]], [q[0], y - 0.24, q[1]], [q[0], y + 0.04, q[1]], [p[0], y + 0.04, p[1]]], n, css);
      k.face('plain', [[p[0], y + 0.1, p[1]], [q[0], y + 0.1, q[1]], [q[0], y + 1.05, q[1]], [p[0], y + 1.05, p[1]]], n, '#dbe6e8', { part: 'clear' });
    }
    bar(k, [C[0], y + 1.05, C[1]], [D[0], y + 1.05, D[1]], 0.03, 0.05, '#6d7376');
  }
}

/** One house. Pauses between its parts. */
export function* house(k: Kit3, me: House, all: readonly House[], ground: (x: number, z: number) => number): Generator<void> {
  const look = LOOKS[me.way], lv = LEVELS[me.way], p = me.p, n = p.length, g = p.map(([x, z]) => ground(x, z)).sort((a, b) => a - b), low = g[0] - 0.6, street = g[n >> 1], eave = lv.eave, r = runs(p), next = (i: number): Spot => p[(i + 1) % n];
  const high = look.whole ? 0 : Math.min(look.high ?? 4.1, eave - street), rise = eave - street - high, floors = Math.max(1, Math.round(rise / 3.3)), storey = look.whole ? eave - street : rise / floors, y1 = street + high, foot = look.foot ?? 'shop', salt = Number(me.way) % 11;
  const skinOf = (i: number): Skin => { const o = outward(p, i), m = lerp(p[i], next(i), 0.5); return look.side?.(m[0], m[1], o[0], o[2]) ?? look.body; };
  const inner = look.arcade ? grow(p, -look.arcade) : undefined, free = p.map((a, i) => behind(all, me, a, next(i), outward(p, i)));
  p.forEach((a, i) => {
    const b = next(i), o = outward(p, i), skin = skinOf(i), run = r[i], from = Math.max(low, free[i]), works = skin === 'works', wall = works ? eave - street : storey, base = works ? street : y1;
    if (from >= eave) return;
    if (works || look.whole) front(k, a, b, from, eave, skin === 'redbrick' && run.len > 6 ? 'works' : skin, o, { foot: street, storey: eave - street, run });
    else {
      if (inner && free[i] === -Infinity) { const c = inner[i], d = inner[(i + 1) % n]; front(k, c, d, low, y1, foot, o, { foot: street, storey: high, shade: 0.8 }); k.face('plain', [[a[0], y1, a[1]], [b[0], y1, b[1]], [d[0], y1, d[1]], [c[0], y1, c[1]]], [0, -1, 0], '#cfcbc2', { k: 0.7 }); const l = length(a, b), m = Math.round(l / 5.2); for (let j = 0; j < m; j++) { const q = lerp(a, b, (j + 0.5) / m), x = q[0] - o[0] * 0.4, z = q[1] - o[2] * 0.4; k.rod([x, ground(x, z) - 0.2, z], [x, y1, z], 0.24, '#d9d5cb', 10); } }
      else if (from < y1) front(k, a, b, from, y1, foot, o, { foot: street, storey: high, run });
      front(k, a, b, Math.max(y1, from), eave, skin, o, { foot: base, storey: wall, run });
    }
    // Stone where the ground falls away below the street, and a line over the shops.
    if (from < street - 0.05 && !inner) front(k, [a[0] + o[0] * 0.05, a[1] + o[2] * 0.05], [b[0] + o[0] * 0.05, b[1] + o[2] * 0.05], from, street + 0.25, 'plain', o, { css: STONE });
    if (!works && !look.whole && from < y1 && length(a, b) > 1.5) bar(k, [a[0] + o[0] * 0.1, y1 - 0.2, a[1] + o[2] * 0.1], [b[0] + o[0] * 0.1, y1 - 0.2, b[1] + o[2] * 0.1], 0.14, 0.28, CAP);
    if (look.out && !works && free[i] < y1) balconies(k, a, b, o, y1 + (look.out === 'some' ? 0.12 : 0), eave - (look.out === 'some' ? 1.6 : -0.3), storey, look.out, salt + i);
  });
  yield;
  if (me.way === '910984286') { // the hotel's name over its door, on the lane to the bridge
    const door = p.map((_, i) => i).filter((i) => length(p[i], next(i)) > 7).sort((i, j) => length(lerp(p[i], next(i), 0.5), [-415, 1215]) - length(lerp(p[j], next(j), 0.5), [-415, 1215]))[0], o = outward(p, door), a = p[door], b = next(door), turn = (b[0] - a[0]) * o[2] - (b[1] - a[1]) * o[0] > 0, [c, d] = turn ? [a, b] : [b, a], q = lerp(c, d, 0.5 - 2.6 / length(a, b));
    k.sign(NAMES.thief.cell, [q[0] + o[0] * 0.3, y1 - 0.1, q[1] + o[2] * 0.3], [d[0] - c[0], d[1] - c[1]], 5.2, 5.2 / NAMES.thief.wide);
  }
  // The roof: a low wall round it, or slopes.
  if (look.hip) {
    const [inn, up, css] = look.hip, q = grow(p, -inn); p.forEach((a, i) => { const b = next(i), c = q[i], d = q[(i + 1) % n], o = outward(p, i); k.from = [a[0], eave, a[1]]; k.face('plain', [[a[0], eave, a[1]], [b[0], eave, b[1]], [d[0], eave + up, d[1]], [c[0], eave + up, c[1]]], [o[0] * 0.5, 1, o[2] * 0.5], css, { part: 'top' }); }); k.lid('felt', q, eave + up);
  } else {
    k.lid('felt', p, eave); const q = grow(p, -0.32), t = eave + 0.45;
    p.forEach((a, i) => { const b = next(i), c = q[i], d = q[(i + 1) % n], o = outward(p, i); k.face('plain', [[a[0], eave, a[1]], [b[0], eave, b[1]], [b[0], t, b[1]], [a[0], t, a[1]]], o, CAP); k.face('plain', [[c[0], eave, c[1]], [d[0], eave, d[1]], [d[0], t, d[1]], [c[0], t, c[1]]], [-o[0], 0, -o[2]], CAP, { k: 0.8 }); k.face('plain', [[a[0], t, a[1]], [b[0], t, b[1]], [d[0], t, d[1]], [c[0], t, c[1]]], [0, 1, 0], '#8b9093', { part: 'top' }); });
  }
  if (look.flare) { const w = grow(p, 1.7), q = grow(p, -1), t = eave + 1.1; p.forEach((a, i) => { const b = next(i), c = w[i], d = w[(i + 1) % n], e = q[i], f = q[(i + 1) % n], o = outward(p, i); k.face('plain', [[a[0], eave - 0.5, a[1]], [b[0], eave - 0.5, b[1]], [d[0], t, d[1]], [c[0], t, c[1]]], [o[0], -1, o[2]], look.flare!, { k: 0.8 }); k.face('plain', [[c[0], t, c[1]], [d[0], t, d[1]], [f[0], eave + 0.6, f[1]], [e[0], eave + 0.6, e[1]]], [0, 1, 0], look.flare!, { part: 'top' }); }); }
  if (look.pergola) p.forEach((a, i) => { const b = next(i), l = length(a, b), o = outward(p, i); if (l < 3) return; const at = (t: number, d: number): V3 => { const q = lerp(a, b, t); return [q[0] - o[0] * d, eave + 2.7, q[1] - o[2] * d]; }; bar(k, at(0, 0.3), at(1, 0.3), 0.09, 0.22, '#7a5f48'); bar(k, at(0, 2.6), at(1, 2.6), 0.09, 0.22, '#7a5f48'); for (let j = 0, m = Math.round(l / 1.6); j <= m; j++) { const q = at(j / m, 0), s = at(j / m, 3); bar(k, [q[0], q[1] + 0.2, q[2]], [s[0], s[1] + 0.2, s[2]], 0.05, 0.14, '#7a5f48'); if (j % 3 === 0) { const c = at(j / m, 0.3); k.rod([c[0], eave, c[2]], c, 0.08, '#4d5254', 4); } } });
  yield;
  const [ux, uz] = lv.along;
  for (const [x, z, half, top] of look.ridges ?? []) {
    // As far as the house goes either way.
    const far = (s: number): number => { let d = 1; while (d < 90 && within(p as [number, number][], x + ux * s * d, z + uz * s * d)) d += 0.25; return (d - 0.35) * s; }, d0 = far(-1), d1 = far(1), at = (d: number, v: number, y: number): V3 => [x + ux * d - uz * v, y, z + uz * d + ux * v], e = eave + 0.45;
    for (const s of [-1, 1]) k.face('plain', [at(d0, s * half, e), at(d1, s * half, e), at(d1, 0, top), at(d0, 0, top)], [-uz * s, 1, ux * s], '#6a5a50', { part: 'top' });
    for (const [d, s] of [[d0, -1], [d1, 1]] as const) { k.from = at(d, -half, street); k.face('redbrick', [at(d, -half, eave), at(d, half, eave), at(d, half, e), at(d, 0, top), at(d, -half, e)], [ux * s, 0, uz * s]); const w = 2.1, y = eave + 0.5; k.face('hall', [at(d + s * 0.06, -w, y), at(d + s * 0.06, w, y), at(d + s * 0.06, w, y + 2.4), at(d + s * 0.06, w * 0.55, y + 3.5), at(d + s * 0.06, -w * 0.55, y + 3.5), at(d + s * 0.06, -w, y + 2.4)], [ux * s, 0, uz * s], '#6b7073'); }
    // A strip of glass along the ridge.
    for (const s of [-1, 1]) k.face('hall', [at(d0 + 4, s * 2.2, top - ((top - e) * 2.2) / half + 0.08), at(d1 - 4, s * 2.2, top - ((top - e) * 2.2) / half + 0.08), at(d1 - 4, 0, top + 0.08), at(d0 + 4, 0, top + 0.08)], [-uz * s, 1, ux * s], '#8a9296');
  }
  // What stands higher. A side near the front goes on up in it; the others have the skin of the set-back storeys.
  for (const [cx, cz, a, b, top] of lv.parts) {
    if (look.hip || (look.ridges ?? []).some(([x, z, half]) => Math.abs(-(cx - x) * uz + (cz - z) * ux) < half)) continue;
    const reach = (s: number, along: boolean): number => { const d = (along ? a : b) + 2.3, x = cx + (along ? ux : -uz) * d * s, z = cz + (along ? uz : ux) * d * s; return within(p as [number, number][], x, z) ? (along ? a : b) : (along ? a : b) + 4; };
    const q = cut(p, cx, cz, ux, uz, [-reach(-1, true), reach(1, true), -reach(-1, false), reach(1, false)]); if (q.length < 3) continue;
    const small = a * b < 14, up = small ? 0 : Math.max(1, Math.round((top - eave) / 3.3)), skin = small ? 'plain' : look.top ?? look.body;
    q.forEach((c, i) => { const d = q[(i + 1) % q.length], o = outward(q, i), on = lies(p, c, d); if (on >= 0 && free[on] < top) front(k, c, d, Math.max(eave, free[on]), top, skinOf(on) === 'works' ? 'redbrick' : skinOf(on), o, { foot: y1, storey, run: r[on] }); else front(k, c, d, eave, top, skin, o, { css: small ? '#8b9093' : '#ffffff', storey: up ? (top - eave) / up : 0 }); });
    k.lid(small ? 'plain' : 'felt', q, top, small ? '#8b9093' : '#ffffff'); if (!small) k.ring('plain', grow(q, 0.12), top - 0.25, top + 0.12, CAP);
    if (!small && top - eave > 2) k.bulk(q, eave, top);
  }
  k.bulk(p, low, eave + 0.4);
  yield;
}
