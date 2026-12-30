import * as THREE from 'three';
import { front, bar, length, lerp, type Kit3, type Spot, type V3 } from './kit';
import { onTjuvholmen, within } from './land';
import { NAMES, type Skin } from './surfaces';

/**
 * Astrup Fearnley Museet by Renzo Piano, 2012: three houses of timber on two sides of a canal, under one roof of glass, a piece of a
 * great curved surface that comes down almost to the lawn. The three pieces of the roof have the outlines OSM gives them, and their
 * curve is a second degree surface laid through the laser's points, a few centimetres off for most of them (21 for the north one).
 */
interface Roof { p: Spot[]; x: number; z: number; k: readonly number[] }
const ring = (s: string): Spot[] => s.split(' ').map((q) => q.split(',').map(Number) as unknown as Spot);
export const ROOFS: Record<'north' | 'east' | 'west', Roof> = {
  north: { p: ring('-345.7,1266.5 -328.5,1249 -368.7,1228.1 -392.2,1269.8 -366.4,1301.1 -359.8,1294.6 -366,1287.3'), x: -359.1, z: 1270.4, k: [23.9364, -0.8521, -1.9205, -0.5829, -0.8401, -0.3497] },
  east: { p: ring('-359.8,1294.6 -366.4,1301.1 -375.8,1310.8 -379.9,1315 -390.7,1326.1 -376.2,1331.5 -307.4,1294.7 -325.4,1259.3'), x: -360.2, z: 1303.1, k: [16.2511, -1.6767, -2.903, -0.2855, -0.3657, -0.1882] },
  west: { p: ring('-379.9,1315 -375.8,1310.8 -388.9,1306 -386.2,1303.3 -410.9,1294.4 -436.9,1340.5 -423,1345.7 -389.5,1311.5'), x: -396.8, z: 1315.8, k: [16.5693, -0.1076, -2.1358, -0.5455, -0.8067, -0.3576] },
};
export const roofY = ({ x: cx, z: cz, k }: Roof, x: number, z: number): number => { const u = (x - cx) / 10, v = (z - cz) / 10; return k[0] + k[1] * u + k[2] * v + k[3] * u * u + k[4] * u * v + k[5] * v * v; };
/** Along the canal and across it: the beams lie across. */
const S = [0.7071, -0.7071] as const, T = [0.7071, 0.7071] as const;
const at = (s: number, t: number): Spot => [s * S[0] + t * T[0], s * S[1] + t * T[1]];
const STEEL = '#e3e7e8', THICK = 0.18;

/** The stretches of a line across the canal, `s` along it, that lie within an outline. */
function across(p: readonly Spot[], s: number): [number, number][] {
  const cuts: number[] = [];
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], sa = a[0] * S[0] + a[1] * S[1], sb = b[0] * S[0] + b[1] * S[1]; if (sa > s !== sb > s) { const q = lerp(a, b, (s - sa) / (sb - sa)); cuts.push(q[0] * T[0] + q[1] * T[1]); } });
  cuts.sort((a, b) => a - b); const out: [number, number][] = []; for (let i = 1; i < cuts.length; i += 2) out.push([cuts[i - 1], cuts[i]]); return out;
}
const clip = (p: Spot[], a: number, b: number, c: number): Spot[] => { const out: Spot[] = []; p.forEach((q, i) => { const r = p[(i + 1) % p.length], d = a * q[0] + b * q[1] - c, e = a * r[0] + b * r[1] - c; if (d <= 0) out.push(q); if (d * e < 0) out.push(lerp(q, r, d / (d - e))); }); return out; };

