// Which squares of the map lie so deep in the woods that nobody would think of going there: they are left out, and the land there is drawn from its edge as beyond the map.
/** A square is settled with a track above or under it, or with a house in it and this many in the nine squares round it. */
const LEAST = 10;
/** Metres of land that stay beyond the last settled square. */
const BEYOND = 1000;

/** The keys of those squares. `chunks` have their houses in `buildings` and `plain`, `tracks` are the squares with a track, and `stay` those that are kept in any case. */
export function deepWoods(chunks, size, tracks, stay) {
  const at = (k) => k.split('_').map(Number), houses = new Map([...chunks].map(([k, c]) => [k, c.buildings.length + (c.plain?.h.length ?? 0)]));
  const round = (k) => { const [i, j] = at(k); let n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += houses.get(`${i + a}_${j + b}`) ?? 0; return n; };
  const near = new Set(), far = Math.ceil(BEYOND / size) + 1;
  for (const k of chunks.keys()) if (tracks.has(k) || (houses.get(k) && round(k) >= LEAST)) {
    const [i, j] = at(k); for (let a = -far; a <= far; a++) for (let b = -far; b <= far; b++) if (Math.hypot(Math.max(0, Math.abs(a) - 1), Math.max(0, Math.abs(b) - 1)) * size < BEYOND) near.add(`${i + a}_${j + b}`);
  }
  const out = new Set([...chunks.keys()].filter((k) => !near.has(k) && !stay.has(k)));
  // A clearing of a few squares with nothing but woods about it would be a hole in the map: it stays.
  const seen = new Set(); for (const k of out) { if (seen.has(k)) continue; const hole = [k]; seen.add(k); let edge = false; for (const q of hole) { const [i, j] = at(q); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = `${i + a}_${j + b}`; if (!chunks.has(n)) edge = true; else if (out.has(n) && !seen.has(n)) { seen.add(n); hole.push(n); } } } if (!edge) for (const q of hole) out.delete(q); }
  return out;
}
