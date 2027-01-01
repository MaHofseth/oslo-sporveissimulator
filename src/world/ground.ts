import type { Weather } from '../sim/tram';
import type { ChunkData } from '../map';
import { sphereOf, type Part } from './mesh';
import { FAINT } from './mound';
import { asphalt, LIES, slabs, PALETTES, type Palette } from './palette';
import { shore } from './lakes';
import { type Plain, plainOf } from './plain';
import { type Cell, faceted, type Terrain } from './terrain';
import type { Laid } from './sidewalks';
import { SITE as ROA } from './areas/roa/land';
import { driven, kerbed } from './street/roads';
import { FALL, STRIDE } from './sidewalks/walks';
import { reserved } from './street/eufemia';
import { paved as filled } from './street/grefsen';
import { lawn, lawns } from './street/lawns';
import type { Run, Tracks } from './tracks';
import { FLOORS, HOLES as SHORES } from './areas/tjuvholmen/land';
import { HOLE } from './areas/vestbanen/plan';
import { BOX as BUSES, GROUND as BUSYARD, place as buses } from './areas/busterminal/plan';
import { APRONS, HOLE as STATION } from './areas/majorstuen/plan';
import { BALLAST, CUTOUT } from './areas/oslos/plan';
import { UP_HOLES } from './structures/mouth/land';
import { aloft } from './areas/saeter/plan';
import { grounded } from './decks';
import { bare, FINE, land, placeAt, SITES, sunk, surface } from './land';
import { canopyOf } from './greenery';
import { inside } from './index2d';
import { BENDS, aside } from './areas/akerselva/plan';
import { bedAt } from './street/bed';
import type { Edges } from './street/brink';
import { rims, seams } from './seams';
import { type Finer, finer, lay, type Mesh, piece, rest, smooth, square } from './street/laid';

type Ctx = OffscreenCanvasRenderingContext2D;
/** Its room is given back at once, not when the browser clears up: a phone has a limit for all canvases together, and beyond it there are no more. */
const done = (canvas: OffscreenCanvas): void => { canvas.width = canvas.height = 0; };
interface Shape { box: [number, number, number, number]; path: Path2D; draw: (c: Ctx, p: Path2D, pal: Palette) => void }

function toPath(rings: number[][], close: boolean): { path: Path2D; box: Shape['box'] } {
  const path = new Path2D(), box: Shape['box'] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of rings) {
    for (let i = 0; i < p.length; i += 2) {
      if (i === 0) path.moveTo(p[0], p[1]); else path.lineTo(p[i], p[i + 1]);
      box[0] = Math.min(box[0], p[i]); box[1] = Math.min(box[1], p[i + 1]);
      box[2] = Math.max(box[2], p[i]); box[3] = Math.max(box[3], p[i + 1]);
    }
    if (close) path.closePath();
  }
  return { path, box };
}

/** How far past the modelled river's edge the map's outline of it may reach: the map's is up to 5.5 m wider. */
export const RIVERSIDE = 8;
let corridor: { quads: { path: Path2D; box: Shape['box'] }[]; box: Shape['box'] } | undefined;
/** Akerselva where it is modelled (areas/akerselva/plan.ts), as a quadrilateral for each piece of its course, RIVERSIDE wider on each side. */
function river(): NonNullable<typeof corridor> {
  if (corridor) return corridor;
  const quads: { path: Path2D; box: Shape['box'] }[] = [], box: Shape['box'] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 1; i < BENDS.length; i++) {
    // Each a little longer than its piece, so that no seam is left between them.
    const a = BENDS[i - 1], b = BENDS[i], at = (q: typeof a, side: number, on: number): number[] => { const [x, z] = aside(q, side); return [x + q.dx * on, z + q.dz * on]; };
    const q = toPath([[...at(a, -a.l - RIVERSIDE, -0.5), ...at(b, -b.l - RIVERSIDE, 0.5), ...at(b, b.r + RIVERSIDE, 0.5), ...at(a, a.r + RIVERSIDE, -0.5)]], true);
    quads.push(q);
    for (let k = 0; k < 4; k++) box[k] = k < 2 ? Math.min(box[k], q.box[k]) : Math.max(box[k], q.box[k]);
  }
  return (corridor = { quads, box });
}
const touches = (r: { box: Shape['box'] }, b: Shape['box']): boolean => r.box[2] >= b[0] && r.box[0] <= b[2] && r.box[3] >= b[1] && r.box[1] <= b[3];

/** A street without what lies in a cutting, which is painted as its bed: a round end there would lie on the land behind the mouth of the tunnel. */
function unsunk(p: number[]): number[][] {
  if (!p.some((_, i) => i % 2 === 0 && sunk(p[i], p[i + 1]))) return [p];
  const out: number[][] = []; let run: number[] | undefined;
  for (let i = 2; i < p.length; i += 2) {
    const ux = p[i] - p[i - 2], uz = p[i + 1] - p[i - 1], n = Math.max(1, Math.ceil(Math.hypot(ux, uz) / 2)), at = (k: number): [number, number] => [p[i - 2] + (ux * k) / n, p[i - 1] + (uz * k) / n];
    for (let k = 0; k < n; k++) { const a = at(k), b = at(k + 1); if (sunk(...a) && sunk(...b)) { run = undefined; continue; } if (run) run.push(...b); else out.push(run = [...a, ...b]); }
  }
  return out;
}

/** A line so far to the side of another. */
function beside(p: number[], o: number): number[] {
  const n = p.length / 2;
  return Array.from({ length: n }, (_, i) => { const a = Math.max(0, i - 1) * 2, b = Math.min(n - 1, i + 1) * 2, dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], l = Math.hypot(dx, dz) || 1; return [p[i * 2] - (dz / l) * o, p[i * 2 + 1] + (dx / l) * o]; }).flat();
}

/** What is cut out of the ground of a chunk, as outlines (but for the shores of Tjuvholmen), and what of that is left after all: the bridges over the metro's cuttings. */
export const cutAway = (tracks: Tracks, key: string, height: (x: number, z: number) => number, road?: Parameters<Tracks['holes']>[2], drawn = height, edges: Edges = []): { holes: number[][]; kept: number[][] } =>
  ({ holes: [...tracks.holes(key, height, road, drawn, edges), HOLE.flat(), STATION, ...CUTOUT, ...UP_HOLES], kept: tracks.cutting.kept(key, tracks.net.chunkSize) }); // CLEAN2: and the steps at Bjørvika