/** The glass, in pieces of 3 m that follow the curve, with panes of 1.5 m by 1 m in its texture. */
export function glass(): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  for (const r of Object.values(ROOFS)) {
    const s = r.p.map((q) => q[0] * S[0] + q[1] * S[1]), t = r.p.map((q) => q[0] * T[0] + q[1] * T[1]), D = 3;
    for (let i = Math.floor(Math.min(...s) / D); i * D < Math.max(...s); i++) for (let j = Math.floor(Math.min(...t) / D); j * D < Math.max(...t); j++) {
      const p = clip(clip(clip(clip(r.p, -S[0], -S[1], -i * D), S[0], S[1], (i + 1) * D), -T[0], -T[1], -j * D), T[0], T[1], (j + 1) * D); if (p.length < 3) continue;
      for (const f of THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
        const q = f.map((n) => p[n]), up = (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) > 0 ? q : [q[0], q[2], q[1]];
        for (const [x, z] of up) { const gx = (roofY(r, x + 0.5, z) - roofY(r, x - 0.5, z)), gz = roofY(r, x, z + 0.5) - roofY(r, x, z - 0.5), l = Math.hypot(gx, 1, gz); pos.push(x, roofY(r, x, z), z); nor.push(-gx / l, 1 / l, -gz / l); uv.push((x * S[0] + z * S[1]) / 6, (x * T[0] + z * T[1]) / 6); }
      }
    }
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
}

/** A wall whose top follows the roof, `under` metres below it. `y0` is its foot. */
function wall(k: Kit3, r: Roof, a: Spot, b: Spot, skin: Skin, out: V3, y0: number, { under = 0.75, top = Infinity, storey = 0, foot = y0, from = 0, to = 1, off = 0 }: { under?: number; top?: number; storey?: number; foot?: number; from?: number; to?: number; off?: number } = {}): void {
  const l = length(a, b), n = Math.max(1, Math.ceil((l * (to - from)) / 3)), o = Math.hypot(out[0], out[2]) || 1, pts = Array.from({ length: n + 1 }, (_, i): Spot => { const q = lerp(a, b, from + ((to - from) * i) / n); return [q[0] + (out[0] / o) * off, q[1] + (out[2] / o) * off]; });
  const y = pts.map(([x, z]) => Math.min(top, roofY(r, x, z) - under)); if (Math.max(...y) < y0 + 0.2) return;
  const face: V3[] = [[pts[0][0], y0, pts[0][1]], [pts[n][0], y0, pts[n][1]], ...pts.map(([x, z], i): V3 => [x, Math.max(y0 + 0.05, y[i]), z]).reverse()];
  k.from = [a[0], foot, a[1]]; k.face(skin, face, out, '#ffffff', { tall: storey ? storey / 3.5 : 1 });
}

const HOUSES = {
  north: ring('-371.5,1285.4 -386.3,1267.9 -365.4,1231.7 -356,1237 -356.8,1238.4 -351.6,1241.3 -345.9,1244.5 -344.8,1243.3 -338.2,1251.7'),
  east: ring('-373.1,1326.8 -381.4,1323.7 -375.5,1317.8 -325.2,1267.4 -320.4,1273.8 -323.1,1276.6 -310.6,1293 -342.2,1310.2'),
  west: ring('-431.3,1337 -409.8,1299.3 -392.1,1305.7 -397.3,1310.7 -394.4,1311.9 -422.3,1340'),
};
const outward = (p: readonly Spot[], a: Spot, b: Spot): V3 => { const n: V3 = [b[1] - a[1], 0, a[0] - b[0]], m = lerp(a, b, 0.5), l = Math.hypot(n[0], n[2]) || 1; return within(p as [number, number][], m[0] + (n[0] / l) * 0.3, m[1] + (n[2] / l) * 0.3) ? [-n[0], 0, -n[2]] : n; };

