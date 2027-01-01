/** Builds chunks away from the main thread: geometry as arrays, ground textures as bitmaps. */
import { taken as terminal } from './areas/busterminal/plan';
import * as THREE from 'three';
import type { ChunkData, NetworkData } from '../map';
import { lean } from '../phone';
import { clear as storo } from './areas/storo/land';
import { clearStreet, height as fortress } from './areas/akershus/ground';
import { Network } from '../sim/network';
import { stands } from '../ride/stands';
import type { Weather } from '../sim/tram';
import { dress } from './areas/lokka/dress';
import { open, owned } from './areas/own';
import { packed } from './outlines';
import { brooks } from './brooks';
import { buildings } from './buildings';
import { hedges } from './gardens';
import { Notes } from './knock/things';
import { strips, tufts, verge, type Row } from './verge';
import { fences, tramside } from './lineside';
import { canopyOf } from './greenery';
import { Painter, drawnFor, finerFor, patch, rough, split, waits } from './ground';
import { Index2d, inside, Near } from './index2d';
import { canopies } from './canopies';
import { allRoads, plainOf, streetsOf } from './plain';
import { hung, pylons } from './pylons';
import { gates } from './crossings';
import { decked, openForTracks } from './decks';
import { placeLineSignals } from './linesignals';
import { COARSE, Mesher, PLAIN, SHARP, TILE, type ChunkResult, type Part, type Result } from './mesh';
import { water } from './lakes';
import { fronts, mouthsOf, onRails, portal, type Front, type Mouth } from './mouths';
import { townMouths } from './structures/town/mouths';
import { onto, shadow } from './mound';
import { roofOf, topOf } from './roofs';
import { placePointSignals } from './pointsignals';
import { built, charting, digging, land } from './land';
import { Scenery } from './scenery';
import { HALL, nooks, TUNNEL, type Dug } from '../shade/nooks';
import { PLANS } from './areas/undergrounds/plans';
import { plots, sidewalks, type Laid, type Town } from './sidewalks';
import { footing, mesh, STRIDE, Walks, type Footing, type Strip } from './sidewalks/walks';
import { kerbs } from './street/brink';
import { footways } from './street/ledge';
import { reserved, verges } from './street/eufemia';
import { lay } from './street/lay';
import { carriedBeds, marks } from './street/marks';
import { crosses, driven } from './street/roads';
import { bedAt, pave } from './street/bed';
import { fencedBy, terraces } from './street/terrace';
import { Terrain, type Cell } from './terrain';
import { NYBRUA, Tracks, platformPoints } from './tracks';
import { known, layout, Tracks as Rails } from './stops/layout';
import platformRooms from 'virtual:platform-rooms';
import { shopLight, streetLamps } from './streetlamps';
import { planting } from './planting';
import { trees } from './trees';
import { Brush } from './west/brush';
import { BANKS, standing, type Standing } from './west/models';
import { EKEBERGLINE } from './ekebergline/models';
import { beneath } from './areas/saeter/plan';

export type Request =
  | { type: 'init'; net: NetworkData; base: string; /** How often a file that did not come is asked for once more (src/phone.ts). */ tries?: number }
  | { type: 'chunk' | 'paint' | 'tile'; id: number; key: string; weather: Weather; /** Pixels across a chunk's ground, less than COARSE far off, or across a tile. */ res?: number; /** Without what is only seen from close by (`detail`). */ far?: boolean }
  /** What a chunk made as `far` was left without. */
  | { type: 'detail'; id: number; key: string }
  | { type: 'walks'; id: number; key: string }
  | { type: 'forget'; x: number; z: number; beyond: number };

let terrain: Terrain, scenery: Scenery, tracks: Tracks, /** Outlines of buildings with their own models. */ halls: number[][] = [], /** The same by square: they are asked for many thousand times in each chunk. */ hall = new Near([], 0, 0, 0), shelters: { x: number; z: number; /** Its own middle, and how far from there a corner of the map's hut may be. */ at: [number, number]; reach: number }[] = [];
/** Where trams stop, as city bikes are near by. */
let halts: { x: number; z: number; site: NetworkData['stops'][number] }[] = [];
/** Outlines of the depots' halls, which one drives into, and of banks between walls: no crown reaches through those. */
let indoors: number[][] = [];
let fixed: Pick<Town, 'lines' | 'halls' | 'platforms' | 'depots' | 'rails'>;
let mouths: Mouth[] = [];
/** Everything underground (undergroundOf). */
let dug: Dug[] = [];
/** Houses along line 13 in the west that are made here and not by an area. */
let west: Standing[] = [];
const painters = new Map<string, Painter>(), laid = new Map<string, Laid>(), indices = new Map<string, Index2d>(), banks = new Map<string, Row[]>(), stones = new Map<string, Set<string>>(), earths = new Map<string, Earth>();
/** So many painters are kept on a phone. */
const PAINTERS = 6;
/** What was missing round a chunk when the last three of those were made for it, where something was. */
const gaps = new Map<string, string>();
const post = self as unknown as { postMessage(m: Result, transfer: Transferable[]): void };