/** Streets, parks, water and track beds of one chunk, painted onto its terrain. */
export class Painter {
  private shapes: Shape[] = [];
  private readonly holes: ReturnType<typeof toPath>[];
  /** Land not to cut away: the bridges over the metro's cuttings. */
  private readonly kept: ReturnType<typeof toPath>[];
  /** Earth over tunnels, which wears what is painted there, though the land under it is cut away. */
  private readonly earth?: ReturnType<typeof toPath>;
  /** All holes as one outline, for those: filled one by one, a line would stay between two of them. */
  private readonly hollow?: ReturnType<typeof toPath>;
  private readonly size: number;
  /** The edges of the streets that end over a tunnel (street/brink.ts). */
  readonly edges: Edges = [];

  constructor(private readonly cell: Cell, tracks: Tracks, private readonly density: Float32Array, onRoad: (x: number, z: number) => boolean, height: (x: number, z: number) => number, laid?: Laid, /** Rings of high grass beside the rails (verge.ts), the widest first. */ banks: readonly number[][][] = [], /** Where streets lie, as Tracks asks for them. */ road?: Parameters<Tracks['holes']>[2], /** The ground as it is drawn (drawnFor). */ drawn = height, /** Where earth lies over its tunnels (mound.ts), and where its streets end under some (mouths.ts). */ earth: { tubes: number[][]; streets: number[][]; /** Where no tree stands because of them. */ bare?: (x: number, z: number) => boolean } = { tubes: [], streets: [] }) {
    const { data } = cell;
    this.size = tracks.net.chunkSize;
    // Round Pipervika the sea has its exact edge, and the 10 m grid must not stick out of it as a bank: see areas/vestbanen/quay.ts.
    const gone = cutAway(tracks, cell.key, height, road, drawn, this.edges); this.holes = gone.holes.map((h) => toPath([h], true)); this.holes.push(toPath(SHORES, true));
    this.kept = gone.kept.map((h) => toPath([h], true)); if (earth.tubes.length) { this.earth = toPath(earth.tubes, true); this.hollow = toPath(gone.holes.map((h) => (ringArea(h) < 0 ? h : h.flatMap((_, i) => (i % 2 ? [] : [h[h.length - 2 - i], h[h.length - 1 - i]])))), true); }
    if (!data) return;
    const fill = (rings: number[][], color: keyof Palette) =>
      this.shapes.push({ ...toPath(rings, true), draw: (c, p, pal) => { c.fillStyle = pal[color]; c.fill(p, 'evenodd'); } });
    const stroke = (pts: number[], color: keyof Palette, width: number, dash: number[] = [], cap: CanvasLineCap = 'round') =>
      this.shapes.push({ ...toPath([pts], false), draw: (c, p, pal) => { c.strokeStyle = pal[color]; c.lineWidth = width; c.lineCap = cap; c.setLineDash(dash); c.stroke(p); c.setLineDash([]); } });

    // In town, where bare ground is paving, somebody who keeps a hedge has a lawn behind it. Under all else, so squares and streets are as they were.
    for (const { p, k } of data.hedges ?? []) if (!k && paving(p[0], p[1]) && !downtown(p[0], p[1])) stroke(p, 'green', LAWN);
    const far = plainOf(data, cell.i * this.size, cell.j * this.size); // under the lawns and woods that the map lays on them
    for (const p of far.asphalt) fill([p], 'yard');
    for (const p of far.stones) fill([p], 'ballast');
    for (const ring of data.sea) fill([ring], 'water');
    for (const p of FLOORS) if (touches(toPath([p], true), [cell.i * this.size, cell.j * this.size, (cell.i + 1) * this.size, (cell.j + 1) * this.size])) fill([p], 'plaza'); // Tjuvholmen is paved between its houses, and its lawns are the map's
    const color = { w: 'water', g: 'green', f: 'wood', s: 'sand', p: 'plaza', a: 'field', m: 'rough', e: 'putt' } as const;
    for (const a of data.areas) if (a.t === 'w' && touches(river(), toPath([a.p], true).box)) this.water([a.p, ...a.o]); else if (a.t !== 'p') fill([a.p, ...a.o], a.t === 'w' && shore(a.p) ? 'rough' : color[a.t]);
    const parks = data.areas.filter((a) => a.t === 'g' || a.t === 'f');
    const { trees } = canopyOf(data, cell.i * this.size, cell.j * this.size, this.size); this.leaves(earth.bare ? Array.from({ length: trees.length / 4 }, (_, i) => trees.slice(i * 4, i * 4 + 4)).filter(([x, z]) => !earth.bare!(x, z)).flatMap((t) => [...t]) : trees, (x, z) => inside(x, z, CENTRE) && !parks.some((a) => inside(x, z, a.p)));
    for (const rings of banks) this.shapes.push({ ...toPath(rings, true), draw: (c, q, pal) => { c.globalAlpha = 0.42; c.fillStyle = pal.rough; c.fill(q); c.globalAlpha = 1; } });
    for (const { w, p } of data.streams ?? []) { stroke(p, 'wood', w + 2.4); stroke(p, 'water', w); }
    if (data.canopy) for (const b of data.buildings) this.garden(b, data.roads);
    for (const p of far.tracks) this.railway(p);
    const before = this.shapes.length; // all but streets and paths
    this.plain(far, stroke, !!laid && !!data.kinds, laid?.paths);
    // What runs over a bridge is drawn with it, and not down here: see decks.ts.
    const low = (t: 'f' | 'r') => data.roads.flatMap((r) => (r.t === t ? (laid?.paths.get(r.p) ?? [r.p]).flatMap((q) => grounded(q, t === 'f')).flatMap(unsunk).map((p) => ({ p, t: r.t, k: r.k, w: r.w, cap: (p === r.p ? 'round' : 'butt') as CanvasLineCap })) : [])), streets = low('r');
    for (const r of low('f')) stroke(r.p, 'foot', r.w, [], r.cap);
    this.squares(data); // on the footpaths: they cross a square on its slabs
    if (cell.i > 1 && cell.i < 5 && cell.j > 0 && cell.j < 4) for (const p of BALLAST) stroke(p, 'ballast', 8.5, [], 'butt'); // the railway, drawn in areas/oslos
    for (const r of streets) stroke(r.p, 'kerb', r.w + 0.3, [], r.cap); // close by, stones lie on it
    for (const r of streets) stroke(r.p, 'road', r.w, [], r.cap);
    for (const r of streets) if (kerbed(r)) this.wheels(r.p, r.w);
    for (const s of SITES) for (const b of s.beds) fill([b.p], b.color);
    for (const p of APRONS) fill([p], 'road'); // under and round the squares at Majorstuen
    if (buses.there && cell.i * this.size < BUSES[2] && (cell.i + 1) * this.size > BUSES[0] && cell.j * this.size < BUSES[3] && (cell.j + 1) * this.size > BUSES[1]) fill([[...BUSYARD]], 'road'); // the yard of the bus terminal and all that lies under it
    if (laid) for (const p of laid.street) fill([p], 'road');
    const beds = (tracks.touching.get(cell.key) ?? []).flatMap((r) => split(r, tracks, onRoad).map((b) => ({ ...b, metro: tracks.net.edges[r.edge].metro, old: !!tracks.net.edges[r.edge].old })));
    for (const p of lawns(cell.i * this.size, cell.j * this.size, this.size)) fill([p], 'green'); // rails in grass
    for (const b of beds) if (b.kind === 'ballast' && !inside(b.p[0], b.p[1], CENTRE)) stroke(b.p, 'rough', 7.5, [], 'butt'); // nobody mows beside the rails
    for (const b of ROA.beds) if (b.color === 'ballast') fill([b.p], 'ballast'); // no grass between the tracks at Røa's platforms
    for (const b of beds) if (b.kind === 'ballast') stroke(b.p, 'ballast', b.metro ? 4.4 : 3.4, [], 'butt'); // the metro has stones from one track to the next
    for (const b of beds) if (b.kind === 'ballast') stroke(b.p, 'sleeper', 2.5, [0.26, 0.4], 'butt');
    // Between old rails and the street of today lies asphalt too, not lawn in points. In town the ground is paved but for the lawns of the map.
    for (const b of beds) if (b.old && b.kind === 'street') { let run: number[] = []; for (let i = 0; i <= b.p.length; i += 2) if (i < b.p.length && (!paving(b.p[i], b.p[i + 1]) || parks.some((a) => inside(b.p[i], b.p[i + 1], a.p))) && byStreet(onRoad, b.p[i], b.p[i + 1])) run.push(b.p[i], b.p[i + 1]); else { if (run.length > 2) stroke(run, 'road', APRON * 2); run = []; } }
    for (const b of beds) if (b.kind === 'street') stroke(b.p, 'bed', 2.42, [], 'butt'); // close by, a strip with exact edges lies on it: see street/marks.ts
    for (const sw of tracks.switches.get(cell.key) ?? []) sw.blades.forEach((b) => {
      const e = tracks.net.edges[sw.edges[b.option]], n = e.y.length, on = e.a === sw.node ? 1 : -1, first = on > 0 ? 0 : n - 1; let k = 0;
      while (k < Math.min(n, 5) && !unseen(e, first + on * k)) k++; // a switch in a tunnel has no plate on the street over it
      if (k > 1) stroke(on > 0 ? e.p.slice(0, k * 2) : e.p.slice((n - k) * 2), 'plate', 1.9, [], 'butt');
    });
    if (laid) this.sidewalks(laid);
    // Over the mouth of a street's tunnel lies what the land is beside it, and not the round end of that street.
    const under = this.shapes.slice(0, before); for (const p of earth.streets) { const { box } = toPath([p], true); this.shapes.push({ ...toPath([p], true), draw: (c, q, pal) => { c.save(); c.clip(q); this.land(c, pal); for (const s of under) if (touches(s, box)) s.draw(c, s.path, pal); c.restore(); } }); }
  }

