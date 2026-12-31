/**
 * The tracks that only the map with the old trams has, for all who lay out things or people in the special places (areas/): those were made after today's town, where these
 * tracks are streets, squares and pavements. `oldWays` is told of the map before the places are made; on today's map everything here gives back what it was given, unlooked at.
 */
import type { NetworkData } from '../map';

export type Spot = readonly [x: number, z: number];
/** Metres from the middle of a track that nothing may stand nearer than, and what is tall, such as lamps and parasols. */
export const ROOM = 1.9, TALL = 2.2;
type Piece = readonly [ax: number, az: number, dx: number, dz: number, long: number, ay: number, by: number];
const CELL = 8, REACH = 6, key = (x: number, z: number): number => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
let ways: Map<number, Piece[]> | undefined;

export function oldWays(net: Pick<NetworkData, 'edges' | 'changed'>): void {
  ways = undefined; if (!net.changed) return; ways = new Map();
  for (const e of net.edges) if (e.old && !e.tunnel) for (let i = 2; i < e.p.length; i += 2) {
    const [ax, az, bx, bz] = [e.p[i - 2], e.p[i - 1], e.p[i], e.p[i + 1]], long = Math.hypot(bx - ax, bz - az); if (!long) continue; const piece: Piece = [ax, az, (bx - ax) / long, (bz - az) / long, long, e.y[i / 2 - 1], e.y[i / 2]];
    for (let x = Math.floor((Math.min(ax, bx) - REACH) / CELL); x <= Math.floor((Math.max(ax, bx) + REACH) / CELL); x++) for (let z = Math.floor((Math.min(az, bz) - REACH) / CELL); z <= Math.floor((Math.max(az, bz) + REACH) / CELL); z++) { const k = x * 65536 + z, l = ways.get(k); if (l) l.push(piece); else ways.set(k, [piece]); }
  }
}

interface Beside { /** Metres to the middle of the track, from where on it, and which way it runs there. */ d: number; x: number; z: number; dx: number; dz: number; /** How high its rails lie there. */ y: number }
/** The nearest old track within some metres of a place. */
function beside(x: number, z: number): Beside | undefined {
  let best: Beside | undefined;
  for (const [ax, az, dx, dz, long, ay, by] of ways?.get(key(x, z)) ?? []) { const t = Math.max(0, Math.min(long, (x - ax) * dx + (z - az) * dz)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < REACH && !(best && best.d <= d)) best = { d, x: ax + dx * t, z: az + dz * t, dx, dz, y: ay + ((by - ay) * t) / long }; }
  return best;
}
/** Whether something that reaches `wide` metres to each side would stand in the way of a tram on an old track here. Never on today's map. */
export const onTrack = (x: number, z: number, wide = 0, room = ROOM): boolean => !!ways && (beside(x, z)?.d ?? Infinity) < room + wide;
/** How high the rails of an old track lie that passes over a place, for what is built under a street. */
export const railsOver = (x: number, z: number): number | undefined => { const b = ways && beside(x, z); return b && b.d < ROOM ? b.y : undefined; };
/** Those of some things that stand on no old track; `wide` tells how far each reaches to its sides. */
export const offTracks = <T extends { x: number; z: number }>(list: T[], wide: (t: T) => number, room = ROOM): T[] => (ways ? list.filter((t) => !onTrack(t.x, t.z, wide(t), room)) : list);

// ---------- where people walk ----------
/** Metres between the points of a round, how far people move over to walk beside a track, how long a way over tracks may be, and the shortest round that is worth walking. */
const STEP = 0.5, OVER = 0.6, ACROSS = 12, SHORT = 20, /** Those who are over a track for no more metres than this have only turned there, and how near two ends are joined. */ TURN = 14, JOIN = 8;
/** Two who meet on a path there and back keep this far from its middle. */
const APART = 0.35;
/** Whose way points less than this along the track crosses it: the cosine of the angle between the two. */
const CROSSES = 0.65;
const between = (a: Spot, b: Spot): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
const spaced = (a: Spot, b: Spot): Spot[] => { const n = Math.max(1, Math.round(between(a, b) / STEP)); return Array.from({ length: n }, (_, k): Spot => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); };

