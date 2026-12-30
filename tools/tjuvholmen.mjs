// The houses of Aker brygge and Tjuvholmen that src/world/areas/tjuvholmen/ draws, taken out of the generated town as landmarks `tj-<way>`.
// By itself it measures them: node tools/tjuvholmen.mjs <map> <folder with height pictures> writes src/world/areas/tjuvholmen/levels.ts,
// with the height of the main roof, the parts that stand higher, and the ground on the map's grid. Source: Kartverket's heights (CC BY 4.0).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const TJUVHOLMEN = [
  // Aker brygge
  92648077, 92657718, 1089115166, 1089115167, 92657714, 92657717, 92659206, 92659210, 1039892225, 92654020, 92652810, 92650910, 1089732874, 1089732875, 92651531, 92652811, 92654022, 92649935, 1039892285, 669303898,
  // Tjuvholmen: Odden, on the mainland
  92667755, 92667927, 92667758, 92667749, 92667744, 92667754, 949207938, 910955664, 910955663, 112413617, 92667761, 1039892286, 1039892582, 275380404,
  // Holmen
  910984285, 910984283, 910984286, 275380405, 275380406, 275380407, 275380408, 910984290, 910984289, 1039892287, 1039892430, 910984280, 218364246,
  // Astrup Fearnley Museet, on both sides of its canal
  156850509, 218345909, 156850508,
  // Tjuvtitten
  1039892466,
];
/** Rough overall heights, for whoever asks how built-up a place is; the models use what was measured. */
export const tjuvholmen = TJUVHOLMEN.map((way) => ({ id: `tj-${way}`, way, h: way === 1039892466 ? 54 : way === 1039892225 || way === 1039892286 ? 5 : 22 }));

const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const middle = (a) => { const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; }, part = (a, k) => { const s = [...a].sort((p, q) => p - q); return s[Math.floor(k * (s.length - 1))]; };

