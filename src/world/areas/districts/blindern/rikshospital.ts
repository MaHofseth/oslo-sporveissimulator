/**
 * Rikshospitalet on Gaustad, drawn by Medplan (2000): long houses of light brick, and on most of them a top floor of grey metal, set back a little. Two long rows
 * with a street under glass between them, and five arms with the wards towards the tramway; behind them the house for treatment round its yards; a wing in
 * the south; and the landing place for helicopters on its tower. Heights and outlines: Kartverket's laser (hoydedata.no, CC BY 4.0) and OpenStreetMap (ODbL).
 * The bands of windows are after photographs (Wikimedia Commons, 2006 to 2020), but how many there are of them is a guess.
 */
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, box, type Coat } from '../kit';

type Spot = [number, number];
type Ring = Spot[];
const BRICK: Coat = { wall: '#b98465', layer: 'brick', roof: '#686b6d', edge: '#7c6a5e', over: 0.06 }, METAL: Coat = { wall: '#c3c8ca', roof: '#5a5f63', edge: '#4b5054', over: 0.35 }, DARK: Coat = { wall: '#777d81', roof: '#5f6467', edge: '#4b5054', over: 0.1 };
const WHITE = '#dfe1de', FLOOR = 3.9;

class Hospital extends House {
  /** Windows in a band along a wall from a to b, with white boards between them. */
  private ribbon(f: ReturnType<typeof House.face>, a: number, b: number, y: number, tall: number): void {
    if (b - a < 3) return; const n = Math.max(1, Math.round((b - a) / 3.6));
    this.panel('stone', f, a, b, this.h(y), this.h(y + tall), 0.03, WHITE); this.lights(f, a, b, n, Math.min(2.5, ((b - a) / n) * 0.7), y + 0.08, y + tall - 0.08, PANE.two, undefined, 0.05);
  }
  /** A brick house up to `y`, with so many floors of windows, counted from above, on every wall long enough for them. */
  wing(p: Ring, y: number, floors: number, short = 6): void {
    for (const f of this.flatted(p, y, BRICK)) if (f.len > short) for (let i = 0; i < floors; i++) this.ribbon(f, 1.1, f.len - 1.1, y - 2.7 - i * FLOOR, 1.6);
  }
  /** The top floor, set back, with windows all round. */
  crown(p: Ring, from: number, y: number): void { for (const f of this.flatted(p, y, METAL, from - 0.4)) if (f.len > 5 && y - from > 2.4) this.ribbon(f, 0.5, f.len - 0.5, y - 2.1, 1.5); }
  /** Stairs, lifts and machines above the roofs. */
  hut([u0, v0, u1, v1]: [number, number, number, number], y: number, brick = false): void { this.flatted(box(u0, v0, u1, v1), y, brick ? BRICK : DARK); }
}

/** The outer edge of the eastern row, from south to north. */
const EAST: Ring = [[-28.4, -81.9], [-22.8, -68.5], [-15.6, -52.1], [-9.5, -40.5], [-4.9, -23.1], [0.7, -6.1], [7.1, 8.2], [12.9, 31.5], [19.3, 45.9], [26.1, 69.3], [33.5, 95.3]];
/** The same line so many metres farther in. */
const inward = (d: number): Ring => EAST.map(([u, v]) => [u - d * 0.95, v + d * 0.31]);
/** What lies between two such lines. */
const between = (a: number, b: number): Ring => [...inward(a), ...inward(b).reverse()];

