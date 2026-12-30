/**
 * What the outside of a vehicle is made of, corner by corner, by the colour it was drawn in. All of it is one mesh with one material,
 * so src/shade/coat.ts reads this in `uv.x`, which nothing painted needs for a picture.
 */
export const enum Finish { Paint = 0, /** Rubber, cast iron and everything under the floor. */ Dull = 1, /** Bare aluminium, brushed along the car. */ Metal = 2 }

const known = new Map<string, Finish>();
/** Says what is made of what, before the first model is drawn. */
export function finished(as: Finish, ...hex: string[]): void { for (const h of hex) known.set(h, as); }
/** What nobody has said anything about is paint, but dull if it is nearly black without a tint, as rubber and frames are. */
export function finishOf(hex: string): Finish {
  let f = known.get(hex);
  if (f === undefined) {
    const long = hex.length > 4, [r, g, b] = [0, 1, 2].map((i) => parseInt(long ? hex.slice(1 + i * 2, 3 + i * 2) : hex[1 + i] + hex[1 + i], 16)), top = Math.max(r, g, b);
    known.set(hex, f = top <= 0x30 && top - Math.min(r, g, b) <= 14 ? Finish.Dull : Finish.Paint);
  }
  return f;
}
// Wheels, frames and shoes of all of them, and the lifeguard of the SL79.
finished(Finish.Dull, '#4c5154', '#55595c', '#6b7074', '#6f6a5c', '#24272a', '#5a5a55', '#6f706a', '#8c8a80', '#3c4246');