/** The highest parts of a house as boxes along its longest wall: [middle x, middle z, half along, half across, top]. */
function parts(p, dom) {
  let far = 0, ux = 1, uz = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > far) { far = l; ux = (b[0] - a[0]) / l; uz = (b[1] - a[1]) / l; } });
  const u = p.map(([x, z]) => x * ux + z * uz), v = p.map(([x, z]) => z * ux - x * uz), u0 = Math.min(...u) - 2, v0 = Math.min(...v) - 2, w = Math.ceil(Math.max(...u) + 2 - u0), h = Math.ceil(Math.max(...v) + 2 - v0);
  const at = (i, j) => [(u0 + i + 0.5) * ux - (v0 + j + 0.5) * uz, (u0 + i + 0.5) * uz + (v0 + j + 0.5) * ux];
  // Within the walls by a metre, as the laser's own dots there are half façade.
  const cell = Array.from({ length: w * h }, (_, k) => { const [x, z] = at(k % w, Math.floor(k / w)); return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => inside(p, x + a, z + b)) ? dom(x, z) : undefined; });
  const soft = cell.map((c, k) => { if (c === undefined) return c; const n = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = cell[k + b * w + a]; if (q !== undefined) n.push(q); } return middle(n); });
  const all = soft.filter((q) => q !== undefined), eave = part(all, 0.12), out = [];
  const todo = soft.map((q) => (q !== undefined && q > eave + 1.7 ? q : 0)); let left = todo.filter(Boolean).length;
  for (let n = 0; n < 9 && left > 14; n++) {
    // The box with most of the cells within 1.7 m of one height; outside the walls anything goes.
    let best = { score: 0 };
    for (const level of new Set(todo.filter(Boolean).map((q) => Math.round(q)))) {
      const ok = soft.map((q, k) => q === undefined || (q > level - 1.7 && (todo[k] === 0 || q < level + 1.7) && q > eave + 1)), worth = todo.map((q) => (q && Math.abs(q - level) < 1.7 ? 1 : 0)), up = Array(w).fill(0);
      const sum = Array((w + 1) * (h + 1)).fill(0); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) sum[(j + 1) * (w + 1) + i + 1] = worth[j * w + i] + sum[j * (w + 1) + i + 1] + sum[(j + 1) * (w + 1) + i] - sum[j * (w + 1) + i];
      for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) up[i] = ok[j * w + i] ? up[i] + 1 : 0;
        for (let i = 0; i < w; i++) { let low = up[i]; for (let e = i; e < w && low > 0; e++) { low = Math.min(low, up[e]); if (!low) break; const top = j - low + 1, s = sum[(j + 1) * (w + 1) + e + 1] - sum[top * (w + 1) + e + 1] - sum[(j + 1) * (w + 1) + i] + sum[top * (w + 1) + i]; if (s > best.score) best = { score: s, i0: i, i1: e + 1, j0: top, j1: j + 1 }; } } }
    }
    if (best.score < 12) break;
    const tops = []; for (let j = best.j0; j < best.j1; j++) for (let i = best.i0; i < best.i1; i++) { const k = j * w + i; if (todo[k]) { tops.push(todo[k]); todo[k] = 0; } }
    left = todo.filter(Boolean).length;
    if (best.i1 - best.i0 < 3 || best.j1 - best.j0 < 3) continue;
    const cu = u0 + (best.i0 + best.i1) / 2, cv = v0 + (best.j0 + best.j1) / 2;
    out.push([cu * ux - cv * uz, cu * uz + cv * ux, (best.i1 - best.i0) / 2, (best.j1 - best.j0) / 2, middle(tops)].map((q) => Math.round(q * 10) / 10));
  }
  return { along: [ux, uz].map((q) => Math.round(q * 1e4) / 1e4), eave: Math.round(eave * 10) / 10, parts: out.sort((a, b) => a[4] - b[4]) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , map, folder] = process.argv, { COARSE, EDGE, N, SQUARE, pixels } = await import('./greenery.mjs');
  const seen = new Map(), pic = (kind, i, j) => { const f = `${folder}/${i}_${j}-${kind}.tif`; if (!seen.has(f)) seen.set(f, existsSync(f) ? pixels(readFileSync(f)) : undefined); return seen.get(f); };
  const dom = (x, z) => { const i = Math.floor(x / SQUARE), j = Math.floor(z / SQUARE); return pic('dom', i, j)?.[(Math.floor(z - j * SQUARE) + EDGE) * N + Math.floor(x - i * SQUARE) + EDGE] ?? 0; };
  const dtm = (x, z) => { const i = Math.floor(x / SQUARE), j = Math.floor(z / SQUARE), s = SQUARE / COARSE; return pic('dtm', i, j)?.[Math.floor((z - j * SQUARE) / s) * COARSE + Math.floor((x - i * SQUARE) / s)] ?? 0; };
  const net = JSON.parse(readFileSync(`${map}/network.json`)), rows = [];
  for (const way of TJUVHOLMEN) { const l = net.landmarks.find((q) => q.id === `tj-${way}`); if (!l || way === 1039892466) continue; const p = Array.from({ length: l.p.length / 2 }, (_, i) => [l.p[i * 2], l.p[i * 2 + 1]]), m = parts(p, dom); rows.push(`  '${way}': { along: [${m.along}], eave: ${m.eave}, parts: ${JSON.stringify(m.parts)} },`); }
  // The ground: the middle one of what lies round each point of the grid and is land. 0 where there is only water.
  const X0 = -540, Z0 = 1000, NX = 32, NZ = 42, land = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const q = []; for (let a = -5; a <= 5; a += 2.5) for (let b = -5; b <= 5; b += 2.5) { const y = dtm(X0 + i * 10 + a, Z0 + j * 10 + b); if (y > 1.6 && y < 9) q.push(y); } land.push(q.length ? Math.round(part(q, 0.4) * 10) : 0); }
  writeFileSync('src/world/areas/tjuvholmen/levels.ts', `// Written by tools/tjuvholmen.mjs from Kartverket's laser heights (CC BY 4.0). Do not edit by hand.
/** \`along\` is the way the longest wall runs, \`eave\` the height of the main roof, and \`parts\` what stands higher: middle x, z, half length along and across, top. Metres above sea level. */
export interface Level { along: [number, number]; eave: number; parts: [number, number, number, number, number][] }
export const LEVELS: Record<string, Level> = {
${rows.join('\n')}
};
/** The ground every 10 m in decimetres, row by row southwards; 0 is water. */
export const GROUND = { x0: ${X0}, z0: ${Z0}, nx: ${NX}, nz: ${NZ}, h: [
${Array.from({ length: NZ }, (_, j) => '  ' + land.slice(j * NX, (j + 1) * NX).join(',')).join(',\n')},
] };
`);
  console.log(`${rows.length} houses, ${land.filter(Boolean).length} points of land`);
}