export function* museum(k: Kit3, ground: (x: number, z: number) => number): Generator<void> {
  const low = (a: Spot, b: Spot): number => Math.min(ground(...a), ground(...b), ground(...lerp(a, b, 0.5))) - 0.4;
  // The north house: five storeys of offices, with halls of glass where the boards stand apart.
  { const r = ROOFS.north, p = HOUSES.north;
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], out = outward(p, a, b), l = length(a, b), y0 = low(a, b);
      if (l < 3) { wall(k, r, a, b, 'timber', out, y0, { under: 1 }); return; }
      wall(k, r, a, b, 'offices', out, y0, { under: 1, storey: 3.55, foot: 6.2 });
      wall(k, r, a, b, 'shop', out, y0, { top: 5.9, off: 0.05, foot: 2.9 });
      if (l > 7) wall(k, r, a, b, 'hall', out, 20.4, { under: 1.3, off: 0.06, from: 0.12, to: 0.88 });
      for (const t of l > 12 ? [0.02, 0.5, 0.98] : [0.5]) { const q = lerp(a, b, t), n = Math.hypot(out[0], out[2]); bar(k, [q[0] + (out[0] / n) * 0.1 - (b[0] - a[0]) / l, y0, q[1] + (out[2] / n) * 0.1 - (b[1] - a[1]) / l], [q[0] + (out[0] / n) * 0.1 + (b[0] - a[0]) / l, y0, q[1] + (out[2] / n) * 0.1 + (b[1] - a[1]) / l], 0.25, Math.max(1, roofY(r, ...q) - 1.1 - y0), '#ffffff', 'timber'); }
    }); }
  yield;
  // The museum on the island: closed walls of timber, a hall of glass where the bridge lands, the café along the lawn.
  { const r = ROOFS.east, p = HOUSES.east, by = (i: number): [Spot, Spot, V3] => { const a = p[i], b = p[(i + 1) % p.length]; return [a, b, outward(p, a, b)]; };
    p.forEach((_, i) => { const [a, b, out] = by(i); wall(k, r, a, b, i === 2 || i === 3 ? 'warm' : 'timber', out, low(a, b)); });
    { const [a, b, out] = by(2), l = length(a, b), y0 = low(a, b); wall(k, r, a, b, 'hall', out, y0, { off: 0.08, from: 6.5 / l, to: 18 / l, foot: 2.9 }); wall(k, r, a, b, 'shop', out, y0, { off: 0.07, from: 24 / l, to: 38 / l, top: 5.6, foot: 2.9 }); }
    { const [a, b, out] = by(7), l = length(a, b); wall(k, r, a, b, 'shop', out, low(a, b), { off: 0.07, from: 3 / l, to: 0.96, top: 5.9, foot: 2.9 }); wall(k, r, a, b, 'hall', out, 6.6, { off: 0.07, from: 0.42, to: 0.55 }); }
    { const [a, b, out] = by(6), l = length(a, b); wall(k, r, a, b, 'shop', out, low(a, b), { off: 0.07, from: 0.4, to: 1 - 1.5 / l, top: 5.4, foot: 2.9 }); }
    // The screen with the name, before the end wall.
    const c: Spot = [-318.6, 1266.2], d: Spot = [-324.4, 1260.6], y = ground(-321, 1264), n: V3 = [0.695, 0, -0.719];
    front(k, c, d, y - 0.3, y + 6, 'timber', n, { css: '#d3d4d2' }); front(k, c, d, y - 0.3, y + 6, 'timber', [-n[0], 0, -n[2]], { css: '#d3d4d2' });
    k.sign(NAMES.museum.cell, [c[0] + n[0] * 0.12 - 0.5, y + 4.2, c[1] + n[2] * 0.12 - 0.45], [d[0] - c[0], d[1] - c[1]], 6.8, 6.8 / NAMES.museum.wide); }
  yield;
  // And the west house by the broad stairs, on a foot of glass.
  { const r = ROOFS.west, p = HOUSES.west;
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], out = outward(p, a, b), l = length(a, b), y0 = low(a, b);
      wall(k, r, a, b, 'timber', out, y0);
      if (i === 5) wall(k, r, a, b, 'hall', out, y0, { off: 0.07, from: 0.12, to: 0.88, top: 8.6 });
      if (i === 4 || i === 1) wall(k, r, a, b, 'shop', out, y0, { off: 0.07, from: 1.5 / l, to: 1 - 1.5 / l, top: Math.max(5.9, y0 + 3), foot: 2.9 });
      if (i === 1) { const n = Math.hypot(out[0], out[2]); wall(k, r, a, b, 'hall', out, 8.4, { off: 0.08, from: 0.55, to: 0.95, top: 11 }); const left = lerp(a, b, 0.1), right = lerp(a, b, 0.9), turn = (right[0] - left[0]) * -out[2] + (right[1] - left[1]) * out[0] > 0; const [q, w] = turn ? [right, left] : [left, right]; k.sign(NAMES.museum.cell, [q[0] + (out[0] / n) * 0.15, 6.4, q[1] + (out[2] / n) * 0.15], [w[0] - q[0], w[1] - q[1]], 9, 9 / NAMES.museum.wide); }
    }); }
  yield;
  yield* steel(k, ground);
  for (const p of Object.values(HOUSES)) k.bulk(p, 1, 9);
  k.bulk(HOUSES.north, 9, 20);
}

