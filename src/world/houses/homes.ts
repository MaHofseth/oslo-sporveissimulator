/**
 * Fronts of ordinary homes along the outer lines, chosen after photographs of what stands there: villas and terraces of wood, functionalism, and
 * blocks from after the war. Pictures like those of fronts.ts, four bays wide and one floor high, as the last layers of the façade texture in
 * materials.ts. The last bay of those with boards has no window. Below them is what the frames of the windows are painted with.
 */
type Ctx = CanvasRenderingContext2D;
/** The first layer in here, counted as in buildings.ts, after the halls. All are lit like homes in the evening. */
export const HOMES = 35;
/** Those of boards, whose last bay is bare: gables and the wall behind a door are taken from there. */
export const BOARDED: readonly number[] = [9, HOMES, HOMES + 1, HOMES + 3];
/** See FRONTS in fronts.ts. `brown` and `dark` are the shares of houses with such window frames, where the map does not say. */
export const HOMELY = {
  old: { layer: HOMES, bay: 2.3, floor: 3, tone: 0.9, shop: 3.4, brown: 0.05, dark: 0.2 }, // wooden villa of about 1900
  wide: { layer: HOMES + 1, bay: 2.9, floor: 2.7, tone: 0.92, shop: 3.4, brown: 0.12, dark: 0.1 }, // wooden house of the 1950s and 1960s
  smooth: { layer: HOMES + 2, bay: 3.1, floor: 2.9, tone: 1, shop: 3.6, brown: 0.12, dark: 0.3 }, // functionalism
  stained: { layer: HOMES + 3, bay: 3.2, floor: 2.6, tone: 0.9, shop: 3.4, brown: 0.35, dark: 0.15 }, // dark terraces of the 1970s
  lamella: { layer: HOMES + 4, bay: 2.9, floor: 2.75, tone: 1, shop: 3.8, brown: 0.15, dark: 0 }, // blocks of 1945 to 1965
  bands: { layer: HOMES + 5, bay: 3.2, floor: 2.75, tone: 1, shop: 3.8, brown: 0.35, dark: 0.1 }, // blocks of the 1960s and 1970s
} as const;

/** Colour of window frames, in steps of so many on top of the layer in the vertex colour's alpha: 0 white, 1 brown, 2 dark. The three highest quarters would be 3, which nobody has: 255 is what things without a layer get. */
export const FRAME = 64;
/** The layer alone. */
export const layerOf = (alpha: number): number => (alpha < 3 * FRAME ? alpha % FRAME : alpha);

const WHITE = '#d8ffd8'; // greenish, so that the material can tell it from the wall
const box = (c: Ctx, css: string, x: number, y: number, w: number, h: number): void => { c.fillStyle = css; c.fillRect(x, y, w, h); };
function pane(c: Ctx, x: number, y: number, w: number, h: number, shade: number): void { const g = c.createLinearGradient(x, y, x + w * 0.4, y + h); g.addColorStop(0, ['#8fa5b2', '#748893', '#a3b4bd', '#687a85'][shade % 4]); g.addColorStop(1, '#3d4a53'); c.fillStyle = g; c.fillRect(x, y, w, h); }
/** A window whose lights are as wide as `parts` says, in shares, each with `rows` panes over each other. */
function lights(c: Ctx, x: number, y: number, w: number, h: number, parts: readonly number[], shade: number, rows = 1, line = 7, bar = 4): void {
  box(c, 'rgba(0,0,0,.3)', x - 2, y - 2, w + 4, h + 4); box(c, WHITE, x, y, w, h);
  const all = parts.reduce((a, b) => a + b), room = w - line * (parts.length + 1); let at = x + line;
  parts.forEach((p, i) => { const wide = (room * p) / all, high = (h - line * 2 - bar * (rows - 1)) / rows; for (let k = 0; k < rows; k++) pane(c, at, y + line + k * (high + bar), wide, high, shade + i + k); at += wide + line; });
}
const sill = (c: Ctx, x: number, y: number, w: number): void => { box(c, '#fff', x - 6, y, w + 12, 6); box(c, 'rgba(0,0,0,.24)', x - 6, y + 6, w + 12, 5); };
/** Boards lying on each other, and boards that stand, with a joint every `by`. */
const lying = (c: Ctx): void => { box(c, '#e8e8e8', 0, 0, 256, 256); for (let y = 6; y < 256; y += 12.5) { box(c, 'rgba(0,0,0,.16)', 0, y, 256, 2); box(c, 'rgba(255,255,255,.35)', 0, y + 2, 256, 1); } };
const standing = (c: Ctx, by: number, deep: number): void => { box(c, '#ebebeb', 0, 0, 256, 256); for (let x = by / 2; x < 256; x += by) { box(c, `rgba(0,0,0,${deep})`, x, 0, 2, 256); box(c, 'rgba(255,255,255,.3)', x + 2, 0, 1, 256); } };

