/**
 * Fronts of large halls: warehouses and works of sheet metal with gates, big shops with glass at the ground, and halls for sport with a band of
 * light under the roof. Pictures like those of fronts.ts, four bays wide, as the last layers of the façade texture in materials.ts.
 */
type Ctx = CanvasRenderingContext2D;
/** The first layer in here, counted as in buildings.ts, after the garages of streetfront.ts. All are lit like offices in the evening. */
export const HALLS = 31;
const SHEET = HALLS, GATES = HALLS + 1, GLASS = HALLS + 2, BAND = HALLS + 3;
/** See FRONTS in fronts.ts. */
export const WAREHOUSE = { layer: SHEET, foot: GATES, first: SHEET, bay: 5.2, floor: 6, tone: 1, shop: 4.6 }, STORE = { layer: SHEET, foot: GLASS, first: SHEET, bay: 5, floor: 6, tone: 1, shop: 4.2 }, SPORT = { layer: BAND, foot: GATES, first: SHEET, bay: 5.2, floor: 5, tone: 1, shop: 3.6 };

const WHITE = '#d8ffd8'; // greenish, so that the material can tell it from the wall
const box = (c: Ctx, css: string, x: number, y: number, w: number, h: number): void => { c.fillStyle = css; c.fillRect(x, y, w, h); };
function pane(c: Ctx, x: number, y: number, w: number, h: number, shade: number): void { const g = c.createLinearGradient(x, y, x + w * 0.4, y + h); g.addColorStop(0, ['#8fa5b2', '#748893', '#a3b4bd', '#687a85'][shade % 4]); g.addColorStop(1, '#3d4a53'); c.fillStyle = g; c.fillRect(x, y, w, h); }
/** Folds in the sheet, and a seam where two sheets meet. */
function folds(c: Ctx): void { for (let x = 0; x < 256; x += 16) { box(c, 'rgba(0,0,0,.09)', x, 0, 5, 256); box(c, 'rgba(255,255,255,.35)', x + 5, 0, 2, 256); } box(c, 'rgba(0,0,0,.14)', 0, 0, 2, 256); }
const foot = (c: Ctx): void => { box(c, '#b9b7b1', 0, 232, 256, 24); box(c, 'rgba(0,0,0,.25)', 0, 230, 256, 3); };

export const HALLWAYS: ((c: Ctx, i: number) => void)[] = [
  (c) => { folds(c); box(c, 'rgba(0,0,0,.2)', 0, 0, 256, 5); },
  (c, i) => { // a gate for lorries, a door with a window beside it, and bare wall
    folds(c); foot(c);
    if (i === 0) { box(c, '#4b5054', 34, 44, 188, 212); for (let y = 52; y < 256; y += 26) { box(c, '#a9adad', 42, y, 172, 23); box(c, 'rgba(0,0,0,.2)', 42, y + 20, 172, 3); } for (const x of [60, 112, 164]) pane(c, x, 106, 34, 14, i); box(c, '#e0c040', 34, 200, 7, 56); box(c, '#e0c040', 215, 200, 7, 56); }
    if (i === 2) { box(c, '#55595c', 40, 116, 62, 140); pane(c, 50, 126, 42, 52, i); box(c, WHITE, 132, 104, 96, 62); pane(c, 138, 110, 40, 50, i); pane(c, 182, 110, 40, 50, i + 1); }
  },
  (c, i) => { // glass between slim posts under a board, and sheet beside it
    folds(c); foot(c); if (i === 3) return; box(c, '#54595d', 0, 30, 256, 226); for (let k = 0; k < 3; k++) { pane(c, 6 + k * 84, 74, 76, 170, i + k); pane(c, 6 + k * 84, 38, 76, 30, i + k + 1); }
    if (i === 1) { box(c, '#c9cccb', 88, 74, 5, 182); box(c, '#c9cccb', 166, 74, 5, 182); box(c, '#c9cccb', 126, 74, 5, 182); }
  },
  (c, i) => { // a band of glass high up
    folds(c); box(c, '#6a6f72', 0, 46, 256, 84); for (let k = 0; k < 4; k++) pane(c, 3 + k * 64, 52, 58, 72, i + k); box(c, 'rgba(0,0,0,.2)', 0, 130, 256, 5);
  },
];
