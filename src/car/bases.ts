import type { NetworkData, StopSite } from '../map';

/** Where a shift can start. */
export interface Base { id: string; name: string; x: number; z: number }
export function bases(net: NetworkData): Base[] {
  const at = (edge: number, s: number) => { const { p, length } = net.edges[edge], i = Math.round((s / length) * (p.length / 2 - 1)) * 2; return { x: p[i], z: p[i + 1] }; };
  const stop = net.stops.find((s) => s.name === 'Jernbanetorget');
  return [
    ...(stop ? [{ id: 'jernbanetorget', name: stop.name, ...at(stop.edge, stop.s) }] : []),
    ...net.depots.map((d) => ({ id: d.id, name: d.name, ...at(d.start.edge, d.start.s) })),
  ];
}

/** A platform that no tram calls at gives way to one this near that has some, metres. The depots are some 100 m from theirs. */
const NEXT = 150;
/** The platform where a van shift begins, and its tram or train stands: the one picked, or the nearest where a line that `runs` calls, of the metro's only if one of the metro's was picked. */
export function meeting(net: NetworkData, runs: (line: string) => boolean, base: { x: number; z: number }, picked?: StopSite): StopSite | undefined {
  const third = (s: { edge: number }) => !!net.edges[s.edge]?.third, metro = !!picked && third(picked), at = (s: StopSite) => { const { p, length } = net.edges[s.edge], i = Math.round((s.s / length) * (p.length / 2 - 1)) * 2; return { x: p[i], z: p[i + 1] }; };
  const lines = net.lines.filter((l) => third(l.dirs[0].path[0]) === metro), open = lines.filter((l) => runs(l.id)), called = new Set((open.length ? open : lines).flatMap((l) => l.dirs.flatMap((d) => d.stops)));
  const from = picked ? at(picked) : base;
  let best = NEXT, out = picked;
  for (const i of called) {
    const s = net.stops[i], q = at(s), d = s === picked ? 0 : Math.hypot(q.x - from.x, q.z - from.z);
    if (d < best) { best = d; out = s; }
  }
  return out;
}