  /** Water of the map but for the modelled Akerselva, whose own water lies below its banks: painted here, the map's wider outline shows blue on them. */
  private water(rings: number[][]): void {
    const { path, box } = toPath(rings, true), { quads } = river();
    this.shapes.push({ path, box, draw: (c, p, pal) => {
      const t = c.getTransform(), layer = new OffscreenCanvas(c.canvas.width, c.canvas.height), l = layer.getContext('2d')!;
      l.setTransform(t); l.fillStyle = pal.water; l.fill(p, 'evenodd');
      l.globalCompositeOperation = 'destination-out'; l.fillStyle = '#000';
      for (const q of quads) if (touches(q, box)) l.fill(q.path);
      c.save(); c.resetTransform(); c.drawImage(layer, 0, 0); c.restore(); done(layer);
    } });
  }

  /** The town away from the lines: earth along the walls of small houses, paths, and streets. A map that does not say which have a pavement gets one painted on either side of the wide ones; with the others `sidewalks` paints the real ones. */
  private plain({ buildings, roads }: Plain, stroke: (pts: number[], color: keyof Palette, width: number) => void, real: boolean, paths?: Laid['paths']): void {
    for (const { p, h } of buildings) if (h < 11 && Math.abs(ringArea(p)) < 320) { const { path, box: [a, b, c, d] } = toPath([p], true); this.shapes.push({ path, box: [a - 1, b - 1, c + 1, d + 1], draw: (q, w, pal) => { q.strokeStyle = pal.wood; q.lineWidth = 1.6; q.stroke(w); } }); }
    const low = roads.flatMap((r) => (paths?.get(r.p) ?? [r.p]).flatMap((q) => grounded(q, r.t === 'f')).flatMap(unsunk).map((p) => ({ p, w: r.w, t: r.t, wide: !real && r.w >= 5.5 && r.w < 10.5, worn: kerbed(r) }))), streets = low.filter((r) => r.t === 'r');
    for (const r of low) if (r.t === 'f') stroke(r.p, 'foot', r.w);
    for (const r of streets) if (r.wide) stroke(r.p, 'foot', r.w + 4);
    for (const r of streets) stroke(r.p, 'kerb', r.w + 0.3);
    for (const r of streets) stroke(r.p, 'road', r.w);
    if (real) for (const r of streets) if (r.worn) this.wheels(r.p, r.w);
  }

  /** A railway track nobody drives on: stones, sleepers as one band, and the rails. */
  private railway(p: number[]): void {
    const line = toPath([p], false), rails = toPath([-0.75, 0.75].map((o) => beside(p, o)), false), [a, b, c, d] = line.box;
    this.shapes.push({ path: line.path, box: [a - 2, b - 2, c + 2, d + 2], draw: (q, w, pal) => {
      q.lineCap = 'butt'; q.strokeStyle = pal.ballast; q.lineWidth = 3.6; q.stroke(w); q.globalAlpha = 0.5; q.strokeStyle = pal.sleeper; q.lineWidth = 2.5; q.stroke(w);
      q.globalAlpha = 1; q.strokeStyle = pal.plate; q.lineWidth = 0.16; q.stroke(rails.path);
    } });
  }

