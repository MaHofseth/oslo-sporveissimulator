// The height measured along a street away from the lines is sometimes far from that of the land the map has there: by a bridge that is drawn shorter than it is, or deep in the woods,
// where the land is coarse. There the street comes down to the land: else it ran on a dam as high as a house. And over a shallow tunnel of the metro it lies on the tunnel's lid.

/** Metres that street and land may lie apart, and from where the street is on the land; metres between the places looked at, and how far round a place all that is evened out. */
const FREE = 5, ALL = 9, STEP = 4, EVEN = 28;
/** Streets this many metres apart in height have nothing to do with each other. Metres from the streets by the lines, which stay as they are, over which it begins. */
const LEVEL = 10, FROM = 40;
/** Metres of ground over the rails of a tunnel (COVER in tools/world.mjs), how far to each side of them, and the most a street is lifted for it: what lies lower is beside the tunnel. */
const COVER = 7.7, SIDE = 9, MOST = 5.5;

/** Things by where they are: `put(x, z, v, r)` for all within r metres, `at(x, z)` gives those that may be near. */
class Places {
  cells = new Map();
  constructor(size) { this.size = size; }
  put(x, z, v, r = 0) { const s = this.size; for (let a = Math.floor((x - r) / s); a <= Math.floor((x + r) / s); a++) for (let b = Math.floor((z - r) / s); b <= Math.floor((z + r) / s); b++) { const k = a * 65536 + b, l = this.cells.get(k); if (l) l.push(v); else this.cells.set(k, [v]); } }
  at(x, z) { return this.cells.get(Math.floor(x / this.size) * 65536 + Math.floor(z / this.size)) ?? []; }
}
/** `(x, z)`: the least height of a street there, over the metro's tunnels among `edges`; -Infinity elsewhere. */
export function lids(edges) {
  const all = new Places(20); for (const e of edges) if (e.tunnel && e.third) e.y.forEach((y, k) => all.put(e.p[k * 2], e.p[k * 2 + 1], [e.p[k * 2], e.p[k * 2 + 1], y + COVER], SIDE));
  return (x, z) => all.at(x, z).reduce((m, [a, b, y]) => (Math.hypot(a - x, b - z) < SIDE ? Math.max(m, y) : m), -Infinity);
}

/** The places along a street, STEP metres apart and where it has a height: decimetres along, centimetres up, x, z, and whether the height was there. */
function* rows(h, p) {
  const s = [0]; for (let i = 2; i < p.length; i += 2) s.push(s.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
  let i = 1; const at = (t) => { while (i < s.length - 1 && s[i] < t) i++; const f = Math.min(1, (t - s[i - 1]) / (s[i] - s[i - 1] || 1)); return [p[i * 2 - 2] + (p[i * 2] - p[i * 2 - 2]) * f, p[i * 2 - 1] + (p[i * 2 + 1] - p[i * 2 - 1]) * f]; };
  for (let k = 0; k < h.length; k += 2) {
    yield [h[k], h[k + 1], ...at(h[k] / 10), true]; if (k + 2 >= h.length) break;
    const from = h[k], to = h[k + 2], n = Math.ceil((to - from) / 10 / STEP); for (let q = 1; q < n; q++) { const t = Math.round(from + ((to - from) * q) / n); yield [t, h[k + 1] + ((h[k + 3] - h[k + 1]) * (t - from)) / (to - from), ...at(t / 10), false]; }
  }
}

/**
 * `streets`: `{ h, p }`, heights (decimetres along and centimetres up by turns) along a line (x, z, x, z ...). `near`: the lines of those that stay as they are.
 * `land(x, z)`: how high the ground is, NaN off the map; `lid(x, z)`: the least height of a street. Gives `(h, p)`: the heights as they should be. How much a street moves goes
 * by the place alone, so that all that meet there do so still, and each square of the map gives a street the same.
 */
export function bankless(streets, near, land, lid = () => -Infinity) {
  const all = [], some = new Places(EVEN), still = new Places(FROM);
  for (const { h, p } of streets) for (const [, y, x, z] of rows(h, p)) {
    const g = land(x, z) * 100, d = Number.isNaN(g) ? 0 : y - g, up = lid(x, z) * 100 - y, q = { x, z, y, d, u: Math.min(1, Math.max(0, (Math.abs(d) / 100 - FREE) / (ALL - FREE))), up: up > 0 && up < MOST * 100 ? up : 0 }; all.push(q); if (q.u || q.up) some.put(x, z, q, EVEN);
  }
  const round = (q, places, f) => { for (const o of places.at(q.x, q.z)) { const w = (1 - Math.hypot(o.x - q.x, o.z - q.z) / EVEN) * (1 - Math.abs(o.y - q.y) / LEVEL / 100); if (w > 0 && Math.abs(o.y - q.y) < LEVEL * 100) f(o, w); } };
  // The most of what is asked for round each place, and of that the mean: so it is all there where it is asked for, and grows and goes over a stretch.
  const moved = new Places(EVEN); for (const q of all) { q.most = q.high = 0; if (some.at(q.x, q.z).length) round(q, some, (o) => { q.most = Math.max(q.most, o.u); q.high = Math.max(q.high, o.up); }); }
  const needs = new Places(EVEN); for (const q of all) if (q.most || q.high) needs.put(q.x, q.z, q, EVEN);
  for (const q of all) if (needs.at(q.x, q.z).length) moved.put(q.x, q.z, q, EVEN);
  for (const p of near) for (let i = 2; i < p.length; i += 2) { const n = Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 8) || 1; for (let k = 0; k <= n; k++) { const x = p[i - 2] + ((p[i] - p[i - 2]) * k) / n, z = p[i - 1] + ((p[i + 1] - p[i - 1]) * k) / n; if (needs.at(x, z).length) still.put(x, z, [x, z], FROM); } }
  const by = (q) => {
    let w = 0, d = 0, most = 0, high = 0; round(q, moved, (o, v) => { w += v; d += v * o.d; most += v * o.most; high += v * o.high; }); if (!w || !(most || high)) return 0;
    const away = still.at(q.x, q.z).reduce((m, [x, z]) => Math.min(m, Math.hypot(x - q.x, z - q.z)), FROM); return (((high - (d * most) / w) / w) * away) / FROM;
  };
  return (h, p) => {
    if (!h || h.length < 4) return h;
    const l = [...rows(h, p)].map(([t, y, x, z, own]) => ({ t, y, own, by: needs.at(x, z).length ? Math.round(by({ x, z, y })) : 0 })); if (!l.some((q) => q.by)) return h;
    return l.filter((q, i) => q.own || q.by || l[i - 1]?.by || l[i + 1]?.by).flatMap(({ t, y, by }) => [t, Math.round(y + by)]);
  };
}