/**
 * A round that people walk for ever, its last corner joined to its first, without the parts of it that run along an old track. Where it only crosses one it stays, and where it runs
 * just beside one they walk a little further off. What is left between two such parts becomes a round of its own: joined where its ends are near each other, else there and back.
 */
export function offRails(round: readonly Spot[]): (readonly Spot[])[] {
  if (!ways) return [round];
  const p = round.flatMap((a, i) => spaced(a, round[(i + 1) % round.length])), n = p.length, near = p.map(([x, z]) => beside(x, z)), on = near.map((b) => !!b && b.d < ROOM); if (!on.includes(true)) return [round];
  const first = on.indexOf(false); if (first < 0) return [];
  const shut = new Array<boolean>(n).fill(false), over: [number, number][] = [];
  /** Whether somebody who walks straight from one place on the round to another crosses a track. If not, they only turn round on it. */
  const across = (i: number, k: number): boolean => spaced(p[(first + i + n) % n], p[(first + k) % n]).some(([x, z]) => (beside(x, z)?.d ?? 9) < 0.5);
  for (let i = 0; i < n; i++) { // from a place off the tracks on, so that no part is looked at in halves
    if (!on[(first + i) % n]) continue; let k = i; while (k < n && on[(first + k) % n]) k++;
    const part = Array.from({ length: k - i }, (_, m) => (first + i + m) % n), along = part.some((q) => { const a = p[(q + n - 1) % n], b = p[(q + 1) % n], l = between(a, b) || 1, t = near[q]!; return Math.abs((b[0] - a[0]) * t.dx + (b[1] - a[1]) * t.dz) / l > CROSSES; });
    if (!along && part.length * STEP <= ACROSS && across(i - 1, k)) over.push([i, k]); else for (const q of part) {
      const t = near[q]!, out = ROOM + 0.02 - t.d, to: Spot = [p[q][0] + ((p[q][0] - t.x) / (t.d || 1)) * out, p[q][1] + ((p[q][1] - t.z) / (t.d || 1)) * out];
      if (out < OVER && !onTrack(...to)) p[q] = to; else shut[q] = true;
    }
    i = k;
  }
  over.forEach(([i, k], j) => { // over one track and straight back again
    const [a, b] = over[(j + 1) % over.length], next = a + (a < k ? n : 0), end = b + (a < k ? n : 0); if (over.length < 2 || (next - k) * STEP > TURN || across(i - 1, end)) return;
    for (let q = i; q < end; q++) shut[(first + q) % n] = true;
  });
  const from = shut.indexOf(true); if (from < 0) return [p];
  const out: (readonly Spot[])[] = [];
  for (let i = 1; i < n; i++) {
    if (shut[(from + i) % n]) continue; const part: Spot[] = []; while (i < n && !shut[(from + i) % n]) part.push(p[(from + i++) % n]);
    const whole = joined(part) ?? thereAndBack(part); if (whole.length * STEP >= SHORT) out.push(whole);
  }
  return out;
}
/** The two ends of a part joined, each a little shorter if that is what it takes to walk from one to the other beside the track. */
function joined(part: readonly Spot[]): Spot[] | undefined {
  for (let cut = 0; cut < 60 && cut * 2 < part.length - 2; cut++) { const a = part[part.length - 1 - cut], b = part[cut]; if (between(a, b) < JOIN && !spaced(a, b).some(([x, z]) => onTrack(x, z))) return [...part.slice(cut, part.length - cut), ...spaced(a, b).slice(1)]; }
  return undefined;
}
function thereAndBack(part: readonly Spot[]): Spot[] {
  const side = (o: number): Spot[] => part.map((q, i) => { const a = part[Math.max(0, i - 1)], b = part[Math.min(part.length - 1, i + 1)], l = between(a, b) || 1, to: Spot = [q[0] - ((b[1] - a[1]) / l) * o, q[1] + ((b[0] - a[0]) / l) * o]; return onTrack(...to) ? q : to; });
  return part.length < 3 ? [] : [...side(APART), ...side(-APART).reverse()];
}