  /** Two tracks in each half of a street, where wheels have worn the asphalt light, or the snow dark. */
  private wheels(p: number[], w: number): void {
    const lane = Math.min(w / 4, 2.6), { path, box: [a, b, c, d] } = toPath([-lane - 0.78, -lane + 0.78, lane - 0.78, lane + 0.78].map((o) => beside(p, o)), false);
    this.shapes.push({ path, box: [a - 1, b - 1, c + 1, d + 1], draw: (c, p, pal) => { c.strokeStyle = pal.wheel; c.lineCap = 'butt'; c.globalAlpha = 0.22; for (const w of [0.75, 0.5, 0.28]) { c.lineWidth = w; c.stroke(p); } c.globalAlpha = 1; } });
  }

  /**
   * Squares, paved with slabs that lie as most of their sides do. Nothing half clear may lie on their colour, which says how
   * (see `slabs`): so they come after all such, spare the lawns that the map lays on them, and get the earth round their trees again.
   */
  private squares(data: ChunkData): void {
    const { cell: { i, j }, size } = this, trees = canopyOf(data, i * size, j * size, size).trees;
    data.areas.forEach((a, k) => {
      if (a.t !== 'p') return;
      const { path, box } = toPath([a.p, ...a.o], true), color = slabs(a.l ?? lie(a.p)), over = data.areas.slice(k + 1).filter((b) => b.t !== 'p').map((b) => toPath([b.p, ...b.o], true)).filter((b) => meets(b.box, box));
      this.shapes.push({ path, box, draw: (c, p) => {
        c.save();
        for (const b of over) { const clip = new Path2D(); clip.rect(box[0] - 9, box[1] - 9, box[2] - box[0] + 18, box[3] - box[1] + 18); clip.addPath(b.path); c.clip(clip, 'evenodd'); }
        c.fillStyle = color; c.fill(p, 'evenodd'); c.restore();
      } });
      for (let t = 0; t < trees.length; t += 4) if (inside(trees[t], trees[t + 1], a.p) && !a.o.some((o) => inside(trees[t], trees[t + 1], o))) {
        const [x, z] = [trees[t], trees[t + 1]], bed = new Path2D(); bed.arc(x, z, 0.75, 0, 7);
        this.shapes.push({ path: bed, box: [x - 1, z - 1, x + 1, z + 1], draw: (c, p, pal) => { c.fillStyle = pal.wood; c.fill(p); } });
      }
    });
  }