/** The last heights asked for, by a number made of their place, as a third of all are asked for more than once; for as long as the same chunks are there. */
const KEPT = 1 << 15, keptX = new Float64Array(KEPT).fill(NaN), keptZ = new Float64Array(KEPT), keptY = new Float64Array(KEPT); let keptFor = -1;
const height = (x: number, z: number): number => {
  if (terrain.changes !== keptFor) { keptX.fill(NaN); keptFor = terrain.changes; }
  const k = ((x * 7919333) ^ (z * 104395301)) & (KEPT - 1); if (keptX[k] === x && keptZ[k] === z) return keptY[k];
  const y = land(x, z, terrain.height(x, z) ?? 0); keptX[k] = x; keptZ[k] = z; return keptY[k] = y;
};
/** The town away from the lines in a cell. */
const farOf = (c: Cell) => plainOf(c.data, c.i * terrain.size, c.j * terrain.size);
function indexOf(key: string): Index2d {
  let i = indices.get(key);
  if (!i) {
    const c = terrain.cells.get(key);
    i = new Index2d(c?.data, c && farOf(c));
    if (c) indices.set(key, i);
  }
  return i;
}
/** Looks in the right chunk for each point, as long as that chunk has been loaded. */
const local = (x: number, z: number) => indexOf(`${Math.floor(x / terrain.size)}_${Math.floor(z / terrain.size)}`);
const surroundings = {
  road: (x: number, z: number, margin?: number) => local(x, z).road(x, z, margin),
  building: (x: number, z: number, least = 0) => local(x, z).building(x, z, least) || hall.has(x, z),
  height,
  drawn: (x: number, z: number): number => drawn(x, z),
};

/** The map's own waiting huts: left out where src/world/stops.ts puts up a shelter close by, else painted like its red huts. */
const huts = (list: ChunkData['buildings']) => list.flatMap((b) => b.k === 2 && b.h <= 3.5 && shelters.some((s) => Math.hypot(s.at[0] - b.p[0], s.at[1] - b.p[1]) < s.reach) ? [] : b.k !== 2 || b.h > 3.5 || tracks.platform(b.p[0], b.p[1]) > 2.5 ? [b]
  : shelters.some((s) => Math.hypot(s.x - b.p[0], s.z - b.p[1]) < 14) ? [] : [{ ...b, c: '#8a5244' }]);

/** The houses of a chunk and of those it touches, all loaded by then: which walls they share decides their roofs. */
const housesBy = (c: Cell): ChunkData['buildings'] => [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => { const o = terrain.cells.get(`${c.i + i}_${c.j + j}`); return o ? [...(o.data?.buildings ?? []), ...farOf(o).buildings] : []; }));

const drawn = height;
/** The sidewalks of a chunk whose neighbours have been loaded. */
function walksOf(cell: Cell): Laid {
  let l = laid.get(cell.key);
  if (!l) laid.set(cell.key, l = sidewalks(cell.key, { ...fixed, size: terrain.size, cells: terrain.cells, tracks, density: scenery.mass50(cell), height: drawn }));
  else return l;
  // None round the end of a street that lies under a lid, or on the land over it.
  const { covers } = earthOf(cell); if (covers.length) { const off = (x: number, z: number): boolean => covers.some((c) => inside(x, z, c)), spare = (s: Strip): Strip[] => bared(s, off); l.strips = l.strips.flatMap(spare); l.over = l.over.flatMap(spare); }
  return l;
}
/** A strip of sidewalk without what lies in some places. */
function bared(s: Strip, off: (x: number, z: number) => boolean): Strip[] {
  const out: Strip[] = [], n = s.p.length / STRIDE, gone = (k: number): boolean => { const [x, z, nx, nz, w] = s.p.slice(k * STRIDE, k * STRIDE + 5); return off(x, z) || off(x + (nx * w) / 2, z + (nz * w) / 2); }; let from = 0, some = false;
  for (let k = 0; k <= n; k++) { const end = k === n; if (!end && !gone(k)) continue; some ||= !end; if (k - from > 1) out.push({ p: s.p.slice(from * STRIDE, k * STRIDE), from: from ? true : s.from, to: end ? s.to : true }); from = k + 1; }
  return some ? out : [s];
}