/** Beams across the canal every 5.6 m, lighter ones along it, the white edge, and columns wherever a beam reaches out over open ground. */
function* steel(k: Kit3, ground: (x: number, z: number) => number): Generator<void> {
  const walls = Object.values(HOUSES), indoors = (x: number, z: number): boolean => walls.some((p) => within(p as [number, number][], x, z));
  for (const r of Object.values(ROOFS)) {
    const s = r.p.map((q) => q[0] * S[0] + q[1] * S[1]), s0 = Math.min(...s), s1 = Math.max(...s), n = Math.round((s1 - s0) / 5.6), step = (s1 - s0) / n;
    for (let i = 0; i < n; i++) for (const [t0, t1] of across(r.p, s0 + (i + 0.5) * step)) {
      if (t1 - t0 < 3) continue;
      const line = s0 + (i + 0.5) * step, m = Math.ceil((t1 - t0) / 4), q = Array.from({ length: m + 1 }, (_, j) => at(line, t0 + ((t1 - t0) * j) / m));
      const deep = (j: number): number => 0.35 + 0.55 * Math.sin((Math.PI * Math.min(m - 0.4, Math.max(0.4, j))) / m);
      for (let j = 0; j < m; j++) { const [a, b] = [q[j], q[j + 1]], ya = roofY(r, ...a) - THICK, yb = roofY(r, ...b) - THICK, da = deep(j), db = deep(j + 1), w = 0.13;
        for (const e of [w, -w]) k.face('plain', [[a[0] + S[0] * e, ya - da, a[1] + S[1] * e], [b[0] + S[0] * e, yb - db, b[1] + S[1] * e], [b[0] + S[0] * e, yb, b[1] + S[1] * e], [a[0] + S[0] * e, ya, a[1] + S[1] * e]], [S[0] * e, 0, S[1] * e], STEEL);
        k.face('plain', [[a[0] + S[0] * w, ya - da, a[1] + S[1] * w], [b[0] + S[0] * w, yb - db, b[1] + S[1] * w], [b[0] - S[0] * w, yb - db, b[1] - S[1] * w], [a[0] - S[0] * w, ya - da, a[1] - S[1] * w]], [0, -1, 0], STEEL, { k: 0.8 }); }
      for (const t of [t0 + 1.1, t1 - 1.1]) { const [x, z] = at(line, t), y = roofY(r, x, z) - 0.6, g = ground(x, z); if (!indoors(x, z) && onTjuvholmen(x, z) && g > 1 && y - g > 3) { k.rod([x, g, z], [x, y, z], 0.17, STEEL, 8, 0.12); k.rod([x, g, z], [x, g + 0.12, z], 0.3, '#9aa0a2', 8); } }
    }
    yield;
    // Lighter ones along the canal: only where they are seen from below, out over the edges.
    const t = r.p.map((q) => q[0] * T[0] + q[1] * T[1]);
    for (let v = Math.ceil(Math.min(...t) / 1.5) * 1.5; v < Math.max(...t); v += 1.5) for (let u = s0; u < s1; u += 2.8) {
      const a = at(u, v), b = at(Math.min(s1, u + 2.8), v); if (!within(r.p as [number, number][], ...a) || !within(r.p as [number, number][], ...b) || (indoors(...a) && indoors(...b))) continue;
      const ya = roofY(r, ...a) - 0.3, yb = roofY(r, ...b) - 0.3; for (const e of [1, -1]) k.face('plain', [[a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], yb + 0.24, b[1]], [a[0], ya + 0.24, a[1]]], [T[0] * e, 0, T[1] * e], STEEL, { k: 0.92 });
    }
    yield;
    r.p.forEach((a, i) => { const b = r.p[(i + 1) % r.p.length], m = Math.ceil(length(a, b) / 3), o = outward(r.p, a, b); for (let j = 0; j < m; j++) { const c = lerp(a, b, j / m), d = lerp(a, b, (j + 1) / m), yc = roofY(r, ...c), yd = roofY(r, ...d); for (const e of [1, -1]) k.face('plain', [[c[0], yc - 0.3, c[1]], [d[0], yd - 0.3, d[1]], [d[0], yd + 0.05, d[1]], [c[0], yc + 0.05, c[1]]], [o[0] * e, 0, o[2] * e], STEEL); } });
    yield;
  }
}