  /** Under trees the grass is thin and dark, and most so by the stem; in paving there is only the bed they stand in. */
  private leaves(trees: readonly number[], paved: (x: number, z: number) => boolean): void {
    const tiles = new Map<string, number[]>();
    for (let i = 0; i < trees.length; i += 4) { const k = `${Math.floor(trees[i] / 100)}_${Math.floor(trees[i + 1] / 100)}`; if (!tiles.has(k)) tiles.set(k, []); tiles.get(k)!.push(trees[i], trees[i + 1], paved(trees[i], trees[i + 1]) ? 0.9 : Math.min(4.2, 0.7 + trees[i + 2] * 0.24)); }
    for (const t of tiles.values()) for (const [k, dark] of [[1.25, 0.4], [0.7, 0.45]]) {
      const path = new Path2D(), box: Shape['box'] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < t.length; i += 3) {
        const [x, z, r] = [t[i], t[i + 1], t[i + 2] * k]; path.moveTo(x + r, z); path.arc(x, z, r, 0, 7);
        box[0] = Math.min(box[0], x - r); box[1] = Math.min(box[1], z - r); box[2] = Math.max(box[2], x + r); box[3] = Math.max(box[3], z + r);
      }
      this.shapes.push({ path, box, draw: (c, p, pal) => { c.globalAlpha = dark; c.fillStyle = pal.wood; c.fill(p); c.globalAlpha = 1; } });
    }
  }

  /** A guess, where the map says nothing: earth along the walls of a small house, and gravel from it straight to the nearest street. */
  private garden({ p, h }: ChunkData['buildings'][number], roads: ChunkData['roads']): void {
    if (h > 11 || p.length < 8 || Math.abs(ringArea(p)) > 320) return;
    const { path, box: [a, b, c, d] } = toPath([p], true), house: Shape['box'] = [a - 1, b - 1, c + 1, d + 1];
    this.shapes.push({ path, box: house, draw: (c, q, pal) => { c.strokeStyle = pal.wood; c.lineWidth = 1.6; c.stroke(q); } });
    if (Math.abs(ringArea(p)) < 45) return;
    let best = 26, line: number[] | undefined;
    for (const r of roads) if (r.t === 'r') for (let i = 2; i < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i - 2, i + 2), ux = bx - ax, uz = bz - az, l = ux * ux + uz * uz || 1;
      if (Math.min(ax, bx) > c + best || Math.max(ax, bx) < a - best || Math.min(az, bz) > d + best || Math.max(az, bz) < b - best) continue;
      for (let k = 0; k < p.length; k += 2) { // from the middle of each wall
        const n = (k + 2) % p.length, x = (p[k] + p[n]) / 2, z = (p[k + 1] + p[n + 1]) / 2, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / l)), q = Math.hypot(ax + ux * t - x, az + uz * t - z);
        if (q < best) { best = q; line = [x, z, ax + ux * t, az + uz * t]; }
      }
    }
    if (!line) return;
    const way = toPath([line], false);
    this.shapes.push({ path: way.path, box: [way.box[0] - 2, way.box[1] - 2, way.box[2] + 2, way.box[3] + 2], draw: (c, q, pal) => { c.strokeStyle = pal.foot; c.globalAlpha = 0.75; c.lineCap = 'butt'; c.lineWidth = 2.7; c.stroke(q); c.globalAlpha = 1; } });
  }

  /** Under the strips their own colours, for whoever is too far away to see the real ones. */
  private sidewalks({ strips }: Laid): void {
    const T = 100, at = (x: number, z: number) => `${Math.floor(x / T)}_${Math.floor(z / T)}`; // sorted by tile, so that each paints only its own
    const tiles = new Map<string, { slabs: number[][]; kerbs: number[][] }>(), tile = (key: string) => { let t = tiles.get(key); if (!t) tiles.set(key, t = { slabs: [], kerbs: [] }); return t; };
    for (const { p } of strips) for (let i = STRIDE; i < p.length; i += STRIDE) {
      const j = i - STRIDE, t = tile(at(p[j], p[j + 1])), w = p[j + 4] + FALL * 0.6, v = p[i + 4] + FALL * 0.6, to = (k: number, r: number) => [p[k] + p[k + 2] * r, p[k + 1] + p[k + 3] * r];
      t.slabs.push([...to(j, 0), ...to(i, 0), ...to(i, v), ...to(j, w)]); t.kerbs.push([...to(j, 0.12), ...to(i, 0.12)]);
    }
    const add = (rings: number[][], close: boolean, draw: Shape['draw']) => { const { path, box: [a, b, c, d] } = toPath(rings, close); this.shapes.push({ path, box: [a - 1, b - 1, c + 1, d + 1], draw }); };
    for (const t of tiles.values()) {
      add(t.slabs, true, (c, p, pal) => { c.fillStyle = c.strokeStyle = pal.foot; c.lineWidth = 0.1; c.fill(p); c.stroke(p); });
      add(t.kerbs, false, (c, p, pal) => { c.strokeStyle = pal.kerb; c.lineCap = 'round'; c.lineWidth = 0.24; c.stroke(p); });
    }
  }

  paint(x0: number, z0: number, span: number, size: number, weather: Weather): ImageBitmap {
    const hits = (b: Shape['box']) => b[2] >= x0 - 8 && b[0] <= x0 + span + 8 && b[3] >= z0 - 8 && b[1] <= z0 + span + 8;
    const holes = this.holes.filter((h) => hits(h.box)), canvas = new OffscreenCanvas(size, size);
    const c = canvas.getContext('2d', { alpha: holes.length > 0 })!, plain = PALETTES[weather], pal = { ...plain, road: asphalt(plain.road), wheel: asphalt(plain.wheel), yard: asphalt(plain.yard) };
    c.fillStyle = pal.land;
    c.fillRect(0, 0, size, size);
    c.setTransform(size / span, 0, 0, size / span, (-x0 * size) / span, (-z0 * size) / span);
    this.land(c, pal);
    c.lineJoin = 'round';
    for (const s of this.shapes) if (hits(s.box)) s.draw(c, s.path, pal);
    c.globalCompositeOperation = 'destination-out';
    const kept = this.kept.filter((h) => hits(h.box)), but = (on: Ctx, path: Path2D): void => { const clip = new Path2D(); clip.rect(x0 - 10, z0 - 10, span + 20, span + 20); clip.addPath(path); on.clip(clip, 'evenodd'); };
    if (holes.length) for (const k of kept) but(c, k.path); // all but those
    const faint = this.faint(x0, z0, span, size);
    if (faint) { // round the earth over tunnels the colours stay, too clear to be drawn as land
      c.save(); c.resetTransform(); c.drawImage(faint.mask, faint.x, faint.y); c.restore(); const box = new Path2D(), k = span / size; box.rect(x0 + faint.x * k, z0 + faint.y * k, faint.mask.width * k, faint.mask.height * k); but(c, box); done(faint.mask);
    }
    for (const h of holes) c.fill(h.path);
    const made = canvas.transferToImageBitmap(); done(canvas); return made;
  }

  /** What to rub out where earth lies over tunnels: all of the picture in the holes beside it, and but a part of it under the earth. Nothing where there is none. */
  private faint(x0: number, z0: number, span: number, size: number): { mask: OffscreenCanvas; x: number; y: number } | undefined {
    if (!this.earth || !this.hollow) return undefined;
    const k = size / span, { path, box: b } = this.earth, x = Math.max(0, Math.floor((b[0] - x0) * k) - 2), y = Math.max(0, Math.floor((b[1] - z0) * k) - 2), w = Math.min(size, Math.ceil((b[2] - x0) * k) + 2) - x, h = Math.min(size, Math.ceil((b[3] - z0) * k) + 2) - y;
    if (w <= 0 || h <= 0) return undefined;
    const mask = new OffscreenCanvas(w, h), c = mask.getContext('2d')!; c.setTransform(k, 0, 0, k, -x0 * k - x, -z0 * k - y);
    c.fill(this.hollow.path);
    c.globalCompositeOperation = 'destination-out'; c.globalAlpha = FAINT; c.fill(path); return { mask, x, y };
  }

  /** Bare ground: paving between town houses, gardens and grass where houses are few. Outside the middle of town no two lawns are alike. */
  private land(c: Ctx, pal: Palette): void {
    const m = Math.sqrt(this.density.length), step = this.size / (m - 1), x0 = this.cell.i * this.size, z0 = this.cell.j * this.size, PER = 5, n = (m - 1) * PER + 1, fine = step / PER;
    const small = new OffscreenCanvas(n, n), s = small.getContext('2d')!, image = s.createImageData(n, n), [green, land, rough, wood] = [pal.green, pal.land, pal.rough, pal.wood].map(parts);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) {
      const x = x0 + i * fine, z = z0 + j * fine, a = Math.min(m - 2, Math.floor(i / PER)), b = Math.min(m - 2, Math.floor(j / PER)), u = i / PER - a, v = j / PER - b, q = b * m + a, d = this.density;
      const dense = Math.max(0, Math.min(1, ((d[q] * (1 - u) + d[q + 1] * u) * (1 - v) + (d[q + m] * (1 - u) + d[q + m + 1] * u) * v - 1.2) / 2)), town = inside(x, z, CENTRE), paved = downtown(x, z) ? 1 : town ? 0.2 + 0.8 * dense : 0.06 + 0.5 * dense;
      const e = cloud(x / 34, z / 34) * 0.6 + cloud(x / 13 + 7, z / 13) * 0.4, dry = town ? 0 : Math.max(0, Math.min(1, (e - 0.42) * 3)) * 0.6, dark = town ? 0 : Math.max(0, Math.min(1, (0.46 - e) * 3.4)) * 0.4;
      for (let o = 0; o < 3; o++) { const g = green[o] + (rough[o] - green[o]) * dry + (wood[o] - green[o]) * dark; image.data[k + o] = g + (land[o] - g) * paved; }
      image.data[k + 3] = 255;
    }
    s.putImageData(image, 0, 0);
    c.imageSmoothingEnabled = true;
    c.drawImage(small, x0 - fine / 2, z0 - fine / 2, n * fine, n * fine); // pixel centres on grid points
    done(small);
  }
}