/** The points of a chunk's tracks that lie in ballast, as x_z. */
function stonesOf(cell: Cell): Set<string> {
  let s = stones.get(cell.key);
  if (!s) stones.set(cell.key, s = new Set((tracks.touching.get(cell.key) ?? []).filter((r) => !tracks.net.edges[r.edge].metro).flatMap((r) => split(r, tracks, (x, z) => local(x, z).street(x, z))).flatMap(({ kind, p }) => (kind === 'ballast' ? p.flatMap((x, i) => (i % 2 ? [] : [`${x}_${p[i + 1]}`])) : []))));
  return s;
}
/** The high grass beside a chunk's open tracks, whose neighbours have been loaded. */
function vergeOf(cell: Cell): Row[] {
  let v = banks.get(cell.key);
  if (!v) {
    const beds = stonesOf(cell);
    banks.set(cell.key, v = verge(tracks, cell.key, cell.data, { stones: (x, z) => beds.has(`${x}_${z}`), height, street: (x, z) => local(x, z).road(x, z, 0.4), house: surroundings.building }));
  }
  return v;
}
/** Loads a chunk and those it touches. What was made for it while more of them were missing is made anew. */
async function around(key: string): Promise<Cell> {
  const cell = await terrain.around(key), had = gaps.get(key), lacks = terrain.lacks(key).join();
  if (had !== undefined && had !== lacks) for (const map of [painters, laid, banks, stones, earths]) map.delete(key);
  if (lacks) gaps.set(key, lacks); else gaps.delete(key);
  return cell;
}
/** A cell whose brooks lie as brooks.ts has them, for the painter. The map's own stay as they were read, as they are looked at anew when a neighbour has come. */
const lines = new WeakMap<ChunkData, ChunkData['streams']>();
function brooked(c: Cell): Cell {
  const { data } = c; if (!data?.streams?.length && !(data && lines.has(data))) return c;
  if (!lines.has(data)) lines.set(data, data.streams);
  data.streams = brooks({ areas: data.areas, streams: lines.get(data) }, height); return c;
}
/** A line without the pieces of it that touch a place where nothing may stand. */
function spared(p: number[], bare: (x: number, z: number) => boolean): number[][] {
  const out: number[][] = []; let run: number[] = [], cut = false;
  for (let i = 2; i < p.length; i += 2) {
    const n = Math.max(1, Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]))); let hit = false; for (let k = 0; k <= n && !hit; k++) hit = bare(p[i - 2] + ((p[i] - p[i - 2]) * k) / n, p[i - 1] + ((p[i + 1] - p[i - 1]) * k) / n);
    if (hit) { cut = true; if (run.length) out.push(run); run = []; } else { if (!run.length) run.push(p[i - 2], p[i - 1]); run.push(p[i], p[i + 1]); }
  }
  if (run.length) out.push(run); return cut ? out : [p];
}
/** A railway of the map that is only painted. */
const railway = (x: number, z: number): boolean => { const c = terrain.cells.get(`${Math.floor(x / terrain.size)}_${Math.floor(z / terrain.size)}`); return !!c && onRails(farOf(c).tracks, x, z); };
/** The ground as it is drawn right there, with the streets' own heights. */
const fine = (x: number, z: number): number => { const c = terrain.cells.get(`${Math.floor(x / terrain.size)}_${Math.floor(z / terrain.size)}`); return c ? drawnFor(terrain, c)(x, z) : drawn(x, z); };
/** A house as high as this may stand on the lid of a street's tunnel. */
const TALL = 9;
/** How a street's tunnel is fitted into the land round its mouth. */
const place = (town: (x: number, z: number) => boolean = () => false): Parameters<typeof portal>[2] => ({ height: fine, street: (x, z) => local(x, z).road(x, z, -1), edge: (x, z) => local(x, z).road(x, z, 0.3), ahead: (x, z, from) => local(x, z).ahead(x, z, from, 0.3), taken: (x, z) => tracks.distance(x, z) < 4 || built(x, z), rail: railway, house: (x, z) => surroundings.building(x, z) && !surroundings.building(x, z, TALL), stands: surroundings.building, town });
/** The fronts in and round a chunk, no further from it than the earth on one reaches. Those beside each other have one together, which needs the land of all. */
const EARTH = 50, near = (cell: Cell): Front[] => { const { size } = terrain, x0 = cell.i * size, z0 = cell.j * size; return fronts(mouths.filter((m) => m.x > x0 - EARTH - 20 && m.z > z0 - EARTH - 20 && m.x < x0 + size + EARTH + 20 && m.z < z0 + size + EARTH + 20 && terrain.cells.has(`${Math.floor(m.x / size)}_${Math.floor(m.z / size)}`)), fine).filter((m) => m.x > x0 - EARTH && m.z > z0 - EARTH && m.x < x0 + size + EARTH && m.z < z0 + size + EARTH); };
/** Whether the land is paved in a chunk, for that. */
const builtUp = (cell: Cell): ((x: number, z: number) => boolean) => { const busy = scenery.town(cell), parks = (cell.data?.areas ?? []).filter((a) => a.t !== 'p'); return (x, z) => busy(x, z) && !parks.some((a) => inside(x, z, a.p)); };
/** The earth over the tunnels of the tracks and of the streets in and round a chunk, which becomes a part of its ground (mound.ts). */
interface Earth { tubes?: Part; streets?: Part; /** Where streets end under that, and where no tree may stand (mouths.ts). */ covers: number[][]; bare: { ring: number[]; least: number }[]; /** How high that of the streets lies. */ top?: ReturnType<typeof topOf> }
function earthOf(cell: Cell): Earth {
  let e = earths.get(cell.key); const { size } = terrain, x0 = cell.i * size, z0 = cell.j * size;
  if (!e) {
    const own = new Mesher(x0, z0), turf = new Mesher(x0, z0), covers: number[][] = [], bare: Earth['bare'] = [];
    for (const m of near(cell)) portal(own, m, place(), turf, (ring, none) => { if (ring) covers.push(ring); if (none) bare.push(none); });
    earths.set(cell.key, e = { tubes: tracks.earth(cell.key, x0, z0, { ...surroundings, drawn: fine }), streets: turf.part(), covers, bare }); const roof = roofOf(e.streets, x0, z0); if (roof) e.top = topOf(roof);
  }
  return e;
}
/** Whether a place is on a thin lid or in front of an opening. */
const lidless = ({ bare }: Earth) => (x: number, z: number): boolean => bare.some((b) => inside(x, z, b.ring) && height(x, z) < b.least);
/** A square of a chunk's ground, with that earth. */
const grounded = (cell: Cell, x0: number, z0: number, span: number): Part => { const { tubes, streets } = earthOf(cell), ox = x0 - cell.i * terrain.size, oz = z0 - cell.j * terrain.size; return onto(onto(patch(terrain, cell, x0, z0, span), tubes, ox, oz, span), streets, ox, oz, span); };
async function painter(key: string): Promise<Painter> {
  const c = await around(key);
  let p = painters.get(key);
  if (lean) { // each holds all that is painted on its square: a phone keeps those used last
    if (p) { painters.delete(key); painters.set(key, p); }
    for (const k of painters.keys()) { if (painters.size < PAINTERS) break; if (k !== key) painters.delete(k); }
  }
  if (!p) { const earth = earthOf(c), at = [c.i * terrain.size, c.j * terrain.size] as const; painters.set(key, p = new Painter(brooked(c), tracks, scenery.density(c), (x, z) => local(x, z).street(x, z), height, walksOf(c), [1, 0.86, 0.7].flatMap((s) => strips(vergeOf(c), s)), surroundings.road, drawnFor(terrain, c), { tubes: shadow(earth.tubes, ...at), streets: earth.covers, ...(earth.bare.length && { bare: lidless(earth) }) })); }
  return p;
}

