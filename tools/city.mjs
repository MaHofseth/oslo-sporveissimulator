// The town away from the lines: what is left out by world.mjs, as it is far from the tracks and from PLACES, is put into the chunks in a field of its own, `plain`,
// when everything else has been solved and laid. So nothing along the tracks can change by it. Houses are placed where they stand and dressed by rule; streets are painted.
// Usage by itself: node tools/city.mjs fetch [name of a row]    fetches the map tiles and heights that CITY needs and are not on disk, into data/raw/city.
//                  node tools/city.mjs yards    fetches the outlines of industry, car parks and railways, into data/raw/city/yards.json.
//                  node tools/city.mjs measure <map> <folder to keep the height pictures in> [more folders to look for them in]
//                                              measures the houses of `plain` in a map that has been built, for the next build: eaves, roof and its form.
// Sources: OpenStreetMap (ODbL); Kartverket's heights (CC BY 4.0).
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { bankless, lids } from './bankless.mjs';
import { unlaid } from './bridges.mjs';
import { save } from './files.mjs';
import { TILE, tileOf, unproject } from './geo.mjs';
import { COARSE, EDGE, N, SQUARE, picture } from './greenery.mjs';
import { KNOWN } from './liabakken.mjs';
import { area as areaOf, geometry, inside } from './osm.mjs';
import { partsOf } from './parts.mjs';
import { readSquare } from './squares.mjs';

/** Parts of the city filled all over, by outline (corners in map metres): each of the chunks it touches is filled whole (not yet, if it says `later`), or with `gaps` only those that the lines have in part already; `wide`: the map is fetched in boxes of WIDE by WIDE tiles, as there is little in each. For more of the town add a row, fetch, build, measure and build again. `yards`: with the asphalt round its halls, its car parks and its railways, too. */
export const CITY = [
  // A little outside Ring 3 from Lysaker to Ryen, and along the fjord.
  { name: 'Inside Ring 3', p: [[-5700, 700], [-5640, 350], [-5620, 60], [-5430, -180], [-5250, -640], [-4950, -800], [-4420, -960], [-4180, -1060], [-3950, -1230], [-3560, -1430], [-3190, -1740], [-2740, -2110], [-2440, -2300], [-2130, -2490],
    [-1890, -2680], [-1450, -2970], [-1170, -3220], [-1010, -3230], [-680, -3140], [-430, -3250], [-90, -3440], [330, -3670], [600, -3745], [870, -3735], [1150, -3870], [1350, -3990], [2270, -3980], [2650, -3780], [2760, -3700], [2890, -3400],
    [2970, -2990], [3060, -2620], [3130, -2350], [3230, -2240], [3460, -2020], [3920, -1800], [4080, -1690], [4230, -1400], [4300, -880], [4510, -630], [4570, -400], [4590, -160], [4720, 50], [4900, 300], [4990, 480], [5030, 720], [5230, 880],
    [5260, 1130], [5275, 1640], [5200, 1840], [5000, 2180], [4900, 2320], [4720, 2470], [4480, 2610], [4370, 2640], [4000, 2850], [3000, 2300], [2300, 2250], [1800, 1900], [1500, 1300], [1000, 1450], [400, 1200], [-700, 1100], [-1500, 1000],
    [-2100, 450], [-2900, 0], [-3400, 300], [-4200, 600], [-5000, 850]] },
  // The slope between the lines to Frognerseteren and Østerås, on both sides of Olaf Bulls vei: its houses are in tools/liabakken.mjs.
  { name: 'Liabakken', p: [[-5000, -6000], [-4000, -6000], [-4000, -4000], [-5000, -4000]] },
  // Between Ring 3, Røa, Voksen and Holmenkollen, up to the wood.
  { name: 'Vestre Aker', p: [[-6400, -1000], [-6400, -4400], [-5000, -4600], [-4000, -7000], [-2000, -7000], [-1000, -5000], [0, -4000], [0, -3500], [-2000, -2500], [-4300, -1000]] },
  // Up to Sognsvann, Kjelsås and Grefsenkollen.
  { name: 'Nordre Aker', yards: true, p: [[-1000, -5000], [0, -6200], [3500, -6200], [4200, -4000], [4300, -2000], [2600, -3700], [0, -3500]] },
  // To the last stops at Vestli and Ellingsrudåsen.
  { name: 'Groruddalen', yards: true, p: [[3500, -4500], [6000, -6400], [11400, -6400], [11400, -3500], [9500, -500], [8500, 1500], [5500, 1500], [4500, -800]] },
  // From Ryen to Bergkrystallen and Mortensrud, and down to the fjord.
  { name: 'Nordstrand and Østensjø', yards: true, p: [[1600, 2400], [4500, 2600], [5300, 1000], [8000, 1000], [8000, 7900], [4000, 7900], [2600, 5500]] },
  // Along Kolsåsbanen and Østeråsbanen, no farther west than Kolsås.
  { name: 'Eastern Bærum', yards: true, p: [[-12990, -500], [-10500, -2500], [-6400, -3000], [-5700, 700], [-5000, 900], [-5500, 2700], [-9000, 3400], [-12990, 2400]] },
  // Along Sørkedalsveien from Røa past Bogstad golfbane, Bogstad gård and Jegersborgdammen, and round Bogstadvannet, whose land is in tools/bogstad.mjs.
  { name: 'Bogstad', p: [[-7350, -4500], [-6000, -4500], [-6000, -4000], [-5000, -4000], [-5000, -7000], [-7350, -7000]] },
  // The south of Fornebu, with the oil company's offices, and Snarøya next to it.
  { name: 'Fornebu', yards: true, p: [[-6000, 2500], [-5000, 2500], [-5000, 3000], [-5500, 3000], [-5500, 3500], [-6000, 3500]] },
  { name: 'Bygdøy', p: [[-3300, 200], [-2500, 100], [-2000, 500], [-1700, 900], [-1500, 1900], [-1300, 2600], [-2300, 2900], [-3300, 2500], [-4000, 1500], [-3900, 1000]] },
  // Hauketo, Prinsdal, Holmlia, Bjørndal and Klemetsrud, to Oslo's southern border.
  // The container harbour, which lies in the row of the islands: for the asphalt.
  { name: 'Sjursøya', yards: true, p: [[1010, 3010], [1990, 3010], [1990, 3990], [1010, 3990]] },
  { name: 'Søndre Nordstrand', yards: true, p: [[1900, 5400], [4000, 7600], [8100, 7900], [9100, 9000], [8600, 12000], [4400, 11200], [2300, 10400], [1900, 9400], [2300, 8500]] },
  // Hovedøya, Bleikøya, Gressholmen, Lindøya, Nakkholmen, Langøyene, Ormøya, Malmøya and Ulvøya.
  { name: 'The islands', p: [[-1500, 1700], [500, 1500], [2300, 2900], [2700, 5600], [2100, 6500], [900, 6500], [600, 4900], [-900, 4500], [-2500, 3600], [-2500, 2900]] },
  // Beyond the last stops at Vestli and Ellingsrudåsen, to Oslo's eastern border: Høybråten, Stovner and Gjelleråsen.
  { name: 'The eastern border', yards: true, p: [[11400, -6500], [12600, -5200], [12600, -2600], [11600, -1300], [10600, -900], [9500, -500], [10500, -2500]] },
  // All that is left inside Oslo's border: Nordmarka, Lillomarka and Østmarka, with Sørkedalen, Maridalen and the farms and cabins in the woods.
  { name: 'The woods', wide: true, p: [[5910, 11320], [4990, 11180], [4720, 10380], [3940, 10640], [2770, 10280], [2440, 10580], [2060, 9910], [900, 8830], [170, 4600], [-2180, 4740], [-3910, 3800], [-4490, 1010], [-4780, 870], [-4920, 500], [-5290, 450], [-5250, 120], [-5720, -470], [-5680, -1240], [-5180, -1930], [-5390, -2310], [-5170, -3270], [-5390, -4320], [-5860, -4950], [-5790, -5160], [-6380, -6220], [-6580, -6470], [-7680, -6540], [-8070, -7180], [-9630, -8720], [-10010, -8370], [-10290, -8860], [-10780, -9140], [-11740, -9000], [-13360, -11000], [-8240, -17570], [-7310, -17690], [-7560, -18270], [-7790, -20250], [-8680, -22090], [-6940, -23990], [-6100, -24130], [-4520, -23880], [-2670, -23960], [-1770, -23110], [-1320, -23030], [-1350, -22580], [-1160, -22380], [-660, -22410], [270, -23030], [690, -23040], [2260, -21600], [1630, -20900], [1500, -20250], [2030, -19810], [3290, -16680], [4540, -16230], [5110, -16310], [4940, -15130], [5040, -13300], [4700, -12910], [4680, -11920], [5210, -11020], [5370, -11610], [5610, -11550], [5870, -10190], [6100, -9860], [6140, -8860], [6410, -8760], [6420, -9030], [6780, -9310], [7260, -8660], [7710, -8540], [8240, -7470], [9240, -6940], [10120, -6870], [10620, -7360], [11060, -7270], [11710, -5740], [11720, -4720], [11930, -4000], [12500, -3430], [12000, -3180], [12190, -2750], [11250, -1820], [10820, -890], [10050, 3740], [10140, 5990], [11670, 9670], [11150, 10210], [10610, 10100], [9490, 10490], [8500, 11980], [7920, 11730], [7180, 12160], [6710, 11870], [6600, 11320]] },
];
/** More places, and metres round them, where scenery made by hand counts on the land as it was: Gjøvikbanen north of Storo (src/world/areas/storo/rails.ts). */
export const KEPT = [[2746, -3400, 170], [2760, -3285, 170], [2786, -3165, 170]];
const WIDE = 4, SIZE = 500, STEP = 50, RAW = 'data/raw/city', UA = { 'User-Agent': 'osm-data-script/1.0' }, OVERPASS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter'];

