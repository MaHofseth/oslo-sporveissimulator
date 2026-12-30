/** Tabernaklet, the Baptists' church of 1898 in Hausmanns gate: yellow plaster with trim of yellow brick, a stepped gable over three of its five bays, and shop windows between piers of granite. The yard side is guessed, and so is the bay furthest to the right. */
import type { Face } from '../../../landmarks/builder';
import type { Plan } from '../../../jernbanetorget/kit';
import type { Site } from '../../churches/plan';
import { PANE } from '../../lmeast/textures';
import { House, type Coat } from '../kit';

const YELLOW = '#dcbf7e', TRIM = '#a98357', PALE = '#cda86a', GRANITE = '#7b685e', TEAL = '#2f7a68', IRON = '#34332f', SLATE = '#62686c', ZINC = '#8d969b', CREAM = '#e6d6a6';

export function tabernacle(site: Site): House {
  const m = new House(site), H = (y: number): number => m.h(y), C: Coat = { wall: YELLOW }, E = 13.4, R = 18.2;
  const P: Plan = [[-12.6, -9.7], [-7.2, -9.8], [4, -9.95], [8.5, -10.2], [9.6, -6.2], [3.5, -4.9], [5.3, 3.7], [8.6, 3.2], [11, 2.6], [12.8, 10.6], [5, 10.6], [-5, 10.6], [-9.7, 10.6]];
  const w = m.sided(P, [E, R, 14.9, 14.4, 14.4, 14.9, 15.9, 16, 16, 16, 16.4, R, E], C), f = w[12], mid = f.len / 2, step = 3.85, bays = [-2, -1, 0, 1, 2].map((i) => mid + i * step);
  // The roof: steep and of slate over the street, with a strip of zinc at its foot, and nearly flat over the yard.
  m.tilt([[-12.6, -9.7, E], [-7.2, -9.8, R], [-5, 10.6, R], [-9.7, 10.6, E]], SLATE);
  m.tilt([[-7.2, -9.8, R], [4, -9.95, 14.9], [3.5, -4.9, 14.9], [5.3, 3.7, 15.9], [-5.9, 3.7, R]], '#6a6c6b'); m.tilt([[-5.9, 3.7, R], [5.3, 3.7, 15.9], [5, 10.6, 16.4], [-5, 10.6, R]], '#6a6c6b');
  m.tilt([[4, -9.95, 14.9], [8.5, -10.2, 14.4], [9.6, -6.2, 14.4], [3.5, -4.9, 14.9]], '#6a6c6b'); m.tilt([[5.3, 3.7, 15.9], [8.6, 3.2, 16], [11, 2.6, 16], [12.8, 10.6, 16], [5, 10.6, 16.4]], '#6a6c6b');
  m.rake('stone', w[0], [0, H(E - 0.3)], [w[0].len, H(R - 0.3)], 1, -0.45, 0.02, '#b7aa90'); m.rake('stone', w[11], [0, H(R - 0.3)], [w[11].len, H(E - 0.3)], 1, -0.45, 0.02, '#b7aa90');
  /** A slab along the front, in heights over the ground. */
  const bar = (g: Face, x0: number, x1: number, y0: number, y1: number, out: number, css: string, from = 0): void => m.slab('stone', g, x0, x1, H(y0), H(y1), from, out, css);

  // The shops: glass between piers of granite, with the door in the middle.
  m.panel('stone', f, 0, f.len, H(-2), H(3.75), 0.02, '#3a3634');
  for (let i = 0; i <= 5; i++) { const x = mid + (i - 2.5) * step, a = i === 0 ? 0 : x - 0.42, b = i === 5 ? f.len : x + 0.42; bar(f, a, b, -2, 3.8, 0.22, GRANITE); bar(f, Math.max(0, a - 0.06), Math.min(f.len, b + 0.06), 2.75, 2.95, 0.28, '#8d7a6e'); bar(f, a, b, -2, 0.5, 0.3, '#6d5b52'); }
  bays.forEach((x, i) => {
    const r = step / 2 - 0.42;
    if (i === 2) { bar(f, x - r, x + r, -2, 0.02, 0.2, '#8c8680'); m.panel('glass', f, x - r, x + r, H(0.05), H(3.7), 0.06, '#ffffff', 0.7, PANE.dark); for (const s of [-r, -0.95, 0, 0.95, r]) bar(f, x + s - 0.05, x + s + 0.05, 0, 3.7, 0.13, IRON); bar(f, x - r, x + r, 2.5, 2.62, 0.13, IRON); for (const s of [-0.12, 0.12]) bar(f, x + s - 0.02, x + s + 0.02, 0.9, 1.4, 0.2, '#b9bcbc', 0.1); return; }
    bar(f, x - r, x + r, -2, 1.05, 0.1, '#d4c58f'); bar(f, x - r, x + r, 1.05, 1.13, 0.18, '#6d5b52'); m.panel('glass', f, x - r, x + r, H(1.13), H(3.7), 0.06, '#ffffff', 0.75, PANE.dark); for (const s of [-r / 3, r / 3]) bar(f, x + s - 0.035, x + s + 0.035, 1.13, 3.7, 0.12, IRON); bar(f, x - r, x + r, 2.75, 2.82, 0.12, IRON);
  });
  bar(f, 0, f.len, 3.75, 4.15, 0.24, PALE); bar(f, -0.02, f.len + 0.02, 4.15, 4.5, 0.36, YELLOW); bar(f, -0.05, f.len + 0.05, 4.5, 4.62, 0.48, '#6f5c44');

  // Each bay: a frieze of small arches, two small windows, a band of tiles, and the great pointed window of the hall.
  bays.forEach((x, i) => {
    const side = i === 0 || i === 4, wide = side ? 1.65 : 2.1, r = side ? 1.1 : 1.35;
    bar(f, x - r, x + r, 5.35, 5.48, 0.12, TRIM); for (let k = 0; k < 6; k++) { const a = x - r + ((k + 0.5) * 2 * r) / 6; m.arched(f, a, 0.24, 4.85, 5.3, PALE, TRIM, 0.07); }
    for (const s of [-1, 1]) { const a = x + s * (side ? 0.55 : 0.7); m.arched(f, a, side ? 0.66 : 0.8, 5.75, 7.2, PANE.two, TRIM, 0.09); bar(f, a - 0.55, a + 0.55, 5.62, 5.74, 0.16, TRIM); }
    if (i === 2) { bar(f, x - 1.35, x + 1.35, 7.62, 8.3, 0.06, TEAL); bar(f, x - 1.28, x + 1.28, 7.69, 8.23, 0.08, CREAM); m.sign(f, x, 7.83, 0.27, 'Tabernaklet', '#3a2d20', { middle: true, out: 0.1, bold: 0.75 }); }
    else for (let k = 0, n = Math.round((2 * r) / 0.15); k <= n; k++) { const a = x - r + (k * 2 * r) / n, d = Math.abs(((k + 2) % 8) - 4) * 0.085; for (const y of [7.96 + d, 7.96 - d]) m.panel('stone', f, a - 0.075, a + 0.075, H(y - 0.06), H(y + 0.06), 0.03, TEAL); }
    const top = side ? 10.95 : 11.15; m.lancet(f, x, wide, H(8.55), H(top), side ? PANE.two : PANE.three, 0.05); m.hood('stone', f, x, wide, H(8.55), H(top), 0.17, 0.16, TRIM); m.hood('stone', f, x, wide + 0.34, H(9.85), H(top + 0.3), 0.2, 0.22, '#94704a'); bar(f, x - wide / 2 - 0.2, x + wide / 2 + 0.2, 8.4, 8.55, 0.26, '#8f6c49');
  });
  for (let i = 0; i <= 5; i++) { const x = mid + (i - 2.5) * step, a = Math.max(0, x - 0.55), b = Math.min(f.len, x + 0.55); bar(f, Math.max(0, x - 0.4), Math.min(f.len, x + 0.4), 4.62, 9.55, 0.1, YELLOW); for (const [y0, y1, out] of [[9.4, 9.58, 0.2], [9.72, 9.9, 0.26]] as const) bar(f, a, b, y0, y1, out, i % 2 ? PALE : '#c39c62'); }
  // Wrought iron on the ends of the beams: a stem with scrolls and a star.
  for (const x of [-1.5, -0.5, 0.5, 1.5].map((i) => mid + i * step + (i < -1 ? -0.35 : i > 1 ? 0.35 : 0))) { bar(f, x - 0.03, x + 0.03, 10.85, 12.9, 0.09, IRON, 0.02); for (const [y, r] of [[11.45, 0.22], [11.8, 0.3], [12.2, 0.2]]) { bar(f, x - r, x + r, y, y + 0.05, 0.09, IRON, 0.02); for (const s of [-1, 1]) bar(f, x + s * r - 0.03, x + s * r + 0.03, y, y + 0.16, 0.09, IRON, 0.02); } m.shape('stone', f, [[x - 0.15, H(12.95)], [x + 0.15, H(12.95)], [x, H(13.2)]], 0.08, IRON); m.shape('stone', f, [[x, H(12.87)], [x + 0.15, H(13.1)], [x - 0.15, H(13.1)]], 0.085, IRON); }

  // The eaves of the two outer bays, on small blocks of brick.
  for (const [a, b] of [[-0.05, mid - 5.3], [mid + 5.3, f.len + 0.05]]) { bar(f, a, b, 12.35, 12.5, 0.16, TRIM); for (let x = a + 0.2; x < b - 0.1; x += 0.36) bar(f, x - 0.09, x + 0.09, 12.5, 12.9, 0.2, TRIM); bar(f, a, b, 12.9, 13.2, 0.26, TRIM); bar(f, a, b, 13.2, 13.42, 0.42, '#5d5850'); }

  // The gable: its roof runs back into the great one.
  const back = (y: number): number => -((y - E) / (R - E)) * 5.1, at = (x: number, out: number, y: number): [number, number, number] => { const p = m.at(f, x, 0, out); return [p[0], p[2], y]; }, foot = 14.4, peak = 17.9;
  for (const [a, b] of [[0, mid - 5.3], [mid + 5.3, f.len]]) m.tilt([at(a, 0.32, E + 0.05), at(b, 0.32, E + 0.05), at(b, back(14.9), 14.95), at(a, back(14.9), 14.95)], ZINC, 5);
  m.tilt([at(mid - 5.2, 0, foot), at(mid, 0, peak), at(mid, back(peak), peak), at(mid - 5.2, back(foot), foot)], SLATE); m.tilt([at(mid, 0, peak), at(mid + 5.2, 0, foot), at(mid + 5.2, back(foot), foot), at(mid, back(peak), peak)], SLATE);
  for (const s of [-1, 1]) { const a = at(mid + s * 5.2, 0, foot), b = at(mid + s * 5.2, back(foot), foot), c = at(mid + s * 5.2, 0, E); m.tilt(s < 0 ? [a, b, c] : [b, a, c], YELLOW); }
  bar(f, mid - 5.3, mid + 5.3, 12.3, 15, 0.1, YELLOW, -0.45); m.shape('stone', f, [[mid - 4.4, H(14.98)], [mid + 4.4, H(14.98)], [mid + 1.65, H(17.05)], [mid - 1.65, H(17.05)]], 0.1, YELLOW); bar(f, mid - 1.7, mid + 1.7, 17, 17.95, 0.1, YELLOW, -0.45); bar(f, mid - 0.9, mid + 0.9, 17.9, 19.05, 0.1, YELLOW, -0.45);
  for (const s of [-1, 1]) {
    const x = (t: number): number => mid + s * t, span = (p: number, q: number, y0: number, y1: number, out: number, css: string, from = 0): void => bar(f, Math.min(x(p), x(q)), Math.max(x(p), x(q)), y0, y1, out, css, from);
    span(4.4, 5.4, 12.1, 12.35, 0.2, PALE); span(4.4, 5.4, 12.35, 15.2, 0.26, PALE, -0.45); m.arched(f, x(4.9), 0.5, 13.5, 14.6, YELLOW, TRIM, 0.28); span(4.3, 5.5, 15.2, 15.38, 0.36, '#6b665f', -0.55); // the pillars at its feet
    const slope = (h: number, from: number, to: number, css: string, up: number): void => m.rake('stone', f, s < 0 ? [x(4.4), H(15 + up)] : [x(1.65), H(17.05 + up)], s < 0 ? [x(1.65), H(17.05 + up)] : [x(4.4), H(15 + up)], h, from, to, css);
    slope(0.55, 0.05, 0.24, TRIM, 0.05); slope(0.14, -0.5, 0.34, '#6b665f', 0.19); for (let k = 0; k < 7; k++) { const t = 4.1 - k * 0.37, y = 15 + ((4.4 - t) / 2.75) * 2.05 - 0.55; m.arched(f, x(t), 0.18, y - 0.42, y, PALE, TRIM, 0.13); }
    span(1.35, 1.75, 15.75, 18, 0.24, PALE); span(0.85, 1.75, 17.7, 18, 0.24, PALE); span(0.8, 1.88, 18, 18.12, 0.34, '#6b665f', -0.55); span(0.45, 0.95, 17.3, 19.05, 0.24, PALE); span(0, 0.98, 18.8, 19.05, 0.26, PALE); span(0, 1.06, 19.05, 19.2, 0.36, '#6b665f', -0.55);
    for (const [p, y1] of [[0.62, 14.45], [2.6, 14.35]]) { m.arched(f, x(p), p < 1 ? 0.88 : 0.78, 12.75, y1, PANE.two, TRIM, 0.13); bar(f, x(p) - 0.62, x(p) + 0.62, 12.55, 12.75, 0.28, '#5a4a3e'); m.archivolt('stone', f, x(p), H(y1 - (p < 1 ? 0.44 : 0.39)), p < 1 ? 0.58 : 0.53, 0.14, 0.17, PALE); }
  }
  m.arched(f, mid, 0.62, 17.15, 18.6, CREAM, TRIM, 0.13); m.sign(f, mid, 17.8, 0.19, '1898', IRON, { middle: true, out: 0.16, bold: 0.6 });
  { const ring = (r: number, out: number, css: string): void => m.shape('stone', f, Array.from({ length: 16 }, (_, i): [number, number] => [mid + r * Math.cos((i / 8) * Math.PI), H(15.9) + r * Math.sin((i / 8) * Math.PI)]), out, css); ring(0.58, 0.13, TRIM); ring(0.36, 0.15, '#4a3c30'); m.panel('glass', f, mid - 0.24, mid + 0.24, H(15.66), H(16.14), 0.17, '#ffffff', 0.8, PANE.rose); }

  // Towards the yard, plain windows in rows.
  for (const i of [3, 4, 5, 6, 7, 8]) { const g = w[i], n = Math.floor(g.len / 2.6); if (n) for (const y of [1.4, 5, 8.6]) m.lights(g, 0.4, g.len - 0.4, n, 1.1, y, y + 1.8, PANE.two, CREAM); }
  m.chimney(-6.2, 9.6, 17.4, 19.6, '#8b7d6a', 0.35, 0.5); return m;
}