async function chunk(id: number, key: string, weather: Weather, res = COARSE, far = false): Promise<void> {
  const cell = await around(key), lacks = terrain.lacks(key), { size } = terrain, x0 = cell.i * size, z0 = cell.j * size, { data } = cell;
  const parts: ChunkResult['parts'] = [], add = (mat: ChunkResult['parts'][number]['mat'], part?: Part, things?: number[]) => { if (part) parts.push({ mat, part, ...(things?.length && { things: Float32Array.from(things) }) }); };
  const sea = new Mesher(x0, z0), blue = [255, 255, 255] as const;
  for (const ring of data?.sea ?? []) {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i < ring.length; i += 2) pts.push(new THREE.Vector2(ring[i], ring[i + 1]));
    if (pts.length > 3 && pts[0].equals(pts[pts.length - 1])) pts.pop();
    const first = sea.count;
    for (const p of pts) sea.vertex(p.x, 0.3, p.y, 0, 1, 0, blue);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) sea.idx.push(...t.map((k) => first + k));
  }
  if (!data && cell.h.some((h) => h < 0.3)) sea.quad([x0, 0.3, z0 + size], [x0 + size, 0.3, z0 + size], [x0 + size, 0.3, z0], [x0, 0.3, z0], blue);
  for (const [ax, az, bx, bz, y] of water(x0, z0, size)) sea.quad([ax, y, bz], [bx, y, bz], [bx, y, az], [ax, y, az], blue);
  add('sea', sea.part());
  const lines = pylons(data?.power, x0, z0); if (lines.towers) parts.push({ mat: 'prop', part: lines.towers, solid: 1 });
  const track = tracks.build(key, x0, z0, { ...surroundings, drawn: drawnFor(terrain, cell), stones: (x, z) => stonesOf(cell).has(`${x}_${z}`) });
  const portals = new Mesher(x0, z0), lawn = new Mesher(x0, z0), stony = builtUp(cell);
  for (const m of near(cell)) if (Math.floor(m.x / size) === cell.i && Math.floor(m.z / size) === cell.j) portal(portals, m, place(stony), lawn); // the lawn on it is the ground's
  kerbs(portals, (await painter(key)).edges, drawnFor(terrain, cell), x0, z0, size);
  const front = portals.part();
  if (front) parts.push({ mat: 'prop', part: front, solid: 1 });
  add('prop', canopies(farOf(cell).canopies, x0, z0, { height, street: (x, z) => local(x, z).road(x, z, 0.3), house: surroundings.building }));
  add('rail', track.rails); add('prop', track.props, track.things); add('gravel', track.gravel); add('sign', track.signs); add('light', track.lights);
  const extra = scenery.extras(cell, indexOf(key), height);
  const shops: Parameters<typeof shopLight>[0][number][] = [], town = scenery.town(cell);
  const models = new Mesher(x0, z0, true), besides: ChunkData['buildings'] = [];
  for (const w of west) if (Math.floor(w.x / size) === cell.i && Math.floor(w.z / size) === cell.j) w.model.make(new Brush(models, height), w.p, besides);
  add('facade', models.part());
  const tubes = tracks.tunnelled(key, height);
  for (const p of buildings([...huts((data?.buildings ?? []).filter((b) => !owned(b.p))), ...farOf(cell).buildings.filter((b) => !owned(b.p)), ...extra.buildings, ...besides], x0, z0, size, height, town, (w) => shops.push(w), housesBy(cell), tubes, (x, z, by) => local(x, z).road(x, z, by), (x, z) => tracks.distance(x, z))) add('facade', p);
  const close = new Near(halls, x0 - 40, z0 - 40, size + 80);
  const street = streetLamps(allRoads(data, x0, z0), { x: x0, z: z0, size }, {
    road: (x, z, by) => local(x, z).road(x, z, by), building: (x, z, least = 0) => local(x, z).building(x, z, least) || close.has(x, z) || beneath(x, z) || (!least && terminal(x, z)), height, rails: (x, z) => tracks.distance(x, z), platform: (x, z) => tracks.platform(x, z), town,
    water: (x, z) => !!data && (data.areas.some((a) => a.t === 'w' && inside(x, z, a.p) && !a.o.some((h) => inside(x, z, h))) || data.sea.some((p) => inside(x, z, p))),
  }), lamps = Float32Array.from([...street, ...shopLight(shops), ...track.lamps]);
  const own = walksOf(cell), { strips: paving } = own, feet = footing(paving, x0, z0, size), known = !!(data?.garden || data?.canopy), paved = new Walks();
  paved.open(size, () => {}); paved.add(key, own.over.length ? footing([...paving, ...own.over], x0, z0, size) : feet); // with what reaches in from beside
  const onStreet = (x: number, z: number): boolean => local(x, z).road(x, z, 0.4) || paved.rise(x, z) > 0;
  const sides = { height: drawn, street: onStreet, house: surroundings.building, stones: (x: number, z: number) => stonesOf(cell).has(`${x}_${z}`) };
  // Nothing grows or stands on a thin lid, nor in front of an opening.
  const earth = earthOf(cell), thin = lidless(earth);
  const sown = [...(data?.hedges ?? []).flatMap((h) => (earth.bare.length ? spared(h.p, thin).map((p) => (p === h.p ? h : { ...h, p })) : [h])), ...verges(x0, z0, size), ...fences(tracks, key, data, sides), ...tramside(tracks, key, data, sides)]; // and those along the tracks in Dronning Eufemias gate
  const rails = planting(tracks, tubes, height, indoors);
  const notes = new Notes();
  if (sown.length) add('facade', hedges(sown, x0, z0, size, { houses: housesBy(cell), height: drawn, street: onStreet, house: surroundings.building, rails, platform: (x, z) => tracks.platform(x, z) }, notes), notes.rows);
  // Walls of stone beside footways high over the street or the tracks next to them, with a low wall on top where the map has nothing there.
  const upper = bedAt(x0 + size / 2, z0 + size / 2)?.terraces((x, z) => terrain.drawn(x, z) ?? 0) ?? [];
  if (upper.length) { const held = new Mesher(x0, z0, true); terraces(held, upper, x0, z0, size, fencedBy(data?.hedges ?? [], (x, z) => !onStreet(x, z))); add('facade', held.part()); }
  const forests = trees([{ at: data?.trees ?? [], spruce: 0, mapped: 1 }, { at: extra.trees, spruce: 0.35 }, { at: extra.wood, spruce: 0.7 }], x0, z0, size, (x, z) => fortress(x, z) ?? Math.max(height(x, z), earth.top?.(x, z) ?? -Infinity), tracks, (x, z, mapped) => thin(x, z) || built(x, z) || decked(x, z, 0.6) || surroundings.building(x, z) || ((known || data?.plain) && !mapped && onStreet(x, z)) || reserved(x, z), data?.garden, canopyOf(data, x0, z0, size).trees, rails); // areas/eufemia.ts draws those
  forests.push(...tufts(vergeOf(cell), x0, z0, size, drawn, (x, z) => built(x, z) || decked(x, z, 0) || surroundings.building(x, z) || onStreet(x, z) || reserved(x, z) || tracks.platform(x, z) < 1, rails));
  if (!far) parts.push(...detail(cell));
  const all = allRoads(data, x0, z0), walks = footways(all), far0 = data?.roads.length ?? 0;
  const bedded = (r: ChunkData['roads'][number]): ChunkResult['streets'][number] => { const { w, p, o, l, h, far } = r, f = walks.get(r); return { w, p, o, l, h, ...(far && { far }), ...(f && { f }) }; };
  const result: ChunkResult = {
    kind: 'chunk', id, key, weather, n: cell.n, heights: cell.h.slice(), streets: all.slice(0, far0).filter(driven).map(bedded).concat((data?.low ?? []).map(({ w, p, o }) => ({ w, p, o, low: 1 as const }))), ground: far && waits(terrain, tracks, cell) ? rough(cell, size) : grounded(cell, x0, z0, size), parts, forests, walks: feet, roof: roofOf(earth.streets, x0, z0),
    quiet: all.slice(far0).filter(driven).map(bedded), mouths: (data?.roads ?? []).filter(crosses).map(({ w, p }) => ({ w, p })), ...(lacks.length && { lacks }),
    bikes: data && stands({ ...data, trees: [...data.trees, ...extra.trees, ...extra.wood] }, halts, { x: x0, z: z0, size }, {
      road: (x, z, by) => local(x, z).road(x, z, by), house: (x, z) => surroundings.building(x, z) || decked(x, z, 0) || storo(x, z) || extra.buildings.some((b) => inside(x, z, b.p)), height: drawn, rails: (x, z) => tracks.distance(x, z), platform: (x, z) => tracks.platform(x, z),
    }),
    texture: (await painter(key)).paint(x0, z0, size, data ? Math.min(res, COARSE) : PLAIN, weather),
    wires: hung(track.wires, lines.wires), points: track.points, signals: track.signals, lamps, homes: packed([...(data?.buildings ?? []), ...farOf(cell).buildings, ...extra.buildings, ...besides].filter((b) => !open(b.p))),
    nooks: data && nooks([...housesBy(cell).filter((b) => !open(b.p)), ...extra.buildings], shady(forests, x0, z0), x0, z0, size, dug.filter((d) => d.x + d.r > x0 && d.x - d.r < x0 + size && d.z + d.r > z0 && d.z - d.r < z0 + size)),
  };
  post.postMessage(result, transferables(result));
}