export const HOUSES: ((c: Ctx, i: number) => void)[] = [
  (c, i) => { // tall windows of two leaves with small panes, in broad trim with a board over it
    lying(c); if (i === 3) return; const w = i === 2 ? 78 : 122, x = (256 - w) / 2;
    box(c, 'rgba(0,0,0,.2)', x - 17, 41, w + 34, 160); box(c, WHITE, x - 14, 44, w + 28, 150); box(c, '#fff', x - 20, 34, w + 40, 10); box(c, 'rgba(0,0,0,.26)', x - 20, 44, w + 40, 4);
    lights(c, x, 54, w, 134, i === 2 ? [1] : [1, 1], i, 3, 6, 4); if (i === 2) box(c, WHITE, 126, 58, 4, 126); else for (const k of [0.27, 0.73]) box(c, WHITE, x + w * k - 2, 60, 3, 122); sill(c, x - 14, 194, w + 28);
  },
  (c, i) => { // one large pane with a narrow one, a small window, and three lights in a row
    standing(c, 12.8, 0.15); if (i === 3) return;
    if (i === 1) { box(c, WHITE, 83, 52, 90, 92); lights(c, 91, 60, 74, 76, [1], 1); sill(c, 85, 144, 86); return; }
    const x = i ? 36 : 40, w = i ? 184 : 176; box(c, WHITE, x - 8, 50, w + 16, 132); lights(c, x, 58, w, 116, i ? [1, 1, 1] : [2.4, 1], i); sill(c, x - 8, 182, w + 16);
  },
  (c, i) => { // smooth plaster, and low windows that are much wider than they are high
    const w = [196, 150, 196, 104][i], x = (256 - w) / 2, n = [4, 3, 4, 2][i]; box(c, 'rgba(0,0,0,.03)', 0, 0, 256, 256);
    lights(c, x, 62, w, 112, Array<number>(n).fill(1), i, 1, 6); box(c, 'rgba(0,0,0,.34)', x - 5, 176, w + 10, 5); box(c, 'rgba(0,0,0,.08)', x - 5, 181, w + 10, 4);
  },
  (c, i) => { // broad boards with a strip over each joint; one very wide window, small square ones, and much bare wall
    standing(c, 21.34, 0.3); if (i === 3) return;
    if (i) { const x = i === 1 ? 86 : 52; box(c, WHITE, x - 7, 45, 88, 104); lights(c, x, 52, 74, 90, [1], i); return; }
    box(c, WHITE, 24, 36, 208, 172); lights(c, 30, 42, 196, 160, [1.9, 1.9, 1.1], i, 1, 8);
  },
  (c, i) => { // a wide pane with a narrow one beside it, by turns with a small window
    if (i % 2) { lights(c, 88, 62, 80, 100, [1], i, 1, 8); sill(c, 88, 162, 80); return; }
    lights(c, 50, 58, 156, 124, i ? [1, 2.3] : [2.3, 1], i, 1, 8); sill(c, 50, 182, 156);
  },
  (c, i) => { // bands of windows over a parapet of boards, between slim piers every other window
    box(c, WHITE, 0, 44, 256, 122); lights(c, 0, 46, 256, 118, i % 2 ? [1, 2.2] : [2.2, 1], i, 1, 8); box(c, 'rgba(0,0,0,.34)', 0, 34, 256, 10);
    box(c, 'rgba(0,0,0,.2)', 0, 172, 256, 84); for (let x = 8; x < 256; x += 16) box(c, 'rgba(0,0,0,.22)', x, 176, 2, 76); box(c, '#fff', 0, 166, 256, 8); box(c, '#fff', 0, 252, 256, 4); box(c, 'rgba(0,0,0,.2)', 0, 174, 256, 3);
    if (!(i % 2)) { box(c, '#fff', 0, 0, 22, 256); box(c, 'rgba(0,0,0,.3)', 22, 34, 4, 218); }
  },
];
