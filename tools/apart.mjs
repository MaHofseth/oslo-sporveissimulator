// Two carriageways that lie over each other on the map at different heights: a road and the ramp that leaves it below a wall, two roads that meet in a sharp corner on a hillside. Their
// middles are right, but how wide they are is mostly judged by their kind (tools/widths.mjs), and each reaches out over the wall into the other. There each is narrowed, by as little as leaves
// both whole with room for the wall between them, in proportion to its width, and only as far along as they lie so. Where that is not enough, each is moved
// outwards too, by a metre at most, fading out along it. `list` is that of profiles() in tools/roadbed.mjs: the samples of each
// road, with height and width.

/** Metres: heights that differ by more are of two levels; the wall and the kerbs between them; the narrowest a road is made that cars drive one way and both ways on; along the road, how
 *  far beyond such a place it stays as narrow, in what steps it is narrowed, and how much nearer than two of the narrowest their middles may be; the farthest a road is moved, over how
 *  far that fades out, and from its ends. */
const LEVEL = 0.6, WALL = 0.5, ONE = 3.6, BOTH = 5, ALONG = 4, STEPS = 0.5, MERGE = 0.8, MOST = 1, FADE = 14, END = 8;

/** Sets `narrow` on the samples of each road that must give way, and returns what was done. `one(id)` says whether cars drive one way there; `hand(x, z)` where things made by hand hold the edges. */
export function apart(list, { hand = () => false } = {}) {
  const C = 16, cells = new Map(), key = (x, z) => `${Math.floor(x / C)},${Math.floor(z / C)}`, want = list.map((c) => new Float64Array(c.length).fill(Infinity)), push = list.map((c) => new Float64Array(c.length)), places = new Map();
  list.forEach((c, k) => c.forEach((q, i) => { if (!q.bridge) { const l = cells.get(key(q.x, q.z)); if (l) l.push([k, i]); else cells.set(key(q.x, q.z), [[k, i]]); } }));
  let left = 0;
  list.forEach((c, k) => c.forEach((q, i) => {
    if (q.bridge || hand(q.x, q.z)) return;
    const best = new Map();
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [k2, i2] of cells.get(key(q.x + a * C, q.z + b * C)) ?? []) {
      const o = list[k2][i2]; if (k2 === k && Math.abs(o.s - q.s) < 30) continue; // the other leg of a hairpin counts
      const d = Math.hypot(o.x - q.x, o.z - q.z); if (d < (best.get(k2)?.d ?? (q.w + o.w) / 2 + WALL)) best.set(k2, { d, o, k2, i2 });
    }
    for (const { o, k2, i2 } of best.values()) {
      if (Math.abs(o.y - q.y) < LEVEL) continue;
      // How far the middles are apart, square to the other road.
      const d = Math.abs((q.x - o.x) * o.dz - (q.z - o.z) * o.dx), along = Math.abs((q.x - o.x) * o.dx + (q.z - o.z) * o.dz); if (along > 2.5 || Math.abs(q.dx * o.dx + q.dz * o.dz) < 0.5) continue; // past its end, or crossing it
      const over = (q.w + o.w) / 2 + WALL - d; if (over <= 0) continue;
      const least = (r) => Math.min(r.w, r.one ? ONE : BOTH); if (d < (least(q) + least(o)) / 2 - MERGE) continue; // they run into each other there: no width helps
      const room = 2 * (d - WALL); let a = (room * q.w) / (q.w + o.w), b = room - a;
      if (a < least(q)) { a = least(q); b = room - a; } if (b < least(o)) { b = least(o); a = Math.max(least(q), room - b); }
      if (a + b > room + 0.2) { // each away from the other
        left++; const by = Math.min(MOST, (a + b - room) / 4), side = Math.sign((o.x - q.x) * -q.dz + (o.z - q.z) * q.dx) || 1, back = Math.sign((q.x - o.x) * -o.dz + (q.z - o.z) * o.dx) || 1;
        if (by > Math.abs(push[k][i])) push[k][i] = -side * by; if (by > Math.abs(push[k2][i2])) push[k2][i2] = -back * by;
      }
      want[k][i] = Math.min(want[k][i], a); want[k2][i2] = Math.min(want[k2][i2], b);
      const at = `${Math.round(q.x / 60)},${Math.round(q.z / 60)}`; if (!places.has(at) || places.get(at).over < over) places.set(at, { x: Math.round(q.x), z: Math.round(q.z), over, dy: Math.abs(o.y - q.y) });
    }
  }));
  let n = 0;
  list.forEach((c, k) => c.forEach((q, i) => { let w = Infinity; for (const dir of [-1, 1]) for (let j = i; c[j] && Math.abs(c[j].s - q.s) <= ALONG; j += dir) w = Math.min(w, want[k][j]); if (w < q.w - 0.05) { q.narrow = Math.floor(Math.max(w, q.one ? ONE : BOTH) / STEPS + 1e-6) * STEPS; if (q.narrow < (q.one ? ONE : BOTH)) q.narrow = q.one ? ONE : BOTH; if (q.narrow >= q.w) delete q.narrow; else n++; } }));
  let moved = 0;
  list.forEach((c, k) => { const last = c.at(-1).s; if (push[k].some((v) => v)) c.forEach((q, i) => { let m = 0; for (const dir of [-1, 1]) for (let j = i; c[j] && Math.abs(c[j].s - q.s) < FADE; j += dir) { const v = push[k][j] * (1 - Math.abs(c[j].s - q.s) / FADE); if (Math.abs(v) > Math.abs(m)) m = v; } m *= Math.min(1, q.s / END, (last - q.s) / END); if (Math.abs(m) > 0.05 && !q.bridge) { q.move = m; moved++; } }); });
  return { n, moved, left, places: [...places.values()].sort((a, b) => b.over - a.over) };
}