/** What nobody can see from far off, and world.ts does not show there: the raised sidewalks and what is painted on the streets. */
function detail(cell: Cell): ChunkResult['parts'] {
  const { key } = cell, { size } = terrain, x0 = cell.i * size, z0 = cell.j * size, own = walksOf(cell), out: ChunkResult['parts'] = [];
  const add = (mat: 'walk' | 'mark', part?: Part): void => { if (part) out.push({ mat, part }); };
  add('walk', mesh(own.strips, x0, z0, drawn));
  const beds = (tracks.touching.get(key) ?? []).filter((r) => !tracks.net.edges[r.edge].depot).flatMap((r) => split(r, tracks, (x, z) => local(x, z).street(x, z))).flatMap((b) => (b.kind === 'street' ? [b.p] : []));
  // Round Nybrua, which `marks` leaves alone, the street goes on, and what the rails lie in with it: over the bridge on the strip that tracks.ts draws under them, and not on the ground down there.
  const on = (x: number, z: number): boolean => x > NYBRUA[0] && z > NYBRUA[1] && x < NYBRUA[2] && z < NYBRUA[3], deck: { x: number; z: number; y: number }[] = [], over: number[][] = [], beside: number[][] = [];
  for (const r of tracks.touching.get(key) ?? []) {
    const e = tracks.net.edges[r.edge], p: number[] = []; if (e.tunnel) continue;
    for (let i = r.from; i <= r.to; i++) { const x = e.p[i * 2], z = e.p[i * 2 + 1]; if (on(x, z)) { p.push(x, z); if (e.bridge) deck.push({ x, z, y: e.y[i] }); } }
    if (p.length > 3) (e.bridge ? over : beside).push(p);
  }
  const bridged = [...carriedBeds(beside), ...carriedBeds(over, (x, z) => { let best = Infinity, y = 0; for (const d of deck) { const q = (d.x - x) ** 2 + (d.z - z) ** 2; if (q < best) { best = q; y = d.y; } } return y + 0.022; })];
  const fine = finerFor(terrain, cell); // where the car roads have the ground drawn finer (ROAD2)
  add('mark', lay([...marks(key, { size, cells: terrain.cells, lines: fixed.lines, height: drawn, tracks, laid: own, beds }), ...bridged], x0, z0, (x, z) => { const y = terrain.drawn(x, z); return y === undefined ? y : fine.drawn(x, z) ?? land(x, z, y); }, fine.split));
  return out;
}