/** Tjuvtitten, the lift tower on Albert Nordengens plass: 54 m of white steel and glass, and a mast. */
export function tower(k: Kit3, y0: number): void {
  const x = -412.9, z = 1280.1, R = 1.75, N = 8, H = 54, on = (i: number, r = R): Spot => [x + Math.cos((i / N) * Math.PI * 2) * r, z + Math.sin((i / N) * Math.PI * 2) * r], white = '#eef1f1';
  const wide = (y: number): number => R * (y > H - 6 ? 1 - ((y - H + 6) / 6) * 0.22 : 1), P = (i: number, y: number): V3 => { const q = on(i, wide(y)); return [q[0], y0 + y, q[1]]; };
  for (let i = 0; i < N; i += 2) { k.rod(P(i, 0), P(i, H - 6), 0.11, white, 6); k.rod(P(i, H - 6), P(i, H), 0.1, white, 6); }
  const floors = 14, step = H / floors;
  for (let f = 1; f <= floors; f++) for (let i = 0; i < N; i++) k.rod(P(i, f * step), P(i + 1, f * step), 0.07, white, 4);
  for (let f = 0; f < floors; f++) for (let i = 0; i < N; i += 2) { k.rod(P(i + (f % 2) * 2, f * step), P(i + 2 - (f % 2) * 2, (f + 1) * step), 0.055, white, 4); }
  for (let i = 0; i < N; i++) { const a = on(i, R + 0.16), b = on(i + 1, R + 0.16); k.face('plain', [[a[0], y0 + 2.4, a[1]], [b[0], y0 + 2.4, b[1]], [b[0], y0 + H - 6, b[1]], [a[0], y0 + H - 6, a[1]]], [(a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z], '#dfeef2', { part: 'clear' }); }
  // The lift, on its way up, and the curved wall with the door.
  const car = Array.from({ length: 8 }, (_, i): Spot => on(i, 1.15)); k.block('hall', car, y0 + 19, y0 + 21.8, '#ffffff', ['plain', '#d5d9da']); k.lid('plain', car, y0 + 19, '#b9bec0', { part: 'wall' });
  for (let i = 1; i < 6; i++) { const a = on(i, R + 0.3), b = on(i + 1, R + 0.3); for (const e of [1, -1]) k.face('plain', [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y0 + 2.5, b[1]], [a[0], y0 + 2.5, a[1]]], [((a[0] + b[0]) / 2 - x) * e, 0, ((a[1] + b[1]) / 2 - z) * e], '#f0f1ef'); }
  k.rod([x, y0 + H - 0.5, z], [x, y0 + H + 9, z], 0.16, white, 6, 0.09); k.rod([x, y0 + H + 9, z], [x, y0 + H + 17, z], 0.07, white, 4, 0.03);
  k.bulk(car, y0 - 1, y0 + H);
}
