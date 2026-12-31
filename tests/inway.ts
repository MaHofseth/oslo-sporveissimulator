/**
 * What stands in a train's way of all that the special places (areas.ts) and the metro's structures draw: for inway.test.ts, and for looking for more of the same by hand.
 * Every place is put up as somebody who rides along all the tracks would have it, and each triangle near a track is held against the room of a train there.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import type { NetworkData } from '../src/map';
import { withMetro } from '../src/sim/metrolines';
import { Areas, type Area } from '../src/world/areas';
import { finished } from '../src/world/turns';

/** Half the width of a train of the metro and of a tram, and from where to where over the rails nothing may be, a little inside the real ones. */
export const HALF = { metro: 1.45, tram: 1.2 } as const, LOW = 0.25, HIGH = 3.4;
/** Metres of track looked at in one go, and between the stops where the places round are put up. */
const STEP = 1, STOPS = 150, C = 5;

/** Something in the way: whose it is, where, which track, how far into the train it reaches from the side, and from where to where over the rails. */
export interface Hit { what: string; x: number; z: number; edge: number; way: 'metro' | 'tram'; tunnel: boolean; by: number; low: number; high: number; n: number }
interface Slice { x: number; y: number; z: number; dx: number; dz: number; climb: number; edge: number; half: number; metro: boolean; tunnel: boolean }

export const network = (): NetworkData => withMetro(JSON.parse(readFileSync('public/map/network.json', 'utf8')));

/** The tracks in pieces of a metre, each with its middle. */
export function slices(net: NetworkData): Slice[] {
  const out: Slice[] = [];
  net.edges.forEach((e, edge) => { for (let i = 1; i < e.y.length; i++) {
    const [ax, az, bx, bz] = e.p.slice(i * 2 - 2, i * 2 + 2), l = Math.hypot(bx - ax, bz - az); if (l < 0.01) continue; const n = Math.max(1, Math.round(l / STEP));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; out.push({ x: ax + (bx - ax) * t, y: e.y[i - 1] + (e.y[i] - e.y[i - 1]) * t, z: az + (bz - az) * t, dx: (bx - ax) / l, dz: (bz - az) / l, climb: (e.y[i] - e.y[i - 1]) / l, edge, half: l / n / 2, metro: !!e.third, tunnel: !!e.tunnel }); }
  } });
  return out;
}

/** Whether a triangle meets a box round (0, y, 0), by the axes that could part them. */
export function meets(v: ArrayLike<number>, y: number, hx: number, hy: number, hz: number): boolean {
  const a = [v[0], v[1] - y, v[2], v[3], v[4] - y, v[5], v[6], v[7] - y, v[8]], h = [hx, hy, hz];
  for (let k = 0; k < 3; k++) if (Math.min(a[k], a[k + 3], a[k + 6]) >= h[k] || Math.max(a[k], a[k + 3], a[k + 6]) <= -h[k]) return false;
  const e = [[a[3] - a[0], a[4] - a[1], a[5] - a[2]], [a[6] - a[3], a[7] - a[4], a[8] - a[5]], [a[0] - a[6], a[1] - a[7], a[2] - a[8]]];
  const apart = (u: number, v: number, w: number): boolean => { const p = a[0] * u + a[1] * v + a[2] * w, q = a[3] * u + a[4] * v + a[5] * w, r = a[6] * u + a[7] * v + a[8] * w, m = hx * Math.abs(u) + hy * Math.abs(v) + hz * Math.abs(w); return Math.min(p, q, r) > m || Math.max(p, q, r) < -m; };
  for (const f of e) if (apart(0, -f[2], f[1]) || apart(f[2], 0, -f[0]) || apart(-f[1], f[0], 0)) return false;
  return !apart(e[0][1] * e[1][2] - e[0][2] * e[1][1], e[0][2] * e[1][0] - e[0][0] * e[1][2], e[0][0] * e[1][1] - e[0][1] * e[1][0]);
}

