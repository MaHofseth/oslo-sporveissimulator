import * as THREE from 'three';
import { fill, grit, over, pane, pick, rand, sheets as shared, type Pen, type Sheet } from '../bjorvika/surfaces';

/**
 * The façades of Aker brygge and Tjuvholmen, drawn like those of Bjørvika: each is a layer of one array texture, in metres with y
 * upwards. One with windows has `bays` side by side and `floors` above each other, which houses.ts stretches to fit a wall.
 */
export interface Face extends Sheet { bays?: number; floors?: number }
const F = 3.3; // a storey as drawn
const GLASS = ['#33454f', '#2a3a44', '#3d525d', '#253640'] as const, sky = ['#4b6675', '#3d5563', '#5a7685', '#46606e'] as const;
/** Bricks in courses, each a little different. */
function bricks(c: Pen, r: () => number, w: number, h: number, joint: string, css: readonly string[], b = 0.5, t = 0.165): void {
  fill(c, joint, 0, 0, w, h);
  for (let j = 0; j < h / t; j++) for (let x = -(j % 2) * (b / 2); x < w; x += b) fill(c, pick(r, css), x + 0.02, j * t + 0.02, b - 0.035, t - 0.035);
}
/** Boards that stand, weathered from brown to silver. */
function boards(c: Pen, r: () => number, w: number, h: number, css: readonly string[], b = 0.15): void {
  for (let x = 0; x < w - 0.01; x += b) {
    let y = -r() * 3; while (y < h) { const l = 2.4 + r() * 2.8; fill(c, pick(r, css), x, y, b, l); fill(c, 'rgba(30,20,12,.35)', x, y, b, 0.025); y += l; }
    fill(c, 'rgba(28,20,14,.45)', x, 0, 0.018, h);
  }
}
/** A railing of glass or bars across a window. */
const rail = (c: Pen, x: number, y: number, w: number, css = 'rgba(215,225,228,.35)'): void => { over(c, css, x, y + 0.05, w, 1); fill(c, '#2a2e30', x, y + 1.03, w, 0.05); };
const lit = (r: () => number, k = 0.2): number => (r() < k ? 0.2 : 0);

const WOOD = ['#ac957b', '#b8a287', '#a28b71', '#bfae95', '#99836a', '#b3a693', '#a69581', '#bba47f'] as const, WARM = ['#bd7f48', '#b0733c', '#c98953', '#a66d3d', '#bf844b', '#b57e4e'] as const;