const meets = (a: Shape['box'], b: Shape['box']): boolean => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
/** How slabs lie in a square: along most of its sides, or across them, 0 to LIES - 1. tools/world.mjs has the same, for squares that are cut at the edge of a chunk. */
export function lie(p: readonly number[]): number {
  let u = 0, v = 0; // four times the angle, so that along and across are the same
  for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, x = p[j] - p[i], z = p[j + 1] - p[i + 1], a = 4 * Math.atan2(z, x), l = x * x + z * z; u += l * Math.cos(a); v += l * Math.sin(a); }
  return ((Math.round((Math.atan2(v, u) / 4 / Math.PI) * LIES) % LIES) + LIES) % LIES;
}
const parts = (css: string): number[] => [1, 3, 5].map((i) => parseInt(css.slice(i, i + 2), 16));
const ringArea = (p: readonly number[]): number => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a / 2; };
/** Soft blotches between 0 and 1, the same wherever they are asked for. */
function cloud(x: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, at = (a: number, b: number): number => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v);
  return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
}

/** How wide the lawn along a hedge in town is, both sides together, metres. A guess: most gardens in front of the old blocks are four to six deep. */
const LAWN = 11;
const SHORT = 32; // samples two metres apart
/** Oslo inside Ring 2, as AREAS in tools/places.mjs. The trams' rails lie in paving all over it: across squares, past platforms and over crossings. */
export const CENTRE = [-1295, -440, -1130, -670, -648, -1187, -261, -1489, 72, -1814, 234, -1933, 721, -1877, 1083, -1828, 1334, -1708, 1769, -1563, 2228, -1270, 2635, -894,
  2650, -87, 2741, 578, 2640, 1010, 2280, 1450, 2030, 1390, 1500, 1100, 760, 950, 100, 800, -470, 600, -925, 636, -1422, 475];
/** But for these, on a bed of their own (x0, z0, x1, z1): along Bispegata and Middelalderparken to St. Halvards plass, where Ekebergbanen begins. */
export const OPEN: readonly (readonly [number, number, number, number])[] = [[1570, 1130, 2090, 1390]];
/** The middle of town, where bare ground is paved though no houses stand on it, as on Jernbanetorget. Its lawns are on the map, and painted over it. */
const downtown = (x: number, z: number): boolean => x > 150 && x < 1700 && z > -300 && z < 900 && paving(x, z);
/** Whether a tram's track here lies in paving, whatever the map says is round it. */
export const paving = (x: number, z: number): boolean => inside(x, z, CENTRE) && !OPEN.some(([a, b, c, d]) => x > a && z > b && x < c && z < d);

/**
 * Whether the land at a sample of a track is not what the track lies on, so that nothing of it is painted there: over a tunnel or under a bridge; in a cutting, whose
 * floor is its own and the land kept over it a bridge's; and where the map's tunnel begins some metres further in than the roof over one of our own cuttings, as at Sinsen.
 */
function unseen(e: Tracks['net']['edges'][number], k: number): boolean {
  const x = e.p[k * 2], z = e.p[k * 2 + 1], cut = e.cut ?? []; if (e.tunnel || e.bridge || aloft(x, z)) return true;
  for (let q = 0; q < cut.length; q += 2) if (k >= cut[q] && k <= cut[q + 1]) return true;
  const f = placeAt(x, z)?.floor(x, z, true); return !!f && Math.abs(f.y - e.y[k]) < 1.5;
}

/** Whether a street runs within a few metres of a place on old track: how wide one lane more is, and half the asphalt that lies along the rails there. */
const LANE = 5, APRON = 4.2, ROUND: readonly (readonly [number, number])[] = Array.from({ length: 8 }, (_, i) => [LANE * Math.cos((i * Math.PI) / 4), LANE * Math.sin((i * Math.PI) / 4)]);
const byStreet = (onRoad: (x: number, z: number) => boolean, x: number, z: number): boolean => onRoad(x, z) || ROUND.some(([a, b]) => onRoad(x + a, z + b));

/** Cuts a run where the track leaves or joins a street. */
export function split(r: Run, tracks: Tracks, onRoad: (x: number, z: number) => boolean): { kind: 'street' | 'ballast' | 'grass'; p: number[] }[] {
  const e = tracks.net.edges[r.edge];
  if (e.tunnel || e.bridge) return [];
  const road: boolean[] = [];
  for (let i = r.from; i <= r.to; i++) road.push(!!e.depot || onRoad(e.p[i * 2], e.p[i * 2 + 1]) || (!e.metro && (paving(e.p[i * 2], e.p[i * 2 + 1]) || filled(e.p[i * 2], e.p[i * 2 + 1]))));
  const out: { kind: 'street' | 'ballast' | 'grass'; p: number[] }[] = [];
  let kind: 'street' | 'ballast' | 'grass' | undefined;
  // Old track right beside a street of today lay in it: those were wider then, and the lawns and the earth beside them came later.
  if (e.old) road.forEach((on, k) => { if (!on) road[k] = byStreet(onRoad, e.p[(r.from + k) * 2], e.p[(r.from + k) * 2 + 1]); });
  // A crossing street does not turn the track into a street; look 16 m either way.
  const paved = road.map((on, k) => { let yes = 0, all = 0; for (let q = Math.max(0, k - 8); q <= Math.min(road.length - 1, k + 8); q++) { all++; if (road[q]) yes++; } return on || yes > all * 0.6; });
  // Nor is there a bed of stones for less than SHORT samples between two streets, as beside a platform in the middle of one.
  for (let k = 0, last = -1; k < paved.length; k++) if (paved[k]) { if (last >= 0 && k - last <= SHORT) paved.fill(true, last, k); last = k; }
  const kinds = road.map((_, k) => { const i = (r.from + k) * 2; return reserved(e.p[i], e.p[i + 1]) || lawn(e.p[i], e.p[i + 1]) ? 'grass' : !paved[k] ? 'ballast' : 'street'; }); // Dronning Eufemias gate has no street round its lawns
  // Where a path crosses the lawns, the rails lie in paving.
  for (let k = 0, last = -1; k < kinds.length; k++) if (kinds[k] !== 'ballast') { if (last >= 0 && k - last > 1 && k - last <= SHORT && kinds.slice(last + 1, k).every((b) => b === 'ballast')) kinds.fill('street', last + 1, k); last = k; }
  for (let k = 0; k < road.length; k++) {
    const i = (r.from + k) * 2; if (unseen(e, r.from + k)) { kind = undefined; continue; }
    const now = kinds[k];
    if (now !== kind) { if (out.length && kind) out[out.length - 1].p.push(e.p[i], e.p[i + 1]); out.push({ kind: kind = now, p: [] }); }
    out[out.length - 1].p.push(e.p[i], e.p[i + 1]);
  }
  return out;
}

