// Kind of front, colours and window frames of the houses beside the lines that nobody has seen a picture of: learnt from those that somebody has. What is seen stands in the
// lists of north, tveien, west, ekebergline, intown, eufemia, streetside and gronland, and house by house in tools/fronts.json, whose rows win over all of them:
//   "way/137620288": { "f": 19, "c": "#e4e7e6", "gc": "#8a857b", "rc": "#8a4a3a", "fr": 2, "b": "3,#d9d4c8" }     as in src/map.ts, colours as the eye sees them
// A house takes after those that are most like it (use, storeys, height, size, age as far as its number in Matrikkelen tells, and how near they stand); twins and the houses of a row
// look alike. Used by build-map.mjs when all the lists are written into the tags.
import { existsSync, readFileSync } from 'node:fs';

/** Marks in a house's tags what a list of seen houses says of it: `c` its colour, `f` its kind of front. */
export const told = (wall, front) => (wall || front ? { 'x:known': `${wall ? 'c' : ''}${front ? 'f' : ''}` } : {});

/** A number from 0 to 1 for each question about a house, always the same. */
const luck = (id, k) => { let h = Math.imul((id % 2147483647) + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

/** What a house is for: a home of one or two families, flats, work, public, works, a church, or a shed. */
export function useOf(t, size, eaves) {
  const b = t.building ?? 'yes';
  if (/^(church|chapel|cathedral|mosque|temple|religious)$/.test(b)) return 'church';
  if (/^(garages?|carport|shed|hut|roof|service|cabin|greenhouse|container|outbuilding|barn|stable)$/.test(b) || size < 45) return 'shed';
  if (/^(house|detached|semi?detached_house|terrace|farm|bungalow)$/.test(b)) return size > 600 && eaves > 8 ? 'flats' : 'home';
  if (/^(apartments|residential|dormitory)$/.test(b)) return size < 200 && eaves < 7.5 ? 'home' : 'flats';
  if (/^(industrial|warehouse|manufacture|depot|works)$/.test(b)) return 'works';
  if (/^(school|kindergarten|university|college|hospital|public|civic|government|fire_station|museum|sports_hall|sports_centre)$/.test(b)) return 'public';
  if (/^(office|commercial|retail|hotel|supermarket|kiosk|parking)$/.test(b) || t.office || t.shop) return 'work';
  return size < 330 && eaves < 8 ? 'home' : 'flats';
}
/** 2: built after about 2009, 1: after about 1983, 0: before. Matrikkelen gave numbers of nine figures first to the new houses of the last years, and those that begin with 80 to all that stood in 1983. */
export const ageOf = (t) => { const n = t['ref:bygningsnr'] ?? '', y = parseInt(t.start_date ?? '', 10); return y ? (y >= 2009 ? 2 : y >= 1983 ? 1 : 0) : /^\d{9}$/.test(n) ? 2 : /^8[1-9]\d{6}$|^2\d{7}$/.test(n) ? 1 : 0; };

/** How much each thing counts when two houses are compared. */
export const WEIGHTS = { use: 0.65, storeys: 0.12, high: 0.3, storey: 0.8, size: 0.6, age: 0.9, roof: 0.5, far: 1.4, most: 3 };
const AKIN = { workpublic: 0.5, publicwork: 0.5, workworks: 0.6, worksworks: 0, workswork: 0.6, homeflats: 0.7, flatshome: 0.7, flatswork: 0.8, workflats: 0.8 };
export function unlike(a, b, w = WEIGHTS) {
  const far = Math.hypot(a.x - b.x, a.z - b.z) / 1000;
  return w.use * (a.use === b.use ? 0 : AKIN[a.use + b.use] ?? 1) + (a.levels && b.levels ? w.storeys * Math.min(4, Math.abs(a.levels - b.levels)) + w.storey * Math.min(1.5, Math.abs(a.eaves / a.levels - b.eaves / b.levels)) : 0.3)
    + w.high * Math.min(5, Math.abs(a.eaves - b.eaves) / 3) + w.size * Math.abs(Math.log(a.size / b.size)) + w.age * Math.abs(a.age - b.age) + w.roof * (a.rise > 1 === b.rise > 1 ? 0 : 1) + w.far * Math.min(w.most, Math.sqrt(far));
}
/** The kind of front that those most like it have, and how sure that is, from 0 to 1. `seen` have an `f`. */
export function frontLike(h, seen, w = WEIGHTS) {
  const votes = {}; let all = 0; for (const s of seen) { if (s === h || !s.f) continue; const v = Math.exp(-2 * unlike(h, s, w)); votes[s.f] = (votes[s.f] ?? 0) + v; all += v; }
  const [f, v] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0] ?? [1, 0]; return { f: +f, sure: v / (all || 1), votes };
}

/**
 * Homes in open street pictures along the Ekeberg line and at Nobels gate (Panoramax, looked at in December 2026), by OpenStreetMap's number: kind of front and colour. Which of two houses
 * side by side a picture shows is not always certain, so they only tell what is common there and dress nobody by themselves; for that there is fronts.json.
 */
const GLIMPSED = {
  991736902: [22, '#4a3a2e'], 991729612: [22, '#34302f'], 991740682: [22, '#3a3331'], 991740610: [22, '#8a6238'], 137620288: [19, '#dfe6e6'], 137620299: [19, '#deddd2'], 991740581: [19, '#e4e6e8'], 991735121: [19, '#ecece8'], 991730713: [19, '#e8e6d8'], 991739356: [19, '#eceee8'],
  135680423: [20, '#ecebe4'], 137620240: [20, '#e6dfc4'], 135680458: [20, '#eae9df'], 137620291: [20, '#e3e4df'], 135680247: [20, '#efece2'], 991736013: [20, '#e9e7d8'], 991733202: [20, '#ecebe4'], 991731673: [20, '#eceae3'], 991731019: [20, '#b9c2ca'], 991737435: [20, '#dda637'], 991731646: [20, '#dcd2c0'], 991740625: [20, '#ebe6d6'], 991729610: [20, '#eef0ee'],
  991738129: [6, '#b39a72'], 991731688: [6, '#c9ae78'], 991732843: [1, '#b06a4a'], 131597540: [21, '#e6e3d8'], 134046634: [21, '#e4e1d6'], 131598990: [21, '#eef0f0'], 133418164: [21, '#eef0f0'], 133418195: [21, '#eef0f0'],
};

/** Colours by how the eye sees them: lightness, and towards red and yellow. */
const lab = (css) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(css.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const LABS = new Map(), seenAs = (css) => LABS.get(css) ?? LABS.set(css, lab(css)).get(css);
/** How far two colours are from each other: 2 is hardly seen, 20 is cream against ochre. */
export const apart = (a, b) => { const p = seenAs(a), q = seenAs(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
/** A colour of one of the houses most like it: any of them, but seldom one that is unlike all the others. `not` are those of the houses beside it. */
export function colourLike(h, seen, not = [], w = WEIGHTS) {
  const l = seen.filter((s) => s !== h && s.c).map((s) => [Math.exp((h.use === 'home' ? -3 : -6) * unlike(h, s, { ...w, far: 3 }) - (s.f && h.f && kin(s.f) !== kin(h.f) ? 1 : 0)), s.c]).sort((a, b) => b[0] - a[0]).slice(0, 16); if (!l.length) return undefined;
  const all = l.reduce((n, [v]) => n + v, 0), v = l.map(([v, c]) => (v * Math.exp(-0.1 * l.reduce((n, [u, o]) => n + u * apart(c, o), 0) / all) * (not.some((o) => apart(c, o) < 3) ? 0.15 : 1))), sum = v.reduce((a, b) => a + b, 0);
  let r = luck(h.id, 5) * sum, k = 0; while (k < v.length - 1 && (r -= v[k]) > 0) k++; return l[k][1];
}

/** The older kind that each of the newer ones (from 19) was counted as in the older lists. */
const KIN = { 4: 9, 10: 9, 11: 9, 19: 5, 20: 5, 22: 5, 21: 1, 23: 1, 24: 1, 25: 1 }, kin = (f) => KIN[f] ?? f;
/** What a home of each use may be; the others stay with what the older rules say, as halls and churches do. */
const MAY = { home: [1, 5, 6, 9, 14, 19, 20, 21, 22, 24], flats: [1, 4, 5, 6, 9, 10, 19, 20, 21, 22, 23, 24, 25], work: [1, 2, 4, 6, 9, 10, 12, 13], public: [1, 2, 5, 6, 7, 13] };
/** Browns and blacks that boards were stained with in the 1970s. */
const STAINED = ['#4b3a30', '#54402f', '#3d3633', '#6a4c38', '#5f564c', '#7a5a42', '#4a4440'];
/** Where Torshov's blocks of about 1920 stand. */
const TORSHOV = ({ x, z }) => x > 1650 && x < 2550 && z > -2400 && z < -1690;

/** The share of small homes that are of plaster or brick: most are of boards, but fewer in the west and at Ullevål and Lindern. */
const PLASTER = ({ x, z }) => (x < -600 && x > -3200 ? 0.6 : x <= -3200 ? 0.3 : z > -2600 && z < 1200 ? 0.5 : 0.15);
/**
 * Which of the newer kinds a house is, when the older ones say boards (5) or an ordinary block (1): by its shape and place. The shares are about those of GLIMPSED. As soon as enough of those round it are seen, they decide (see `front`).
 */
function finer(h, f) {
  const r = luck(h.id, 12), west = h.x < -600, flat = h.rise < 0.8, low = h.rise < 1.8;
  if (h.use === 'home') {
    if (f === 1) return r < (flat || west ? 0.75 : 0.5) ? 21 : 1; // plaster or brick
    if (h.age === 2) return r < 0.3 ? 6 : r < 0.85 ? 20 : 22;
    if (h.row) return low ? (r < 0.6 ? 22 : 20) : r < 0.55 ? 20 : r < 0.85 ? 19 : 22;
    if (flat) return r < 0.6 ? 20 : 22;
    return r < (h.rise > 2.9 && h.eaves > 4.2 ? 0.5 : h.rise > 2.4 ? 0.32 : 0.12) ? 19 : r < 0.92 ? 20 : 22;
  }
  if (h.age === 2) return 6;
  if (f === 5) return h.rise > 2.4 && r < 0.4 ? 19 : r < 0.75 ? 20 : 22;
  if (TORSHOV(h) && !low) return 25;
  if (h.levels > 7) return 1;
  if (flat) return r < 0.4 ? (west ? 21 : 24) : r < 0.6 ? 21 : 1;
  return r < (west ? 0.3 : 0.1) ? 21 : r < (west ? 0.5 : 0.62) ? 23 : 1;
}
/** Fronts of modern houses, which are drawn with a flat roof when they are large (dress in city.mjs). */
const FLAT = [2, 6, 13];
/**
 * The kind of front of a house nobody has seen. `old` is what the older rules say of it. A guess never takes away a roof that the laser saw (`roof`, how high it rises): such a block is
 * no modern one, unless it is known to be new.
 */
export function front(h, seen, old, w = WEIGHTS) {
  const f = likely(h, seen, old, w); if (!FLAT.includes(f) || FLAT.includes(old) || h.use === 'home' || h.age === 2 || !(h.roof > 1)) return f;
  const rest = seen.filter((s) => !FLAT.includes(s.f)), g = likely(h, rest, old, w); return FLAT.includes(g) ? old : g;
}
function likely(h, seen, old, w) {
  const may = MAY[h.use]; if (!may || !may.includes(old) && old > 13) return old;
  // Those seen as one of the newer kinds within half a kilometre have the word before the shares above.
  const near = seen.filter((s) => s !== h && s.f >= 19 && s.use === h.use && Math.hypot(s.x - h.x, s.z - h.z) < 500 && unlike(h, s, w) < 1.6), like = seen.filter((s) => may.includes(s.f));
  let { f } = frontLike(h, like, w);
  if (h.use === 'home' && h.eaves < 8.5 && f < 19) { // boards or plaster: as those seen within half a kilometre, and as many as PLASTER while there are few of them; those seen elsewhere are too few, and mostly shops and offices in old villas
    let boards = 1 - PLASTER(h), plaster = PLASTER(h); for (const s of seen) if (s !== h && s.f && s.use === 'home' && Math.hypot(s.x - h.x, s.z - h.z) < 500) { const v = 3 * Math.exp(-2 * unlike(h, s, w)); if (kin(s.f) === 5) boards += v; else if (kin(s.f) === 1) plaster += v; }
    f = luck(h.id, 11) * (boards + plaster) < plaster ? 1 : 5;
  }
  if ((f === 4 || f === 9) && TORSHOV(h) && h.levels < 6) return 25;
  if (old === 11 && kin(f) === 9) return 11; // in a yard, as streetside.mjs has seen
  if (f === 4) return 9; if (kin(f) !== 5 && kin(f) !== 1) return f; if (f >= 19) return f; if (h.use !== 'home' && h.use !== 'flats') return f;
  if (near.length > 2) { const v = near.map((s) => [Math.exp(-3 * unlike(h, s, w)), s.f]), sum = v.reduce((n, [u]) => n + u, 0); let r = luck(h.id, 13) * sum, k = 0; while (k < v.length - 1 && (r -= v[k][0]) > 0) k++; return v[k][1]; }
  return finer(h, f);
}

/**
 * From a photograph to the game: greyed a very little, as its sun makes strong colours stronger, and lifted, as it draws a wall in the sun a quarter darker than it is and
 * one in the shade much darker. Dark walls are lifted most (brown boards were black in the shade), white ones hardly at all; that
 * takes some of their strength too, so they are greyed less than those of the other lists.
 */
const LIFT = 0.78, lifted = (v) => Math.round(255 * (v / 255) ** LIFT).toString(16).padStart(2, '0');
const faded = (css, much = 0.08) => { const v = [1, 3, 5].map((i) => parseInt(css.slice(i, i + 2), 16)), grey = (v[0] * 2 + v[1] * 5 + v[2]) / 8; return `#${v.map((q) => lifted(q + (grey - q) * much)).join('')}`; };
/** A row somebody wrote after photographs, as tags for a house; the bearing of its balconies is that of the long wall that looks most to the tracks. */
const LISTED = ['f', 'g', 'gc', 'r', 'rs', 'rc', 'y', 'b', 't', 's'];
const wear = (e, v) => {
  // A house that no list has touched keeps the height and the roof that the laser saw: what is known of its looks lies beside its tags, for `dress` in city.mjs.
  const t = e.tags, listed = LISTED.some((k) => t[`x:${k}`]); if (!listed) { e.tags = { ...t, 'x:look': JSON.stringify(v) }; return; }
  const { c, ...rest } = v; e.tags = { ...t, ...(c && { 'building:colour': c }), ...Object.fromEntries(Object.entries(rest).filter(([, q]) => q !== undefined).map(([k, q]) => [`x:${k}`, Array.isArray(q) ? q.join() : `${q}`])) };
};

/**
 * Writes into the tags what the rows of `rows` say, and dresses all others within 90 m of the open tracks after the houses that are seen.
 * `tracks` are lists of [x, z]; `more` are fronts and colours known by OpenStreetMap's number from tools/seen; `heights(first, size)` is how high the laser saw the eaves of a house and how
 * high its roof rises, for those that no list has.
 * `made` tells the houses that the game itself dresses or draws by hand: no guess goes over those.
 */
export function guess(index, geo, area, tracks, { rows = ROWS, more = {}, heights = () => undefined, except = new Set(), made = () => false } = {}) {
  const C = 90, cells = new Map(), key = (x, z) => `${Math.floor(x / C)}_${Math.floor(z / C)}`, count = { rows: 0, seen: 0, dressed: 0, alike: 0 };
  for (const p of tracks) for (const [x, z] of p) { const k = key(x, z); (cells.get(k) ?? cells.set(k, []).get(k)).push([x, z]); }
  const track = (x, z) => { let d = C, at; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of cells.get(`${Math.floor(x / C) + i}_${Math.floor(z / C) + j}`) ?? []) { const l = Math.hypot(q[0] - x, q[1] - z); if (l < d) { d = l; at = q; } } return at; };
  const all = [];
  for (const [k, e] of index) {
    const t = e.tags; if (e.type === 'node' || !t?.building || t.building === 'no' || e.fresh) continue; let shapes; try { shapes = geo.polygons(e) ?? []; } catch { continue; } if (!shapes.length) continue;
    const ring = shapes[0].outer, size = area(ring); if (size < 12) continue; const at = ring.map(([x, z]) => track(x, z)).find(Boolean); if (!at && !rows[k]) continue;
    const [x, z] = [0, 1].map((i) => ring.reduce((n, p) => n + p[i], 0) / ring.length), known = t['x:known'] ?? '', other = more[e.id], laser = t['x:r'] === undefined && !t.height ? heights(ring[0], size) : undefined, eaves = parseFloat(t.height) || laser?.[0] || (parseFloat(t['building:levels']) || 2) * 3;
    const row = rows[k], h = { e, k, id: e.id, ring, at, x, z, size, eaves, rise: +(t['x:r'] ?? laser?.[1] ?? 1.5), roof: +(t['x:r'] ?? (laser ?? heights(ring[0], size))?.[1] ?? 0), levels: parseFloat(t['building:levels']) || 0, use: useOf(t, size, eaves), age: ageOf(t), row: /^(terrace|semi?detached_house)$/.test(t.building) };
    h.f = known.includes('f') ? +t['x:f'] : other?.[0]; h.c = known.includes('c') || (!t['x:f'] && /^#[0-9a-f]{6}$/i.test(t['building:colour'] ?? '')) ? t['building:colour'] : other?.[1];
    if (row) { count.rows++; if (row.f) h.f = row.f; if (row.c) h.c = faded(row.c); h.wears = { ...(row.f && { f: row.f }), ...(row.c && { c: faded(row.c) }), ...(row.gc && { gc: faded(row.gc) }), ...(row.rc && { rc: row.rc }), ...(row.fr !== undefined && { fr: row.fr }), ...(row.b && { b: [...String(row.b).split(',').map((q) => (q[0] === '#' ? q : +q)), facing(ring, at ?? [x, z])] }) }; }
    if (h.f || h.c) count.seen++; all.push(h);
  }
  const seen = [...all.filter((h) => (h.f || h.c) && h.use !== 'shed'), ...all.flatMap((h) => (GLIMPSED[h.id] && !(h.f && h.c) ? [{ ...h, f: GLIMPSED[h.id][0], c: faded(GLIMPSED[h.id][1]) }] : []))], fronts = seen.filter((h) => h.f), colours = seen.filter((h) => h.c), done = [], painted = colours.filter((h) => h.use === 'home' && h.f !== 22 && seenAs(h.c)[0] > 40); // homes that are not stained
  // Rows and pairs: houses of one kind that share a corner and are as large and as high as each other.
  const corners = new Map(), first = new Map(all.map((h) => [h, h])), top = (h) => { while (first.get(h) !== h) h = first.get(h); return h; };
  for (const h of all) if (h.row || h.use === 'flats') for (const [x, z] of h.ring) { const c = `${Math.round(x * 2)},${Math.round(z * 2)}`, l = corners.get(c); if (!l) corners.set(c, [h]); else { for (const o of l) if (o !== h && o.use === h.use && o.age === h.age && Math.abs(Math.log(o.size / h.size)) < (h.row ? 0.35 : 0.12) && Math.abs(o.eaves - h.eaves) < (h.row ? 1.6 : 0.6) && (h.row || h.eaves < 11)) { const a = top(o), b = top(h); if (a !== b) first.set(b, a); } l.push(h); } }
  const groups = new Map(); for (const h of all) { const a = top(h); (groups.get(a) ?? groups.set(a, []).get(a)).push(h); }
  for (const l of groups.values()) {
    const lead = l[0], f0 = l.find((h) => h.f)?.f, c0 = l.find((h) => h.c)?.c, pair = l.length > 1; if (pair) count.alike += l.length;
    let f, c, fr;
    for (const h of l) {
      if (h.use === 'shed' || except.has(h.id) || (h.f && h.c) || made(h.ring.slice(0, -1))) { if (h.wears) wear(h.e, h.wears); continue; }
      if (!f) {
        const old = +(h.e.tags['x:f'] ?? 0); f = f0 ?? front({ ...lead, id: lead.id }, fronts, old || 1);
        const beside = done.filter((o) => Math.hypot(o.x - h.x, o.z - h.z) < 40).map((o) => o.c); c = c0 ?? (f === 22 ? faded(STAINED[Math.floor(luck(lead.id, 5) * STAINED.length)], 0) : colourLike({ ...lead, f }, lead.use === 'home' && f >= 19 ? painted : colours, beside));
        if (pair && f >= 19) { const r = luck(lead.id, 14); fr = r < 0.14 ? 1 : r < 0.3 ? 2 : 0; }
      }
      wear(h.e, { ...(!h.f && { f }), ...(!h.c && c && { c }), ...(fr !== undefined && { fr }), ...(pair && !h.wears?.rc && lead.e.tags['x:rc'] && h.e.tags['x:rc'] && { rc: lead.e.tags['x:rc'] }), ...h.wears });
      done.push({ x: h.x, z: h.z, c: h.c ?? c }); count.dressed++;
    }
  }
  return count;
}
/** The bearing, in degrees from north, of the long wall of a ring that looks most towards `at`. */
export function facing(ring, at) {
  const way = Math.sign(ring.reduce((n, [x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; return n + x * v - u * z; }, 0)) || 1; let best = -Infinity, deg = 0;
  ring.forEach(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length], l = Math.hypot(bx - ax, bz - az); if (l < 5) return; const nx = (way * (bz - az)) / l, nz = (-way * (bx - ax)) / l, mx = at[0] - (ax + bx) / 2, mz = at[1] - (az + bz) / 2, d = Math.hypot(mx, mz) || 1, v = (nx * mx + nz * mz) / d + Math.min(l, 30) / 60; if (v > best) { best = v; deg = Math.round((Math.atan2(nx, -nz) * 180) / Math.PI) || 0; } });
  return deg;
}
const FILE = new URL('fronts.json', import.meta.url), ROWS = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