const own = {
  /** Stranden: brown brick, wide windows in dark frames, every other with a railing before it. */
  umber: { w: 12.8, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(211); bricks(c, r, w, h, '#7a6559', ['#96705d', '#8c6655', '#a07a66', '#865f4f', '#93705f', '#7f5b4c']);
    for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) {
      const x = i * 3.2 + 0.55, y = f * F + 0.55, tall = i % 2 === 0;
      fill(c, '#d0c3b2', x - 0.08, y - 0.12, 2.26, 0.12); fill(c, '#23272a', x, y, 2.1, 2.3);
      for (const d of tall ? [0, 1.03] : [0, 0.69, 1.38]) pane(c, x + 0.07 + d, y + 0.07, tall ? 0.95 : 0.6, 2.16, pick(r, GLASS), lit(r));
      if (tall) rail(c, x, y, 2.1);
    }
  } },
  /** Red brick of the old yard, with nothing in it. */
  redbrick: { w: 9, h: 9, draw: (c, w, h) => { const r = rand(223); bricks(c, r, w, h, '#8f5b48', ['#a8593f', '#9c4f38', '#b36447', '#914a35', '#a65f47', '#874232']); } },
  /** A bay of the workshops: an arched door and window at the foot, tall windows in black iron, a small one on top. The whole height of the front. */
  works: { w: 6.6, h: 20, bays: 1, floors: 1, draw: (c, w, h) => {
    const r = rand(227); bricks(c, r, w, h, '#8f5b48', ['#a8593f', '#9c4f38', '#b36447', '#914a35', '#a65f47', '#874232']);
    fill(c, 'rgba(60,20,10,.28)', 0, 0, 0.55, h); fill(c, 'rgba(60,20,10,.28)', w - 0.55, 0, 0.55, h); fill(c, '#7c3b2b', 0, h - 0.9, w, 0.25); fill(c, '#7c3b2b', 0, 9.6, w, 0.2);
    const arch = (x: number, y: number, b: number, t: number, n: number): void => {
      const path = (g: number): void => { c.beginPath(); c.moveTo(x - g, y); c.lineTo(x - g, y + t - b / 2); c.arc(x + b / 2, y + t - b / 2, b / 2 + g, Math.PI, 0, true); c.lineTo(x + b + g, y); c.closePath(); };
      path(0.22); c.fillStyle = '#74382a'; c.fill(); path(0); c.fillStyle = '#17191a'; c.fill(); path(-0.08); c.save(); c.clip(); pane(c, x, y, b, t, '#30424b', 0.25);
      for (let i = 1; i < n; i++) fill(c, '#1b1e1f', x + (b * i) / n - 0.035, y, 0.07, t); for (let q = 0.9; q < t; q += 0.9) fill(c, '#1b1e1f', x, y + q, b, 0.06); c.restore();
    };
    arch(1.7, 0.2, 3.2, 7.6, 4);
    fill(c, '#1b1e1f', 1.75, 10.6, 3.1, 4.6); for (let i = 0; i < 4; i++) for (let q = 0; q < 4; q++) pane(c, 1.82 + i * 0.76, 10.67 + q * 1.13, 0.68, 1.05, pick(r, GLASS), lit(r, 0.3));
    fill(c, '#1b1e1f', 1.75, 16.2, 3.1, 1.5); for (let i = 0; i < 4; i++) pane(c, 1.82 + i * 0.76, 16.27, 0.68, 1.36, pick(r, GLASS), lit(r));
  } },
  /** Offices by the road: yellow brown brick with windows in long rows. */
  gold: { w: 13.2, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(229); bricks(c, r, w, h, '#a08058', ['#b98f5c', '#ad8452', '#c29a68', '#a57c4c', '#b48a5a']);
    for (let f = 0; f < 4; f++) { const y = f * F + 1; fill(c, '#2b2f31', 0, y - 0.06, w, 1.85); for (let i = 0; i < 8; i++) pane(c, i * 1.65 + 0.06, y, 1.53, 1.72, pick(r, sky), lit(r)); fill(c, '#d5c7ab', 0, y - 0.16, w, 0.1); }
  } },
  /** Pale stone in large slabs, windows in pairs. */
  pale: { w: 12, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(233); fill(c, '#d6d0c4', 0, 0, w, h);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 10; i++) { fill(c, pick(r, ['#dad5ca', '#d2ccc0', '#ddd8ce', '#cec8bb']), i * 1.2 + 0.02, j * F / 4 + 0.02, 1.17, F / 4 - 0.03); }
    for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { if ((i + f) % 5 === 4) continue; const x = i * 3 + 0.5, y = f * F + 0.6; fill(c, '#3a4044', x, y, 2, 2.2); for (const d of [0, 1]) pane(c, x + 0.06 + d * 0.97, y + 0.06, 0.9, 2.08, pick(r, sky), lit(r)); }
  } },
  /** Flats behind black frames: glass from floor to floor, a wall of wood here and there. */
  dark: { w: 14, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(239); fill(c, '#2c2f31', 0, 0, w, h);
    for (let f = 0; f < 4; f++) {
      for (let i = 0; i < 8; i++) { const x = i * 1.75, y = f * F + 0.42, k = r(); if (k < 0.16) boardsIn(c, r, x + 0.05, y, 1.65, F - 0.5); else pane(c, x + 0.05, y, 1.65, F - 0.5, pick(r, GLASS), lit(r, 0.25)); }
      fill(c, '#54585a', 0, f * F, w, 0.34); fill(c, '#1b1d1e', 0, f * F, w, 0.05);
    }
  } },
  /** White edges round every storey, and glass between them. */
  white: { w: 14, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(241); fill(c, '#3a4145', 0, 0, w, h);
    for (let f = 0; f < 4; f++) {
      for (let i = 0; i < 8; i++) pane(c, i * 1.75 + 0.05, f * F + 0.7, 1.65, F - 0.75, pick(r, sky), lit(r, 0.25));
      for (const i of [1, 2, 6]) if ((i + f) % 4 !== 1) { fill(c, '#e9e8e4', i * 1.75, f * F + 0.65, 1.75, F - 0.65); fill(c, 'rgba(90,95,98,.3)', i * 1.75, f * F + 0.65, 0.04, F); }
      fill(c, '#f0efeb', 0, f * F, w, 0.66); fill(c, '#b4b6b5', 0, f * F, w, 0.06);
    }
  } },
  /** Grey stone in thin courses, windows as tall slots. */
  slate: { w: 12, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(251); fill(c, '#a5a6a4', 0, 0, w, h);
    for (let y = 0; y < h; y += 0.22) for (let x = -r() * 1.5; x < w;) { const b = 0.8 + r() * 1.4; fill(c, pick(r, ['#adaeac', '#a19f9b', '#b6b6b2', '#999a98', '#a9a7a1']), x, y + 0.015, b - 0.02, 0.195); x += b; }
    for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { const wide = (i * 3 + f) % 4 === 0, x = i * 3 + 0.6 + ((i + f) % 2) * 0.5, b = wide ? 1.8 : 0.85, y = f * F + 0.5; fill(c, '#2a2e30', x, y, b, 2.4); pane(c, x + 0.06, y + 0.06, b - 0.12, 2.28, pick(r, sky), lit(r)); }
  } },
  /** Sheets of green copper with bright linings to some windows. */
  verdigris: { w: 12, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(257); fill(c, '#6fa695', 0, 0, w, h);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) fill(c, pick(r, ['#74ad9b', '#6aa08f', '#7cb5a3', '#63998a', '#70a897']), i + 0.02, j * F / 3 + 0.02, 0.97, F / 3 - 0.03);
    for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { const x = i * 3 + 0.5, y = f * F + 0.55; fill(c, '#e8e8e2', x - 0.07, y - 0.07, 2.04, 2.34); for (const d of [0, 1]) pane(c, x + d * 0.98, y, 0.92, 2.2, pick(r, GLASS), lit(r)); if ((i * 5 + f * 3) % 7 < 3) fill(c, pick(r, ['#7e4a86', '#4f9a46', '#3c66a0', '#c0a12e']), x + 1.86, y, 0.3, 2.2); }
  } },
  /** Red cedar with deep windows. */
  cedar: { w: 12.8, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(263); boards(c, r, w, h, ['#8c3f26', '#9a4a2c', '#803821', '#a25433', '#74321f']);
    for (let f = 0; f < 4; f++) { fill(c, '#2b2624', 0, f * F, w, 0.2); for (let i = 0; i < 4; i++) { const x = i * 3.2 + 0.45, y = f * F + 0.35; fill(c, '#1e2021', x, y, 2.2, 2.6); for (const d of [0, 1.1]) pane(c, x + 0.05 + d, y + 0.05, 1, 2.5, pick(r, GLASS), lit(r, 0.35)); } }
  } },
  /** Offices on Holmen: broad white bands, and between them blue glass. */
  ribbons: { w: 14.4, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(269); fill(c, '#23303a', 0, 0, w, h);
    for (let f = 0; f < 4; f++) { for (let i = 0; i < 8; i++) pane(c, i * 1.8 + 0.04, f * F + 1.2, 1.72, F - 1.2, pick(r, ['#2f5a7c', '#3a6a8c', '#29506f', '#457a9a']), lit(r)); fill(c, '#e4e2dc', 0, f * F, w, 1.2); fill(c, '#b7b5af', 0, f * F, w, 0.08); for (let i = 0; i < 4; i++) fill(c, 'rgba(90,92,92,.35)', i * 3.6, f * F, 0.03, 1.2); }
  } },
  /** Grey brown boards of cement, windows of several widths, on Odden. */
  board: { w: 13.6, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(271); fill(c, '#77706a', 0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) fill(c, pick(r, ['#7d766f', '#716a64', '#857d75', '#6b655f']), i * 1.7 + 0.02, j * F / 2 + 0.02, 1.66, F / 2 - 0.03);
    for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { const wide = (i + f) % 3 !== 0, x = i * 3.4 + 0.35, y = f * F + 0.4, b = wide ? 2.7 : 1.4; fill(c, '#1f2224', x, y, b, 2.55); for (let d = 0; d < (wide ? 3 : 1); d++) pane(c, x + 0.05 + d * 0.88, y + 0.05, wide ? 0.82 : 1.3, 2.45, pick(r, GLASS), lit(r, 0.25)); }
  } },
  /** Grey steel and glass framed in red. */
  steel: { w: 12, h: F * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(277); fill(c, '#5b6166', 0, 0, w, h);
    for (let f = 0; f < 4; f++) { for (let i = 0; i < 8; i++) { const shut = r() < 0.3; if (shut) { fill(c, '#7d858a', i * 1.5 + 0.06, f * F + 0.5, 1.38, F - 0.6); for (let q = 0.6; q < F - 0.1; q += 0.16) fill(c, '#646b70', i * 1.5 + 0.06, f * F + q, 1.38, 0.05); } else pane(c, i * 1.5 + 0.06, f * F + 0.5, 1.38, F - 0.6, pick(r, sky), lit(r)); } fill(c, '#8b3226', 0, f * F, w, 0.14); fill(c, '#474c50', 0, f * F + 0.14, w, 0.34); }
    for (let i = 0; i < 4; i++) fill(c, '#8b3226', i * 3, 0, 0.12, h);
  } },
  /** Halls of glass in slim white frames. */
  hall: { w: 9.6, h: 9.6, bays: 4, floors: 3, draw: (c, w, h) => { const r = rand(281); fill(c, '#d4d9da', 0, 0, w, h); for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) pane(c, i * 1.2 + 0.035, j * 1.6 + 0.035, 1.13, 1.53, pick(r, ['#486672', '#3b5560', '#557682', '#40606c']), lit(r, 0.18)); } },
  /** Red plaster with white windows: the house of the yard's offices. */
  rouge: { w: 11.2, h: F * 3, bays: 4, floors: 3, draw: (c, w, h) => {
    const r = rand(283); fill(c, '#a3352c', 0, 0, w, h); grit(c, w, h, 0.05); for (let f = 0; f < 3; f++) fill(c, '#8a2a23', 0, f * F, w, 0.16);
    for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) { const x = i * 2.8 + 0.75, y = f * F + 0.85; fill(c, '#efece4', x - 0.08, y - 0.08, 1.46, 1.96); for (const d of [0, 0.66]) for (const e of [0, 0.62, 1.24]) pane(c, x + d + 0.02, y + e + 0.02, 0.6, 0.55, pick(r, GLASS), lit(r)); }
  } },
  /** The museum: aspen boards that stand, silver where the rain comes and brown under the roof. */
  timber: { w: 9, h: 9, draw: (c, w, h) => { const r = rand(293); boards(c, r, w, h, WOOD, 0.18); } },
  /** The same under the glass, where it has kept its colour. */
  warm: { w: 9, h: 9, draw: (c, w, h) => { const r = rand(307); boards(c, r, w, h, WARM, 0.18); } },
  /** Its house of offices: small windows close together in rows, orange blinds behind some. */
  offices: { w: 10.4, h: 3.5 * 4, bays: 4, floors: 4, draw: (c, w, h) => {
    const r = rand(311); boards(c, r, w, h, WOOD, 0.18);
    for (let f = 0; f < 4; f++) for (let i = 0; i < 8; i++) { const x = i * 1.3 + 0.2, y = f * 3.5 + 1; fill(c, '#3a332b', x - 0.05, y - 0.05, 1, 1.75); if (r() < 0.2) { fill(c, '#e0651c', x, y, 0.9, 1.65); fill(c, '#c55513', x, y, 0.9, 0.3); } else pane(c, x, y, 0.9, 1.65, pick(r, sky), lit(r)); }
  } },
  /** Concrete of quays and stairs, cast in panels. */
  concrete: { w: 9, h: 4.5, draw: (c, w, h) => { const r = rand(313); fill(c, '#a9a69e', 0, 0, w, h); for (let i = 0; i < 6; i++) { fill(c, pick(r, ['#aeaba3', '#a4a199', '#b1aea7', '#a09d95']), i * 1.5 + 0.02, 0, 1.47, h); } grit(c, w, h, 0.07); } },
  /** Granite in long slabs. */
  granite: { w: 9, h: 9, draw: (c, w, h) => { const r = rand(317); fill(c, '#7d7d7a', 0, 0, w, h); for (let j = 0; j < 12; j++) for (let x = -r() * 1.2; x < w;) { const b = 0.9 + r() * 0.9; fill(c, pick(r, ['#a3a29d', '#999894', '#adaba5', '#91908c']), x + 0.012, j * 0.75 + 0.012, b - 0.024, 0.726); x += b; } grit(c, w, h, 0.05); } },
  /** Decks. */
  planks: { w: 6, h: 6, draw: (c, w, h) => { const r = rand(331); for (let y = 0; y < h - 0.01; y += 0.15) { fill(c, pick(r, ['#8e8072', '#857769', '#978a7c', '#7c6f62']), 0, y, w, 0.15); fill(c, 'rgba(20,16,12,.6)', 0, y, w, 0.018); fill(c, 'rgba(20,16,12,.4)', r() * w, y, 0.02, 0.15); } } },
  /** The beach. */
  gravel: { w: 5, h: 5, draw: (c, w, h) => { const r = rand(337); fill(c, '#8c867c', 0, 0, w, h); for (let i = 0; i < 2600; i++) fill(c, pick(r, ['#a59e92', '#7a746a', '#98938a', '#6b665e', '#b3ada2']), r() * w, r() * h, 0.05 + r() * 0.07, 0.05 + r() * 0.05); } },
} satisfies Record<string, Face>;
function boardsIn(c: Pen, r: () => number, x: number, y: number, w: number, h: number): void { for (let i = 0; i < w - 0.01; i += 0.15) fill(c, pick(r, ['#8a5a36', '#7c5030', '#966640']), x + i, y, 0.135, h); }