/** The chunks an outline touches, as "i_j". */
export function touched(p) {
  const out = [], xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
  for (let i = Math.floor(Math.min(...xs) / SIZE); i * SIZE < Math.max(...xs); i++) for (let j = Math.floor(Math.min(...zs) / SIZE); j * SIZE < Math.max(...zs); j++) {
    let hit = 0; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) if (inside([(i + (a + 0.5) / 10) * SIZE, (j + (b + 0.5) / 10) * SIZE], p)) hit++;
    if (hit > 4) out.push(`${i}_${j}`); // a corner is not worth a chunk
  }
  return out;
}
export const cityChunks = (rows = CITY.filter((r) => !r.later)) => new Set(rows.flatMap((r) => touched(r.p)));
/** Those that are to be made if the lines have nothing there. */
export const newChunks = (rows = CITY.filter((r) => !r.later)) => cityChunks(rows.filter((r) => !r.gaps));

const read = (f, or) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : or), wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The heights the grid of data/raw/heights.json does not know, put beside those it does, which keep their values. The grid is made larger where the city goes on beyond it. */
export function moreHeights(H) {
  const more = read(`${RAW}/heights.json`, {}), at = Object.keys(more).map((k) => k.split(',').map(Number)), least = (c, v) => at.reduce((a, q) => Math.min(a, q[c]), v), most = (c, v) => at.reduce((a, q) => Math.max(a, q[c]), v);
  const x0 = least(0, H.x0), z0 = least(1, H.z0), nx = (most(0, H.x0 + (H.nx - 1) * STEP) - x0) / STEP + 1, nz = (most(1, H.z0 + (H.nz - 1) * STEP) - z0) / STEP + 1, grid = new Array(nx * nz).fill(null), di = (H.x0 - x0) / STEP, dj = (H.z0 - z0) / STEP;
  for (let j = 0; j < H.nz; j++) for (let i = 0; i < H.nx; i++) grid[(j + dj) * nx + i + di] = H.grid[j * H.nx + i];
  Object.values(more).forEach((h, k) => { grid[((at[k][1] - z0) / STEP) * nx + (at[k][0] - x0) / STEP] ??= h; });
  return { x0, z0, nx, nz, grid };
}

/** The map with the tiles fetched for the city, which are marked as `fresh`. The one it is made from stays as it is, for all that belongs to the lines. */
export function withTiles({ index, ...rest }) {
  const all = new Map(index);
  for (const f of existsSync(`${RAW}/tiles`) ? readdirSync(`${RAW}/tiles`).filter((q) => q.endsWith('.json')).sort() : []) for (const e of read(`${RAW}/tiles/${f}`)) { const k = `${e.type}/${e.id}`, old = all.get(k); if (!old || (!old.tags && e.tags && !old.fresh)) all.set(k, { ...e, fresh: true }); }
  return { ...rest, index: all };
}