/** The pieces of a road by width, in its own order of points: [{ p: points, w }]. `at(x, z)` gives the sample of it at a place, with its `narrow` width and how far it is
 *  moved to the right (`move`), or nothing. */
export function pieces(pts, w, of, step = 2) {
  const out = [], at = (x, z) => of(x, z)?.narrow; let last;
  const some = pts.some((p, i) => { if (!i) return false; const a = pts[i - 1], n = Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / step) || 1; for (let k = 0; k <= n; k++) { const q = of(a[0] + ((p[0] - a[0]) * k) / n, a[1] + ((p[1] - a[1]) * k) / n); if (q?.narrow || q?.move) return true; } return false; });
  if (!some) return [{ p: pts, w }];
  const put = (p, v) => { if (!last || last.w !== v) { const from = last?.p.at(-1); last = { p: from ? [from] : [], w: v }; out.push(last); } if (!last.p.length || Math.hypot(last.p.at(-1)[0] - p[0], last.p.at(-1)[1] - p[1]) > 1e-6) last.p.push(p); };
  put(pts[0], at(...pts[0]) ?? w);
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / step)); let was = last.w;
    for (let k = 1; k <= n; k++) { const q = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], v = at(...q) ?? w; if (v !== was) { const m = [a[0] + ((b[0] - a[0]) * (k - 1)) / n, a[1] + ((b[1] - a[1]) * (k - 1)) / n]; put(m, was); put(m, v); last.p = [m]; was = v; } if (k === n) put(q, v); }
  }
  // No piece shorter than 4 m: it goes with its narrower neighbour.
  const len = (p) => p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
  for (let i = 0; i < out.length && out.length > 1;) { if (len(out[i].p) >= 4) { i++; continue; } const j = i === 0 ? 1 : i === out.length - 1 ? i - 1 : out[i - 1].w <= out[i + 1].w ? i - 1 : i + 1, [x, y] = i < j ? [out[i], out[j]] : [out[j], out[i]]; out.splice(Math.min(i, j), 2, { p: [...x.p, ...y.p.slice(1)], w: Math.min(x.w, y.w) }); i = 0; }
  // Moved, where it is, with a point every step there.
  for (const o of out) o.p = o.p.flatMap((p, i, all) => {
    const to = ([x, z]) => { const q = of(x, z); return q?.move ? [x - q.dz * q.move, z + q.dx * q.move] : undefined; }, a = all[i - 1], more = [];
    if (a) { const n = Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / (2 * step)); for (let k = 1; k < n; k++) { const m = to([a[0] + ((p[0] - a[0]) * k) / n, a[1] + ((p[1] - a[1]) * k) / n]); if (m) more.push(m); } }
    return [...more, to(p) ?? p];
  });
  return out.filter((q) => q.p.length > 1);
}