export function rikshospitalet(site: Site): House {
  const m = new Hospital(site); m.deep = 14;
  // The rows on both sides of the street, and its glass roof.
  m.wing(between(0, 10.5), 12, 3); m.crown(between(1.3, 9.6), 12, 15.8);
  const west = (d: number, by = 0): Ring => [...inward(d).slice(0, -1), [16 - by, 86.4 - by], [1.7, 83.4 - by], [-4.5 + by, 86.2 - by], [-6.8 + by, 78.9], [-12.1 + by, 62.8], [-16.5 + by, 49.2], [-14 + by, 44], [-19.3 + by, 25.3], [-28.2 + by, -2], [-32.2 + by, -14.6], [-41.5 + by, -39], [-46.6 + by, -51.2], [-58.9 + by, -80.1]];
  m.wing(west(14.5), 11.5, 2); m.crown(west(15.6, 1.6), 11.5, 14.5);
  m.flatted(between(10.4, 14.6), 12.2, { wall: '#8b9296', roof: '#93aab5', edge: '#6b7276', over: 0 });
  { const a = inward(10.4), b = inward(14.6); for (let i = 1; i < a.length; i++) { const n = Math.round(Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]) / 3); for (let k = 0; k < n; k++) { const at = (l: Ring): Spot => [l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * k) / n, l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * k) / n]; m.slab('stone', House.face(at(a), at(b)), 0, 4.2, m.h(12.05), m.h(12.35), 0, 0.14, '#5d6569'); } } }
  for (const r of [[-40.5, -46, -34.5, -40], [-33.5, -66, -28.5, -57], [-30.5, -17, -24.5, -9], [-13.5, -17, -9, -10], [-3.5, 17, 1, 25], [-3.5, 62, 3, 69], [12, 62, 16.5, 69]] as const) m.hut([...r], 18.6, true);
  // The southern end, and its higher side.
  m.wing([[-67.1, -98.2], [-52.2, -104.7], [-52.3, -110.4], [-42.4, -110.4], [-40.8, -111.1], [-38.2, -104.9], [-31.8, -105.9], [-24.8, -108.7], [-25.4, -110.3], [-14.3, -115.2], [-13.6, -113.5], [-6.1, -116.7], [-2.4, -108.2], [3.1, -110.5], [6.2, -108.2], [1.1, -102.8], [-2.2, -100.7], [-9.3, -97.7], [-10.2, -95.1], [-12.7, -96.3], [-16.5, -94.6], [-17.4, -92.1], [-19.9, -93.2], [-31.2, -88.4], [-28.4, -81.9], [-38, -79], [-58.9, -80.1], [-64.4, -91.9]], 11, 3);
  m.crown([[-66, -98], [-55, -102.8], [-45.4, -80], [-57.6, -80]], 11, 15.4);
  // The arms with the wards.
  m.wing([[-22.8, -68.5], [-16.4, -69.4], [-9.4, -72.3], [-10, -73.9], [1.2, -78.7], [1.9, -77.1], [8.5, -79.9], [10.9, -74.1], [13.1, -71.8], [18.7, -74.1], [21.6, -71.8], [16.3, -66.2], [14.7, -64.9], [6.3, -61.4], [5.2, -58.7], [2.6, -59.7], [-0.8, -58.3], [-2, -55.7], [-4.7, -56.8], [-15.6, -52.1], [-22, -50], [-29, -66]], 11, 3);
  m.wing([[-4.9, -23.1], [1.6, -23.4], [8.8, -25.7], [8.3, -27.3], [19.9, -31.1], [20.4, -29.5], [27.3, -31.8], [29.2, -25.7], [31.1, -23.3], [36.8, -25.1], [39.6, -22.5], [34.8, -18.3], [32.8, -16.8], [23.4, -13.4], [22.1, -11], [19.6, -12.2], [15.9, -11], [14.7, -8.5], [12.3, -9.9], [0.7, -6.1], [-4, -5], [-10, -22]], 11, 3);
  m.wing([[7.3, 14.6], [13.9, 14.2], [21, 11.9], [20.4, 10.3], [32.1, 6.5], [32.6, 8.1], [39.5, 5.8], [41.4, 12], [43.3, 14.3], [49, 12.6], [51.9, 15.1], [45.4, 20.8], [43.1, 21.9], [35.6, 24.3], [34.4, 26.8], [31.9, 25.5], [28.1, 26.7], [26.9, 29.1], [24.5, 27.8], [12.9, 31.5], [7, 32], [2, 16]], 11, 3);
  m.wing([[19.9, 53.2], [38.5, 52.8], [38.5, 51.2], [50.8, 51], [50.8, 52.7], [57.9, 52.5], [58, 58.9], [59.1, 61.8], [65.1, 61.7], [67.1, 65], [60.6, 68], [57, 68.8], [48.9, 68.9], [47, 70.9], [45, 68.9], [41, 69], [39.1, 71.1], [37.2, 69.1], [26.1, 69.3], [18, 69], [12, 54]], 11, 3);
  // The arm in the north-east, as high as the row itself.
  m.wing([[33.5, 95.3], [40.7, 96.8], [41.1, 95.2], [53, 97.8], [52.6, 99.4], [59.6, 100.8], [58.4, 107.1], [58.8, 110.1], [64.6, 111.3], [65.8, 115.1], [63.9, 115.6], [57, 116.7], [54.3, 116.4], [47.2, 114.8], [44.9, 116.4], [43.4, 114], [39.6, 113.2], [37.2, 114.7], [35.6, 112.3], [31.3, 111.3], [23.7, 113.9], [21.4, 107], [22.6, 106.6], [19.5, 97]], 15.9, 3);
  m.hut([26, 102, 32, 109], 18.8, true);
  // The north-western house round its deep yard.
  m.wing([[-61.1, 71.8], [-52.1, 71.3], [-22.8, 61.8], [-21.5, 65.9], [-12.1, 62.8], [-6.8, 78.9], [-23.2, 84.5], [-23.2, 86.6], [-61, 86.6]], 11, 2);
  m.wing([[-61, 96.4], [-19.3, 96.4], [-17.1, 103.3], [-22.8, 105.2], [-22.7, 108.5], [-61, 108.5]], 19, 4); m.wing(box(-61, 86.4, -54.2, 96.6), 13.6, 2);
  m.wing([[-28, 84], [-23.2, 84.5], [-21.4, 90], [-15.2, 87.9], [-12.7, 95.6], [-19.3, 97.5], [-28, 97.5]], 15, 2); m.flatted(box(-54.4, 86.4, -27.8, 96.6), 4.5, DARK);
  return m;
}