/** Where trees keep light from the ground: under their crowns. */
const shady = (forests: ChunkResult['forests'], x0: number, z0: number): { x: number; z: number; r: number }[] => forests.flatMap((f) => f.near ? [] : Array.from({ length: f.matrix.length / 16 }, (_, i) => { const m = f.matrix.subarray(i * 16, i * 16 + 16); return { x: x0 + m[12], z: z0 + m[14], r: Math.max(2, Math.hypot(m[0], m[2]) * 3.4) }; }));

/** All tunnels, the halls round platforms in them, and the ways down to those. */
function undergroundOf(net: NetworkData): Dug[] {
  const out: Dug[] = [];
  for (const e of net.edges) if (e.tunnel) for (let i = 0; i < e.p.length; i += 2) out.push({ x: e.p[i], z: e.p[i + 1], r: 5, lamps: TUNNEL });
  for (const s of net.stops) { const e = net.edges[s.edge], n = e.y.length - 1; if (e.tunnel) for (let i = Math.max(0, Math.floor(((s.from - 5) / e.length) * n)); i <= Math.min(n, Math.ceil(((s.to + 5) / e.length) * n)); i++) out.push({ x: e.p[i * 2], z: e.p[i * 2 + 1], r: 12, lamps: HALL }); }
  for (const p of PLANS) for (const { path, wide } of p.strips) path.slice(1).forEach((b, i) => { const a = path[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k <= n; k++) out.push({ x: a[0] + ((b[0] - a[0]) * k) / n, z: a[1] + ((b[1] - a[1]) * k) / n, r: wide / 2 + 2.5, lamps: HALL }); });
  return out;
}