const all = { plain: shared.plain, felt: shared.felt, shop: shared.shop, ...own };
export type Skin = keyof typeof all;
export const FACES: Record<Skin, Face> = all;
export const LAYER = Object.fromEntries(Object.keys(all).map((k, i) => [k, i])) as Record<Skin, number>;

/** Each window has its own lamp at night: most sheets are four windows by four storeys, halls three high, a bay of the workshops one by two. Shops are lit. */
export const LAMPS = `(abs(vColor.a * 255. - ${LAYER.shop}.) < .5 ? .8 : roomAt(vec3(floor(vFace * (abs(vColor.a * 255. - ${LAYER.works}.) < .5 ? vec2(1., 2.) : abs(vColor.a * 255. - ${LAYER.hall}.) < .5 ? vec2(4., 3.) : vec2(4.))), 7.)))`;

const cell = (y: number, w: number) => [2 / 1024, 1 - (y + 126) / 512, (w - 2) / 1024, 1 - (y + 2) / 512] as const;
/** Names on the walls, and how wide each is for its height. */
export const NAMES = { museum: { cell: cell(0, 1024), wide: 8 }, thief: { cell: cell(256, 512), wide: 4 } };
/** Names that really are on these buildings, in ordinary letters. */
export function letters(): THREE.Texture {
  const el = document.createElement('canvas'); el.width = 1024; el.height = 512;
  const c = el.getContext('2d')!; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.font = '500 104px "Helvetica Neue", Arial, sans-serif';
  c.fillStyle = '#e9ecee'; c.fillText('Astrup Fearnley', 12, 68, 660); const at = 12 + Math.min(660, c.measureText('Astrup Fearnley ').width); c.fillStyle = '#8eabff'; c.fillText('Museet', at, 68, 1010 - at);
  c.fillStyle = '#d9c9a4'; c.font = '500 92px Georgia, serif'; c.fillText('THE THIEF', 12, 324, 488);
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
