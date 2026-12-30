import { GROUND } from './levels';

/**
 * The land of Tjuvholmen: Odden, which hangs on to Aker brygge, and the islets Holmen and Skjæret with canals between them. Outlines
 * are OSM's, heights the laser's. Nothing here needs a browser, as the ground under feet and wheels and the painter of the ground
 * (ground.ts, in a worker) ask it too. The side towards Aker brygge is the harbour's own: see ../vestbanen/plan.ts.
 */
export type Spot = [x: number, z: number];
const ring = (s: string): Spot[] => s.split(' ').map((q) => q.split(',').map(Number) as Spot);
/** The lowest a quay lies here, the sea, and how far down its bottom is. */
export const EDGE = 2.2, SEA = 0.3, DEEP = -3;

export const HOLMEN = ring('-328.5,1249.1 -347,1233.4 -362.8,1223.6 -367.9,1220.9 -373.2,1218.1 -382.2,1205.1 -385.7,1200.1 -399.1,1183.2 -403.2,1179 -409.9,1173.6 -420,1165.8 -429.4,1163.3 -438.9,1162.3 -441.1,1162.9 -442.9,1164 -447.3,1167.8 -434.5,1184.2 -442.1,1191.5 -461.2,1196.9 -462.5,1191.7 -515.8,1206.6 -515.3,1208.8 -517.1,1209.3 -503.5,1258.3 -515.6,1263.2 -519.8,1257.4 -523.2,1259.2 -526,1253 -531.3,1255.1 -514,1295.4 -507.5,1292.4 -498.4,1312.1 -504.2,1317.9 -500.6,1325.9 -513.3,1336.9 -520.3,1333.5 -524.3,1337.9 -496.4,1368.9 -486.7,1351.2 -479.6,1344.5 -472.7,1348.4 -481.6,1363.8 -464.1,1373.6 -463.4,1372.3 -460.4,1374.1 -463.3,1379 -459.3,1381.2 -424.2,1345.4 -389.9,1310.8 -334.7,1255.2');
export const SKJAERET = ring('-284.8,1272.5 -314.2,1257.1 -321.7,1253.2 -328.4,1260 -380,1313.1 -382.1,1315.4 -384.5,1314.9 -386.3,1316.4 -387.5,1319.2 -387.9,1321.4 -387.3,1322.3 -391.1,1326.2 -387.2,1328 -387.2,1331.2 -388.5,1336.5 -390.1,1341.2 -392.9,1345.7 -396.9,1350.4 -401.3,1354.6 -407.4,1358.4 -412,1357.2 -416.2,1355 -418.2,1351.8 -420.6,1347.7 -421.8,1347.7 -425.3,1354.2 -425.8,1357.1 -425.4,1358.4 -423.2,1359.3 -338.7,1378.6 -337.1,1378');
/** The shore of Odden from the head of Filipstad's basin round to where the harbour's own coast begins, with the water on its right. */
export const ODDEN = ring('-296.2,1035 -313,1050 -312.2,1050.9 -381.1,1110.8 -378.8,1111.4 -378.5,1114.8 -383.8,1119.3 -391.5,1125.3 -393.8,1127.9 -399.5,1133 -397.8,1135.2 -390.3,1137.1 -390,1144.1 -396.6,1146.4 -391.3,1154.4 -386.5,1158.4 -380.1,1160.9 -376.6,1161.1 -355.1,1187.4 -332.2,1217.2 -311.6,1229.7 -309.3,1226.2 -298.8,1231.8 -271.5,1246.1');
/** Filipstadkaia across the basin, as far as it is seen from here. */
export const FILIPSTAD = ring('-500,1121.7 -312,1016.3 -296.2,1035');
/** The land behind the shore of Odden, up to the harbour's. */
const BEHIND = ring('-240,1200 -240,1000 -259,1009 -300,1012');
const MAINLAND: Spot[] = [...ODDEN, ...BEHIND];
/** What is paved wherever the map has no lawn. */
export const FLOORS: number[][] = [HOLMEN, SKJAERET, MAINLAND].map((p) => p.flat());
/** The gravel beach on Skjæret, along the water. */
export const BEACH = SKJAERET.slice(11, 24), BANK = 9;

/** Everything from the shore of Odden out to where the ground is far below, islets and all. */
const AROUND: Spot[] = [...FILIPSTAD, ...ODDEN.slice(1), [-271.5, 1430], [-560, 1430], [-560, 1215], [-507.7, 1154.7]];