/** Whose a mesh is, and what it is made of. */
function nameOf(area: Area, o: THREE.Mesh): string {
  const path: string[] = []; for (let q: THREE.Object3D | null = o; q && q !== area.group; q = q.parent) if (q.name) path.unshift(q.name);
  const m = [o.material].flat()[0] as THREE.MeshStandardMaterial;
  return [area.constructor.name === 'Object' ? 'town' : area.constructor.name, ...path].join('/') + ` ${o instanceof THREE.InstancedMesh ? 'many ' : ''}${m.map ? 'map ' : ''}${m.transparent ? 'clear ' : ''}r${m.roughness ?? '-'}`;
}

/** Along the tracks: puts up the places round them and gives what they draw, whatever is there, once each. Only what `only` lets through is put up. */
export async function* drawn(net: NetworkData, at: readonly (readonly [number, number])[], only = (_a: Area): boolean => true): AsyncGenerator<{ area: Area; mesh: THREE.Mesh }> {
  const areas = new Areas(net), { all, building } = areas as unknown as { all: Area[]; building: Pick<Area, 'update'>[] }, seen = new Set<THREE.Object3D>();
  all.splice(0, all.length, ...all.filter(only)); building.splice(0, building.length, ...all);
  for (const [x, z] of at) {
    await finished(areas as never, new THREE.Vector3(x, 120, z) as never, 120_000);
    for (const area of all) { const l: THREE.Mesh[] = []; area.group.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh && !seen.has(o) && (o as THREE.Mesh).geometry?.attributes.position?.count) l.push(o as THREE.Mesh); }); for (const mesh of l) { seen.add(mesh); yield { area, mesh }; } }
  }
}
/** Places along the tracks to stand at, so that no track is further from one than STOPS. */
export const stops = (l: readonly Slice[]): [number, number][] => { const out: [number, number][] = []; for (const s of l) if (!out.some(([x, z]) => Math.abs(x - s.x) < STOPS && Math.abs(z - s.z) < STOPS)) out.push([s.x, s.z]); return out; };