export function rikshospitaletSouth(site: Site): House {
  const m = new Hospital(site); m.deep = 13;
  m.wing([[-30.9, -36.4], [32.6, -36.3], [32.6, -27], [-30.8, -27]], 14, 4);
  m.wing([[-51, -28.5], [36, -28.5], [35.9, -16.5], [30.1, -16.6], [30, -8], [-30.5, -7.8], [-50.1, -7.7], [-56.5, -22.6], [-56.4, -24.4], [-51, -24.4]], 17, 4);
  m.crown(box(-49.4, -19.4, 29, -9), 17, 19.4); m.flatted(box(-48.6, -17.6, 28.4, -12), 21.3, DARK, 19); m.hut([-14.5, -23.5, -3.5, -15.5], 22.1);
  // Round the yard, and the lower house beyond it.
  m.wing([[-30.5, -8], [-1.4, -8], [-1.4, 25.4], [-8.3, 26.9], [-17, 27.5], [-17, 22.5], [-18.5, 21.3]], 17, 4); m.wing(box(-1.5, 13, 30, 25.4), 17, 4); m.wing(box(17.5, -8.2, 30.2, 13.2), 17, 4); m.wing(box(-8.3, 25, -1.4, 36.4), 17, 4, 5); m.hut([-9, 17, -2.5, 25.2], 20);
  m.wing([[30, -8.6], [36.2, -8.6], [36.2, -4.8], [47.2, 22], [47.9, 23.5], [40.8, 24.4], [40.8, 33.4], [-1.5, 33.4], [-1.5, 25], [29.8, 25]], 14.2, 3);
  m.flatted([[37.4, -1.9], [43.1, -6], [56.5, 26.1], [50.2, 25.9], [48.4, 21.6], [46.8, 21.6]], 4.2, BRICK);
  return m;
}

