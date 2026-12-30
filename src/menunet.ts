/**
 * The railway as the start menu needs it: what can be picked, and lines on a map. network.json is thirty times as large, and nobody should
 * wait for it to see the menu. src/menupack.ts makes this from network.json when the game is built, and vite.config.ts puts it into the first
 * file the page loads, as `virtual:menu-net`; the game itself reads network.json behind the menu. Numbers of edges and stops are the same in both.
 */
import type { EdgeData, LineData, NetworkData, StopSite } from './map';

/** `p` in decimetres, each point told from the one before. */
type Edge = Omit<EdgeData, 'y' | 'limits' | 'lines' | 'next' | 'own' | 'cut' | 'bank' | 'between' | 'bridge' | 'tunnel'> & { /** Ways on at a and at b, as key() in sim/network.ts counts them. */ on: [number[], number[]] };
type Stop = Omit<StopSite, 'outline' | 'shelter' | 'own' | 'from' | 'to'> & Partial<Pick<StopSite, 'from' | 'to'>>;
type Dir = Omit<LineData['dirs'][number], 'path'> & { path: number[] };
export interface MenuNet extends Pick<NetworkData, 'nodes' | 'chunkSize'> { lines: { id: string; old?: LineData['old']; dirs: Dir[] }[]; edges: Edge[]; stops: Stop[]; depots: Pick<NetworkData['depots'][number], 'id' | 'name' | 'start'>[] }

/** The same as the menu reads it. Heights, speed limits and the like are left out: nothing is driven on this. */
export function unpack(menu: MenuNet): NetworkData {
  const links = (on: number[]) => on.map((k) => ({ edge: k >> 1, dir: (k & 1 ? -1 : 1) as 1 | -1 }));
  const summed = (p: number[]) => { const dm = [...p]; for (let i = 2; i < dm.length; i++) dm[i] += dm[i - 2]; return dm.map((v) => v / 10); };
  return {
    ...menu, signals: [], chunks: [],
    lines: menu.lines.map((l) => ({ ...l, dirs: l.dirs.map((d) => ({ ...d, path: links(d.path) })) })),
    edges: menu.edges.map(({ on, p, ...e }) => ({ ...e, p: summed(p), y: new Array<number>(p.length / 2).fill(0), limits: [{ s: 0, v: 30 }], lines: [], next: { a: links(on[0]), b: links(on[1]) } })),
    stops: menu.stops.map((s) => ({ from: s.s, to: s.s, ...s })),
    depots: menu.depots.map((d) => ({ ...d, tracks: [], buildings: [] })),
  };
}