// ---------- the car roads at their own heights (ROAD2: street/laid.ts) ----------
/** Metres a square of the small map of a chunk's lesser streets is wide. */
const SPOT = 2.5;
const spots = new WeakMap<Cell, Uint8Array>();
/** Whether a street without heights of its own runs at a place: lanes, and the streets of the town away from the lines (plain.ts). From a map of each chunk, so that both sides of its edge get the same answer. */
const lesser = (terrain: Terrain) => (x: number, z: number): boolean => {
  const { size } = terrain, i = Math.floor(x / size), j = Math.floor(z / size), c = terrain.cells.get(`${i}_${j}`); if (!c?.data) return false;
  const n = Math.round(size / SPOT); let m = spots.get(c);
  if (!m) {
    spots.set(c, m = new Uint8Array(n * n));
    for (const r of [...c.data.roads, ...plainOf(c.data, i * size, j * size).roads]) if (r.t === 'r' && !(r.h && driven(r))) for (let k = 2; k < r.p.length; k += 2) {
      const ax = r.p[k - 2] - i * size, az = r.p[k - 1] - j * size, dx = r.p[k] - r.p[k - 2], dz = r.p[k + 1] - r.p[k - 1], l = Math.hypot(dx, dz) || 1, half = r.w / 2, along = Math.ceil(l / 2), wide = Math.ceil(r.w / 2);
      for (let a = 0; a <= along; a++) for (let b = 0; b <= wide; b++) { const o = (b / wide) * r.w - half, u = Math.floor((ax + (dx * a) / along - (dz / l) * o) / SPOT), w = Math.floor((az + (dz * a) / along + (dx / l) * o) / SPOT); if (u >= 0 && w >= 0 && u < n && w < n) m[w * n + u] = 1; }
    }
  }
  return !!m[Math.min(n - 1, Math.floor((z - j * size) / SPOT)) * n + Math.min(n - 1, Math.floor((x - i * size) / SPOT))];
};
/** The boxes of the places with finer land that reach into a square of the map, or lie right beside it: asked for some thousand times each. */
const finest = (x: number, z: number, size: number): typeof FINE => FINE.filter((b) => b[0] <= x + size + 20 && b[2] >= x - 20 && b[1] <= z + size + 20 && b[3] >= z - 20);
let last: { cell: Cell; f: Finer } | undefined;
/** How finely each square of a chunk's ground is drawn where the car roads move it, and how high it is drawn: the same for its ground and for the marks laid on it. */
export function finerFor(terrain: Terrain, cell: Cell): Finer {
  if (last?.cell !== cell) last = { cell, f: finerOf(terrain, cell) };
  return last.f;
}
/** The same, not kept, for who lays paving in several chunks (areas/onland.ts). */
export function finerOf(terrain: Terrain, cell: Cell): Finer {
  const step = terrain.size / cell.n, { size } = terrain, cx = cell.i * size, cz = cell.j * size;
  const fine = finest(cx, cz, size);
  const grid = (x: number, z: number): number | undefined => (x >= cx && z >= cz && x <= cx + size && z <= cz + size ? faceted(cell.h, cell.n, size, x - cx, z - cz) : terrain.drawn(x, z));
  return finer(step, grid, (x, z) => fine.some((b) => x >= b[0] && z >= b[1] && x + step <= b[2] + 0.01 && z + step <= b[3] + 0.01), lesser(terrain));
}
/** How high the ground of a chunk is drawn: its banks are less steep than the land's, as its triangles are longer. */
export const drawnFor = (terrain: Terrain, cell: Cell) => (x: number, z: number): number => (placeAt(x, z) ? undefined : finerFor(terrain, cell).drawn(x, z)) ?? land(x, z, terrain.drawn(x, z) ?? 0);
// ----------

/** Whether a chunk has nothing but streets away from the lines to draw its ground finer for: that can wait until somebody is near. */
export const waits = (terrain: Terrain, tracks: Tracks, { i, j, key, data }: Cell): boolean => !!data?.plain && !data.roads.length && !tracks.touching.get(key)?.length && !finest(i * terrain.size, j * terrain.size, terrain.size).length;
/** The ground of such a chunk as the map has it, in squares of 10 m, for whoever is far off. */
export function rough({ h, n }: Cell, size: number): Part {
  const w = n + 1, step = size / n, pos = new Float32Array(w * w * 3), nor = new Int8Array(w * w * 4), uv = new Float32Array(w * w * 2), idx = new Uint16Array(n * n * 6); let q = 0;
  for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) {
    const a = Math.max(0, i - 1), b = Math.min(n, i + 1), c = Math.max(0, j - 1), d = Math.min(n, j + 1), nx = (h[j * w + a] - h[j * w + b]) / (b - a), nz = (h[c * w + i] - h[d * w + i]) / (d - c), l = Math.hypot(nx, step, nz) / 127;
    pos.set([i * step, h[k], j * step], k * 3); nor.set([nx / l, step / l, nz / l], k * 4); uv.set([i / n, j / n], k * 2);
    if (i < n && j < n) { idx.set([k, k + w, k + 1, k + 1, k + w, k + w + 1], q); q += 6; }
  }
  return { pos, nor, uv, idx, sphere: sphereOf(pos) };
}