const under = (f: Footing): ArrayBuffer[] => [f.quads, f.from, f.list].map((a) => a.buffer as ArrayBuffer);
const buffers = (p: Part): Transferable[] => [p.pos, p.nor, p.col, p.uv, p.mark, p.idx].flatMap((a) => (a ? [a.buffer as ArrayBuffer] : []));
function transferables(r: ChunkResult): Transferable[] {
  const out: Transferable[] = [r.heights.buffer as ArrayBuffer];
  const part = (p?: Part) => { if (p) out.push(...buffers(p)); };
  part(r.ground); part(r.wires); part(r.points?.open);
  if (r.nooks) out.push(...[r.nooks.hidden, r.nooks.high, r.nooks.under].flatMap((a) => (a ? [a.buffer as ArrayBuffer] : [])));
  if (r.points) out.push(r.points.closed.buffer as ArrayBuffer);
  for (const p of r.parts) { part(p.part); if (p.things) out.push(p.things.buffer as ArrayBuffer); }
  out.push(...under(r.walks), r.lamps.buffer as ArrayBuffer, r.homes.buffer as ArrayBuffer);
  for (const f of r.forests) out.push(f.matrix.buffer as ArrayBuffer, f.color.buffer as ArrayBuffer);
  out.push(r.texture);
  return out;
}