/** What the places need of a browser: a canvas that takes whatever is drawn on it, and the squares of the map from its folder. */
export function browser(stub: (name: string, value: unknown) => void): void {
  const pen: unknown = new Proxy(() => pen, { get: (_, k) => (k === Symbol.toPrimitive ? () => 1 : k === 'then' ? undefined : k === 'measureText' ? () => ({ width: 10 }) : k === 'createImageData' || k === 'getImageData' ? (...a: number[]) => ({ data: new Uint8ClampedArray((a.at(-1) ?? 1) * (a.at(-2) ?? 1) * 4) }) : pen), set: () => true, apply: () => pen });
  stub('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1, style: {} }), fonts: { load: async () => [], ready: Promise.resolve() } }); stub('addEventListener', () => {});
  stub('Path2D', class { constructor() { return pen as object; } }); stub('Image', class { constructor() { return pen as object; } });
  stub('fetch', async (url: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public/${String(url).replace(/^\//, '')}`, 'utf8')) }));
}

/** Where a thing stands in the world. Worked out anew, as those out of sight are not kept up to date (lean.ts). */
export function placed(o: THREE.Object3D): THREE.Matrix4 { if (o.matrixAutoUpdate) o.updateMatrix(); return o.parent ? placed(o.parent).multiply(o.matrix) : o.matrix.clone(); }

/** All that stands in the room of a train in what `parts` gives, or in a wider one: `wide` metres to each side. */
export async function inway(l: readonly Slice[], parts: AsyncIterable<{ area: Area; mesh: THREE.Mesh }>, wide?: number): Promise<{ looked: number; hits: Hit[] }> {
  const cells = new Map<number, Slice[]>(), key = (i: number, j: number): number => (i + 5000) * 20000 + j + 5000, near = (wide ?? 1.2) + 1, hits: Hit[] = []; let looked = 0;
  for (const s of l) for (let i = Math.floor((s.x - near) / C); i <= Math.floor((s.x + near) / C); i++) for (let j = Math.floor((s.z - near) / C); j <= Math.floor((s.z + near) / C); j++) { const k = key(i, j), c = cells.get(k); if (c) c.push(s); else cells.set(k, [s]); }
  const tri = new Float64Array(9), loc = new Float64Array(9), one = new THREE.Matrix4();
  const look = (name: () => string, g: THREE.BufferGeometry, m: ArrayLike<number>): void => {
    const p = g.attributes.position, ix = g.index, n = Math.min(ix ? ix.count : p.count, g.drawRange.start + g.drawRange.count);
    for (let t = g.drawRange.start; t + 2 < n; t += 3) {
      for (let c = 0; c < 3; c++) { const k = ix ? ix.getX(t + c) : t + c, x = p.getX(k), y = p.getY(k), z = p.getZ(k); tri[c * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; tri[c * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; tri[c * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
      const lx = Math.min(tri[0], tri[3], tri[6]), hx = Math.max(tri[0], tri[3], tri[6]), ly = Math.min(tri[1], tri[4], tri[7]), hy = Math.max(tri[1], tri[4], tri[7]), lz = Math.min(tri[2], tri[5], tri[8]), hz = Math.max(tri[2], tri[5], tri[8]); if (!(hx - lx < 3000 && hz - lz < 3000)) continue;
      let done: Set<Slice> | undefined; const many = hx - lx > C || hz - lz > C;
      for (let i = Math.floor(lx / C); i <= Math.floor(hx / C); i++) for (let j = Math.floor(lz / C); j <= Math.floor(hz / C); j++) for (const s of cells.get(key(i, j)) ?? []) {
        if (hx < s.x - near || lx > s.x + near || hz < s.z - near || lz > s.z + near || hy < s.y || ly > s.y + HIGH + 0.2) continue;
        if (many) { if ((done ??= new Set()).has(s)) continue; done.add(s); }
        looked++; for (let c = 0; c < 9; c += 3) { const x = tri[c] - s.x, z = tri[c + 2] - s.z, w = x * s.dx + z * s.dz; loc[c] = z * s.dx - x * s.dz; loc[c + 1] = tri[c + 1] - s.y - w * s.climb; loc[c + 2] = w; }
        const half = wide ?? (s.metro ? HALF.metro : HALF.tram); if (!meets(loc, (LOW + HIGH) / 2, half, (HIGH - LOW) / 2, s.half)) continue;
        // How far in from the side: the narrowest train that would still meet it.
        let a = 0, b: number = half; for (let q = 0; q < 7; q++) { const mid = (a + b) / 2; if (mid > 0.01 && meets(loc, (LOW + HIGH) / 2, mid, (HIGH - LOW) / 2, s.half)) b = mid; else a = mid; }
        const what = name(), by = half - b, low = Math.max(LOW, Math.min(loc[1], loc[4], loc[7])), high = Math.min(HIGH, Math.max(loc[1], loc[4], loc[7])), old = hits.find((h) => h.what === what && Math.hypot(h.x - s.x, h.z - s.z) < 14);
        if (!old) hits.push({ what, x: s.x, z: s.z, edge: s.edge, way: s.metro ? 'metro' : 'tram', tunnel: s.tunnel, by, low, high, n: 1 }); else { old.n++; old.low = Math.min(old.low, low); old.high = Math.max(old.high, high); if (by > old.by) Object.assign(old, { x: s.x, z: s.z, edge: s.edge, way: s.metro ? 'metro' : 'tram', tunnel: s.tunnel, by }); }
      }
    }
  };
  for await (const { area, mesh } of parts) {
    const place = placed(mesh), m = [mesh.material].flat()[0], name = (): string => nameOf(area, mesh); if (m.visible === false) continue;
    if (mesh instanceof THREE.InstancedMesh) for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, one); look(name, mesh.geometry, one.premultiply(place).elements); } else look(name, mesh.geometry, place.elements);
  }
  return { looked, hits: hits.sort((a, b) => b.by - a.by) };
}