/** A square of terrain. (cx, cz) is the chunk's corner; positions are relative to it. */
export function patch(terrain: Terrain, cell: Cell, x0: number, z0: number, span: number): Part {
  const { size } = terrain, step = size / cell.n, n = Math.round(span / step), cx = cell.i * size, cz = cell.j * size;
  const pos = new Float32Array((n + 1) ** 2 * 3), nor = new Int8Array((n + 1) ** 2 * 4), uv = new Float32Array((n + 1) ** 2 * 2), idx = new Uint16Array(n * n * 6);
  const own = (x: number, z: number) => faceted(cell.h, cell.n, size, x - cx, z - cz);
  const high = (x: number, z: number) => (x < cx || z < cz || x > cx + size || z > cz + size ? terrain.height(x, z) : undefined) ?? own(x, z);
  const fine = finest(x0, z0, span); let q = 0;
  // ---------- squares that the car roads move are drawn finer (ROAD2: street/laid.ts) ----------
  const roads = finerFor(terrain, cell), moved: [number, number][] = [], /** Whole squares under a street, whose light must not come from a cutting beside it, ten metres off. */ flat: [number, number][] = [], shared: [number, number][] = [];
  // ----------
  for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) {
    const x = x0 + i * step, z = z0 + j * step;
    pos[k * 3] = x - cx; pos[k * 3 + 1] = roads.corner(x, z); pos[k * 3 + 2] = z - cz; // where the roads put it (ROAD2)
    const nx = high(x - step, z) - high(x + step, z), ny = 2 * step, nz = high(x, z - step) - high(x, z + step), l = Math.hypot(nx, ny, nz) / 127;
    nor[k * 4] = nx / l; nor[k * 4 + 1] = ny / l; nor[k * 4 + 2] = nz / l;
    uv[k * 2] = i / n; uv[k * 2 + 1] = j / n;
    // A square is left out only where it lies wholly in finer sites: of one that reaches past their edge, as at Bjørvika, the quarters outside are drawn.
    if (i < n && j < n && !fine.some((b) => x >= b[0] && z >= b[1] && x + step <= b[2] + 0.01 && z + step <= b[3] + 0.01)) { if (fine.some((b) => x + step > b[0] && z + step > b[1] && x < b[2] && z < b[3])) shared.push([x, z]); else if (roads.moved(x, z)) moved.push([x, z]); else if (bedAt(x + step / 2, z + step / 2)?.reaches(x + step / 2, z + step / 2)) flat.push([x, z]); else { idx.set([k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2], q); q += 6; } }
  }
  if (q === idx.length) return { pos, nor, uv, idx, sphere: sphereOf(pos) };
  // Some of it is drawn finer, with cuttings in it.
  const more = { pos: [...pos], nor: [...nor], uv: [...uv], idx: [...idx.subarray(0, q)] }, slope = (x: number, z: number) => surface(x, z, high(x, z));
  for (const [x, z] of moved) square(more, x, z, roads, cx, cz, x0, z0, span); // cut along the roads (ROAD2)
  for (const [x, z] of flat) {
    const at = (a: number, b: number): [number, number, number] => [x + a * step, z + b * step, roads.corner(x + a * step, z + b * step)];
    lay(more, [at(0, 0), at(0, 1), at(1, 0)], cx, cz, x0, z0, span, roads); lay(more, [at(1, 0), at(0, 1), at(1, 1)], cx, cz, x0, z0, span, roads);
  }
  for (const [x, z] of shared) {
    const half = step / 2, left = [[x, z], [x + half, z], [x, z + half], [x + half, z + half]].filter(([a, b]) => !placeAt(a + half / 2, b + half / 2)); if (left.length) rest(more, x, z, roads, left.map(([a, b]) => [a, b, a + half, b + half]), cx, cz, x0, z0, span);
  }
  // Where two places overlap the land is the first one's (land.ts), with its cuttings, and is drawn once.
  const mine = (s: (typeof SITES)[number], p: readonly (readonly number[])[]): boolean => { let x = 0, z = 0; for (const q of p) { x += q[0] / p.length; z += q[1] / p.length; } return placeAt(x, z) === s; };
  // Where the floor of a cutting goes on past the edge of its place, but the land out there is not dug, an upright face closes what is between the two.
  const skirt = (out: Mesh, p: readonly (readonly [number, number, number])[], s: (typeof SITES)[number]): void => p.forEach((q, i) => {
    const r = p[(i + 1) % p.length], [bx0, bz0, bx1, bz1] = s.box, on = (k: 0 | 1, v: number): boolean => Math.abs(q[k] - v) < 1e-6 && Math.abs(r[k] - v) < 1e-6;
    // The edges of its own box, and those of the places before it, which have the land from there on.
    const lines = SITES.slice(0, SITES.indexOf(s)).filter(({ box: b }) => b[0] <= bx1 && b[2] >= bx0 && b[1] <= bz1 && b[3] >= bz0).flatMap(({ box: b }) => [[0, b[0], 1], [0, b[2], -1], [1, b[1], 1], [1, b[3], -1]]);
    for (const [k, v, way] of [[0, bx0, -1], [0, bx1, 1], [1, bz0, -1], [1, bz1, 1], ...lines] as [0 | 1, number, 1 | -1][]) {
      if (!on(k, v)) continue; const ox = k ? 0 : way, oz = k ? way : 0, past = (a: readonly number[], b: readonly number[]): number => { const x = a[0] + (b[0] - a[0]) * 0.02 + ox * 0.02, z = a[1] + (b[1] - a[1]) * 0.02 + oz * 0.02; return land(x, z, high(x, z)); };
      if (placeAt((q[0] + r[0]) / 2 + ox * 0.02, (q[1] + r[1]) / 2 + oz * 0.02) === s) continue;
      const a = past(q, r), b = past(r, q), up = (a - q[2] + b - r[2]) / 2; if (Math.max(Math.abs(a - q[2]), Math.abs(b - r[2])) < 0.03) return;
      const first = out.pos.length / 3, f = up > 0 ? -127 : 127;
      for (const [w, y] of [[q, q[2]], [r, r[2]], [r, b], [q, a]] as const) { out.pos.push(w[0] - cx, y, w[1] - cz); out.nor.push(ox * f, 0, oz * f, 0); out.uv.push((w[0] + ox * 0.4 - x0) / span, (w[1] + oz * 0.4 - z0) / span); }
      // Seen from the lower side.
      const turn = (r[0] - q[0]) * oz < (r[1] - q[1]) * ox; for (const n of turn ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) out.idx.push(first + n);
      return;
    }
  });
  const sites = more.idx.length;
  for (const s of SITES) s.fine(x0, z0, span, own, (p, floor) => {
    if (!mine(s, p)) return;
    if (!floor && piece(more, p, s.box, roads, cx, cz, x0, z0, span)) return; // a road comes near (ROAD2)
    const first = more.pos.length / 3;
    for (const [x, z, y] of p) {
      const nx = floor ? 0 : slope(x - 2, z) - slope(x + 2, z), nz = floor ? 0 : slope(x, z - 2) - slope(x, z + 2), l = Math.hypot(nx, 4, nz) / 127;
      more.pos.push(x - cx, y, z - cz); more.nor.push(nx / l, 4 / l, nz / l, 0); more.uv.push((x - x0) / span, (z - z0) / span);
    }
    for (let i = 2; i < p.length; i++) more.idx.push(first, first + i - 1, first + i);
    if (floor) skirt(more, p, s);
  }, (x, z) => bare(x, z, own(x, z)));
  smooth(more, (n + 1) ** 2, (x, z) => slope(x + cx, z + cz)); seams(more, x0 - cx, z0 - cz, span); rims(more, sites, x0 - cx, z0 - cz, span);
  const all = new Float32Array(more.pos);
  return { pos: all, nor: new Int8Array(more.nor), uv: new Float32Array(more.uv), idx: all.length < 3 * 65536 ? new Uint16Array(more.idx) : new Uint32Array(more.idx), sphere: sphereOf(all) };
}