export function rikshospitaletWest(site: Site): House {
  const m = new Hospital(site); m.deep = 17;
  // Four houses across and two along, with three yards between them.
  m.wing(box(-5.8, 59.4, 61.7, 81.6), 18, 4); m.crown(box(-4, 63.6, 60, 78.2), 18, 21.4);
  m.wing(box(-13, 18.7, 45, 40.9), 18, 4); m.crown(box(-11, 22.4, 43.5, 36.8), 18, 21.5);
  m.wing([[-15.5, -20], [59.1, -26.6], [60.6, -4.5], [42.9, -2.9], [0.6, 0.8], [-10.1, 1.7]], 18, 4); m.crown([[-13, -16], [57, -22.2], [58.2, -8], [-11.8, -1.8]], 18, 21.3);
  m.wing([[-15.7, -64.5], [8.7, -66.7], [33.9, -68.6], [54.6, -70], [57, -45], [39.4, -43.5], [-3.1, -39.8], [-17.6, -38.6]], 18, 4); m.crown([[-13, -60], [54.4, -66], [55.8, -48.6], [-11.6, -42.6]], 18, 21.1);
  m.wing(box(43.8, 18, 61.7, 60), 19.9, 4); m.wing([[42.9, -5], [60.5, -6], [61.7, 19], [43.9, 19]], 19.9, 4); m.wing([[39.3, -44], [57, -46], [59.2, -25], [41, -24.6]], 19.9, 4);
  m.wing(box(-13.1, 40, 1.4, 83.7), 18, 4); m.wing([[-10.1, 0], [0.6, 0], [1.3, 19], [-9.4, 19]], 18, 4); m.wing([[-16.7, -40], [-3.1, -40.4], [-1.4, -20.6], [-15.1, -19]], 18, 4); m.crown(box(-10.5, 41.5, -0.6, 62), 18, 20.6);
  m.wing([[-24.6, -10], [-15.1, -10.5], [-9.6, -1], [-9.4, 16.7], [-21.3, 16.7], [-22.3, 0.6]], 21, 4); m.wing(box(-22.7, 23.5, -12.9, 31.4), 20.6, 4); m.wing(box(-22.6, 69, -12.9, 79.5), 20.8, 4);
  m.wing([[-29.5, -40.7], [-28.6, -51], [-34.1, -51.4], [-28.5, -61.6], [-15, -61.6], [-17, -39]], 20.6, 4); m.wing([[46, -75.6], [54.2, -75.7], [54.9, -63], [46, -64]], 17, 4);
  // The arm towards the south, with its high thin gable, and the one towards the north.
  m.wing([[-61.8, -88.9], [-59, -94.1], [-54.6, -95.5], [-52.9, -101.4], [-32.4, -95.9], [-31, -100.8], [-31.7, -108.3], [-34.2, -123.3], [-33.5, -129.6], [-26.3, -130.1], [-26.9, -137], [-23.8, -139.3], [-20.2, -132.5], [-19.7, -130.2], [-16.9, -100.1], [-16, -76], [-15.7, -61], [-28.5, -61], [-29.7, -74.8], [-30.4, -79.6], [-56, -86.5]], 17, 4);
  m.flatted([[-26.9, -137], [-23.8, -139.2], [-22.2, -136.2], [-22.2, -134.8], [-26.7, -134.8]], 19.6, BRICK);
  m.wing([[-9.3, 83], [-1.4, 90.7], [-3.5, 97.3], [5.5, 100.3], [4.6, 103.2], [-1.1, 101.4], [-4.6, 112.4], [1.3, 114.2], [-0.6, 119.6], [-6.4, 117.9], [-8.4, 124.3], [-15.6, 122], [-20.1, 138.1], [-25.5, 135.6], [-28.9, 139.2], [-35.3, 132.7], [-26.6, 122.7], [-17.3, 93.8], [-22.5, 92.2], [-21.6, 89.3], [-9.3, 89.1]], 21, 3);
  // Where the helicopters land: a disc on a tower with lifts, and a way across.
  const [u, v] = [-41.9, 118.2], round = (r: number): Ring => Array.from({ length: 28 }, (_, i) => [u + Math.cos((i / 28) * 2 * Math.PI) * r, v + Math.sin((i / 28) * 2 * Math.PI) * r]), deck: Coat = { wall: '#8d9396', roof: '#4d5357', edge: '#d3d6d5', over: 0.1 };
  m.flatted(round(16.3), 45, deck, 43.7); m.flatted(box(-41.5, 92, -34.5, 104), 45, deck, 44); m.flatted(box(-43.5, 86, -30.5, 94.2), 48.9, { wall: '#d5d8d7', roof: '#85898b', edge: '#a9adae', over: 0.05 });
  for (const [a, b] of [[-8, -8], [8, -8], [8, 8], [-8, 8]]) m.post(u + a, v + b, site.ground - 14, m.h(43.8), 0.7, '#b9bdbd', 10);
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * Math.PI, b = ((i + 1) / 28) * 2 * Math.PI, p = (r: number, t: number): Spot => [u + Math.cos(t) * r, v + Math.sin(t) * r]; if (Math.sin((a + b) / 2) > -0.9) m.slab('stone', House.face(p(10, a), p(10, b)), 0, 2.26, m.h(44.8), m.h(45.08), 0, 0.35, '#e8c94a'); }
  { const w = 0.6; for (const r of [[u - 3, v - 4, u - 3 + w * 2, v + 4], [u + 3 - w * 2, v - 4, u + 3, v + 4], [u - 3, v - w, u + 3, v + w]]) m.box('stone', r as [number, number, number, number], m.h(44.7), m.h(45.09), '#f1f1ec', 1, false); }
  return m;
}
