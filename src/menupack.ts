/** Makes the start menu's map (src/menunet.ts) from network.json. Runs when the game is built, not in the page. */
import type { NetworkData } from './map';
import type { MenuNet } from './menunet';
import { withMetro } from './sim/metrolines';

/** Metres between the points of the track, which lie evenly as in network.json. */
const STEP = 12;

/** The metro's lines are laid here, so that this need not be done in the menu. */
export function pack(net: NetworkData): MenuNet {
  withMetro(net);
  const link = (l: { edge: number; dir: 1 | -1 }) => l.edge * 2 + (l.dir < 0 ? 1 : 0);
  return {
    chunkSize: net.chunkSize, nodes: [], lines: net.lines.map((l) => ({ ...l, dirs: l.dirs.map((d) => ({ ...d, path: d.path.map(link) })) })),
    edges: net.edges.map(({ a, b, length, p, way, depot, metro, third, old, wire, next }) => {
      const last = p.length / 2 - 1, n = Math.max(1, Math.min(last, Math.round(length / STEP))), few: number[] = [];
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * last, k = Math.min(last - 1, Math.floor(t)), f = t - k;
        for (const c of [0, 1]) few.push(Math.round((p[k * 2 + c] + (p[k * 2 + 2 + c] - p[k * 2 + c]) * f) * 10));
      }
      return { a, b, length: Math.round(length * 100) / 100, p: few.map((v, i) => (i < 2 ? v : v - few[i - 2])), way, depot, metro, third, old, wire, on: [next.a.map(link), next.b.map(link)] };
    }),
    stops: net.stops.map(({ id, name, edge, dir, s, side, lines, from, to }) => ({ id, name, edge, dir, s, side, lines, ...(net.edges[edge].third && { from, to }) })), // how long the metro's platforms are says how many cars fit
    depots: net.depots.map(({ id, name, start }) => ({ id, name, start })),
  };
}