async function handle(m: Request): Promise<void> {
  if (m.type === 'init') {
    known(m.net, JSON.parse(platformRooms));
    if (m.net.changed) { openForTracks(m.net.edges); clearStreet(); }
    // The houses and yards of Grünerløkka; and asphalt under the depots' yards, whose paving lies as high as the rails while the ground may bulge through it here and there.
    const size = m.net.chunkSize, yards = m.net.depots.flatMap(({ area }) => (area ? [{ area, x: area.filter((_, i) => i % 2 === 0), z: area.filter((_, i) => i % 2) }] : []));
    terrain = new Terrain(m.net, m.base, (key, data) => {
      dress(key, data); const [i, j] = key.split('_').map(Number), near = (v: number[], k: number): boolean => Math.max(...v) > k * size && Math.min(...v) < (k + 1) * size;
      if (data.plain) plainOf(data, i * size, j * size).asphalt.push(...yards.filter((y) => near(y.x, i) && near(y.z, j)).map((y) => y.area));
    }, m.tries);
    scenery = new Scenery(m.net, terrain);
    const network = new Network(m.net), platforms = layout(m.net), points = placePointSignals(network);
    tracks = new Tracks(m.net, [...points, ...placeLineSignals(network, points), ...gates(m.net)].flatMap((s) => [s.x, s.z]), platformPoints(platforms));
    digging((x, z) => tracks.cutting.floor(x, z) ?? tracks.bank.floor(x, z)); charting((x, z) => terrain.drawn(x, z));
    pave(m.net, (key) => streetsOf(terrain, key), platforms); // reuse the track layout for the land under the platforms
    shelters = platforms.flatMap((p) => p.items.filter((i) => i.kind === 'shelter' || i.kind === 'house').map((i) => ({ x: i.x, z: i.z, at: [i.x + i.nx * i.r, i.z + i.nz * i.r], reach: i.house ? i.along / 2 + 2.5 : 0 })));
    mouths = [...mouthsOf(m.net.mouths), ...townMouths()]; dug = undergroundOf(m.net);
    halts = m.net.stops.map((site) => { const { x, z } = tracks.pose(site.edge, site.s); return { x, z, site }; });
    fixed = { ...plots(m.net, platforms), rails: new Rails(m.net.edges) };
    halls = [...m.net.depots.flatMap((d) => d.buildings.map((b) => b.p)), ...(m.net.landmarks ?? []).map((l) => l.p)];
    hall = new Near(halls, -1e6, -1e6, 2e6); indoors = [...m.net.depots.flatMap((d) => d.buildings.filter((b) => b.hall).map((b) => b.p)), ...BANKS];
    west = [...standing(m.net), ...standing(m.net, EKEBERGLINE, 'el')];
  } else if (m.type === 'forget') {
    terrain.forget(m.x, m.z, m.beyond);
    for (const map of [painters, indices, laid, banks, gaps, earths]) for (const k of map.keys()) if (!terrain.cells.has(k)) map.delete(k);
  } else if (m.type === 'walks') {
    const cell = await around(m.key), { size } = terrain, walks = footing(walksOf(cell).strips, cell.i * size, cell.j * size, size);
    post.postMessage({ kind: 'walks', id: m.id, key: m.key, walks }, under(walks));
  } else if (m.type === 'chunk') await chunk(m.id, m.key, m.weather, m.res, m.far);
  else if (m.type === 'detail') {
    const cell = await around(m.key), { size } = terrain, parts = detail(cell), ground = waits(terrain, tracks, cell) ? grounded(cell, cell.i * size, cell.j * size, size) : undefined;
    post.postMessage({ kind: 'detail', id: m.id, key: m.key, parts, ground }, [...parts.map(({ part }) => part), ...(ground ? [ground] : [])].flatMap(buffers));
  }
  else {
    const { size } = terrain, tile = m.type === 'tile';
    const [i, j] = m.key.split('_').map(Number), x0 = i * (tile ? TILE : size), z0 = j * (tile ? TILE : size);
    const key = tile ? `${Math.floor((x0 + 1) / size)}_${Math.floor((z0 + 1) / size)}` : m.key;
    const p = await painter(key), texture = p.paint(x0, z0, tile ? TILE : size, tile ? m.res ?? SHARP : terrain.cells.get(key)?.data ? Math.min(m.res ?? COARSE, COARSE) : PLAIN, m.weather);
    if (!tile) return post.postMessage({ kind: 'paint', id: m.id, key: m.key, weather: m.weather, texture }, [texture]);
    const ground = grounded(terrain.cells.get(key)!, x0, z0, TILE);
    post.postMessage({ kind: 'tile', id: m.id, key: m.key, weather: m.weather, ground, texture }, [texture, ground.pos.buffer, ground.nor!.buffer, ground.uv!.buffer, ground.idx!.buffer] as Transferable[]);
  }
}

self.onmessage = (e: MessageEvent<Request>) => {
  handle(e.data).catch((err) => { if ('id' in e.data) post.postMessage({ kind: 'error', id: e.data.id, key: e.data.key, message: String(err) }, []); else if (e.data.type === 'init') post.postMessage({ kind: 'broken', message: String(err) }, []); else throw err; });
};