const area = (p: readonly Spot[]): number => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
export const within = (p: readonly Spot[], x: number, z: number): boolean => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};
/** An outline with every corner moved in by `d`, or out if it is less than nothing. */
export function shrink(p: readonly Spot[], d: (i: number) => number, closed = true): Spot[] {
  const way = area(p) > 0 ? 1 : -1;
  return p.map(([x, z], i) => {
    const a = closed || i ? p[(i + p.length - 1) % p.length] : undefined, b = closed || i < p.length - 1 ? p[(i + 1) % p.length] : undefined;
    const n = (q: Spot, r: Spot): Spot => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(-(r[1] - q[1]) / l) * way, ((r[0] - q[0]) / l) * way]; };
    const u = n(a ?? [x, z], a ? [x, z] : b!), v = b ? n([x, z], b) : u, k = d(i) / Math.max(0.5, 1 + u[0] * v[0] + u[1] * v[1]);
    return [x + (u[0] + v[0]) * k, z + (u[1] + v[1]) * k];
  });
}
export const off = (p: readonly Spot[], x: number, z: number, closed = false): number => {
  let far = Infinity;
  for (let i = closed ? 0 : 1; i < p.length; i++) { const [ax, az] = p[(i + p.length - 1) % p.length], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); far = Math.min(far, Math.hypot(ax + dx * t - x, az + dz * t - z)); }
  return far;
};

/** What is cut out of the painted ground: the water and a little of the land round it, under the coping of the quays. Its dots are up to half a metre. */
export const HOLES: number[][] = (() => {
  const under = 0.9, islet = (p: Spot[]): Spot[] => shrink(p, (i) => (p === SKJAERET && i >= 11 && i < 24 ? BANK - 0.6 : under)), odden = shrink([...ODDEN, ...BEHIND], () => under).slice(1, ODDEN.length);
  // One shape: round the water one way and round the islets the other, so that they stay.
  const turned = (p: Spot[], way: number): number[] => (Math.sign(area(p)) === way ? p : [...p].reverse()).flat();
  return [turned([[-500.4, 1120.9], [-311.8, 1015.1], [-295.3, 1034.4], ...odden, [-271.5, 1430], [-560, 1430], [-560, 1215], [-507.7, 1154.7]], 1), turned(islet(HOLMEN), -1), turned(islet(SKJAERET), -1)];
})();

/** A bridge: its outline, the ends of its middle line with their heights, how much it arches, and what it is. */
export interface Bridge { p: Spot[]; a: Spot; b: Spot; y0: number; y1: number; arch: number; make: 'wood' | 'stone' | 'red'; /** Metres between the railings. */ wide: number; /** So far from either end it is still level, as it lies on the quay there. */ flat: readonly [number, number] }
const span = (make: Bridge['make'], ax: number, az: number, bx: number, bz: number, wide: number, y0: number, y1: number, arch = 0, flat: readonly [number, number] = [0, 0]): Bridge => {
  const l = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / l) * (wide / 2), nz = ((bx - ax) / l) * (wide / 2);
  return { make, flat, a: [ax, az], b: [bx, bz], y0, y1, arch, wide, p: [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]] };
};
export const BRIDGES: Bridge[] = [
  span('stone', -347.6, 1185.6, -368.9, 1222.2, 14.5, 3.68, 4.04, 0.6), // Tjuvholmen allé
  span('wood', -295.9, 1231.2, -320.2, 1255.5, 4.2, 2.92, 2.62, 0.6), // Strandpromenaden
  span('wood', -333, 1252.6, -326.2, 1259.2, 4.2, 2.48, 2.82, 0.2),
  span('wood', -379.6, 1296.6, -370.9, 1305, 8.5, 2.48, 2.84, 0.2), // to the door of the museum
  span('wood', -390.4, 1307.7, -377, 1313.2, 3.8, 2.4, 2.88, 0.2),
  span('red', -261.2, 1012.4, -233.4, 997.2, 4.4, 2.2, 2.2, 1.2, [3.1, 4.7]), // over the canal to Aker brygge
  span('red', -235.8, 1139.3, -206.4, 1129.8, 4.4, 2.2, 2.2, 1.2, [3.3, 1.8]),
];
/** The bathing jetties off Kavringen brygge. */
export const JETTIES: { p: Spot[]; y: number }[] = [
  { p: ring('-474.7,1377.9 -487.8,1370.3 -489.5,1373.2 -476.4,1380.8'), y: 0.9 }, { p: ring('-462.6,1384.8 -473.5,1378.5 -474.3,1379.9 -485.6,1399.5 -481.3,1403.6'), y: 0.9 },
];
export const bridgeY = (d: Bridge, x: number, z: number): number => { const dx = d.b[0] - d.a[0], dz = d.b[1] - d.a[1], l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, (((x - d.a[0]) * dx + (z - d.a[1]) * dz) / l - d.flat[0]) / (l - d.flat[0] - d.flat[1]))); return d.y0 + (d.y1 - d.y0) * t + d.arch * 4 * t * (1 - t); };