// ---------- what the houses look like, by rule ----------
const PLASTER = ['#dcd8cc', '#e6ddc6', '#d9cdae', '#dcc396', '#d3d1ca', '#cfa88a', '#c9c2ae', '#d5c8b0', '#b9b8b2', '#dccba4', '#c3cbc4', '#e0d9c2'], BRICK = ['#a86650', '#9d5c47', '#b18a64', '#b37a5e', '#8c5344'], CONCRETE = ['#b9b5ab', '#a9a9a2', '#c9c6bc', '#8a7a70', '#d6d4cc', '#7d7f7e'];
const FLATS = ['#e0d6bc', '#d9cdb0', '#a3725d', '#e6e2d4', '#cbbfa2', '#d8b09a', '#cfcbb4', '#b18a6e', '#9a5f4c', '#d2d0c8'], BOARDS = ['#eceae4', '#e6e2d8', '#f0ede6', '#d9bf82', '#e2cf9a', '#8c4a3f', '#7d8a86', '#c9c3b4', '#b9a27c', '#5f6f66', '#dfdcd3', '#a3a9a6', '#6f675d'], NEW = ['#d9d6cd', '#7a5f50', '#4d5052', '#b98d6f', '#c9c6bc', '#8c6a56', '#a3a6a5'], SHED = ['#8d877c', '#6b4a39', '#b9b3a6', '#75473b', '#d9d5ca', '#4f5a52'];
const LOOKS = { 1: FLATS, 2: CONCRETE, 3: BRICK, 5: BOARDS, 6: NEW, 7: BRICK, 8: PLASTER, 9: PLASTER, 10: BRICK, 13: CONCRETE, 14: PLASTER, 15: ['#d3dbd6', '#c6d0cc'] };
const SHEET = ['#c9ccca', '#dad9d2', '#b3b9bb', '#8d9497', '#c4beb0', '#646c71', '#e0ddd4', '#93a5ae', '#4f565a', '#a5584a', '#6f7f74'];
/** Kind of front of a large hall, or nothing: 16 with gates, 17 with glass at the ground, 18 for sport. Older works are of brick, and tall or small houses have floors with windows. */
export function hallOf(t, size, eaves) {
  const b = t.building, year = parseInt(t.start_date ?? '', 10); if (size < 600 || eaves < 4.2 || eaves > 17 || year < 1955 || parseFloat(t['building:levels']) > 3) return;
  if (/^(sports_hall|sports_centre|ice_rink|riding_hall)$/.test(b) || /^(sports_hall|ice_rink)$/.test(t.leisure ?? '')) return 18;
  if (/^(warehouse|industrial|manufacture|depot|hangar|storage|works)$/.test(b)) return 16;
  if (size >= 900 && eaves < 13 && (/^(retail|supermarket)$/.test(b) || (b === 'commercial' && size >= 2000) || (b === 'yes' && !!t.shop))) return 17;
}
/** Colour of a hall of sheet metal. */
export const sheetOf = (id) => pick(SHEET, luck(id, 5) ** 1.3);
/** A number from 0 to 1 for each question about a house, always the same. */
const luck = (id, k) => { let h = Math.imul((id % 2147483647) + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
/** A colour that no wall has, such as the neon green the map gives one house: strong and bright at once. */
const loud = (css) => { const c = [1, 3, 5].map((i) => parseInt(css.slice(i, i + 2), 16)), top = Math.max(...c); return top > 150 && (top - Math.min(...c)) / top > 0.75; };

/** Kind of front and colour of houses somebody has looked at in photographs, by OSM's id: a file for each district in tools/seen. */
const SEEN = Object.assign({}, ...readdirSync(new URL('./seen/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(new URL(`./seen/${f}`, import.meta.url), 'utf8'))));
/** The same with those that liabakken.mjs knows, for guess.mjs: others nearby may be like them. */
export const LOOKED = { ...SEEN, ...KNOWN };

/** The town of before 1905, inside which flats of unknown age are of the 1880s and 1890s. */
const OLD = [[-2000, 700], [-1900, -900], [-900, -1500], [200, -1700], [900, -2400], [1900, -2300], [2600, -1200], [3500, 400], [3600, 1600], [2800, 2300], [600, 1200], [-600, 1300]];
/** Kind of front (FRONTS in src/world/houses/fronts.ts), use (USE in roofplan.ts) and colour of a house nobody has looked at: by what the map says it is, its size, its height and, where it is known, its age. */
export function looks(id, t, size, eaves, at) {
  const b = t.building, year = parseInt(t.start_date ?? '', 10), r = luck(id, 2), levels = parseFloat(t['building:levels']), storey = levels ? eaves / levels : 3.1;
  const decks = /^(garages?|parking|service)$/.test(b) && size >= 300 && eaves >= 4.6, glass = b === 'greenhouse' && size > 60; // more than one floor of cars, and a nursery's glass
  const small = !decks && !glass && (size < 45 || (size < 130 && eaves < 3.6 && !/house|detached|terrace/.test(b)) || /^(garage|garages|carport|shed|hut|greenhouse|roof|service|cabin)$/.test(b));
  const public_ = /^(school|kindergarten|university|college|hospital|public|civic|government|fire_station|sports_hall|sports_centre|museum|stadium|grandstand|clinic)$/.test(b) || /^(school|kindergarten|university|college|hospital|nursing_home|library|community_centre)$/.test(t.amenity ?? '') || t.tourism === 'museum';
  const church = /^(church|chapel|cathedral|mosque|temple|religious|synagogue)$/.test(b) || t.amenity === 'place_of_worship', work = /^(office|commercial|retail|industrial|warehouse|hotel|train_station|parking|manufacture|supermarket|storage_tank|depot)$/.test(b) || decks || !!t.office || !!t.shop;
  const row = /^(terrace|semidetached_house)$/.test(b), villa = !small && !public_ && !church && !work && !/apartments/.test(b) && eaves < 9 && (size < 330 || row);
  const use = small ? 4 : glass ? 9 : church ? 8 : public_ ? 7 : work ? 5 : row ? 2 : villa ? 1 : 3;
  const hall = small || church ? undefined : hallOf(t, size, eaves);
  let front;
  if (small) front = 5;
  else if (hall) front = hall;
  else if (glass) front = 15;
  else if (decks) front = 2; // open bands between the floors
  else if (church) front = eaves > 6 ? 8 : 1;
  else if (villa) front = year >= 1990 ? 6 : r < 0.72 ? 5 : r < 0.9 ? 1 : 6; // most are of boards
  else if (public_) front = /school|college/.test(b + (t.amenity ?? '')) && year < 1945 ? 7 : year >= 1995 ? 6 : r < 0.55 ? 2 : r < 0.8 ? 1 : 13;
  else if (work) front = /industrial|warehouse|manufacture|depot/.test(b) ? (r < 0.65 ? 2 : 3) : eaves < 8 ? (r < 0.6 ? 2 : 1) : r < 0.5 ? 2 : r < 0.8 ? 13 : 6;
  else if (!year && at && eaves > 9 && eaves < 24 && inside(at, OLD)) front = r < 0.5 ? 9 : r < 0.68 ? 10 : r < 0.84 ? 1 : 6;
  else front = year >= 1990 ? 6 : year && year < 1905 ? 9 : year ? 1 : eaves > 24 ? (r < 0.6 ? 6 : 1) : storey > 3.5 && r < 0.5 ? 9 : r < 0.76 ? 1 : 6; // flats: mostly of the 1930s to the 1960s this far out
  const css = /^#[0-9a-f]{6}$/i.test(t['building:colour'] ?? '') && !loud(t['building:colour']) ? t['building:colour'].toLowerCase() : hall ? sheetOf(id) : pick(small ? SHED : LOOKS[front], luck(id, 5));
  return { front, use, css, small, doors: small && /^garages?$/.test(b) };
}

// ---------- into the chunks ----------
const off = (q, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1]); };
/** A line without the points that lie less than `by` metres off it. */
const fewer = (p, by) => { if (p.length < 3) return p; let k = 0, most = by; for (let i = 1; i < p.length - 1; i++) { const d = off(p[i], p[0], p.at(-1)); if (d > most) { most = d; k = i; } } return k ? [...fewer(p.slice(0, k + 1), by).slice(0, -1), ...fewer(p.slice(k), by)] : [p[0], p.at(-1)]; };
const ringOf = (p, by) => { let k = 1; p.forEach((q, i) => { if (Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) > Math.hypot(p[k][0] - p[0][0], p[k][1] - p[0][1])) k = i; }); const out = [...fewer(p.slice(0, k + 1), by).slice(0, -1), ...fewer([...p.slice(k), p[0]], by).slice(0, -1)]; return out.length > 2 ? out : p; };
/** Decimetres from the chunk's corner, and from there on from point to point. */
const packed = (p, x0, z0) => { let u = Math.round(x0 * 10), v = Math.round(z0 * 10); return p.flatMap(([x, z]) => { const a = Math.round(x * 10), b = Math.round(z * 10), d = [a - u, b - v]; u = a; v = b; return d; }); };

/** The key a house's measured heights are kept by: its first corner. */
export const spotOf = ([x, z]) => `${Math.round(x * 10)},${Math.round(z * 10)}`;
/** How high the laser saw the eaves of a house, and how high its roof rises over them, in metres: for guess.mjs. */
export const laser = () => { const measured = read(`${RAW}/houses.json`, {}); return (first, area) => { const m = seenOf(measured, first, area); return m && [m[0] / 10, m[2] ? m[1] / 10 : 0]; }; };
/** What the laser saw of a house. Houses that touch may begin at the same corner: those are kept as a list, each with its size, under `#` and that corner. */
const seenOf = (measured, first, area) => { const spot = spotOf(first), twins = measured[`#${spot}`]; return twins ? twins.reduce((a, b) => (Math.abs(b[0] - area) < Math.abs(a[0] - area) ? b : a)).slice(1) : measured[spot]; };

/** How wide a house is across each of its walls in turn. */
const widths = (p) => p.flatMap((a, i) => {
  const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1) return [];
  const to = p.map(([x, z]) => (z * (b[0] - a[0]) - x * (b[1] - a[1])) / l); return [Math.max(...to) - Math.min(...to)];
});
/** The rise of a roof as measured, unless it is steeper than roofs are: then the laser saw a tree that hangs over the house, and an ordinary one is put there. */
export function believable(rise, form, p, small, church = false) {
  if (!rise) return 0;
  const w = widths(p), half = (form === 4 ? Math.max(...w) : Math.min(...w)) / 2; if (!(half > 0) || !Number.isFinite(half)) return Math.min(rise, 1);
  const bent = form === 3 && !small, most = Math.min(half * (bent ? 1.8 : 1.25), church ? 14 : bent ? 6 : 6.5);
  return rise <= most ? rise : Math.max(0.4, Math.min(church ? 14 : 5.5, half * (small ? 0.45 : 0.75)));
}

/** What a house looks like that nobody has made by hand: front, colour, height of its eaves, rise and form of its roof (measure), and `y` of src/map.ts. `m` is what the laser saw of it, if anything. */
export function dress(id, t, area, ring, guess, m) {
  const eaves0 = m ? m[0] / 10 : guess, by = looks(id, t, area, eaves0, ring[0]), { use, small } = by, look = t['x:look'] ? JSON.parse(t['x:look']) : {}, [front, wall] = [look.f ?? (KNOWN[id] ?? SEEN[id])?.[0] ?? by.front, look.c ?? (KNOWN[id] ?? SEEN[id])?.[1] ?? by.css], level = eaves0 > 24 || ([2, 6, 13].includes(front) && (area > 500 || eaves0 > 11)), // tall and modern houses are flat, whatever the laser saw stand on them
    eaves = Math.max(small ? 2.1 : 2.6, Math.min(eaves0 + (level && m?.[2] ? m[1] / 20 : 0), small ? (area < 25 ? 3.2 : 4.5) : 120)), up = m && m[2] && !level ? m[1] / 10 : 0, seen = m?.[2] === 3 && (small || area < 130) ? 2 : m?.[2], form = !up ? 0 : /^(hipped|pyramidal)$/.test(t['roof:shape']) ? 1 : t['roof:shape'] === 'gabled' && seen < 4 ? 2 : seen, rise = believable(up, form, ring, small, use === 8);
  return { front, wall, look, use, small, doors: by.doors, eaves, rise, form, y: use + (m ? 10 * [1, 3, 2, 5, 2][form] : 0) };
}
/** The same for a house that stands in steps (tools/parts.mjs), as a list with the outline of each part in `ring`: one front and one colour, but heights and roofs of their own. `undefined` if it is whole. */
function inSteps(steps, id, t, area, ring, guess, m) {
  const l = steps(ring[0].map((v) => Math.round(v * 10) / 10), area, ring); if (!l) return undefined;
  const whole = dress(id, t, area, ring, guess, m); return whole.small ? undefined : l.map((q) => ({ ...dress(id, t, area, q.ring, guess, q.m), front: whole.front, wall: whole.wall, look: { ...whole.look, b: undefined }, use: whole.use, ring: q.ring }));
}
/** A ring that begins at a corner for which `ok` holds, or `undefined` if there is none. */
const from = (p, ok) => { const i = p.findIndex(ok); return i < 0 ? undefined : [...p.slice(i), ...p.slice(0, i)]; };
/** Colours of roofs beside the lines: of homes and public houses, and of the others. As in src/world/houses/roofplan.ts. */
const ROOFS = [['#80503f', '#75493b', '#8c5b49', '#684639', '#3b3b3d', '#4b4c50', '#424345', '#38393b', '#5d4a43'], ['#46484b', '#3d3f42', '#505256', '#54504b', '#54575a']];
const ringArea = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
/** Large ones that the laser does not see lie under a lawn or a yard. */
const SUNK = /^(garages?|parking|carport)$/;
/** Of the shops, doors and gates along a house those that are on the walls of one of its parts, with both ends; `undefined` for none. */
export function onWalls(s, ring) {
  const wall = (x, z) => ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(a[0] + u * t - x, a[1] + v * t - z) < 0.12 ? [i] : []; });
  const out = (s ?? []).filter(([, x0, z0, x1, z1]) => { const a = wall(x0, z0), b = wall(x1, z1); return a.some((i) => b.includes(i)); }); return out.length ? out : undefined;
}
/** Houses beside the lines without anything of their own, as the laser saw them: what world.mjs puts into the map for one, or `null` if nothing stands there any more. */
export function beside(made = () => false) {
  const measured = read(`${RAW}/houses.json`, {}), steps = partsOf(), count = { houses: 0, measured: 0, steps: 0 };
  const entry = (e, d, wall) => { const r = Math.round(d.rise * 10) / 10; return { h: Math.round(d.eaves * 10) / 10, k: d.use === 4 ? 2 : d.use >= 5 ? 1 : 0, f: d.front, c: d.look?.c ?? wall ?? d.wall, ...(d.look?.fr !== undefined && { fr: d.look.fr }), ...(d.look?.gc && { gc: d.look.gc }), ...(d.look?.b && { b: d.look.b }), y: d.y, ...(r && { r, rc: d.look?.rc ?? ROOFS[d.use >= 5 && d.use !== 7 ? 1 : 0][Math.floor(luck(e.id, 9) * ROOFS[d.use >= 5 && d.use !== 7 ? 1 : 0].length)] }), ...(r && Math.floor(d.y / 10) === 2 && { rs: d.form === 4 ? 2 : 1 }), ...((d.use !== 3 && d.use !== 5) || (d.front > 15 && d.front < 19) ? { g: 1 } : {}), ...(d.doors && { d: 1 }) }; };
  /** What the laser saw of the house: `null` if nothing, else the houses to draw, each with its `ring`. More than one if it stands in steps; its yards then lie between them. */
  return { count,
    /** The parts of a house that has a front and a colour of its own (`own`: what others found out about it), if it stands in steps: each with its own height and roof. */
    steps: (e, area, ring, guess, own) => {
      if (made(ring)) return undefined; const m = seenOf(measured, ring[0].map((v) => Math.round(v * 10) / 10), area), l = m && m[0] >= 12 ? inSteps(steps, e.id, e.tags, area, ring, guess, m) : undefined; if (!l) return undefined;
      count.steps++; const { h, r, rs, b, t, s, y, ...rest } = own, css = e.tags['building:colour']; // the height, the roof and what stands on it were for the house as a whole
      return l.map((d) => { const { c, f, g, k, d: doors, ...n } = entry(e, d); return { ring: d.ring, f, ...rest, ...(!/^#[0-9a-f]{6}$/i.test(css ?? '') && { c }), b: undefined, t: undefined, s: onWalls(s, d.ring), rs: undefined, ...n, r: n.r, rc: n.r && (own.rc ?? n.rc), y: Math.floor(n.y / 10) * 10 + (y === undefined ? n.y : y) % 10 }; });
    },
    of: (e, area, ring, guess, wall) => {
    if (made(ring)) return undefined; const seen = seenOf(measured, ring[0].map((v) => Math.round(v * 10) / 10), area); if (seen?.[0] < 12 && (area < 60 || (area > 180 && SUNK.test(e.tags.building)))) return null; const m = seen?.[0] < 12 ? undefined : seen, l = !m ? undefined : inSteps(steps, e.id, e.tags, area, ring, guess, m); count.houses++; if (m) count.measured++; if (l) count.steps++;
    return (l ?? [{ ...dress(e.id, e.tags, area, ring, guess, m), ring }]).map((d) => ({ ring: d.ring, ...entry(e, d, wall) }));
  } };
}

/**
 * Writes what world.mjs left over into the field `plain` of its chunks (see ChunkData in src/map.ts): houses with their measured heights
 * (data/raw/city/houses.json, else as the map says or guessed), and streets, which lie over the tunnels among `edges`.
 */
export function fill(chunks, size, made = () => false, edges = []) {
  const measured = read(`${RAW}/houses.json`, {}), steps = partsOf(), gone = unlaid(), count = { open: 0, houses: 0, measured: 0, steps: 0, streets: 0, metres: 0 };
  // The land as it is now, with the ground under the bridges dug out.
  const land = (x, z) => {
    const i = Math.floor(x / size), j = Math.floor(z / size), t = chunks.get(`${i}_${j}`)?.terrain; if (!t) return NaN;
    const w = t.n + 1, u = ((x - i * size) / size) * t.n, v = ((z - j * size) / size) * t.n, a = Math.min(t.n - 1, Math.floor(u)), b = Math.min(t.n - 1, Math.floor(v)), f = u - a, g = v - b, at = (p, q) => t.h[(b + q) * w + a + p];
    return ((at(0, 0) * (1 - f) + at(1, 0) * f) * (1 - g) + (at(0, 1) * (1 - f) + at(1, 1) * f) * g) / 100;
  }, ways = new Map();
  // The heights of the streets, and what they are along: those of all squares at once, as they are seen together (bankless.mjs).
  for (const c of chunks.values()) for (const q of c.far?.roads ?? []) if (q.lift && !gone.has(q.e.id)) { const p = fewer(q.p, q.t === 'r' ? 0.15 : 0.35).flat(), h = q.lift(p); if (h) ways.set(q, { p, h }); }
  const down = bankless([...ways.values()], [...chunks.values()].flatMap((c) => (c.roads ?? []).filter((r) => r.h).map((r) => r.p)), land, lids(edges));
  for (const [key, c] of chunks) {
    const far = c.far; delete c.far; if (!far) continue;
    const [x0, z0] = key.split('_').map((v) => v * size), css = [], h = [], o = [], r = [], k = [], colour = (v) => { let i = css.indexOf(v); if (i < 0) i = css.push(v) - 1; return i; };
    const over = [...far.houses.filter((q) => !q.holes.length).map((q) => [q, q.outer, q.size]), ...c.buildings.map((b) => [b, b.p.reduce((l, v, i) => (i % 2 ? (l.at(-1).push(v), l) : [...l, [v]]), []), Infinity])]; // some houses are on the map twice, one in the other
    for (const house of far.houses) {
      const { e, outer, holes, size: area, h: guess } = house, [mx, mz] = outer.slice(1).reduce((a, q) => [a[0] + q[0] / (outer.length - 1), a[1] + q[1] / (outer.length - 1)], [0, 0]);
      if (over.some(([q, p, a]) => q !== house && a > area && Math.abs(p[0][0] - mx) < 150 && Math.abs(p[0][1] - mz) < 150 && outer.every(([x, z]) => inside([mx + (x - mx) * 0.9, mz + (z - mz) * 0.9], p)))) continue;
      // A row of garages may begin at the very corner of one along the line: then its outline begins at the next, as a house is known by its first corner.
      const same = c.buildings.some(({ p }) => Math.abs(p[0] - outer[0][0]) < 0.11 && Math.abs(p[1] - outer[0][1]) < 0.11), bare = same ? [...outer.slice(1, -1), outer[0]] : outer.slice(0, -1);
      const seen = seenOf(measured, bare[0], area) ?? seenOf(measured, outer[0], area); if (seen?.[0] < 12 && (area < 60 || (area > 180 && SUNK.test(e.tags.building)))) continue; // nothing stands there any more, or it is a lid in the ground
      const m = seen?.[0] < 12 ? undefined : seen, { front, wall, eaves, rise, form, doors, y: kind } = dress(e.id, e.tags, area, outer.slice(0, -1), guess, m), y = kind + (doors ? 100 : 0); // a larger one is younger than the laser's picture
      const here = ([x, z]) => Math.floor(Math.round(x * 10) / 10 / size) * size === x0 && Math.floor(Math.round(z * 10) / 10 / size) * size === z0, l = m && !made(bare) ? inSteps(steps, e.id, e.tags, area, bare, guess, m)?.map((d) => ({ ...d, ring: from(d.ring, here) })) : undefined;
      if (l?.every((d) => d.ring)) { for (const d of l) h.push([d.front, colour(d.wall), Math.round(d.eaves * 10), Math.round(d.rise * 10) * (d.form === 4 ? -1 : 1), d.y, ...packed(ringOf(d.ring, 0.12), x0, z0)]); count.houses++; count.measured++; count.steps++; continue; }
      if (holes.length) for (const q of holes) o.push([h.length, ...packed(ringOf(q.slice(0, -1), 0.2), x0, z0)]);
      h.push([front, colour(wall), Math.round(eaves * 10), Math.round(rise * 10) * (form === 4 ? -1 : 1), y, ...packed(ringOf(bare, 0.12), x0, z0)]); count.houses++; if (m) count.measured++;
    }
    const b = [];
    for (const road of far.roads) {
      const { e, t, w, p, o: one, k: narrow, n: bare } = road, s = e.tags, own = ways.get(road); if (gone.has(e.id)) continue;
      if (/^(parking_aisle|driveway|drive-through)$/.test(s.service ?? '') && p.length < 3 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 12) continue;
      const line = fewer(p, t === 'r' ? 0.15 : 0.35), y = own && down(own.h, own.p), way = packed(line, x0, z0);
      // Its heights: which street, and then the steps along it and up, from 0 and 0 (ChunkData in src/map.ts).
      if (y) b.push([r.length, ...y.map((v, i) => v - (i > 1 ? y[i - 2] : 0))]);
      r.push([t === 'x' ? 16 : t === 'r' ? (bare ? 2 : 0) + (one ? 4 : 0) + (narrow ? 8 : 0) : 1, Math.round(w * 10), ...way]); count.streets++; for (let i = 1; i < p.length; i++) count.metres += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    }
    for (const { outer, h: guess } of far.open ?? []) { const m = seenOf(measured, outer[0], ringArea(outer)), high = m && m[0] > 20 && m[0] < 150 ? m[0] : Math.round(guess * 10); k.push([high, ...packed(ringOf(outer.slice(0, -1), 0.12), x0, z0)]); count.open++; }
    if (h.length || r.length || k.length) c.plain = { c: css, h, ...(o.length && { o }), r, ...(b.length && { b }), ...(k.length && { k }) };
  }
  paved(chunks, size);
  return count;
}

// ---------- the ground between the halls ----------
const LAND = '^(industrial|commercial|retail|railway|depot)$', PARKED = '^(underground|multi-storey|rooftop|garage_boxes|carports|garage|sheds)$'; // those are houses, or under the ground
/** What a mapped area is on the ground: 0 asphalt, 1 the stones of a railway, 2 a railway track; nothing if it is none of these. */
export const groundOf = (t) => (t.railway === 'rail' ? (/^(yes|building_passage|covered)$/.test(t.tunnel ?? '') || (t.bridge && t.bridge !== 'no') || parseInt(t.layer ?? '0', 10) < 0 ? undefined : 2)
  : t.landuse === 'railway' ? 1 : new RegExp(LAND).test(t.landuse ?? '') || (t.amenity === 'parking' && !new RegExp(PARKED).test(t.parking ?? '') && !/^(grass|gravel|fine_gravel|ground|dirt|unpaved)$/.test(t.surface ?? '')) ? 0 : undefined);
/** The part of an outline inside a chunk, and the parts of a line. */
const cutRing = (p, [x0, z0, x1, z1]) => { for (const [k, v, s] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) { const out = []; p.forEach((b, i) => { const a = p.at(i - 1), ia = (a[k] - v) * s >= 0, ib = (b[k] - v) * s >= 0; if (ia !== ib) { const t = (v - a[k]) / (b[k] - a[k]); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } if (ib) out.push(b); }); p = out; } return p; };
const cutLine = (p, [x0, z0, x1, z1]) => { const out = []; let run; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; if (Math.max(a[0], b[0]) < x0 || Math.min(a[0], b[0]) > x1 || Math.max(a[1], b[1]) < z0 || Math.min(a[1], b[1]) > z1) { run = undefined; continue; } if (!run) out.push(run = [a]); run.push(b); } return out; };
/** Asphalt, stones and railway tracks into `plain.y` of the chunks of those rows that ask for it, the largest first. */
export function paved(chunks, size, list = read(`${RAW}/yards.json`, [])) {
  if (!list.length) return 0; const geo = geometry(new Map(list.map((e) => [`${e.type}/${e.id}`, e]))), here = cityChunks(CITY.filter((r) => r.yards)), all = []; let n = 0;
  for (const e of list) {
    const kind = e.tags && groundOf(e.tags); if (kind === undefined) continue;
    if (kind === 2) { const p = fewer(geo.line(e), 0.25); if (p.length > 1 && !p.some(([x, z]) => KEPT.some(([a, b, by]) => Math.hypot(x - a, z - b) < by))) all.push({ kind, p, size: 0 }); }
    else for (const { outer } of geo.polygons(e)) { const p = outer.slice(0, -1), size = areaOf(outer); if (size > 60) all.push({ kind, p, size }); }
  }
  all.sort((a, b) => b.size - a.size); // big ones first, so that a car park in a railway's land shows
  for (const { kind, p } of all) {
    const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    for (let i = Math.floor(Math.min(...xs) / size); i * size <= Math.max(...xs); i++) for (let j = Math.floor(Math.min(...zs) / size); j * size <= Math.max(...zs); j++) {
      const c = chunks.get(`${i}_${j}`), x0 = i * size, z0 = j * size, box = [x0 - 15, z0 - 15, x0 + size + 15, z0 + size + 15]; if (!c || !here.has(`${i}_${j}`)) continue;
      const parts = kind === 2 ? cutLine(p, box) : [cutRing(p, box)].filter((q) => q.length > 2 && areaOf([...q, q[0]]) > 30).map((q) => ringOf(q, 0.6));
      for (const q of parts) { c.plain ??= { c: [], h: [], r: [] }; (c.plain.y ??= []).push([kind, ...packed(q, x0, z0)]); n++; }
    }
  }
  return n;
}
async function fetchYards() {
  const xs = CITY.flatMap((r) => r.p.map((q) => q[0])), zs = CITY.flatMap((r) => r.p.map((q) => q[1])), [a, b] = [unproject(Math.min(...xs), Math.max(...zs)), unproject(Math.max(...xs), Math.min(...zs))], box = [a[0], a[1], b[0], b[1]].map((v) => v.toFixed(4)).join(',');
  const query = `[out:json][timeout:90][bbox:${box}];(way[landuse~"${LAND}"];relation[landuse~"${LAND}"];way[amenity=parking];relation[amenity=parking];way[railway=rail];);out body;>;out skel qt;`;
  for (let n = 0; n < 4; n++) try {
    const r = await fetch(OVERPASS[(n + 1) % 2], { method: 'POST', headers: UA, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(100_000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const json = await r.json(); if (json.remark) throw new Error(json.remark); save(`${RAW}/yards.json`, json.elements); console.log(`${json.elements.length} elements for yards and railways`); return;
  } catch (e) { console.log('yards', e.message); await wait(5000 * (n + 1)); }
  console.log('no yards: run again'); process.exitCode = 1;
}

/** The houses in a chunk's `plain`, as rings in map metres (the decoder of the game is src/world/plain.ts). */
const rings = (c, x0, z0) => [...c.plain.h.map((h) => h.slice(5)), ...(c.plain.k ?? []).map((k) => k.slice(1))].map((h) => { let x = x0, z = z0; const p = []; for (let i = 0; i < h.length; i += 2) p.push([(x += h[i] / 10), (z += h[i + 1] / 10)]); return p; });
/** The outline of a house beside the lines. */
const ringed = (b) => b.p.reduce((l, v, i) => (i % 2 ? (l.at(-1).push(v), l) : [...l, [v]]), []);
/** All houses in a chunk of the map as rings: those of `plain` and those beside the lines. */
export const plainRings = (c, x0, z0) => [...(c.plain ? rings(c, x0, z0) : []), ...c.buildings.map(ringed)];
/** The yards of those houses, by where they stand in that list. */
export const plainYards = (c, x0, z0) => {
  const out = new Map(), put = (i, r) => out.set(i, [...(out.get(i) ?? []), r]), n = c.plain ? c.plain.h.length + (c.plain.k?.length ?? 0) : 0;
  for (const [i, ...h] of c.plain?.o ?? []) { let x = x0, z = z0; const p = []; for (let k = 0; k < h.length; k += 2) p.push([(x += h[k] / 10), (z += h[k + 1] / 10)]); put(i, p); }
  c.buildings.forEach((b, i) => { for (const o of b.o ?? []) put(n + i, ringed({ p: o })); }); return out;
};
const quant = (l, f) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
/**
 * Eaves and rise in decimetres, and the form of the roof (0 flat, 1 hips, 2 gables, 3 bent, 4 gables with the ridge across the house), from the surface
 * and the bare ground: how high it is just within the walls, less the slope there; and which way the roof falls.
 */
export function measure(p, dom, dtm) {
  const all = [], rim = [], next = [], falls = [], xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
  for (let x = Math.floor(Math.min(...xs)) + 0.5; x < Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)) + 0.5; z < Math.max(...zs); z++) if (inside([x, z], p)) {
    const v = dom(x, z); if (v === undefined || !Number.isFinite(v) || v < -20) continue; let d = Infinity; p.forEach((a, i) => { d = Math.min(d, off([x, z], a, p[(i + 1) % p.length])); });
    all.push(v); if (d > 0.6 && d < 1.6) rim.push(v); else if (d >= 1.6 && d < 2.6) next.push(v);
    if (d > 1.4) { const a = dom(x + 1, z), b = dom(x - 1, z), c = dom(x, z + 1), e = dom(x, z - 1), gx = (a - b) / 2, gz = (c - e) / 2, g = Math.hypot(gx, gz); if (g < 3) falls.push([gx, gz, g]); }
  }
  const foot = p.map(([x, z]) => dtm(x, z)).filter((v) => Number.isFinite(v) && v > -20); if (all.length < 6 || !foot.length) return undefined;
  const g = foot.reduce((a, v) => a + v, 0) / foot.length, e0 = quant(rim.length ? rim : all, 0.5), slope = next.length ? Math.max(0, Math.min(1.6, quant(next, 0.5) - e0)) : 0, eaves = e0 - slope * 1.1 - g, rise = quant(all, 0.96) - g - eaves;
  let most = 0, ux = 1, uz = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > most) { most = l; ux = (b[0] - a[0]) / l; uz = (b[1] - a[1]) / l; } });
  const n = falls.length || 1, sloping = falls.filter((q) => q[2] >= 0.16 && q[2] < 2.4), to = sloping.map(([x, z, k]) => Math.abs((x * ux + z * uz) / k)), along = to.filter((v) => v > 0.86).length / n, across = to.filter((v) => v < 0.5).length / n, steep = sloping.length ? quant(sloping.map((q) => q[2]), 0.5) : 0;
  const form = rise < 0.9 || rise > 12 || sloping.length / n < 0.4 ? 0 : steep > 1.35 && rise > 2.5 ? 3 : across > along * 2.5 ? 2 : along > across * 2.5 ? 4 : 1;
  return [Math.round((form ? eaves : quant(all, 0.5) - g) * 10), form ? Math.round(rise * 10) : 0, form];
}
async function measureAll([map, keep, ...had]) {
  mkdirSync(keep, { recursive: true }); const known = read(`${RAW}/houses.json`, {}), at = new Map(), todo = new Map(), pics = new Map(), H = SQUARE;
  const every = readdirSync(`${map}/chunks`).flatMap((f) => { const c = readSquare(`${map}/chunks/${f}`), [i, j] = f.replace('.json', '').split('_').map((v) => v * SIZE); return [...(c.plain ? rings(c, i, j) : []), ...c.buildings.map(ringed)]; });
  for (const p of every) { const s = spotOf(p[0]); at.set(s, (at.get(s) ?? 0) + 1); } const twin = (p) => at.get(spotOf(p[0])) > 1, there = (p) => (known[`#${spotOf(p[0])}`] ?? []).some((q) => Math.abs(q[0] - ringArea(p)) < 1);
  for (const p of every) { if (twin(p) ? !there(p) : !(spotOf(p[0]) in known)) for (const [x, z] of p) { const k = `${Math.floor(x / H)}_${Math.floor(z / H)}`; if (!todo.has(k)) todo.set(k, new Set()); todo.get(k).add(p); } }
  const list = [...todo.keys()].sort(), left = new Map(); for (const s of todo.values()) for (const p of s) left.set(p, (left.get(p) ?? 0) + 1); console.log(`${left.size} houses in ${list.length} squares`); let n = 0, bytes = 0;
  const pic = async (kind, k) => { const [i, j] = k.split('_').map(Number), old = had.find((d) => existsSync(`${d}/${k}-${kind}.tif`)); if (!old && !existsSync(`${keep}/${k}-${kind}.tif`)) { bytes += (kind === 'dom' ? N * N : COARSE * COARSE) * 4; await wait(100); } return picture(kind, i, j, old ?? keep); };
  const cell = (kind) => (x, z) => { const i = Math.floor(x / H), j = Math.floor(z / H), g = pics.get(`${i}_${j}`)?.[kind]; if (!g) return undefined; return kind === 'dom' ? g[Math.min(N - 1, Math.floor(z - j * H + EDGE)) * N + Math.min(N - 1, Math.floor(x - i * H + EDGE))] : g[Math.min(COARSE - 1, Math.floor(((z - j * H) / H) * COARSE)) * COARSE + Math.min(COARSE - 1, Math.floor(((x - i * H) / H) * COARSE))]; };
  const dom = cell('dom'), dtm = cell('dtm'), queue = [...list];
  await Promise.all([0, 1].map(async () => { while (queue.length) {
    const k = queue.shift(); try { pics.set(k, { dom: await pic('dom', k), dtm: await pic('dtm', k) }); } catch (e) { console.log(k, e.message); continue; }
    for (const p of todo.get(k)) { left.set(p, left.get(p) - 1); if (!left.get(p)) { const m = measure(p, dom, dtm); if (m && twin(p)) (known[`#${spotOf(p[0])}`] ??= []).push([Math.round(ringArea(p)), ...m]); else if (m) known[spotOf(p[0])] = m; } }
    if (++n % 25 === 0) { save(`${RAW}/houses.json`, known); console.log(`${n} of ${list.length} squares, ${Object.keys(known).length} houses, ${(bytes / 1e6).toFixed(0)} MB fetched`); }
  } }));
  save(`${RAW}/houses.json`, known); console.log(`${Object.keys(known).length} houses measured, ${(bytes / 1e6).toFixed(0)} MB fetched`);
}
async function fetchAll(name) { // all rows, or the one of that name
  mkdirSync(`${RAW}/tiles`, { recursive: true });
  const want = readFileSync('tools/fetch.mjs', 'utf8').match(/const WANT = \[([\s\S]*?)\];/)[1].match(/'[^\n]*?\]'(?=,)/g).map((s) => s.slice(1, -1)); // the same things as along the lines
  const chunks = [...cityChunks(name ? CITY.filter((r) => r.name === name) : CITY)].map((k) => k.split('_').map(Number)), have = new Set([...readdirSync('data/raw/tiles'), ...readdirSync(`${RAW}/tiles`)].map((f) => f.replace('.json', ''))), keys = new Set();
  for (const [i, j] of chunks) for (let a = 0; a <= 5; a++) for (let b = 0; b <= 5; b++) keys.add(tileOf((i + a / 5) * SIZE, (j + b / 5) * SIZE));
  const wide = CITY.find((r) => r.name === name)?.wide, boxed = (k) => k.split('_').map((v) => Math.floor(v / WIDE) * WIDE).join('_'), whole = [...keys].filter((k) => !have.has(k) && !have.has(`${boxed(k)}x${WIDE}`));
  const missing = wide ? [...new Set(whole.map(boxed))].map((k) => `${k}x${WIDE}`) : whole; console.log(`${missing.length} tiles to fetch of ${keys.size}: ${missing.join(' ')}`);
  let without = 0;
  for (const key of missing) {
    const n = wide ? WIDE : 1, [j, i] = key.split('_').map((v) => parseInt(v, 10)), box = [j * TILE.lat, i * TILE.lon, (j + n) * TILE.lat, (i + n) * TILE.lon].map((v) => v.toFixed(4)).join(',');
    const query = `[out:json][timeout:${wide ? 90 : 30}][bbox:${box}];(${want.map((w) => `${w};`).join('')});out body;>;out skel qt;`;
    for (let n = 0; ; n++) {
      if (n === 6) { without++; break; }
      try {
        const r = await fetch(OVERPASS[n % 2], { method: 'POST', headers: UA, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(wide ? 120_000 : 40_000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const json = await r.json(); if (json.remark) throw new Error(json.remark); save(`${RAW}/tiles/${key}.json`, json.elements); console.log(key, json.elements.length); break;
      } catch (e) { console.log(key, e.message); await wait(4000 * (n + 1)); }
    }
    await wait(1500);
  }
  const H = read('data/raw/heights.json'), more = read(`${RAW}/heights.json`, {}), spots = new Set();
  for (const [i, j] of chunks) for (let a = -1; a <= 11; a++) for (let b = -1; b <= 11; b++) { const x = i * SIZE + a * STEP, z = j * SIZE + b * STEP, u = (x - H.x0) / STEP, v = (z - H.z0) / STEP; if ((u < 0 || v < 0 || u >= H.nx || v >= H.nz || H.grid[v * H.nx + u] == null) && more[`${x},${z}`] === undefined) spots.add(`${x},${z}`); }
  const list = [...spots]; let done = 0, failed = 0; console.log(`${list.length} heights in ${Math.ceil(list.length / 50)} requests`);
  await Promise.all([0, 1].map(async () => {
    while (list.length) {
      const part = list.splice(0, 50), q = part.map((k) => unproject(...k.split(',').map(Number)).reverse().map((v) => +v.toFixed(6)));
      for (let n = 0; ; n++) {
        if (n === 4) { failed++; break; }
        try {
          const r = await fetch(`https://ws.geonorge.no/hoydedata/v1/punkt?koordsys=4258&punkter=${encodeURIComponent(JSON.stringify(q))}`, { headers: UA, signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const { punkter } = await r.json(); if (punkter?.length !== part.length) throw new Error('not the places asked for');
          punkter.forEach((p, k) => { more[part[k]] = p.z; }); if (++done % 20 === 0) save(`${RAW}/heights.json`, more); break;
        } catch (e) { console.log('heights', e.message); await wait(2500 * (n + 1)); }
      }
      await wait(150);
    }
  }));
  save(`${RAW}/heights.json`, more); console.log(`${Object.keys(more).length} heights kept, ${Object.values(more).filter((v) => v == null).length} of them unknown (sea)`);
  if (without || failed) { console.log(`${without} tiles and ${failed} requests for heights failed: run again`); process.exitCode = 1; }
}
if (process.argv[1]?.endsWith('city.mjs')) { if (process.argv[2] === 'fetch') await fetchAll(process.argv[3]); else if (process.argv[2] === 'yards') await fetchYards(); else if (process.argv[2] === 'measure') await measureAll(process.argv.slice(3)); }
