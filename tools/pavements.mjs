// Which streets have no raised pavement beside them: motorways and other fast roads, drives and yards, tracks in the woods, and roads out in the country.
// All other streets get one on both sides wherever there is room (src/world/sidewalks.ts), also those of which OpenStreetMap says that they have none: `none` counts the metres of these.
import { area, underground } from './osm.mjs';

/** Kilometres an hour from which nobody walks beside a road; metres within which a house makes it a street of the town, and the part of it that has to have one. */
const FAST = 70, NEAR = 60, PART = 0.3;
const C = 60, HOUSE = 40, STEP = 20;
const says = (t) => [t.sidewalk, t['sidewalk:both'], t['sidewalk:left'], t['sidewalk:right']].filter(Boolean);

/** Whether a road has no pavement by what it is. */
export const walkless = (t) => /^(motorway|trunk)(_link)?$/.test(t.highway) || /^(service|track|busway|raceway|escape)$/.test(t.highway) || t.motorroad === 'yes' || parseFloat(t.maxspeed) >= FAST;
/** Whether OpenStreetMap says that a street has a pavement, or that it has none; undefined where it says nothing. */
export const mapped = (t) => { const s = says(t); return !s.length ? undefined : s.some((v) => !/^(no|none)$/.test(v)); };

/** `bare(e, pts)`: whether the road `e` along `pts` has none. */
export function pavements({ index, polygons }) {
  const cells = new Map(), key = (x, z) => `${Math.floor(x / C)}_${Math.floor(z / C)}`, known = new Map(), count = { none: 0, streets: 0, country: 0, walkless: 0 };
  for (const e of index.values()) if (e.type !== 'node' && e.tags?.building && e.tags.building !== 'no' && !underground(e.tags)) for (const { outer } of polygons(e)) {
    if (area(outer) < HOUSE) continue; let x = 0, z = 0; for (const p of outer) { x += p[0] / outer.length; z += p[1] / outer.length; }
    const k = key(x, z), l = cells.get(k); if (l) l.push([x, z]); else cells.set(k, [[x, z]]);
  }
  const lived = (x, z) => { for (const a of [0, -C, C]) for (const b of [0, -C, C]) if (cells.get(key(x + a, z + b))?.some((h) => Math.hypot(h[0] - x, h[1] - z) < NEAR)) return true; return false; };
  const bare = (e, pts) => {
    if (known.has(e.id)) return known.get(e.id);
    let all = 0, by = 0, metres = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / STEP)); metres += l; for (let k = 0; k < n; k++) { all++; if (lived(a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n)) by++; } }
    const t = e.tags, off = walkless(t), country = !off && mapped(t) !== true && by < all * PART; known.set(e.id, off || country);
    if (off) count.walkless += metres; else if (country) count.country += metres; else { count.streets += metres; if (mapped(t) === false) count.none += metres; }
    return off || country;
  };
  return { bare, count };
}