const X0 = -540, X1 = -200, Z0 = 995, Z1 = 1430;
/** Is this on Tjuvholmen, where the harbour of Aker brygge has nothing laid? */
export const onTjuvholmen = (x: number, z: number): boolean => x > X0 && x < -235 && z > Z0 && z < Z1 && (within(HOLMEN, x, z) || within(SKJAERET, x, z) || within(MAINLAND, x, z));
/** The height of the ground, given what the map has there: undefined where this place has no say. */
export function tjuvholmen(x: number, z: number, ground: number): number | undefined {
  if (x < X0 || x > X1 || z < Z0 || z > Z1) return undefined;
  let deck = -Infinity;
  for (const b of BRIDGES) if (Math.abs(x - (b.a[0] + b.b[0]) / 2) < 30 && Math.abs(z - (b.a[1] + b.b[1]) / 2) < 30 && within(b.p, x, z)) deck = Math.max(deck, bridgeY(b, x, z));
  if (x > -271.5) return deck > -Infinity && deck > ground - 1.5 ? Math.max(deck, ground) : undefined;
  if (within(SKJAERET, x, z)) { const d = off(BEACH, x, z); return Math.max(deck, d < BANK ? shore(d, Math.max(ground, EDGE)) : Math.max(ground, EDGE)); }
  if (within(HOLMEN, x, z) || within(MAINLAND, x, z)) return Math.max(ground, EDGE, deck);
  if (!within(AROUND, x, z)) return undefined;
  if (deck > -Infinity) return deck;
  for (const j of JETTIES) if (within(j.p, x, z)) return j.y;
  return Math.min(ground, DEEP);
}
/** The beach, so many metres from the water, below land of a height. */
export const shore = (d: number, top: number): number => { const t = Math.max(0, Math.min(1, d / BANK)); return SEA - 0.25 + (top - SEA + 0.25) * t * (1.35 - 0.35 * t); };

/** Puts the true ground into the map's grid, (n + 1)^2 heights over one chunk. `edge` says how far a place is from the harbour's quay, which is level. */
export function raise(h: Float32Array, n: number, x0: number, z0: number, size: number, edge: (x: number, z: number) => number): void {
  if (x0 > X1 || x0 + size < X0 || z0 > Z1 || z0 + size < Z0) return;
  const g = size / n, at = (x: number, z: number): number => { const i = Math.round((x - GROUND.x0) / 10), j = Math.round((z - GROUND.z0) / 10); return i < 0 || j < 0 || i >= GROUND.nx || j >= GROUND.nz ? 0 : GROUND.h[j * GROUND.nx + i] / 10; };
  const NEAR = [-g, 0, g];
  for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) {
    const x = x0 + i * g, z = z0 + j * g;
    if (x <= X0 || x >= -235 || z < 1010 || z > 1400) continue;
    const here = onTjuvholmen(x, z);
    // Also the corners just outside, so that the ground does not begin to dip before the edge, where it is cut off.
    if (!here && !NEAR.some((a) => NEAR.some((b) => onTjuvholmen(x + a, z + b)))) continue;
    let y = at(x, z);
    if (!y) { const q = NEAR.flatMap((a) => NEAR.map((b) => at(x + a, z + b))).filter(Boolean); y = q.length ? q.reduce((s, v) => s + v, 0) / q.length : EDGE + 0.4; }
    const d = edge(x, z);
    h[k] = Math.max(EDGE, d < 15 ? EDGE : EDGE + (y - EDGE) * Math.min(1, (d - 15) / 22));
  }
}
